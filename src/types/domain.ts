export type GalleryCategory =
  | 'Traditional African'
  | 'Suits & Formalwear'
  | 'Wedding & Occasion'
  | 'Contemporary Fashion'
  | 'Atelier & Heritage';

export type OrderRequestStatus =
  | 'pending_review'
  | 'under_review'
  | 'awaiting_customer_info'
  | 'quotation_prepared'
  | 'quotation_sent'
  | 'accepted'
  | 'declined'
  | 'converted_to_order';

export type TargetGender = 'male' | 'female' | 'unisex' | 'other';
export type BudgetType = 'open_to_discussion' | 'estimated_budget';
export type MeasurementMethod = 'sheet_upload' | 'manual' | 'assistance_needed';
export type MeasurementUnit = 'cm' | 'inches';

export type QuotationStatus = 'draft' | 'sent' | 'accepted' | 'declined' | 'expired';

export type OrderStatus =
  | 'confirmed'
  | 'preparing_materials'
  | 'cutting_sewing'
  | 'in_production'
  | 'ready_for_collection_delivery'
  | 'completed'
  | 'cancelled';

export interface PublicBusinessSettings {
  brandName: string;
  email: string;
  phoneCountryCode: string;
  phoneNumber: string;
  whatsappCountryCode: string;
  whatsappNumber: string;
  whatsappEnabled: boolean;
  locationLabel: string;
  locationNote: string;
  mapsUrl: string;
  mapQuery: string;
  instagramUrl: string;
  tiktokUrl: string;
  facebookUrl: string;
  heroHeadline: string;
  heroSubheadline: string;
  defaultCurrency: string;
}

export interface ServiceItem {
  id: number;
  slug: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  coverImageUrl: string;
  displayOrder: number;
  isPublished: boolean;
}

export interface GalleryItem {
  id: number;
  title: string;
  altText: string;
  description: string;
  category: string;
  imageUrl: string;
  aspectRatio: string;
  isFeatured: boolean;
  isPublished: boolean;
  displayOrder: number;
}

export interface OrderRequestFileRecord {
  id: number;
  orderRequestId: number;
  mediaUploadId: string;
  filePurpose: 'measurement_sheet' | 'design_reference';
  originalFilename: string;
  mimeType: string;
  byteSize: number;
  sortOrder: number;
}

export interface OrderRequestRecord {
  id: number;
  referenceCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  whatsappNumber: string;
  deliveryAddress: string;
  cityLocation: string;
  serviceId: number | null;
  serviceTitleSnapshot: string;
  targetGender: TargetGender;
  garmentCategory: string;
  fabricPreference: string;
  preferredColor: string;
  quantity: number;
  occasionUse: string;
  designDescription: string;
  additionalInstructions: string;
  budgetType: BudgetType;
  budgetAmount: string | null;
  budgetCurrency: string;
  measurementMethod: MeasurementMethod;
  measurementUnit: MeasurementUnit;
  measurementData: Record<string, string>;
  measurementSheetMediaId: string | null;
  needsMeasurementAssistance: boolean;
  status: OrderRequestStatus;
  internalNotes: string | null;
  files?: OrderRequestFileRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface QuotationLineItem {
  id?: number;
  description: string;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
  sortOrder?: number;
}

export interface QuotationRecord {
  id: number;
  quoteNumber: string;
  shareToken?: string;
  orderRequestId: number | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  title: string;
  designDescription: string;
  currency: string;
  totalAmount: string;
  estimatedCompletionText: string;
  expiresAt: string;
  status: QuotationStatus;
  isRevoked?: boolean;
  customerResponseNote: string | null;
  respondedAt: string | null;
  internalNotes?: string | null;
  items: QuotationLineItem[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderRecord {
  id: number;
  orderNumber: string;
  quotationId: number | null;
  orderRequestId: number | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  title: string;
  totalAmount: string;
  currency: string;
  status: OrderStatus;
  estimatedCompletionDate: string | null;
  deliveryInfo: string | null;
  internalNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLogRecord {
  id: number;
  actorType: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  createdAt: string;
}

export interface AdminUserRecord {
  id: number;
  uid: string | null;
  email: string;
  displayName: string | null;
  role: string;
  isActive: boolean;
  createdAt: string;
}

export interface AdminOverviewStats {
  totalOrderRequests: number;
  pendingRequests: number;
  underReviewRequests: number;
  quotationsAwaitingResponse: number;
  confirmedOrders: number;
  ordersInProduction: number;
  completedOrders: number;
}
