import React, { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  ImagePlus,
  MessageCircle,
  Pencil,
  Ruler,
  Trash2,
  Upload,
} from 'lucide-react';
import { useStorefront } from '../context/StorefrontContext.tsx';
import type { BudgetType, MeasurementMethod, MeasurementUnit, TargetGender } from '../types/domain.ts';

const GARMENT_CATEGORIES = [
  'Two-Piece / Kaftan / Agbada',
  'European-Style Suit / Blazer',
  'Dress / Evening Gown',
  'Shirt / Top',
  'Trousers / Bottom',
  'Jacket / Outerwear',
  'Alteration / Garment Rework',
  'Other Custom Garment',
];

const MEASUREMENT_FIELDS: {
  key: string;
  label: string;
  groups: ('top' | 'bottom' | 'dress' | 'full')[];
}[] = [
  { key: 'shoulder', label: 'Shoulder', groups: ['top', 'dress', 'full'] },
  { key: 'chestBust', label: 'Chest / Bust', groups: ['top', 'dress', 'full'] },
  { key: 'waist', label: 'Waist', groups: ['top', 'bottom', 'dress', 'full'] },
  { key: 'hips', label: 'Hips', groups: ['bottom', 'dress', 'full'] },
  { key: 'sleeveLength', label: 'Sleeve Length', groups: ['top', 'dress', 'full'] },
  { key: 'shirtTopLength', label: 'Shirt / Top / Gown Length', groups: ['top', 'dress', 'full'] },
  { key: 'trouserLength', label: 'Trouser / Skirt Length', groups: ['bottom', 'full'] },
  { key: 'neck', label: 'Neck', groups: ['top', 'full'] },
  { key: 'inseam', label: 'Inseam', groups: ['bottom', 'full'] },
];

const orderRequestFormSchema = z
  .object({
    website: z.string().max(0).optional(),
    // Step 1
    customerName: z.string().trim().min(2, 'Please enter your full name'),
    customerEmail: z.string().trim().email('Please enter a valid email address'),
    customerPhone: z
      .string()
      .trim()
      .min(6, 'Please enter a valid phone number')
      .refine((v) => v.replace(/\D/g, '').length >= 6, 'Phone number must include at least 6 digits'),
    sameAsPhone: z.boolean().default(true),
    whatsappNumber: z
      .string()
      .trim()
      .min(6, 'Please enter a valid WhatsApp number')
      .refine((v) => v.replace(/\D/g, '').length >= 6, 'WhatsApp number must include at least 6 digits'),
    deliveryAddress: z.string().trim().min(3, 'Please enter your delivery address'),
    cityLocation: z.string().trim().min(2, 'Please enter your city or location'),
    // Step 2
    serviceId: z.coerce.number().int().positive('Please select a garment or service type'),
    targetGender: z.enum(['male', 'female', 'unisex', 'other']),
    garmentCategory: z.string().trim().min(2, 'Please choose or enter a garment category'),
    fabricPreference: z.string().max(500).optional().default(''),
    preferredColor: z.string().max(120).optional().default(''),
    quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(500),
    occasionUse: z.string().max(240).optional().default(''),
    designDescription: z
      .string()
      .trim()
      .min(10, 'Please share a brief description of your desired design (min 10 characters)'),
    additionalInstructions: z.string().max(2000).optional().default(''),
    // Step 3
    budgetType: z.enum(['open_to_discussion', 'estimated_budget']),
    budgetAmount: z.string().optional().default(''),
    budgetCurrency: z.string().trim().min(3).max(6).default('GMD'),
    // Step 4
    measurementMethod: z.enum(['sheet_upload', 'manual', 'assistance_needed']),
    measurementUnit: z.enum(['cm', 'inches']),
    needsMeasurementAssistance: z.boolean().default(false),
    additionalMeasurements: z.string().max(1000).optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.budgetType === 'estimated_budget') {
      const parsed = Number(data.budgetAmount);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['budgetAmount'],
          message: 'Please enter a valid positive budget estimate.',
        });
      }
    }
  });

type OrderRequestFormValues = z.infer<typeof orderRequestFormSchema>;

interface UploadedFileItem {
  localId: string;
  mediaId?: string;
  filename: string;
  mimeType: string;
  byteSize: number;
  previewUrl: string | null;
  progress: number;
  status: 'uploading' | 'ready' | 'error';
  error?: string;
}

interface ConfirmationPayload {
  referenceCode: string;
  serviceTitle: string;
  garmentCategory: string;
  quantity: number;
  status: string;
  whatsappUrl: string | null;
}

const STEPS = [
  { num: 1, label: 'Customer Info' },
  { num: 2, label: 'Design Specs' },
  { num: 3, label: 'Estimated Budget' },
  { num: 4, label: 'Measurements' },
  { num: 5, label: 'References' },
  { num: 6, label: 'Review & Submit' },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function uploadFileWithProgress(
  file: File,
  purpose: 'measurement_sheet' | 'design_reference',
  onProgress: (pct: number) => void,
): Promise<{ mediaId: string; mimeType: string; byteSize: number; originalFilename: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/public/uploads');
      xhr.setRequestHeader('Content-Type', 'application/json');

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          onProgress(Math.min(95, Math.round((ev.loaded / ev.total) * 100)));
        }
      };

      xhr.onload = () => {
        try {
          const json = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300) {
            onProgress(100);
            resolve(json);
          } else {
            reject(new Error(json.error || 'Upload failed.'));
          }
        } catch {
          reject(new Error('Unexpected server response during upload.'));
        }
      };

      xhr.onerror = () => reject(new Error('Network error while uploading file.'));
      xhr.send(JSON.stringify({ dataUrl, filename: file.name, purpose }));
    };
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.readAsDataURL(file);
  });
}

export function OrderRequestPage() {
  const { services, settings, searchParams, navigate } = useStorefront();
  const [step, setStep] = useState(1);
  const [showAllMeasurements, setShowAllMeasurements] = useState(false);
  const [measurementValues, setMeasurementValues] = useState<Record<string, string>>({});
  const [measurementSheet, setMeasurementSheet] = useState<UploadedFileItem | null>(null);
  const [measurementError, setMeasurementError] = useState<string | null>(null);
  const [designRefs, setDesignRefs] = useState<UploadedFileItem[]>([]);
  const [designRefError, setDesignRefError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmationPayload | null>(null);

  const preselectedSlug = searchParams.get('service') || '';
  const preselectedReference = searchParams.get('reference') || '';

  const matchedService = useMemo(() => {
    if (!services.length) return undefined;
    if (preselectedSlug) {
      return services.find((s) => s.slug === preselectedSlug) ?? services[0];
    }
    return services[0];
  }, [services, preselectedSlug]);

  const defaultCurrency = settings?.defaultCurrency || 'GMD';

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<OrderRequestFormValues>({
    resolver: zodResolver(orderRequestFormSchema) as any,
    defaultValues: {
      website: '',
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      sameAsPhone: true,
      whatsappNumber: '',
      deliveryAddress: '',
      cityLocation: '',
      serviceId: matchedService?.id ?? 0,
      targetGender: 'unisex',
      garmentCategory: GARMENT_CATEGORIES[0],
      fabricPreference: '',
      preferredColor: '',
      quantity: 1,
      occasionUse: '',
      designDescription: preselectedReference
        ? `Inspired by L Creation lookbook piece: ${preselectedReference}. `
        : '',
      additionalInstructions: '',
      budgetType: 'open_to_discussion',
      budgetAmount: '',
      budgetCurrency: defaultCurrency,
      measurementMethod: 'manual',
      measurementUnit: 'cm',
      needsMeasurementAssistance: false,
      additionalMeasurements: '',
    },
  });

  useEffect(() => {
    if (matchedService && (!watch('serviceId') || Number(watch('serviceId')) === 0)) {
      setValue('serviceId', matchedService.id);
    }
  }, [matchedService, setValue, watch]);

  const phoneWatch = watch('customerPhone');
  const sameAsPhoneWatch = watch('sameAsPhone');
  useEffect(() => {
    if (sameAsPhoneWatch) {
      setValue('whatsappNumber', phoneWatch || '');
    }
  }, [phoneWatch, sameAsPhoneWatch, setValue]);

  const values = watch();
  const selectedService = useMemo(
    () => services.find((s) => s.id === Number(values.serviceId)),
    [services, values.serviceId],
  );

  // Determine relevant garment group so measurements adapt automatically
  const activeMeasurementGroup = useMemo<'top' | 'bottom' | 'dress' | 'full'>(() => {
    const cat = (values.garmentCategory || '').toLowerCase();
    if (cat.includes('trouser') || cat.includes('bottom') || cat.includes('skirt')) return 'bottom';
    if (cat.includes('dress') || cat.includes('gown')) return 'dress';
    if (cat.includes('shirt') || cat.includes('top') || cat.includes('jacket') || cat.includes('outerwear')) {
      return 'top';
    }
    return 'full';
  }, [values.garmentCategory]);

  const visibleMeasurementFields = useMemo(() => {
    if (showAllMeasurements || activeMeasurementGroup === 'full') {
      return MEASUREMENT_FIELDS;
    }
    return MEASUREMENT_FIELDS.filter((f) => f.groups.includes(activeMeasurementGroup));
  }, [showAllMeasurements, activeMeasurementGroup]);

  const handleMeasurementSheetUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMeasurementError(null);

    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
      setMeasurementError('Measurement sheet must be a PDF, JPG/JPEG, or PNG file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMeasurementError('Measurement sheet must be 5 MB or smaller.');
      return;
    }

    const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
    const localId = crypto.randomUUID();
    setMeasurementSheet({
      localId,
      filename: file.name,
      mimeType: file.type,
      byteSize: file.size,
      previewUrl,
      progress: 10,
      status: 'uploading',
    });

    try {
      const uploaded = await uploadFileWithProgress(file, 'measurement_sheet', (pct) => {
        setMeasurementSheet((prev) =>
          prev && prev.localId === localId ? { ...prev, progress: pct } : prev,
        );
      });
      setMeasurementSheet((prev) =>
        prev && prev.localId === localId
          ? { ...prev, mediaId: uploaded.mediaId, progress: 100, status: 'ready' }
          : prev,
      );
    } catch (err) {
      setMeasurementSheet(null);
      setMeasurementError(
        err instanceof Error ? err.message : 'Unable to upload measurement sheet.',
      );
    }
  };

  const handleDesignReferencesSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setDesignRefError(null);

    if (designRefs.length + files.length > 10) {
      setDesignRefError('You can attach up to 10 design reference files per request.');
      return;
    }

    for (const file of files) {
      if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.type)) {
        setDesignRefError(`"${file.name}" skipped: only JPG/JPEG, PNG, WebP, or PDF files are allowed.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        setDesignRefError(`"${file.name}" skipped: maximum file size is 5 MB.`);
        continue;
      }

      const localId = crypto.randomUUID();
      const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;

      setDesignRefs((prev) => [
        ...prev,
        {
          localId,
          filename: file.name,
          mimeType: file.type,
          byteSize: file.size,
          previewUrl,
          progress: 5,
          status: 'uploading',
        },
      ]);

      uploadFileWithProgress(file, 'design_reference', (pct) => {
        setDesignRefs((prev) =>
          prev.map((item) => (item.localId === localId ? { ...item, progress: pct } : item)),
        );
      })
        .then((uploaded) => {
          setDesignRefs((prev) =>
            prev.map((item) =>
              item.localId === localId
                ? { ...item, mediaId: uploaded.mediaId, progress: 100, status: 'ready' }
                : item,
            ),
          );
        })
        .catch((err) => {
          setDesignRefs((prev) =>
            prev.map((item) =>
              item.localId === localId
                ? {
                    ...item,
                    status: 'error',
                    error: err instanceof Error ? err.message : 'Upload failed.',
                  }
                : item,
            ),
          );
        });
    }
  };

  const removeDesignRef = (localId: string) => {
    setDesignRefs((prev) => {
      const target = prev.find((i) => i.localId === localId);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.localId !== localId);
    });
  };

  const goToNextStep = async () => {
    setMeasurementError(null);
    setSubmitError(null);

    if (step === 1) {
      const valid = await trigger([
        'customerName',
        'customerEmail',
        'customerPhone',
        'whatsappNumber',
        'deliveryAddress',
        'cityLocation',
      ]);
      if (!valid) return;
    } else if (step === 2) {
      const valid = await trigger([
        'serviceId',
        'targetGender',
        'garmentCategory',
        'quantity',
        'designDescription',
      ]);
      if (!valid) return;
    } else if (step === 3) {
      const valid = await trigger(['budgetType', 'budgetAmount', 'budgetCurrency']);
      if (!valid) return;
    } else if (step === 4) {
      if (
        values.measurementMethod === 'sheet_upload' &&
        !values.needsMeasurementAssistance &&
        !measurementSheet?.mediaId
      ) {
        setMeasurementError(
          'Please upload your measurement sheet, switch to manual entry, or check "I need assistance with measurements".',
        );
        return;
      }
      if (measurementSheet?.status === 'uploading') {
        setMeasurementError('Please wait for your measurement sheet upload to finish.');
        return;
      }
    } else if (step === 5) {
      if (designRefs.some((f) => f.status === 'uploading')) {
        setDesignRefError('Please wait for your design reference uploads to finish.');
        return;
      }
    }

    setStep((s) => Math.min(6, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onSubmit = async (formValues: OrderRequestFormValues) => {
    setSubmitError(null);

    if (measurementSheet?.status === 'uploading' || designRefs.some((d) => d.status === 'uploading')) {
      setSubmitError('Please wait for all file uploads to complete before submitting.');
      return;
    }

    try {
      const measurementData: Record<string, string> = {};
      for (const [key, val] of Object.entries(measurementValues)) {
        if (val && val.trim()) {
          measurementData[key] = val.trim();
        }
      }
      if (formValues.additionalMeasurements?.trim()) {
        measurementData['additionalMeasurements'] = formValues.additionalMeasurements.trim();
      }

      const payload = {
        website: formValues.website || '',
        customerName: formValues.customerName,
        customerEmail: formValues.customerEmail,
        customerPhone: formValues.customerPhone,
        whatsappNumber: formValues.sameAsPhone
          ? formValues.customerPhone
          : formValues.whatsappNumber,
        deliveryAddress: formValues.deliveryAddress,
        cityLocation: formValues.cityLocation,
        serviceId: formValues.serviceId,
        targetGender: formValues.targetGender as TargetGender,
        garmentCategory: formValues.garmentCategory,
        fabricPreference: formValues.fabricPreference || '',
        preferredColor: formValues.preferredColor || '',
        quantity: formValues.quantity,
        occasionUse: formValues.occasionUse || '',
        designDescription: formValues.designDescription,
        additionalInstructions: formValues.additionalInstructions || '',
        budgetType: formValues.budgetType as BudgetType,
        budgetAmount:
          formValues.budgetType === 'estimated_budget' && formValues.budgetAmount
            ? Number(formValues.budgetAmount)
            : null,
        budgetCurrency: formValues.budgetCurrency,
        measurementMethod: (formValues.needsMeasurementAssistance
          ? 'assistance_needed'
          : formValues.measurementMethod) as MeasurementMethod,
        measurementUnit: formValues.measurementUnit as MeasurementUnit,
        measurementData,
        measurementSheetMediaId: measurementSheet?.mediaId ?? null,
        needsMeasurementAssistance: formValues.needsMeasurementAssistance,
        designReferenceMediaIds: designRefs
          .filter((r) => r.status === 'ready' && r.mediaId)
          .map((r) => r.mediaId as string),
      };

      const res = await fetch('/api/public/order-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Unable to submit your custom order request.');
      }

      setConfirmation({
        ...json.orderRequest,
        whatsappUrl: json.whatsappUrl ?? null,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit order request.');
    }
  };

  if (confirmation) {
    return (
      <section className="py-16 lg:py-24">
        <div className="max-w-3xl mx-auto px-4 sm:px-8">
          <div className="bg-white border border-[#171717]/15 p-8 sm:p-12 space-y-8">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#3A7728] font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Custom Order Request Received</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
                Thank You. Your Request Is Pending Studio Review.
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-[#171717]/75">
                L Creation has received your custom design specifications, measurements, and
                references. Submitting a request does not immediately confirm an order—Lamin Marega
                will review your request, contact you if any clarification is needed, and prepare a
                personalized quotation for your approval.
              </p>
            </div>

            <div className="border-t border-b border-[#171717]/10 py-6 grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-[#171717]/55">
                  Request Reference
                </p>
                <p className="mt-1 font-semibold text-[#171717] tabular-nums">
                  {confirmation.referenceCode}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-[#171717]/55">Status</p>
                <p className="mt-1 font-semibold text-[#B69A68] uppercase tracking-[0.08em]">
                  Pending Review
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-[#171717]/55">
                  Service &amp; Garment
                </p>
                <p className="mt-1 text-[#171717]">
                  {confirmation.serviceTitle} · {confirmation.garmentCategory}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-[#171717]/55">Quantity</p>
                <p className="mt-1 text-[#171717] tabular-nums">{confirmation.quantity}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {confirmation.whatsappUrl && (
                <a
                  href={confirmation.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send Summary via WhatsApp</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => navigate('/collections')}
                className="px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] border border-[#171717]/25 hover:border-[#171717]"
              >
                Explore Our Creations
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/70 hover:text-[#171717]"
              >
                Return Home
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="pb-24">
      {/* Header Banner */}
      <section className="border-b border-[#171717]/10 py-12 lg:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 space-y-4">
          <p className="text-xs uppercase tracking-[0.2em] text-[#B69A68] font-semibold">
            Bespoke Tailoring &amp; Custom Commissions
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#171717]">
            Request a Custom Design
          </h1>
          <p className="text-sm sm:text-base text-[#171717]/75 max-w-2xl">
            No customer account required. Share your garment specifications, measurements, and
            design inspiration in six guided steps—our studio will review your request and prepare a
            personalized quotation.
          </p>

          {/* 6-Step Progress Stepper */}
          <nav aria-label="Order request steps" className="pt-4">
            <ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {STEPS.map((s) => {
                const isCurrent = step === s.num;
                const isDone = step > s.num;
                return (
                  <li key={s.num}>
                    <button
                      type="button"
                      disabled={s.num > step}
                      onClick={() => s.num < step && setStep(s.num)}
                      className={`w-full text-left px-3 py-2.5 border transition-colors ${
                        isCurrent
                          ? 'bg-[#171717] text-[#F5F1E9] border-[#171717]'
                          : isDone
                            ? 'bg-white text-[#171717] border-[#B69A68] hover:bg-[#B69A68]/10 cursor-pointer'
                            : 'bg-[#F5F1E9]/60 text-[#171717]/45 border-[#171717]/12 cursor-not-allowed'
                      }`}
                    >
                      <span className="flex items-center justify-between text-[11px] uppercase tracking-[0.12em] tabular-nums">
                        <span>0{s.num}</span>
                        {isDone && <Check className="w-3.5 h-3.5 text-[#B69A68]" />}
                      </span>
                      <span className="block text-xs font-medium mt-0.5 truncate">{s.label}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      </section>

      {/* Form Body */}
      <section className="py-10 lg:py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-8">
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="bg-white border border-[#171717]/12 p-6 sm:p-10 space-y-8"
          >
            {/* Hidden spam honeypot */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
              {...register('website')}
            />

            {submitError && (
              <div
                role="alert"
                className="border border-[#CE1126]/30 bg-[#CE1126]/5 px-4 py-3 text-sm text-[#CE1126]"
              >
                {submitError}
              </div>
            )}

            {/* STEP 1: CUSTOMER INFORMATION */}
            {step === 1 && (
              <div className="space-y-6">
                <div className="border-b border-[#171717]/10 pb-3">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#B69A68] font-semibold">
                    Step 01 of 06
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#171717] mt-1">
                    Customer Information
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="customerName"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75"
                    >
                      Full Name *
                    </label>
                    <input
                      id="customerName"
                      type="text"
                      placeholder="e.g. Mariama Jallow"
                      {...register('customerName')}
                      className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#171717]/20 text-sm focus:outline-none focus:border-[#171717]"
                    />
                    {errors.customerName && (
                      <p className="text-xs text-[#CE1126]">{errors.customerName.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="customerEmail"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75"
                    >
                      Email Address *
                    </label>
                    <input
                      id="customerEmail"
                      type="email"
                      placeholder="name@example.com"
                      {...register('customerEmail')}
                      className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#171717]/20 text-sm focus:outline-none focus:border-[#171717]"
                    />
                    {errors.customerEmail && (
                      <p className="text-xs text-[#CE1126]">{errors.customerEmail.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="customerPhone"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75"
                    >
                      Phone Number *
                    </label>
                    <input
                      id="customerPhone"
                      type="tel"
                      placeholder="Your phone number"
                      {...register('customerPhone')}
                      className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#171717]/20 text-sm tabular-nums focus:outline-none focus:border-[#171717]"
                    />
                    {errors.customerPhone && (
                      <p className="text-xs text-[#CE1126]">{errors.customerPhone.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="whatsappNumber"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75"
                    >
                      WhatsApp Number *
                    </label>
                    <input
                      id="whatsappNumber"
                      type="tel"
                      disabled={sameAsPhoneWatch}
                      placeholder="WhatsApp contact number"
                      {...register('whatsappNumber')}
                      className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#171717]/20 text-sm tabular-nums focus:outline-none focus:border-[#171717] disabled:opacity-60"
                    />
                    <label className="inline-flex items-center gap-2 text-xs text-[#171717]/75 pt-1 cursor-pointer">
                      <input type="checkbox" {...register('sameAsPhone')} />
                      <span>WhatsApp number is the same as phone number</span>
                    </label>
                    {errors.whatsappNumber && (
                      <p className="text-xs text-[#CE1126]">{errors.whatsappNumber.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="deliveryAddress"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75"
                    >
                      Delivery Address *
                    </label>
                    <input
                      id="deliveryAddress"
                      type="text"
                      placeholder="Street, compound, or landmark"
                      {...register('deliveryAddress')}
                      className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#171717]/20 text-sm focus:outline-none focus:border-[#171717]"
                    />
                    {errors.deliveryAddress && (
                      <p className="text-xs text-[#CE1126]">{errors.deliveryAddress.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="cityLocation"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75"
                    >
                      City or Location *
                    </label>
                    <input
                      id="cityLocation"
                      type="text"
                      placeholder="e.g. Banjul, Serrekunda, Mandinari, Brikama"
                      {...register('cityLocation')}
                      className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#171717]/20 text-sm focus:outline-none focus:border-[#171717]"
                    />
                    {errors.cityLocation && (
                      <p className="text-xs text-[#CE1126]">{errors.cityLocation.message}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: DESIGN & GARMENT SPECIFICATIONS */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="border-b border-[#171717]/10 pb-3 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div>
                    <p className="text-xs uppercase tracking-[0.14em] text-[#B69A68] font-semibold">
                      Step 02 of 06
                    </p>
                    <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#171717] mt-1">
                      Design &amp; Garment Specifications
                    </h2>
                  </div>
                  <p className="text-xs text-[#171717]/60">
                    Personalized quotations are prepared after reviewing your design details.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="serviceId"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75"
                    >
                      Garment or Service Type *
                    </label>
                    <select
                      id="serviceId"
                      {...register('serviceId')}
                      className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#171717]/20 text-sm focus:outline-none focus:border-[#171717]"
                    >
                      {services.map((svc) => (
                        <option key={svc.id} value={svc.id}>
                          {svc.title}
                        </option>
                      ))}
                    </select>
                    {errors.serviceId && (
                      <p className="text-xs text-[#CE1126]">{errors.serviceId.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75">
                      Target Gender *
                    </span>
                    <div className="grid grid-cols-4 gap-2">
                      {(['male', 'female', 'unisex', 'other'] as const).map((g) => {
                        const active = values.targetGender === g;
                        return (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setValue('targetGender', g, { shouldValidate: true })}
                            className={`py-3 text-xs uppercase tracking-[0.1em] font-medium border transition-colors ${
                              active
                                ? 'bg-[#171717] text-[#F5F1E9] border-[#171717]'
                                : 'bg-white text-[#171717]/80 border-[#171717]/20 hover:border-[#171717]'
                            }`}
                          >
                            {g}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="garmentCategory"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75"
                    >
                      Garment Category *
                    </label>
                    <select
                      id="garmentCategory"
                      {...register('garmentCategory')}
                      className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#171717]/20 text-sm focus:outline-none focus:border-[#171717]"
                    >
                      {GARMENT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    {errors.garmentCategory && (
                      <p className="text-xs text-[#CE1126]">{errors.garmentCategory.message}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="quantity"
                        className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75"
                      >
                        Quantity *
                      </label>
                      <input
                        id="quantity"
                        type="number"
                        min={1}
                        max={500}
                        {...register('quantity')}
                        className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#171717]/20 text-sm tabular-nums focus:outline-none focus:border-[#171717]"
                      />
                      {errors.quantity && (
                        <p className="text-xs text-[#CE1126]">{errors.quantity.message}</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="preferredColor"
                        className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75"
                      >
                        Preferred Colour
                      </label>
                      <input
                        id="preferredColor"
                        type="text"
                        placeholder="e.g. Emerald, Crimson, Ivory"
                        {...register('preferredColor')}
                        className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#171717]/20 text-sm focus:outline-none focus:border-[#171717]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="fabricPreference"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75"
                    >
                      Fabric Preference
                    </label>
                    <input
                      id="fabricPreference"
                      type="text"
                      placeholder="e.g. Damask, velvet, suiting wool, brocade, cotton fleece"
                      {...register('fabricPreference')}
                      className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#171717]/20 text-sm focus:outline-none focus:border-[#171717]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="occasionUse"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75"
                    >
                      Occasion or Intended Use
                    </label>
                    <input
                      id="occasionUse"
                      type="text"
                      placeholder="e.g. Wedding ceremony, naming celebration, formal dinner, everyday"
                      {...register('occasionUse')}
                      className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#171717]/20 text-sm focus:outline-none focus:border-[#171717]"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label
                      htmlFor="designDescription"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75"
                    >
                      Detailed Design Description *
                    </label>
                    <textarea
                      id="designDescription"
                      rows={4}
                      placeholder="Describe the silhouette, neckline, embroidery or beadwork details, sleeve style, fit, or alterations required..."
                      {...register('designDescription')}
                      className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#171717]/20 text-sm focus:outline-none focus:border-[#171717]"
                    />
                    {errors.designDescription && (
                      <p className="text-xs text-[#CE1126]">{errors.designDescription.message}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label
                      htmlFor="additionalInstructions"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75"
                    >
                      Additional Instructions (Optional)
                    </label>
                    <textarea
                      id="additionalInstructions"
                      rows={2}
                      placeholder="Target timeline, fabric sourcing notes, or special requests..."
                      {...register('additionalInstructions')}
                      className="w-full px-4 py-3 bg-[#F5F1E9]/45 border border-[#171717]/20 text-sm focus:outline-none focus:border-[#171717]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: ESTIMATED BUDGET */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="border-b border-[#171717]/10 pb-3">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#B69A68] font-semibold">
                    Step 03 of 06
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#171717] mt-1">
                    Estimated Budget
                  </h2>
                </div>

                <p className="text-sm text-[#171717]/75 leading-relaxed">
                  Any amount shared here serves only as a helpful planning estimate for Lamin Marega,
                  not a confirmed price. L Creation prepares a tailored quotation once your fabric
                  and craftsmanship requirements are reviewed.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setValue('budgetType', 'open_to_discussion', { shouldValidate: true })}
                    className={`p-6 border text-left transition-colors space-y-2 ${
                      values.budgetType === 'open_to_discussion'
                        ? 'border-[#171717] bg-[#F5F1E9]/60'
                        : 'border-[#171717]/20 bg-white hover:border-[#171717]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-[0.14em] text-[#B69A68] font-semibold">
                        Option A · Default
                      </span>
                      {values.budgetType === 'open_to_discussion' && (
                        <Check className="w-4 h-4 text-[#171717]" />
                      )}
                    </div>
                    <p className="font-serif text-2xl font-medium text-[#171717]">
                      Open to Discussion
                    </p>
                    <p className="text-xs text-[#171717]/70">
                      Let our studio review your design and send a personalized quotation without
                      setting an amount upfront.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setValue('budgetType', 'estimated_budget', { shouldValidate: true })}
                    className={`p-6 border text-left transition-colors space-y-2 ${
                      values.budgetType === 'estimated_budget'
                        ? 'border-[#171717] bg-[#F5F1E9]/60'
                        : 'border-[#171717]/20 bg-white hover:border-[#171717]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-[0.14em] text-[#B69A68] font-semibold">
                        Option B
                      </span>
                      {values.budgetType === 'estimated_budget' && (
                        <Check className="w-4 h-4 text-[#171717]" />
                      )}
                    </div>
                    <p className="font-serif text-2xl font-medium text-[#171717]">
                      I Have an Estimated Budget
                    </p>
                    <p className="text-xs text-[#171717]/70">
                      Share your approximate budget range so our designer can recommend suited
                      fabrics and detailing.
                    </p>
                  </button>
                </div>

                {values.budgetType === 'estimated_budget' && (
                  <div className="border border-[#171717]/15 bg-[#F5F1E9]/40 p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="budgetCurrency"
                        className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75"
                      >
                        Currency
                      </label>
                      <select
                        id="budgetCurrency"
                        {...register('budgetCurrency')}
                        className="w-full px-4 py-3 bg-white border border-[#171717]/20 text-sm"
                      >
                        <option value="GMD">GMD (Gambian Dalasi)</option>
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                        <option value="GBP">GBP</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2 space-y-1.5">
                      <label
                        htmlFor="budgetAmount"
                        className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75"
                      >
                        Estimated Budget Amount *
                      </label>
                      <input
                        id="budgetAmount"
                        type="number"
                        min={1}
                        step="0.01"
                        placeholder="Enter approximate amount"
                        {...register('budgetAmount')}
                        className="w-full px-4 py-3 bg-white border border-[#171717]/20 text-sm tabular-nums focus:outline-none focus:border-[#171717]"
                      />
                      {errors.budgetAmount && (
                        <p className="text-xs text-[#CE1126]">{errors.budgetAmount.message}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: TAILORING MEASUREMENTS */}
            {step === 4 && (
              <div className="space-y-6">
                <div className="border-b border-[#171717]/10 pb-3">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#B69A68] font-semibold">
                    Step 04 of 06
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#171717] mt-1">
                    Tailoring Measurements
                  </h2>
                </div>

                {measurementError && (
                  <div className="border border-[#CE1126]/30 bg-[#CE1126]/5 px-4 py-3 text-sm text-[#CE1126]">
                    {measurementError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setValue('measurementMethod', 'manual')}
                    className={`p-5 border text-left transition-colors space-y-1.5 ${
                      values.measurementMethod === 'manual'
                        ? 'border-[#171717] bg-[#F5F1E9]/60'
                        : 'border-[#171717]/20 bg-white'
                    }`}
                  >
                    <p className="text-xs uppercase tracking-[0.14em] text-[#B69A68] font-semibold">
                      Option A
                    </p>
                    <p className="font-serif text-xl font-medium text-[#171717]">
                      Enter Measurements Manually
                    </p>
                    <p className="text-xs text-[#171717]/65">
                      Tailored fields adapted for {values.garmentCategory}.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setValue('measurementMethod', 'sheet_upload')}
                    className={`p-5 border text-left transition-colors space-y-1.5 ${
                      values.measurementMethod === 'sheet_upload'
                        ? 'border-[#171717] bg-[#F5F1E9]/60'
                        : 'border-[#171717]/20 bg-white'
                    }`}
                  >
                    <p className="text-xs uppercase tracking-[0.14em] text-[#B69A68] font-semibold">
                      Option B
                    </p>
                    <p className="font-serif text-xl font-medium text-[#171717]">
                      Upload Measurement Sheet
                    </p>
                    <p className="text-xs text-[#171717]/65">
                      Attach a PDF, JPG/JPEG, or PNG measurement chart from your device.
                    </p>
                  </button>
                </div>

                {/* Assistance Checkbox */}
                <label className="flex items-start gap-3 border border-[#B69A68]/40 bg-[#B69A68]/8 p-4 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-1"
                    {...register('needsMeasurementAssistance')}
                  />
                  <div>
                    <p className="text-sm font-medium text-[#171717]">
                      I need assistance with measurements
                    </p>
                    <p className="text-xs text-[#171717]/70 mt-0.5">
                      Check this if you do not have full measurements ready—Lamin’s studio will guide
                      you or arrange measurement verification during review.
                    </p>
                  </div>
                </label>

                {/* Manual Measurement Form */}
                {values.measurementMethod === 'manual' && (
                  <div className="space-y-5 border border-[#171717]/12 p-5 sm:p-6 bg-[#F5F1E9]/25">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75">
                        <Ruler className="w-4 h-4 text-[#B69A68]" />
                        <span>Measurement Unit:</span>
                        {(['cm', 'inches'] as const).map((unit) => (
                          <button
                            key={unit}
                            type="button"
                            onClick={() => setValue('measurementUnit', unit)}
                            className={`px-3 py-1.5 border ${
                              values.measurementUnit === unit
                                ? 'bg-[#171717] text-[#F5F1E9] border-[#171717]'
                                : 'bg-white text-[#171717] border-[#171717]/20'
                            }`}
                          >
                            {unit === 'cm' ? 'Centimetres (cm)' : 'Inches (in)'}
                          </button>
                        ))}
                      </div>

                      {activeMeasurementGroup !== 'full' && (
                        <button
                          type="button"
                          onClick={() => setShowAllMeasurements((p) => !p)}
                          className="text-xs text-[#B69A68] font-semibold hover:underline"
                        >
                          {showAllMeasurements
                            ? 'Show garment-specific fields only'
                            : 'Show all measurement fields'}
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {visibleMeasurementFields.map((field) => (
                        <div key={field.key} className="space-y-1">
                          <label
                            htmlFor={`m-${field.key}`}
                            className="block text-xs uppercase tracking-[0.1em] text-[#171717]/70"
                          >
                            {field.label} ({values.measurementUnit})
                          </label>
                          <input
                            id={`m-${field.key}`}
                            type="text"
                            value={measurementValues[field.key] || ''}
                            onChange={(e) =>
                              setMeasurementValues((prev) => ({
                                ...prev,
                                [field.key]: e.target.value,
                              }))
                            }
                            placeholder={`e.g. ${values.measurementUnit === 'cm' ? '44' : '17.5'}`}
                            className="w-full px-3.5 py-2.5 bg-white border border-[#171717]/20 text-sm tabular-nums focus:outline-none focus:border-[#171717]"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="additionalMeasurements"
                        className="block text-xs uppercase tracking-[0.1em] text-[#171717]/70"
                      >
                        Additional Measurements / Fit Notes
                      </label>
                      <textarea
                        id="additionalMeasurements"
                        rows={2}
                        placeholder="Share height, preferred ease, thigh, bicep, wrist, or fit preferences..."
                        {...register('additionalMeasurements')}
                        className="w-full px-3.5 py-2.5 bg-white border border-[#171717]/20 text-sm focus:outline-none focus:border-[#171717]"
                      />
                    </div>
                  </div>
                )}

                {/* Measurement Sheet Upload */}
                {values.measurementMethod === 'sheet_upload' && (
                  <div className="space-y-4">
                    {!measurementSheet ? (
                      <label className="flex flex-col items-center justify-center border border-dashed border-[#171717]/30 bg-[#F5F1E9]/35 px-6 py-10 cursor-pointer hover:border-[#171717]">
                        <Upload className="w-6 h-6 text-[#B69A68] mb-2" />
                        <span className="text-sm font-medium text-[#171717]">
                          Choose Measurement Sheet (PDF, JPG, or PNG)
                        </span>
                        <span className="text-xs text-[#171717]/55 mt-1">
                          Max 5 MB · Photograph or scanned measurement sheet from your phone or
                          computer
                        </span>
                        <input
                          type="file"
                          accept="application/pdf,image/jpeg,image/png"
                          onChange={handleMeasurementSheetUpload}
                          className="hidden"
                        />
                      </label>
                    ) : (
                      <div className="border border-[#171717]/15 p-4 bg-[#F5F1E9]/30 flex items-center gap-4">
                        {measurementSheet.previewUrl ? (
                          <img
                            src={measurementSheet.previewUrl}
                            alt="Uploaded measurement sheet preview"
                            className="w-20 h-24 object-cover border border-[#171717]/15 bg-white"
                          />
                        ) : (
                          <div className="w-16 h-20 bg-white border border-[#171717]/15 flex items-center justify-center">
                            <FileText className="w-7 h-7 text-[#B69A68]" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <p className="text-sm font-medium text-[#171717] truncate">
                            {measurementSheet.filename}
                          </p>
                          <p className="text-xs text-[#171717]/60 tabular-nums">
                            {formatFileSize(measurementSheet.byteSize)} ·{' '}
                            {measurementSheet.status === 'ready'
                              ? 'Uploaded'
                              : `Uploading ${measurementSheet.progress}%`}
                          </p>
                          {measurementSheet.status === 'uploading' && (
                            <div className="w-full h-1.5 bg-[#171717]/10">
                              <div
                                className="h-full bg-[#B69A68] transition-all"
                                style={{ width: `${measurementSheet.progress}%` }}
                              />
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (measurementSheet.previewUrl) {
                              URL.revokeObjectURL(measurementSheet.previewUrl);
                            }
                            setMeasurementSheet(null);
                          }}
                          aria-label="Remove measurement sheet"
                          className="p-2 text-[#171717]/50 hover:text-[#CE1126]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* STEP 5: DESIGN REFERENCES */}
            {step === 5 && (
              <div className="space-y-6">
                <div className="border-b border-[#171717]/10 pb-3">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#B69A68] font-semibold">
                    Step 05 of 06
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#171717] mt-1">
                    Upload Design References
                  </h2>
                </div>

                <p className="text-sm text-[#171717]/75 leading-relaxed">
                  Share sketches, screenshots, fabric swatches, reference photographs, or design
                  documents directly from your phone or computer (up to 10 files · JPG/JPEG, PNG,
                  WebP, or PDF · max 5 MB per file).
                </p>

                {designRefError && (
                  <div className="border border-[#CE1126]/30 bg-[#CE1126]/5 px-4 py-3 text-sm text-[#CE1126]">
                    {designRefError}
                  </div>
                )}

                <label className="flex flex-col items-center justify-center border border-dashed border-[#171717]/30 bg-[#F5F1E9]/35 px-6 py-10 cursor-pointer hover:border-[#171717] transition-colors">
                  <ImagePlus className="w-7 h-7 text-[#B69A68] mb-2" />
                  <span className="text-sm font-medium text-[#171717]">
                    Select One or Multiple Design Files
                  </span>
                  <span className="text-xs text-[#171717]/60 mt-1 text-center">
                    Tap to pick photos from your camera roll, screenshots, sketches, or PDF lookbooks
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={handleDesignReferencesSelect}
                    className="hidden"
                  />
                </label>

                {designRefs.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {designRefs.map((item) => (
                      <div
                        key={item.localId}
                        className="border border-[#171717]/15 bg-white p-3 flex flex-col gap-3"
                      >
                        <div className="aspect-[4/3] bg-[#F5F1E9]/60 overflow-hidden flex items-center justify-center">
                          {item.previewUrl ? (
                            <img
                              src={item.previewUrl}
                              alt={item.filename}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="flex flex-col items-center gap-1.5 text-[#171717]/70 p-4">
                              <FileText className="w-8 h-8 text-[#B69A68]" />
                              <span className="text-xs uppercase tracking-[0.1em]">PDF Document</span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-[#171717] truncate">
                              {item.filename}
                            </p>
                            <p className="text-[11px] text-[#171717]/55 tabular-nums">
                              {formatFileSize(item.byteSize)} ·{' '}
                              {item.status === 'ready'
                                ? 'Attached'
                                : item.status === 'error'
                                  ? item.error
                                  : `Uploading ${item.progress}%`}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeDesignRef(item.localId)}
                            aria-label={`Remove ${item.filename}`}
                            className="p-1.5 text-[#171717]/45 hover:text-[#CE1126]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {item.status === 'uploading' && (
                          <div className="w-full h-1 bg-[#171717]/10">
                            <div
                              className="h-full bg-[#B69A68] transition-all"
                              style={{ width: `${item.progress}%` }}
                            />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* STEP 6: REVIEW & SUBMIT */}
            {step === 6 && (
              <div className="space-y-6">
                <div className="border-b border-[#171717]/10 pb-3">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#B69A68] font-semibold">
                    Step 06 of 06
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#171717] mt-1">
                    Review Your Custom Order Request
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                  {/* Card 1 */}
                  <div className="border border-[#171717]/12 p-5 space-y-2 bg-[#F5F1E9]/25">
                    <div className="flex items-center justify-between">
                      <p className="text-xs uppercase tracking-[0.14em] text-[#B69A68] font-semibold">
                        01. Customer Information
                      </p>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="inline-flex items-center gap-1 text-xs text-[#171717]/70 hover:text-[#171717]"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                    </div>
                    <p className="font-medium text-[#171717]">{values.customerName}</p>
                    <p className="text-xs text-[#171717]/75">{values.customerEmail}</p>
                    <p className="text-xs text-[#171717]/75 tabular-nums">
                      Phone: {values.customerPhone} · WhatsApp:{' '}
                      {values.sameAsPhone ? values.customerPhone : values.whatsappNumber}
                    </p>
                    <p className="text-xs text-[#171717]/75">
                      {values.deliveryAddress}, {values.cityLocation}
                    </p>
                  </div>

                  {/* Card 2 */}
                  <div className="border border-[#171717]/12 p-5 space-y-2 bg-[#F5F1E9]/25">
                    <div className="flex items-center justify-between">
                      <p className="text-xs uppercase tracking-[0.14em] text-[#B69A68] font-semibold">
                        02. Design Specifications
                      </p>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="inline-flex items-center gap-1 text-xs text-[#171717]/70 hover:text-[#171717]"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                    </div>
                    <p className="font-medium text-[#171717]">
                      {selectedService?.title} ({values.garmentCategory})
                    </p>
                    <p className="text-xs text-[#171717]/75 capitalize">
                      Gender: {values.targetGender} · Qty: {values.quantity}
                      {values.preferredColor ? ` · Colour: ${values.preferredColor}` : ''}
                    </p>
                    {values.fabricPreference && (
                      <p className="text-xs text-[#171717]/75">
                        Fabric: {values.fabricPreference}
                      </p>
                    )}
                    <p className="text-xs text-[#171717]/80 line-clamp-3">
                      {values.designDescription}
                    </p>
                  </div>

                  {/* Card 3 */}
                  <div className="border border-[#171717]/12 p-5 space-y-2 bg-[#F5F1E9]/25">
                    <div className="flex items-center justify-between">
                      <p className="text-xs uppercase tracking-[0.14em] text-[#B69A68] font-semibold">
                        03. Budget Preference
                      </p>
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="inline-flex items-center gap-1 text-xs text-[#171717]/70 hover:text-[#171717]"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                    </div>
                    <p className="font-medium text-[#171717]">
                      {values.budgetType === 'open_to_discussion'
                        ? 'Open to Discussion'
                        : `${values.budgetCurrency} ${values.budgetAmount} (Estimated Budget)`}
                    </p>
                  </div>

                  {/* Card 4 & 5 */}
                  <div className="border border-[#171717]/12 p-5 space-y-2 bg-[#F5F1E9]/25">
                    <div className="flex items-center justify-between">
                      <p className="text-xs uppercase tracking-[0.14em] text-[#B69A68] font-semibold">
                        04 &amp; 05. Measurements &amp; References
                      </p>
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => setStep(4)}
                          className="inline-flex items-center gap-1 text-xs text-[#171717]/70 hover:text-[#171717]"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Measurements</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setStep(5)}
                          className="inline-flex items-center gap-1 text-xs text-[#171717]/70 hover:text-[#171717]"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Files</span>
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#171717]/80">
                      {values.needsMeasurementAssistance
                        ? 'Measurement assistance requested'
                        : values.measurementMethod === 'sheet_upload'
                          ? `Measurement sheet: ${measurementSheet?.filename || 'Not attached'}`
                          : `${Object.values(measurementValues).filter(Boolean).length} manual measurements entered (${values.measurementUnit})`}
                    </p>
                    <p className="text-xs text-[#171717]/80 tabular-nums">
                      Design reference files attached:{' '}
                      {designRefs.filter((r) => r.status === 'ready').length}
                    </p>
                  </div>
                </div>

                <div className="border border-[#B69A68]/35 bg-[#B69A68]/8 p-4 text-xs text-[#171717]/80 leading-relaxed">
                  Submitting sends your request directly to L Creation’s private studio dashboard
                  with status <strong>Pending Review</strong>. Lamin Marega will review your
                  requirements and contact you before issuing a personalized quotation.
                </div>
              </div>
            )}

            {/* Navigation Footer */}
            <div className="pt-6 border-t border-[#171717]/10 flex flex-wrap items-center justify-between gap-4">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setStep((s) => Math.max(1, s - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] border border-[#171717]/25 hover:border-[#171717]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>
              ) : (
                <span className="text-xs text-[#171717]/55">
                  Your private details are sent only to L Creation.
                </span>
              )}

              {step < 6 ? (
                <button
                  type="button"
                  onClick={goToNextStep}
                  className="inline-flex items-center gap-2 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717]"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-8 py-4 text-xs font-semibold uppercase tracking-[0.14em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717] disabled:opacity-50"
                >
                  <span>{isSubmitting ? 'Submitting Request...' : 'Submit Order Request'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
