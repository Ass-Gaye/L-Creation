import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import { and, asc, count, desc, eq, inArray, ne, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  activityLogs,
  adminUsers,
  businessSettings,
  galleryImages,
  mediaUploads,
  orderRequestFiles,
  orderRequests,
  orders,
  quotationItems,
  quotations,
  services,
} from './src/db/schema.ts';
import { ensureSeededOnce } from './src/db/seed.ts';
import { requireAdmin, type AuthRequest } from './src/middleware/auth.ts';
import { buildWhatsAppOrderUrl } from './src/utils/whatsapp.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env['PORT'] || 3000);

// In-memory rate limiter for public write endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) {
    return false;
  }
  bucket.count += 1;
  return true;
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function generateCode(prefix: string): string {
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, '').slice(0, 4);
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
}

function sanitizeFilename(input: string | undefined): string {
  const base = path.basename(String(input || 'upload')).replace(/[^a-zA-Z0-9._-]/g, '_');
  return base.slice(0, 140) || 'file';
}

function validateFileMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 8) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  return false;
}

function parseMediaDataUrl(
  dataUrl: string,
  maxBytes: number,
  allowPdf: boolean,
): { mimeType: string; base64: string; byteSize: number } {
  const regex = allowPdf
    ? /^data:(image\/(?:jpeg|png|webp)|application\/pdf);base64,([A-Za-z0-9+/=]+)$/
    : /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

  const match = regex.exec(dataUrl.trim());
  if (!match) {
    throw new Error(
      allowPdf
        ? 'Only JPEG, PNG, WebP images or PDF files are supported.'
        : 'Only JPEG, PNG, or WebP images are supported.',
    );
  }
  const mimeType = match[1];
  const base64 = match[2];
  const buffer = Buffer.from(base64, 'base64');
  if (buffer.length === 0 || buffer.length > maxBytes) {
    throw new Error(`Uploaded file must be under ${Math.round(maxBytes / (1024 * 1024))} MB.`);
  }
  if (!validateFileMagicBytes(buffer, mimeType)) {
    throw new Error('Uploaded file content does not match its declared format.');
  }
  return { mimeType, base64, byteSize: buffer.length };
}

async function logActivity(
  actorType: 'admin' | 'customer' | 'system',
  action: string,
  entityType: string,
  entityId: string | null,
  summary: string,
): Promise<void> {
  try {
    await db.insert(activityLogs).values({
      actorType,
      action,
      entityType,
      entityId,
      summary,
    });
  } catch (err) {
    console.error('Activity log insert failed:', err);
  }
}

async function getCurrentSettings() {
  await ensureSeededOnce();
  const rows = await db.select().from(businessSettings).limit(1);
  return rows[0];
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '10mb' }));

// ============================================================================
// PUBLIC ROUTES
// ============================================================================

app.get('/api/public/bootstrap', async (_req: Request, res: Response) => {
  try {
    await ensureSeededOnce();
    const [settingsRows, serviceRows, galleryRows] = await Promise.all([
      db.select().from(businessSettings).limit(1),
      db
        .select()
        .from(services)
        .where(eq(services.isPublished, true))
        .orderBy(asc(services.displayOrder), asc(services.id)),
      db
        .select()
        .from(galleryImages)
        .where(eq(galleryImages.isPublished, true))
        .orderBy(asc(galleryImages.displayOrder), asc(galleryImages.id)),
    ]);

    res.json({
      settings: settingsRows[0] ?? null,
      services: serviceRows,
      gallery: galleryRows,
    });
  } catch (error) {
    console.error('Bootstrap error:', error);
    res.status(500).json({ error: 'Unable to load storefront data.' });
  }
});

const publicUploadSchema = z.object({
  dataUrl: z.string().min(20),
  filename: z.string().trim().max(180).optional(),
  purpose: z.enum(['measurement_sheet', 'design_reference']).default('design_reference'),
});

app.post('/api/public/uploads', async (req: Request, res: Response) => {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`upload:${ip}`, 30, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many uploads. Please wait a few minutes.' });
      return;
    }

    const parsed = publicUploadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid upload payload.' });
      return;
    }

    const { mimeType, base64, byteSize } = parseMediaDataUrl(
      parsed.data.dataUrl,
      5 * 1024 * 1024,
      true,
    );
    if (parsed.data.purpose === 'measurement_sheet' && mimeType === 'image/webp') {
      res.status(400).json({ error: 'Measurement sheet uploads support PDF, JPG/JPEG, or PNG.' });
      return;
    }

    const id = crypto.randomUUID();
    const originalFilename = sanitizeFilename(parsed.data.filename);

    await ensureSeededOnce();
    await db.insert(mediaUploads).values({
      id,
      mimeType,
      byteSize,
      originalFilename,
      dataBase64: base64,
      context: 'order_request_file',
    });

    res.status(201).json({
      mediaId: id,
      mimeType,
      byteSize,
      originalFilename,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to upload file.';
    res.status(400).json({ error: message });
  }
});

// Public media endpoint ONLY serves published gallery uploads (never private customer uploads)
app.get('/api/media/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params['id'] || '');
    if (!/^[a-f0-9-]{36}$/i.test(id)) {
      res.status(404).end();
      return;
    }
    const rows = await db
      .select()
      .from(mediaUploads)
      .where(and(eq(mediaUploads.id, id), eq(mediaUploads.context, 'gallery')))
      .limit(1);

    const media = rows[0];
    if (!media) {
      res.status(404).end();
      return;
    }
    const buffer = Buffer.from(media.dataBase64, 'base64');
    res.setHeader('Content-Type', media.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(buffer);
  } catch (error) {
    console.error('Public media fetch error:', error);
    res.status(500).end();
  }
});

const orderRequestCreateSchema = z
  .object({
    website: z.string().max(0).optional(), // honeypot
    // Step 1
    customerName: z.string().trim().min(2, 'Full name is required').max(120),
    customerEmail: z.string().trim().email('Please provide a valid email address').max(160),
    customerPhone: z
      .string()
      .trim()
      .min(6, 'Valid phone number is required')
      .max(30)
      .refine((v) => v.replace(/\D/g, '').length >= 6, 'Phone number must include at least 6 digits'),
    whatsappNumber: z
      .string()
      .trim()
      .min(6, 'Valid WhatsApp number is required')
      .max(30)
      .refine((v) => v.replace(/\D/g, '').length >= 6, 'WhatsApp number must include at least 6 digits'),
    deliveryAddress: z.string().trim().min(3, 'Delivery address is required').max(300),
    cityLocation: z.string().trim().min(2, 'City or location is required').max(120),
    // Step 2
    serviceId: z.coerce.number().int().positive('Please select a garment or service type'),
    targetGender: z.enum(['male', 'female', 'unisex', 'other']),
    garmentCategory: z.string().trim().min(2, 'Garment category is required').max(100),
    fabricPreference: z.string().trim().max(500).optional().default(''),
    preferredColor: z.string().trim().max(120).optional().default(''),
    quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(500),
    occasionUse: z.string().trim().max(240).optional().default(''),
    designDescription: z.string().trim().min(10, 'Please provide a design description').max(3000),
    additionalInstructions: z.string().trim().max(2000).optional().default(''),
    // Step 3
    budgetType: z.enum(['open_to_discussion', 'estimated_budget']).default('open_to_discussion'),
    budgetAmount: z.coerce.number().positive().max(100000000).optional().nullable(),
    budgetCurrency: z.string().trim().min(3).max(6).default('GMD'),
    // Step 4
    measurementMethod: z.enum(['sheet_upload', 'manual', 'assistance_needed']),
    measurementUnit: z.enum(['cm', 'inches']).default('cm'),
    measurementData: z.record(z.string().max(60), z.string().max(120)).optional().default({}),
    measurementSheetMediaId: z.string().uuid().optional().nullable(),
    needsMeasurementAssistance: z.boolean().default(false),
    // Step 5
    designReferenceMediaIds: z.array(z.string().uuid()).max(10).optional().default([]),
  })
  .superRefine((data, ctx) => {
    if (data.budgetType === 'estimated_budget' && (!data.budgetAmount || data.budgetAmount <= 0)) {
      ctx.addIssue({
        code: 'custom',
        path: ['budgetAmount'],
        message: 'Please enter your estimated budget amount or choose Open to Discussion.',
      });
    }
    if (
      data.measurementMethod === 'sheet_upload' &&
      !data.needsMeasurementAssistance &&
      !data.measurementSheetMediaId
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['measurementSheetMediaId'],
        message: 'Please upload a measurement sheet or switch to manual entry / assistance.',
      });
    }
  });

app.post('/api/public/order-requests', async (req: Request, res: Response) => {
  try {
    const ip = getClientIp(req);
    if (!checkRateLimit(`order_req:${ip}`, 12, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many requests submitted. Please wait and try again.' });
      return;
    }

    const parsed = orderRequestCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check the highlighted form fields.',
      });
      return;
    }

    const data = parsed.data;
    const settings = await getCurrentSettings();

    const serviceRows = await db
      .select()
      .from(services)
      .where(and(eq(services.id, data.serviceId), eq(services.isPublished, true)))
      .limit(1);

    const chosenService = serviceRows[0];
    if (!chosenService) {
      res.status(400).json({ error: 'Selected service is not available.' });
      return;
    }

    // Verify all referenced private uploads exist and belong to order_request_file context
    const allMediaIds: string[] = [];
    if (data.measurementSheetMediaId) {
      allMediaIds.push(data.measurementSheetMediaId);
    }
    for (const refId of data.designReferenceMediaIds) {
      if (!allMediaIds.includes(refId)) {
        allMediaIds.push(refId);
      }
    }

    const mediaMetaById = new Map<
      string,
      { id: string; mimeType: string; byteSize: number; originalFilename: string | null }
    >();

    if (allMediaIds.length > 0) {
      const uploadedRows = await db
        .select({
          id: mediaUploads.id,
          mimeType: mediaUploads.mimeType,
          byteSize: mediaUploads.byteSize,
          originalFilename: mediaUploads.originalFilename,
        })
        .from(mediaUploads)
        .where(
          and(
            inArray(mediaUploads.id, allMediaIds),
            eq(mediaUploads.context, 'order_request_file'),
          ),
        );

      for (const row of uploadedRows) {
        mediaMetaById.set(row.id, row);
      }

      if (mediaMetaById.size !== allMediaIds.length) {
        res.status(400).json({ error: 'One or more uploaded files could not be verified.' });
        return;
      }
    }

    const cleanMeasurements: Record<string, string> = {};
    for (const [k, v] of Object.entries(data.measurementData || {})) {
      if (v && v.trim()) {
        cleanMeasurements[k.trim()] = v.trim();
      }
    }

    const referenceCode = generateCode('REQ');
    const created = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(orderRequests)
        .values({
          referenceCode,
          customerName: data.customerName,
          customerEmail: data.customerEmail,
          customerPhone: data.customerPhone,
          whatsappNumber: data.whatsappNumber,
          deliveryAddress: data.deliveryAddress,
          cityLocation: data.cityLocation,
          serviceId: chosenService.id,
          serviceTitleSnapshot: chosenService.title,
          targetGender: data.targetGender,
          garmentCategory: data.garmentCategory,
          fabricPreference: data.fabricPreference,
          preferredColor: data.preferredColor,
          quantity: data.quantity,
          occasionUse: data.occasionUse,
          designDescription: data.designDescription,
          additionalInstructions: data.additionalInstructions,
          budgetType: data.budgetType,
          budgetAmount:
            data.budgetType === 'estimated_budget' && data.budgetAmount
              ? data.budgetAmount.toFixed(2)
              : null,
          budgetCurrency: data.budgetCurrency.toUpperCase(),
          measurementMethod: data.needsMeasurementAssistance
            ? 'assistance_needed'
            : data.measurementMethod,
          measurementUnit: data.measurementUnit,
          measurementData: cleanMeasurements,
          measurementSheetMediaId: data.measurementSheetMediaId || null,
          needsMeasurementAssistance: data.needsMeasurementAssistance,
          status: 'pending_review',
        })
        .returning();

      const filesToLink: {
        orderRequestId: number;
        mediaUploadId: string;
        filePurpose: string;
        originalFilename: string;
        mimeType: string;
        byteSize: number;
        sortOrder: number;
      }[] = [];

      if (data.measurementSheetMediaId) {
        const meta = mediaMetaById.get(data.measurementSheetMediaId);
        if (meta) {
          filesToLink.push({
            orderRequestId: inserted.id,
            mediaUploadId: meta.id,
            filePurpose: 'measurement_sheet',
            originalFilename: meta.originalFilename || 'measurement-sheet',
            mimeType: meta.mimeType,
            byteSize: meta.byteSize,
            sortOrder: 0,
          });
        }
      }

      data.designReferenceMediaIds.forEach((mediaId, index) => {
        const meta = mediaMetaById.get(mediaId);
        if (meta) {
          filesToLink.push({
            orderRequestId: inserted.id,
            mediaUploadId: meta.id,
            filePurpose: 'design_reference',
            originalFilename: meta.originalFilename || `design-reference-${index + 1}`,
            mimeType: meta.mimeType,
            byteSize: meta.byteSize,
            sortOrder: index + 1,
          });
        }
      });

      if (filesToLink.length > 0) {
        await tx.insert(orderRequestFiles).values(filesToLink);
      }

      return inserted;
    });

    await logActivity(
      'customer',
      'order_request_submitted',
      'order_request',
      String(created.id),
      `New custom order request ${referenceCode} from ${data.customerName} (${chosenService.title})`,
    );

    const budgetSummary =
      data.budgetType === 'estimated_budget' && data.budgetAmount
        ? `${data.budgetCurrency.toUpperCase()} ${data.budgetAmount.toFixed(2)} (Estimate)`
        : 'Open to Discussion';

    const waMessage = [
      `Hello L Creation, I submitted a custom order request.`,
      `Reference: ${referenceCode}`,
      `Name: ${data.customerName}`,
      `Service: ${chosenService.title}`,
      `Category: ${data.garmentCategory} (${data.targetGender}) · Qty: ${data.quantity}`,
      `Budget: ${budgetSummary}`,
      `Location: ${data.cityLocation}`,
    ].join('\n');

    const whatsappUrl = buildWhatsAppOrderUrl(settings, waMessage);

    res.status(201).json({
      orderRequest: {
        referenceCode: created.referenceCode,
        serviceTitle: created.serviceTitleSnapshot,
        garmentCategory: created.garmentCategory,
        quantity: created.quantity,
        status: created.status,
      },
      whatsappUrl,
    });
  } catch (error) {
    console.error('Order request creation error:', error);
    res.status(500).json({ error: 'Unable to submit your order request right now.' });
  }
});

// Public Client Quotation Access (by cryptographic token, enforcing non-draft & non-revoked)
app.get('/api/public/quotes/:token', async (req: Request, res: Response) => {
  try {
    const rawToken = String(req.params['token'] || '').trim();
    if (!/^[a-f0-9]{32,128}$/i.test(rawToken)) {
      res.status(404).json({ error: 'Quotation not found.' });
      return;
    }

    const tokenHash = hashToken(rawToken);
    const settings = await getCurrentSettings();
    const quoteRows = await db
      .select()
      .from(quotations)
      .where(
        and(
          eq(quotations.accessTokenHash, tokenHash),
          ne(quotations.status, 'draft'),
          eq(quotations.isRevoked, false),
        ),
      )
      .limit(1);

    let quote = quoteRows[0];
    if (!quote) {
      res.status(404).json({ error: 'Quotation not found, expired, or no longer active.' });
      return;
    }

    if (quote.status === 'sent' && quote.expiresAt < todayIsoDate()) {
      const [expired] = await db
        .update(quotations)
        .set({ status: 'expired', updatedAt: new Date() })
        .where(eq(quotations.id, quote.id))
        .returning();
      quote = expired;
    }

    const items = await db
      .select()
      .from(quotationItems)
      .where(eq(quotationItems.quotationId, quote.id))
      .orderBy(asc(quotationItems.sortOrder), asc(quotationItems.id));

    const waMessage = [
      `Hello L Creation, regarding Quotation ${quote.quoteNumber} (${quote.title}):`,
      `Client: ${quote.customerName}`,
      `Quoted Amount: ${quote.currency} ${quote.totalAmount}`,
      `Status: ${quote.status.toUpperCase()}`,
    ].join('\n');

    res.json({
      quotation: {
        quoteNumber: quote.quoteNumber,
        customerName: quote.customerName,
        title: quote.title,
        designDescription: quote.designDescription,
        currency: quote.currency,
        totalAmount: quote.totalAmount,
        estimatedCompletionText: quote.estimatedCompletionText,
        expiresAt: quote.expiresAt,
        status: quote.status,
        customerResponseNote: quote.customerResponseNote,
        respondedAt: quote.respondedAt,
        createdAt: quote.createdAt,
        items: items.map((i) => ({
          description: i.description,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          lineTotal: i.lineTotal,
        })),
      },
      studio: {
        brandName: settings.brandName,
        email: settings.email,
        locationLabel: settings.locationLabel,
      },
      whatsappUrl: buildWhatsAppOrderUrl(settings, waMessage),
    });
  } catch (error) {
    console.error('Public quote fetch error:', error);
    res.status(500).json({ error: 'Unable to load quotation.' });
  }
});

const quoteResponseSchema = z.object({
  decision: z.enum(['accepted', 'declined']),
  note: z.string().trim().max(1000).optional().or(z.literal('')),
});

app.post('/api/public/quotes/:token/respond', async (req: Request, res: Response) => {
  try {
    const rawToken = String(req.params['token'] || '').trim();
    if (!/^[a-f0-9]{32,128}$/i.test(rawToken)) {
      res.status(404).json({ error: 'Quotation not found.' });
      return;
    }

    const parsed = quoteResponseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid quotation response.' });
      return;
    }

    const tokenHash = hashToken(rawToken);
    const settings = await getCurrentSettings();

    const result = await db.transaction(async (tx) => {
      const found = await tx
        .select()
        .from(quotations)
        .where(
          and(
            eq(quotations.accessTokenHash, tokenHash),
            ne(quotations.status, 'draft'),
            eq(quotations.isRevoked, false),
          ),
        )
        .limit(1);

      const quote = found[0];
      if (!quote) {
        return { errorStatus: 404 as const, errorMessage: 'Quotation not found or revoked.' };
      }
      if (quote.status !== 'sent') {
        return {
          errorStatus: 409 as const,
          errorMessage: `This quotation is already ${quote.status} and cannot be modified.`,
        };
      }
      if (quote.expiresAt < todayIsoDate()) {
        await tx
          .update(quotations)
          .set({ status: 'expired', updatedAt: new Date() })
          .where(eq(quotations.id, quote.id));
        return { errorStatus: 409 as const, errorMessage: 'This quotation has expired.' };
      }

      const [updated] = await tx
        .update(quotations)
        .set({
          status: parsed.data.decision,
          customerResponseNote: parsed.data.note || null,
          respondedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(quotations.id, quote.id))
        .returning();

      if (quote.orderRequestId) {
        await tx
          .update(orderRequests)
          .set({
            status: parsed.data.decision === 'accepted' ? 'accepted' : 'declined',
            updatedAt: new Date(),
          })
          .where(eq(orderRequests.id, quote.orderRequestId));
      }

      return { quote: updated };
    });

    if ('errorStatus' in result && result.errorStatus !== undefined) {
      res.status(result.errorStatus).json({ error: result.errorMessage });
      return;
    }

    const q = result.quote;
    await logActivity(
      'customer',
      `quotation_${parsed.data.decision}`,
      'quotation',
      String(q.id),
      `Quotation ${q.quoteNumber} was ${parsed.data.decision} by ${q.customerName}`,
    );

    const waMessage = [
      `Hello L Creation, I have ${parsed.data.decision.toUpperCase()} Quotation ${q.quoteNumber} (${q.title}).`,
      `Name: ${q.customerName}`,
      `Total: ${q.currency} ${q.totalAmount}`,
      parsed.data.note ? `Note: ${parsed.data.note}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    res.json({
      status: q.status,
      respondedAt: q.respondedAt,
      whatsappUrl: buildWhatsAppOrderUrl(settings, waMessage),
    });
  } catch (error) {
    console.error('Public quote response error:', error);
    res.status(500).json({ error: 'Unable to record your quotation response.' });
  }
});

// ============================================================================
// PROTECTED ADMIN ROUTES
// ============================================================================

app.use('/api/admin', requireAdmin);

app.get('/api/admin/me', (req: AuthRequest, res: Response) => {
  res.json({ admin: req.adminUser });
});

app.get('/api/admin/media/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = String(req.params['id'] || '');
    if (!/^[a-f0-9-]{36}$/i.test(id)) {
      res.status(404).end();
      return;
    }
    const rows = await db.select().from(mediaUploads).where(eq(mediaUploads.id, id)).limit(1);
    const media = rows[0];
    if (!media) {
      res.status(404).end();
      return;
    }

    const buffer = Buffer.from(media.dataBase64, 'base64');
    const forceDownload = req.query['download'] === '1';
    const safeName = sanitizeFilename(media.originalFilename || `l-creation-${id}`);

    res.setHeader('Content-Type', media.mimeType);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // Force attachment download on PDFs or explicit ?download=1 so active scripts in PDFs cannot execute inline
    if (forceDownload || media.mimeType === 'application/pdf') {
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    } else {
      res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    }
    res.send(buffer);
  } catch (error) {
    console.error('Admin media fetch error:', error);
    res.status(500).end();
  }
});

app.get('/api/admin/overview', async (_req: AuthRequest, res: Response) => {
  try {
    const [
      totalRequests,
      pendingRequests,
      underReviewRequests,
      quotationsAwaiting,
      confirmedOrders,
      ordersInProduction,
      completedOrders,
      recentActivity,
    ] = await Promise.all([
      db.select({ value: count() }).from(orderRequests),
      db
        .select({ value: count() })
        .from(orderRequests)
        .where(eq(orderRequests.status, 'pending_review')),
      db
        .select({ value: count() })
        .from(orderRequests)
        .where(inArray(orderRequests.status, ['under_review', 'awaiting_customer_info'])),
      db
        .select({ value: count() })
        .from(quotations)
        .where(and(eq(quotations.status, 'sent'), eq(quotations.isRevoked, false))),
      db.select({ value: count() }).from(orders).where(eq(orders.status, 'confirmed')),
      db
        .select({ value: count() })
        .from(orders)
        .where(
          inArray(orders.status, [
            'preparing_materials',
            'cutting_sewing',
            'in_production',
            'ready_for_collection_delivery',
          ]),
        ),
      db.select({ value: count() }).from(orders).where(eq(orders.status, 'completed')),
      db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(12),
    ]);

    res.json({
      stats: {
        totalOrderRequests: totalRequests[0]?.value ?? 0,
        pendingRequests: pendingRequests[0]?.value ?? 0,
        underReviewRequests: underReviewRequests[0]?.value ?? 0,
        quotationsAwaitingResponse: quotationsAwaiting[0]?.value ?? 0,
        confirmedOrders: confirmedOrders[0]?.value ?? 0,
        ordersInProduction: ordersInProduction[0]?.value ?? 0,
        completedOrders: completedOrders[0]?.value ?? 0,
      },
      recentActivity,
    });
  } catch (error) {
    console.error('Overview error:', error);
    res.status(500).json({ error: 'Unable to load dashboard overview.' });
  }
});

// --- Custom Order Requests Inbox ---
app.get('/api/admin/order-requests', async (req: AuthRequest, res: Response) => {
  try {
    const statusFilter = typeof req.query['status'] === 'string' ? req.query['status'].trim() : 'all';
    const searchQuery = typeof req.query['q'] === 'string' ? req.query['q'].trim().toLowerCase() : '';

    const [allRequests, allFiles] = await Promise.all([
      db.select().from(orderRequests).orderBy(desc(orderRequests.createdAt)),
      db.select().from(orderRequestFiles).orderBy(asc(orderRequestFiles.sortOrder)),
    ]);

    const filesByRequest = new Map<number, typeof allFiles>();
    for (const f of allFiles) {
      const list = filesByRequest.get(f.orderRequestId) ?? [];
      list.push(f);
      filesByRequest.set(f.orderRequestId, list);
    }

    let rows = allRequests.map((r) => ({
      ...r,
      files: filesByRequest.get(r.id) ?? [],
    }));

    if (statusFilter && statusFilter !== 'all') {
      rows = rows.filter((r) => r.status === statusFilter);
    }
    if (searchQuery) {
      rows = rows.filter(
        (r) =>
          r.customerName.toLowerCase().includes(searchQuery) ||
          r.customerPhone.toLowerCase().includes(searchQuery) ||
          r.whatsappNumber.toLowerCase().includes(searchQuery) ||
          r.customerEmail.toLowerCase().includes(searchQuery) ||
          r.cityLocation.toLowerCase().includes(searchQuery) ||
          r.referenceCode.toLowerCase().includes(searchQuery) ||
          r.serviceTitleSnapshot.toLowerCase().includes(searchQuery) ||
          r.garmentCategory.toLowerCase().includes(searchQuery),
      );
    }

    res.json({ orderRequests: rows });
  } catch (error) {
    console.error('Admin order requests list error:', error);
    res.status(500).json({ error: 'Unable to load order requests.' });
  }
});

const orderRequestUpdateSchema = z.object({
  status: z.enum([
    'pending_review',
    'under_review',
    'awaiting_customer_info',
    'quotation_prepared',
    'quotation_sent',
    'accepted',
    'declined',
    'converted_to_order',
  ]),
  internalNotes: z.string().max(4000).nullable().optional(),
});

app.patch('/api/admin/order-requests/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid order request ID.' });
      return;
    }

    const parsed = orderRequestUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload.' });
      return;
    }

    const [updated] = await db
      .update(orderRequests)
      .set({
        status: parsed.data.status,
        internalNotes:
          parsed.data.internalNotes !== undefined ? parsed.data.internalNotes : undefined,
        updatedAt: new Date(),
      })
      .where(eq(orderRequests.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Order request not found.' });
      return;
    }

    const files = await db
      .select()
      .from(orderRequestFiles)
      .where(eq(orderRequestFiles.orderRequestId, id))
      .orderBy(asc(orderRequestFiles.sortOrder));

    await logActivity(
      'admin',
      `order_request_${parsed.data.status}`,
      'order_request',
      String(id),
      `Order request ${updated.referenceCode} updated to ${parsed.data.status.replace(/_/g, ' ')}`,
    );

    res.json({ orderRequest: { ...updated, files } });
  } catch (error) {
    console.error('Update order request error:', error);
    res.status(500).json({ error: 'Unable to update order request.' });
  }
});

// --- Quotations Management ---
const quotationLineItemInput = z.object({
  description: z.string().trim().min(1, 'Line item description required').max(300),
  quantity: z.coerce.number().int().min(1).max(1000),
  unitPrice: z.coerce.number().min(0).max(100000000),
});

const quotationUpsertSchema = z.object({
  orderRequestId: z.coerce.number().int().positive().nullable().optional(),
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z.string().trim().min(6).max(30),
  customerEmail: z.string().trim().email().optional().or(z.literal('')).nullable(),
  title: z.string().trim().min(2).max(160),
  designDescription: z.string().trim().min(5).max(3000),
  currency: z.string().trim().min(3).max(6).default('GMD'),
  estimatedCompletionText: z.string().trim().min(2).max(120),
  expiresAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  internalNotes: z.string().max(3000).optional().nullable(),
  items: z.array(quotationLineItemInput).min(1, 'Add at least one line item'),
});

app.get('/api/admin/quotations', async (_req: AuthRequest, res: Response) => {
  try {
    const today = todayIsoDate();
    await db
      .update(quotations)
      .set({ status: 'expired', updatedAt: new Date() })
      .where(and(eq(quotations.status, 'sent'), sql`${quotations.expiresAt} < ${today}`));

    const [quoteRows, itemRows] = await Promise.all([
      db.select().from(quotations).orderBy(desc(quotations.createdAt)),
      db.select().from(quotationItems).orderBy(asc(quotationItems.sortOrder), asc(quotationItems.id)),
    ]);

    const itemsByQuote = new Map<number, typeof itemRows>();
    for (const item of itemRows) {
      const list = itemsByQuote.get(item.quotationId) ?? [];
      list.push(item);
      itemsByQuote.set(item.quotationId, list);
    }

    const result = quoteRows.map((q) => ({
      ...q,
      items: itemsByQuote.get(q.id) ?? [],
    }));

    res.json({ quotations: result });
  } catch (error) {
    console.error('Admin quotations fetch error:', error);
    res.status(500).json({ error: 'Unable to load quotations.' });
  }
});

app.post('/api/admin/quotations', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = quotationUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid quotation fields.' });
      return;
    }

    const d = parsed.data;
    const rawToken = crypto.randomBytes(24).toString('hex');
    const accessTokenHash = hashToken(rawToken);
    const quoteNumber = generateCode('QT');

    let total = 0;
    const computedItems = d.items.map((item, idx) => {
      const lineTotal = Number((item.quantity * item.unitPrice).toFixed(2));
      total += lineTotal;
      return {
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice.toFixed(2),
        lineTotal: lineTotal.toFixed(2),
        sortOrder: idx,
      };
    });

    const created = await db.transaction(async (tx) => {
      const [quote] = await tx
        .insert(quotations)
        .values({
          quoteNumber,
          accessTokenHash,
          shareToken: rawToken,
          orderRequestId: d.orderRequestId ?? null,
          customerName: d.customerName,
          customerPhone: d.customerPhone,
          customerEmail: d.customerEmail || null,
          title: d.title,
          designDescription: d.designDescription,
          currency: d.currency.toUpperCase(),
          totalAmount: total.toFixed(2),
          estimatedCompletionText: d.estimatedCompletionText,
          expiresAt: d.expiresAt,
          status: 'draft',
          isRevoked: false,
          internalNotes: d.internalNotes || null,
        })
        .returning();

      const insertedItems = await tx
        .insert(quotationItems)
        .values(computedItems.map((item) => ({ ...item, quotationId: quote.id })))
        .returning();

      if (d.orderRequestId) {
        await tx
          .update(orderRequests)
          .set({ status: 'quotation_prepared', updatedAt: new Date() })
          .where(eq(orderRequests.id, d.orderRequestId));
      }

      return { ...quote, items: insertedItems };
    });

    await logActivity(
      'admin',
      'quotation_created',
      'quotation',
      String(created.id),
      `Draft quotation ${created.quoteNumber} created for ${created.customerName}`,
    );

    res.status(201).json({ quotation: created });
  } catch (error) {
    console.error('Create quotation error:', error);
    res.status(500).json({ error: 'Unable to create quotation.' });
  }
});

app.patch('/api/admin/quotations/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid quotation ID.' });
      return;
    }

    const parsed = quotationUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid quotation fields.' });
      return;
    }

    const d = parsed.data;
    let total = 0;
    const computedItems = d.items.map((item, idx) => {
      const lineTotal = Number((item.quantity * item.unitPrice).toFixed(2));
      total += lineTotal;
      return {
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice.toFixed(2),
        lineTotal: lineTotal.toFixed(2),
        sortOrder: idx,
      };
    });

    const txResult = await db.transaction(async (tx) => {
      const existingRows = await tx.select().from(quotations).where(eq(quotations.id, id)).limit(1);
      const existing = existingRows[0];
      if (!existing) {
        return { errorStatus: 404 as const, errorMessage: 'Quotation not found.' };
      }
      if (existing.status !== 'draft') {
        return {
          errorStatus: 409 as const,
          errorMessage: 'Only draft quotations can be edited.',
        };
      }

      const [updated] = await tx
        .update(quotations)
        .set({
          orderRequestId: d.orderRequestId ?? null,
          customerName: d.customerName,
          customerPhone: d.customerPhone,
          customerEmail: d.customerEmail || null,
          title: d.title,
          designDescription: d.designDescription,
          currency: d.currency.toUpperCase(),
          totalAmount: total.toFixed(2),
          estimatedCompletionText: d.estimatedCompletionText,
          expiresAt: d.expiresAt,
          internalNotes: d.internalNotes || null,
          updatedAt: new Date(),
        })
        .where(eq(quotations.id, id))
        .returning();

      await tx.delete(quotationItems).where(eq(quotationItems.quotationId, id));
      const items = await tx
        .insert(quotationItems)
        .values(computedItems.map((item) => ({ ...item, quotationId: id })))
        .returning();

      return { quotation: { ...updated, items } };
    });

    if ('errorStatus' in txResult && txResult.errorStatus !== undefined) {
      res.status(txResult.errorStatus).json({ error: txResult.errorMessage });
      return;
    }

    res.json({ quotation: txResult.quotation });
  } catch (error) {
    console.error('Update quotation error:', error);
    res.status(500).json({ error: 'Unable to update quotation.' });
  }
});

app.post('/api/admin/quotations/:id/send', async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid quotation ID.' });
      return;
    }

    const existingRows = await db.select().from(quotations).where(eq(quotations.id, id)).limit(1);
    const existing = existingRows[0];
    if (!existing) {
      res.status(404).json({ error: 'Quotation not found.' });
      return;
    }
    if (existing.status !== 'draft') {
      res.status(409).json({ error: 'Quotation has already been sent or finalized.' });
      return;
    }
    if (existing.expiresAt < todayIsoDate()) {
      res.status(400).json({ error: 'Expiry date must be today or in the future before sending.' });
      return;
    }

    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(quotations)
        .set({ status: 'sent', isRevoked: false, updatedAt: new Date() })
        .where(eq(quotations.id, id))
        .returning();

      if (row.orderRequestId) {
        await tx
          .update(orderRequests)
          .set({ status: 'quotation_sent', updatedAt: new Date() })
          .where(eq(orderRequests.id, row.orderRequestId));
      }
      return row;
    });

    await logActivity(
      'admin',
      'quotation_sent',
      'quotation',
      String(id),
      `Quotation ${updated.quoteNumber} marked as sent to ${updated.customerName}`,
    );

    res.json({ quotation: updated });
  } catch (error) {
    console.error('Send quotation error:', error);
    res.status(500).json({ error: 'Unable to mark quotation as sent.' });
  }
});

app.post('/api/admin/quotations/:id/revoke', async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid quotation ID.' });
      return;
    }

    const [updated] = await db
      .update(quotations)
      .set({ isRevoked: true, updatedAt: new Date() })
      .where(eq(quotations.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Quotation not found.' });
      return;
    }

    await logActivity(
      'admin',
      'quotation_revoked',
      'quotation',
      String(id),
      `Revoked customer link for quotation ${updated.quoteNumber}`,
    );

    res.json({ quotation: updated });
  } catch (error) {
    console.error('Revoke quotation error:', error);
    res.status(500).json({ error: 'Unable to revoke quotation link.' });
  }
});

app.post('/api/admin/quotations/:id/convert-to-order', async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid quotation ID.' });
      return;
    }

    const txResult = await db.transaction(async (tx) => {
      const existingQuoteRows = await tx
        .select()
        .from(quotations)
        .where(eq(quotations.id, id))
        .limit(1);
      const quote = existingQuoteRows[0];
      if (!quote) {
        return { errorStatus: 404 as const, errorMessage: 'Quotation not found.' };
      }
      if (quote.status !== 'accepted') {
        return {
          errorStatus: 409 as const,
          errorMessage: 'Only accepted quotations can be converted into an order.',
        };
      }

      const existingOrder = await tx
        .select()
        .from(orders)
        .where(eq(orders.quotationId, quote.id))
        .limit(1);
      if (existingOrder.length > 0) {
        return {
          errorStatus: 409 as const,
          errorMessage: `Order ${existingOrder[0].orderNumber} already exists for this quotation.`,
        };
      }

      let deliverySummary: string | null = null;
      if (quote.orderRequestId) {
        const reqRows = await tx
          .select()
          .from(orderRequests)
          .where(eq(orderRequests.id, quote.orderRequestId))
          .limit(1);
        if (reqRows[0]) {
          deliverySummary = `${reqRows[0].deliveryAddress}, ${reqRows[0].cityLocation}`;
        }
      }

      const [order] = await tx
        .insert(orders)
        .values({
          orderNumber: generateCode('ORD'),
          quotationId: quote.id,
          orderRequestId: quote.orderRequestId,
          customerName: quote.customerName,
          customerPhone: quote.customerPhone,
          customerEmail: quote.customerEmail,
          title: quote.title,
          totalAmount: quote.totalAmount,
          currency: quote.currency,
          status: 'confirmed',
          deliveryInfo: deliverySummary,
          internalNotes: quote.internalNotes,
        })
        .returning();

      if (quote.orderRequestId) {
        await tx
          .update(orderRequests)
          .set({ status: 'converted_to_order', updatedAt: new Date() })
          .where(eq(orderRequests.id, quote.orderRequestId));
      }

      return { order };
    });

    if ('errorStatus' in txResult && txResult.errorStatus !== undefined) {
      res.status(txResult.errorStatus).json({ error: txResult.errorMessage });
      return;
    }

    await logActivity(
      'admin',
      'order_created',
      'order',
      String(txResult.order.id),
      `Order ${txResult.order.orderNumber} created from quotation for ${txResult.order.customerName}`,
    );

    res.status(201).json({ order: txResult.order });
  } catch (error) {
    console.error('Convert to order error:', error);
    res.status(500).json({ error: 'Unable to convert quotation to order.' });
  }
});

// --- Orders Management ---
app.get('/api/admin/orders', async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
    res.json({ orders: rows });
  } catch (error) {
    console.error('Orders fetch error:', error);
    res.status(500).json({ error: 'Unable to load orders.' });
  }
});

const orderUpdateSchema = z.object({
  status: z.enum([
    'confirmed',
    'preparing_materials',
    'cutting_sewing',
    'in_production',
    'ready_for_collection_delivery',
    'completed',
    'cancelled',
  ]),
  estimatedCompletionDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional()
    .or(z.literal('')),
  deliveryInfo: z.string().max(1000).nullable().optional(),
  internalNotes: z.string().max(4000).nullable().optional(),
});

app.patch('/api/admin/orders/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid order ID.' });
      return;
    }

    const parsed = orderUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order update payload.' });
      return;
    }

    const [updated] = await db
      .update(orders)
      .set({
        status: parsed.data.status,
        estimatedCompletionDate:
          parsed.data.estimatedCompletionDate === ''
            ? null
            : parsed.data.estimatedCompletionDate ?? undefined,
        deliveryInfo: parsed.data.deliveryInfo ?? undefined,
        internalNotes: parsed.data.internalNotes ?? undefined,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    await logActivity(
      'admin',
      'order_updated',
      'order',
      String(id),
      `Order ${updated.orderNumber} status updated to ${updated.status.replace(/_/g, ' ')}`,
    );

    res.json({ order: updated });
  } catch (error) {
    console.error('Update order error:', error);
    res.status(500).json({ error: 'Unable to update order.' });
  }
});

// --- Gallery Management ---
const adminUploadSchema = z.object({
  dataUrl: z.string().min(20),
  filename: z.string().trim().max(180).optional(),
});

app.post('/api/admin/uploads', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = adminUploadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid upload payload.' });
      return;
    }

    const { mimeType, base64, byteSize } = parseMediaDataUrl(
      parsed.data.dataUrl,
      6 * 1024 * 1024,
      false,
    );
    const id = crypto.randomUUID();
    await db.insert(mediaUploads).values({
      id,
      mimeType,
      byteSize,
      originalFilename: sanitizeFilename(parsed.data.filename),
      dataBase64: base64,
      context: 'gallery',
    });

    res.status(201).json({ imageUrl: `/api/media/${id}` });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Upload failed.';
    res.status(400).json({ error: message });
  }
});

app.get('/api/admin/gallery', async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(galleryImages)
      .orderBy(asc(galleryImages.displayOrder), desc(galleryImages.id));
    res.json({ gallery: rows });
  } catch (error) {
    console.error('Admin gallery fetch error:', error);
    res.status(500).json({ error: 'Unable to load gallery images.' });
  }
});

const safeImageUrlSchema = z
  .string()
  .trim()
  .min(5)
  .max(500)
  .refine(
    (val) =>
      val.startsWith('/assets/') ||
      val.startsWith('/api/media/') ||
      val.startsWith('https://'),
    { message: 'Image URL must be a safe studio path or HTTPS URL.' },
  );

const galleryCreateSchema = z.object({
  title: z.string().trim().min(2).max(160),
  altText: z.string().trim().min(4).max(300),
  description: z.string().trim().max(500).optional().default(''),
  category: z.string().trim().min(2).max(80),
  imageUrl: safeImageUrlSchema,
  aspectRatio: z.enum(['portrait', 'landscape', 'square']).default('portrait'),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
});

app.post('/api/admin/gallery', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = galleryCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid gallery item.' });
      return;
    }

    const [created] = await db
      .insert(galleryImages)
      .values({
        ...parsed.data,
        displayOrder: 0,
      })
      .returning();

    await logActivity(
      'admin',
      'gallery_added',
      'gallery_image',
      String(created.id),
      `Added "${created.title}" to gallery (${created.category})`,
    );

    res.status(201).json({ image: created });
  } catch (error) {
    console.error('Add gallery image error:', error);
    res.status(500).json({ error: 'Unable to add gallery image.' });
  }
});

const galleryUpdateSchema = galleryCreateSchema.partial();

app.patch('/api/admin/gallery/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid gallery image ID.' });
      return;
    }

    const parsed = galleryUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid gallery update payload.' });
      return;
    }

    const [updated] = await db
      .update(galleryImages)
      .set(parsed.data)
      .where(eq(galleryImages.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Gallery image not found.' });
      return;
    }

    res.json({ image: updated });
  } catch (error) {
    console.error('Update gallery image error:', error);
    res.status(500).json({ error: 'Unable to update gallery image.' });
  }
});

app.delete('/api/admin/gallery/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid gallery image ID.' });
      return;
    }
    const [deleted] = await db
      .delete(galleryImages)
      .where(eq(galleryImages.id, id))
      .returning();
    if (!deleted) {
      res.status(404).json({ error: 'Gallery image not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete gallery image error:', error);
    res.status(500).json({ error: 'Unable to delete gallery image.' });
  }
});

// --- Services Management ---
app.get('/api/admin/services', async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(services)
      .orderBy(asc(services.displayOrder), asc(services.id));
    res.json({ services: rows });
  } catch (error) {
    console.error('Admin services fetch error:', error);
    res.status(500).json({ error: 'Unable to load services.' });
  }
});

const serviceCreateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  shortDescription: z.string().trim().min(5).max(400),
  fullDescription: z.string().trim().min(10).max(2000),
  coverImageUrl: safeImageUrlSchema,
  displayOrder: z.coerce.number().int().min(0).default(10),
  isPublished: z.boolean().default(true),
});

app.post('/api/admin/services', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = serviceCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service data.' });
      return;
    }
    const slugBase = parsed.data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const slug = `${slugBase}-${crypto.randomBytes(2).toString('hex')}`;

    const [created] = await db
      .insert(services)
      .values({ ...parsed.data, slug })
      .returning();

    res.status(201).json({ service: created });
  } catch (error) {
    console.error('Create service error:', error);
    res.status(500).json({ error: 'Unable to create service.' });
  }
});

app.patch('/api/admin/services/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid service ID.' });
      return;
    }

    const parsed = serviceCreateSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid service update.' });
      return;
    }

    const [updated] = await db
      .update(services)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(services.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }

    res.json({ service: updated });
  } catch (error) {
    console.error('Update service error:', error);
    res.status(500).json({ error: 'Unable to update service.' });
  }
});

app.delete('/api/admin/services/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid service ID.' });
      return;
    }
    await db.delete(services).where(eq(services.id, id));
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete service error:', error);
    res.status(500).json({ error: 'Unable to delete service.' });
  }
});

// --- Business Settings & Owner-Only Access ---
app.get('/api/admin/settings', async (_req: AuthRequest, res: Response) => {
  try {
    const [settings, team] = await Promise.all([
      getCurrentSettings(),
      db
        .select({
          id: adminUsers.id,
          email: adminUsers.email,
          displayName: adminUsers.displayName,
          role: adminUsers.role,
          isActive: adminUsers.isActive,
          createdAt: adminUsers.createdAt,
        })
        .from(adminUsers)
        .where(and(eq(adminUsers.role, 'owner'), eq(adminUsers.isActive, true)))
        .orderBy(asc(adminUsers.id)),
    ]);
    res.json({ settings, team });
  } catch (error) {
    console.error('Settings fetch error:', error);
    res.status(500).json({ error: 'Unable to load settings.' });
  }
});

const safeExternalUrlSchema = z
  .string()
  .trim()
  .url()
  .refine((val) => val.startsWith('https://') || val.startsWith('http://'), {
    message: 'External link must use http:// or https://.',
  });

const settingsUpdateSchema = z.object({
  brandName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phoneCountryCode: z.string().trim().max(10),
  phoneNumber: z.string().trim().min(5).max(30),
  whatsappCountryCode: z.string().trim().max(10),
  whatsappNumber: z.string().trim().min(5).max(30),
  whatsappEnabled: z.boolean(),
  locationLabel: z.string().trim().min(2).max(200),
  locationNote: z.string().trim().min(2).max(600),
  mapsUrl: safeExternalUrlSchema,
  mapQuery: z.string().trim().min(2).max(200),
  instagramUrl: safeExternalUrlSchema,
  tiktokUrl: safeExternalUrlSchema,
  facebookUrl: safeExternalUrlSchema,
  heroHeadline: z.string().trim().min(3).max(180),
  heroSubheadline: z.string().trim().min(5).max(500),
  defaultCurrency: z.string().trim().min(3).max(6),
});

app.put('/api/admin/settings', async (req: AuthRequest, res: Response) => {
  try {
    const parsed = settingsUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings fields.' });
      return;
    }

    const current = await getCurrentSettings();
    const [updated] = await db
      .update(businessSettings)
      .set({
        ...parsed.data,
        defaultCurrency: parsed.data.defaultCurrency.toUpperCase(),
        updatedAt: new Date(),
      })
      .where(eq(businessSettings.id, current.id))
      .returning();

    await logActivity('admin', 'settings_updated', 'business_settings', String(updated.id), 'Updated studio settings');
    res.json({ settings: updated });
  } catch (error) {
    console.error('Settings update error:', error);
    res.status(500).json({ error: 'Unable to update settings.' });
  }
});

app.post('/api/admin/team', (_req: AuthRequest, res: Response) => {
  res.status(403).json({
    error: 'Studio Admin is locked to the website owner. Additional administrators cannot be added.',
  });
});

app.delete('/api/admin/team/:id', (_req: AuthRequest, res: Response) => {
  res.status(403).json({
    error: 'Owner access records cannot be modified from the dashboard.',
  });
});

// ============================================================================
// VITE DEV MIDDLEWARE / PRODUCTION STATIC HOSTING
// ============================================================================

async function startServer() {
  if (process.env['NODE_ENV'] !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`L Creation server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
