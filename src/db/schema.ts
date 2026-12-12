import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(),
  email: text('email').notNull().unique(),
  displayName: text('display_name'),
  role: text('role').notNull().default('admin'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const businessSettings = pgTable('business_settings', {
  id: serial('id').primaryKey(),
  brandName: text('brand_name').notNull().default('L Creation'),
  email: text('email').notNull().default('laminmarega28@gmail.com'),
  phoneCountryCode: text('phone_country_code').notNull().default(''),
  phoneNumber: text('phone_number').notNull().default('877498438'),
  whatsappCountryCode: text('whatsapp_country_code').notNull().default(''),
  whatsappNumber: text('whatsapp_number').notNull().default('877498438'),
  whatsappEnabled: boolean('whatsapp_enabled').notNull().default(true),
  locationLabel: text('location_label').notNull().default('Mandinari, The Gambia'),
  locationNote: text('location_note')
    .notNull()
    .default(
      'Located in Mandinari, The Gambia. The map pin indicates the general Mandinari area rather than an exact studio entrance; confirmed collection or studio directions are shared directly during your order review.',
    ),
  mapsUrl: text('maps_url').notNull(),
  mapQuery: text('map_query').notNull().default('13.3703571,-16.6022345'),
  instagramUrl: text('instagram_url').notNull(),
  tiktokUrl: text('tiktok_url').notNull(),
  facebookUrl: text('facebook_url').notNull(),
  heroHeadline: text('hero_headline').notNull().default('Fashion. Identity. Craftsmanship.'),
  heroSubheadline: text('hero_subheadline')
    .notNull()
    .default(
      'Distinctive designs, thoughtful craftsmanship and custom-made fashion inspired by individuality.',
    ),
  defaultCurrency: text('default_currency').notNull().default('GMD'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  shortDescription: text('short_description').notNull(),
  fullDescription: text('full_description').notNull(),
  coverImageUrl: text('cover_image_url').notNull(),
  displayOrder: integer('display_order').notNull().default(0),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const galleryImages = pgTable('gallery_images', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  altText: text('alt_text').notNull(),
  description: text('description').notNull().default(''),
  category: text('category').notNull(),
  imageUrl: text('image_url').notNull(),
  aspectRatio: text('aspect_ratio').notNull().default('portrait'),
  isFeatured: boolean('is_featured').notNull().default(false),
  isPublished: boolean('is_published').notNull().default(true),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const mediaUploads = pgTable('media_uploads', {
  id: text('id').primaryKey(),
  mimeType: text('mime_type').notNull(),
  byteSize: integer('byte_size').notNull(),
  originalFilename: text('original_filename'),
  dataBase64: text('data_base64').notNull(),
  context: text('context').notNull().default('order_request_file'), // 'gallery' | 'order_request_file'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orderRequests = pgTable('order_requests', {
  id: serial('id').primaryKey(),
  referenceCode: text('reference_code').notNull().unique(),
  // Step 1: Customer Information
  customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email').notNull(),
  customerPhone: text('customer_phone').notNull(),
  whatsappNumber: text('whatsapp_number').notNull(),
  deliveryAddress: text('delivery_address').notNull(),
  cityLocation: text('city_location').notNull(),
  // Step 2: Design and Garment Specifications
  serviceId: integer('service_id').references(() => services.id, { onDelete: 'set null' }),
  serviceTitleSnapshot: text('service_title_snapshot').notNull(),
  targetGender: text('target_gender').notNull(), // 'male' | 'female' | 'unisex' | 'other'
  garmentCategory: text('garment_category').notNull(),
  fabricPreference: text('fabric_preference').notNull().default(''),
  preferredColor: text('preferred_color').notNull().default(''),
  quantity: integer('quantity').notNull().default(1),
  occasionUse: text('occasion_use').notNull().default(''),
  designDescription: text('design_description').notNull(),
  additionalInstructions: text('additional_instructions').notNull().default(''),
  // Step 3: Estimated Budget
  budgetType: text('budget_type').notNull().default('open_to_discussion'), // 'open_to_discussion' | 'estimated_budget'
  budgetAmount: numeric('budget_amount', { precision: 12, scale: 2 }),
  budgetCurrency: text('budget_currency').notNull().default('GMD'),
  // Step 4: Tailoring Measurements
  measurementMethod: text('measurement_method').notNull().default('manual'), // 'sheet_upload' | 'manual' | 'assistance_needed'
  measurementUnit: text('measurement_unit').notNull().default('cm'), // 'cm' | 'inches'
  measurementData: jsonb('measurement_data').$type<Record<string, string>>().notNull().default({}),
  measurementSheetMediaId: text('measurement_sheet_media_id').references(() => mediaUploads.id, {
    onDelete: 'set null',
  }),
  needsMeasurementAssistance: boolean('needs_measurement_assistance').notNull().default(false),
  // Status & Admin Notes
  status: text('status').notNull().default('pending_review'),
  internalNotes: text('internal_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orderRequestFiles = pgTable('order_request_files', {
  id: serial('id').primaryKey(),
  orderRequestId: integer('order_request_id')
    .notNull()
    .references(() => orderRequests.id, { onDelete: 'cascade' }),
  mediaUploadId: text('media_upload_id')
    .notNull()
    .references(() => mediaUploads.id, { onDelete: 'cascade' }),
  filePurpose: text('file_purpose').notNull(), // 'measurement_sheet' | 'design_reference'
  originalFilename: text('original_filename').notNull(),
  mimeType: text('mime_type').notNull(),
  byteSize: integer('byte_size').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const quotations = pgTable('quotations', {
  id: serial('id').primaryKey(),
  quoteNumber: text('quote_number').notNull().unique(),
  accessTokenHash: text('access_token_hash').notNull().unique(),
  shareToken: text('share_token').notNull(),
  orderRequestId: integer('order_request_id').references(() => orderRequests.id, {
    onDelete: 'set null',
  }),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  customerEmail: text('customer_email'),
  title: text('title').notNull(),
  designDescription: text('design_description').notNull(),
  currency: text('currency').notNull().default('GMD'),
  totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).notNull().default('0.00'),
  estimatedCompletionText: text('estimated_completion_text').notNull(),
  expiresAt: text('expires_at').notNull(), // YYYY-MM-DD
  status: text('status').notNull().default('draft'), // 'draft' | 'sent' | 'accepted' | 'declined' | 'expired'
  isRevoked: boolean('is_revoked').notNull().default(false),
  customerResponseNote: text('customer_response_note'),
  respondedAt: timestamp('responded_at'),
  internalNotes: text('internal_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const quotationItems = pgTable('quotation_items', {
  id: serial('id').primaryKey(),
  quotationId: integer('quotation_id')
    .notNull()
    .references(() => quotations.id, { onDelete: 'cascade' }),
  description: text('description').notNull(),
  quantity: integer('quantity').notNull().default(1),
  unitPrice: numeric('unit_price', { precision: 12, scale: 2 }).notNull(),
  lineTotal: numeric('line_total', { precision: 12, scale: 2 }).notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  quotationId: integer('quotation_id')
    .unique()
    .references(() => quotations.id, { onDelete: 'set null' }),
  orderRequestId: integer('order_request_id').references(() => orderRequests.id, {
    onDelete: 'set null',
  }),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  customerEmail: text('customer_email'),
  title: text('title').notNull(),
  totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).notNull(),
  currency: text('currency').notNull().default('GMD'),
  status: text('status').notNull().default('confirmed'),
  estimatedCompletionDate: text('estimated_completion_date'),
  deliveryInfo: text('delivery_info'),
  internalNotes: text('internal_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const activityLogs = pgTable('activity_logs', {
  id: serial('id').primaryKey(),
  actorType: text('actor_type').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  summary: text('summary').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
