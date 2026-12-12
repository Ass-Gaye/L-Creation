import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  FileText,
  MessageCircle,
  Search,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { useStorefront } from '../../context/StorefrontContext.tsx';
import type {
  OrderRequestFileRecord,
  OrderRequestRecord,
  OrderRequestStatus,
} from '../../types/domain.ts';
import { buildWhatsAppOrderUrl, formatCurrencyAmount } from '../../utils/whatsapp.ts';

const STATUS_OPTIONS: { value: OrderRequestStatus; label: string }[] = [
  { value: 'pending_review', label: 'Pending Review' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'awaiting_customer_info', label: 'Awaiting Customer Info' },
  { value: 'quotation_prepared', label: 'Quotation Prepared' },
  { value: 'quotation_sent', label: 'Quotation Sent' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'declined', label: 'Declined' },
  { value: 'converted_to_order', label: 'Converted to Order' },
];

const STATUS_BADGE_CLASS: Record<OrderRequestStatus, string> = {
  pending_review: 'bg-[#B69A68]/15 text-[#8A6D3B] border-[#B69A68]/40',
  under_review: 'bg-[#0C1C8C]/10 text-[#0C1C8C] border-[#0C1C8C]/25',
  awaiting_customer_info: 'bg-amber-50 text-amber-800 border-amber-300',
  quotation_prepared: 'bg-[#171717]/10 text-[#171717] border-[#171717]/25',
  quotation_sent: 'bg-[#171717] text-[#F5F1E9] border-[#171717]',
  accepted: 'bg-[#3A7728]/15 text-[#3A7728] border-[#3A7728]/35',
  declined: 'bg-[#CE1126]/10 text-[#CE1126] border-[#CE1126]/30',
  converted_to_order: 'bg-[#3A7728] text-white border-[#3A7728]',
};

const MEASUREMENT_LABELS: Record<string, string> = {
  shoulder: 'Shoulder',
  chestBust: 'Chest / Bust',
  waist: 'Waist',
  hips: 'Hips',
  sleeveLength: 'Sleeve Length',
  shirtTopLength: 'Shirt / Top / Gown Length',
  trouserLength: 'Trouser / Skirt Length',
  neck: 'Neck',
  inseam: 'Inseam',
  additionalMeasurements: 'Additional Notes',
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface AdminOrderRequestsTabProps {
  onCreateQuoteFromRequest: (req: OrderRequestRecord) => void;
}

export function AdminOrderRequestsTab({
  onCreateQuoteFromRequest,
}: AdminOrderRequestsTabProps) {
  const { settings } = useStorefront();
  const [requests, setRequests] = useState<OrderRequestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [editStatus, setEditStatus] = useState<OrderRequestStatus>('pending_review');
  const [editNotes, setEditNotes] = useState<string>('');
  const [saving, setSaving] = useState(false);

  // Authenticated blob URLs for private image attachments
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      const res = await authFetch(`/api/admin/order-requests?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load custom order requests.');
      const list: OrderRequestRecord[] = json.orderRequests ?? [];
      setRequests(list);
      setSelectedId((prev) => {
        if (prev && list.some((r) => r.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load order requests.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const selected = requests.find((r) => r.id === selectedId) ?? null;

  useEffect(() => {
    if (!selected) return;
    setEditStatus(selected.status);
    setEditNotes(selected.internalNotes || '');
  }, [selected]);

  // Fetch authenticated image previews for selected request files
  useEffect(() => {
    if (!selected?.files || selected.files.length === 0) return;
    const imageFiles = selected.files.filter((f) => f.mimeType.startsWith('image/'));
    let cancelled = false;

    for (const file of imageFiles) {
      if (previewUrls[file.mediaUploadId]) continue;
      authFetch(`/api/admin/media/${file.mediaUploadId}`)
        .then((res) => (res.ok ? res.blob() : null))
        .then((blob) => {
          if (!blob || cancelled) return;
          const url = URL.createObjectURL(blob);
          setPreviewUrls((prev) => ({ ...prev, [file.mediaUploadId]: url }));
        })
        .catch(() => {
          // Ignore individual preview errors; download button remains available
        });
    }

    return () => {
      cancelled = true;
    };
  }, [selected, previewUrls]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      Object.values(previewUrls).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewUrls]);

  const handleDownloadFile = async (file: OrderRequestFileRecord) => {
    setError(null);
    try {
      const res = await authFetch(`/api/admin/media/${file.mediaUploadId}?download=1`);
      if (!res.ok) throw new Error('Could not download file.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.originalFilename || `l-creation-${file.mediaUploadId}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to download attachment.');
    }
  };

  const handleSaveUpdate = async () => {
    if (!selected) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await authFetch(`/api/admin/order-requests/${selected.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: editStatus,
          internalNotes: editNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not save update.');
      setRequests((prev) => prev.map((r) => (r.id === selected.id ? json.orderRequest : r)));
      setFeedback(`Updated request ${json.orderRequest.referenceCode}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save request update.');
    } finally {
      setSaving(false);
    }
  };

  const measurementSheets =
    selected?.files?.filter((f) => f.filePurpose === 'measurement_sheet') ?? [];
  const designRefs =
    selected?.files?.filter((f) => f.filePurpose === 'design_reference') ?? [];

  const whatsappClientUrl =
    selected && settings
      ? buildWhatsAppOrderUrl(
          {
            whatsappEnabled: true,
            whatsappCountryCode: settings.whatsappCountryCode,
            whatsappNumber: selected.whatsappNumber || selected.customerPhone,
          },
          `Hello ${selected.customerName}, regarding your L Creation custom order request (${selected.referenceCode} — ${selected.serviceTitleSnapshot}):`,
        )
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#171717]">
            Custom Order Requests
          </h1>
          <p className="text-sm text-[#171717]/65 mt-1">
            Review incoming design briefs, measurements, and reference files before preparing a
            personalized quotation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#171717]/45 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, ref, city..."
              className="pl-9 pr-3 py-2 bg-white border border-[#171717]/20 text-sm focus:outline-none focus:border-[#171717]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-2 bg-white border border-[#171717]/20 text-sm focus:outline-none focus:border-[#171717]"
          >
            <option value="all">All Statuses</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="border border-[#CE1126]/30 bg-[#CE1126]/5 px-4 py-3 text-sm text-[#CE1126]">
          {error}
        </div>
      )}
      {feedback && (
        <div className="border border-[#3A7728]/30 bg-[#3A7728]/5 px-4 py-3 text-sm text-[#3A7728]">
          {feedback}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#171717]/60">Loading custom order requests...</p>
      ) : requests.length === 0 ? (
        <div className="bg-white border border-[#171717]/12 p-10 text-center text-sm text-[#171717]/65">
          No custom order requests match your current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Request List */}
          <div className="xl:col-span-5 bg-white border border-[#171717]/12 divide-y divide-[#171717]/10 max-h-[78vh] overflow-y-auto">
            {requests.map((req) => {
              const active = req.id === selected?.id;
              const statusLabel =
                STATUS_OPTIONS.find((s) => s.value === req.status)?.label || req.status;
              return (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => setSelectedId(req.id)}
                  className={`w-full text-left p-4 transition-colors space-y-1.5 ${
                    active ? 'bg-[#F5F1E9]' : 'hover:bg-[#F5F1E9]/45'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B69A68] tabular-nums">
                      {req.referenceCode}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] uppercase tracking-[0.08em] font-semibold border ${
                        STATUS_BADGE_CLASS[req.status]
                      }`}
                    >
                      {statusLabel}
                    </span>
                  </div>
                  <p className="font-serif text-lg font-medium text-[#171717] leading-snug">
                    {req.customerName}
                  </p>
                  <p className="text-xs text-[#171717]/75">
                    {req.serviceTitleSnapshot} · {req.garmentCategory} (Qty {req.quantity})
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-[#171717]/55 pt-1">
                    <span>{req.cityLocation}</span>
                    <span className="tabular-nums">
                      {new Date(req.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detail Inspector */}
          {selected && (
            <div className="xl:col-span-7 bg-white border border-[#171717]/12 p-6 sm:p-8 space-y-6">
              {/* Top Action Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#171717]/10">
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-[#B69A68] font-semibold tabular-nums">
                    {selected.referenceCode} · Submitted{' '}
                    {new Date(selected.createdAt).toLocaleString()}
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#171717] mt-1">
                    {selected.customerName}
                  </h2>
                  <p className="text-sm text-[#171717]/70 mt-0.5">
                    {selected.serviceTitleSnapshot} · {selected.garmentCategory}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {whatsappClientUrl && (
                    <a
                      href={whatsappClientUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs uppercase tracking-[0.1em] border border-[#171717]/25 hover:border-[#171717]"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onCreateQuoteFromRequest(selected)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] bg-[#B69A68] text-[#171717] hover:bg-[#171717] hover:text-[#F5F1E9]"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Create Quotation</span>
                  </button>
                </div>
              </div>

              {/* Customer Contact & Delivery */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-[#F5F1E9]/45 border border-[#171717]/10 p-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#171717]/55">
                    Email
                  </p>
                  <p className="text-[#171717]">{selected.customerEmail}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#171717]/55">
                    Phone / WhatsApp
                  </p>
                  <p className="text-[#171717] tabular-nums">
                    {selected.customerPhone}
                    {selected.whatsappNumber && selected.whatsappNumber !== selected.customerPhone
                      ? ` · WA: ${selected.whatsappNumber}`
                      : ''}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#171717]/55">
                    Delivery Address
                  </p>
                  <p className="text-[#171717]">
                    {selected.deliveryAddress}, {selected.cityLocation}
                  </p>
                </div>
              </div>

              {/* Garment & Design Specs */}
              <div className="space-y-3">
                <h3 className="text-xs uppercase tracking-[0.15em] font-semibold text-[#171717]/65">
                  Garment &amp; Design Specifications
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm border border-[#171717]/10 p-4">
                  <div>
                    <p className="text-[11px] uppercase text-[#171717]/55">Target Gender</p>
                    <p className="capitalize font-medium">{selected.targetGender}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase text-[#171717]/55">Quantity</p>
                    <p className="font-medium tabular-nums">{selected.quantity}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase text-[#171717]/55">Preferred Colour</p>
                    <p>{selected.preferredColor || '—'}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase text-[#171717]/55">Fabric</p>
                    <p>{selected.fabricPreference || '—'}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase text-[#171717]/55">Occasion</p>
                    <p>{selected.occasionUse || '—'}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase text-[#171717]/55">Estimated Budget</p>
                    <p className="font-medium tabular-nums">
                      {selected.budgetType === 'estimated_budget' && selected.budgetAmount
                        ? formatCurrencyAmount(selected.budgetAmount, selected.budgetCurrency)
                        : 'Open to Discussion'}
                    </p>
                  </div>
                </div>

                <div className="border border-[#171717]/10 p-4 space-y-2 text-sm">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#171717]/55">
                    Design Description
                  </p>
                  <p className="whitespace-pre-line text-[#171717]/85 leading-relaxed">
                    {selected.designDescription}
                  </p>
                  {selected.additionalInstructions && (
                    <div className="pt-2 border-t border-[#171717]/8">
                      <p className="text-[11px] uppercase tracking-[0.12em] text-[#171717]/55">
                        Additional Instructions
                      </p>
                      <p className="text-[#171717]/80 mt-0.5">{selected.additionalInstructions}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Measurements & Measurement Sheet */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs uppercase tracking-[0.15em] font-semibold text-[#171717]/65">
                    Measurements ({selected.measurementUnit})
                  </h3>
                  {selected.needsMeasurementAssistance && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B69A68]">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Customer needs measurement assistance</span>
                    </span>
                  )}
                </div>

                {Object.keys(selected.measurementData || {}).length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-sm border border-[#171717]/10 p-4">
                    {Object.entries(selected.measurementData).map(([key, val]) => (
                      <div key={key}>
                        <p className="text-[11px] text-[#171717]/55">
                          {MEASUREMENT_LABELS[key] || key}
                        </p>
                        <p className="font-medium tabular-nums text-[#171717]">
                          {val}{' '}
                          {key !== 'additionalMeasurements' ? selected.measurementUnit : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#171717]/60">
                    No manual measurement fields submitted.
                  </p>
                )}

                {measurementSheets.length > 0 && (
                  <div className="space-y-2">
                    {measurementSheets.map((file) => {
                      const preview = previewUrls[file.mediaUploadId];
                      return (
                        <div
                          key={file.id}
                          className="border border-[#171717]/15 bg-[#F5F1E9]/40 p-3 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {preview ? (
                              <img
                                src={preview}
                                alt={file.originalFilename}
                                className="w-12 h-12 object-cover border border-[#171717]/10 shrink-0"
                              />
                            ) : (
                              <FileText className="w-6 h-6 text-[#B69A68] shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-[#171717] truncate">
                                Measurement Sheet: {file.originalFilename}
                              </p>
                              <p className="text-[11px] text-[#171717]/55 tabular-nums">
                                {formatFileSize(file.byteSize)}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDownloadFile(file)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs uppercase tracking-[0.1em] border border-[#171717]/25 hover:border-[#171717] shrink-0"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Design Reference Files */}
              {designRefs.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs uppercase tracking-[0.15em] font-semibold text-[#171717]/65">
                    Customer Design References ({designRefs.length})
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {designRefs.map((file) => {
                      const preview = previewUrls[file.mediaUploadId];
                      return (
                        <div
                          key={file.id}
                          className="border border-[#171717]/12 bg-[#F5F1E9]/25 p-2.5 flex flex-col justify-between gap-2"
                        >
                          {file.mimeType.startsWith('image/') && preview ? (
                            <img
                              src={preview}
                              alt={file.originalFilename}
                              className="w-full aspect-[4/3] object-cover bg-white"
                            />
                          ) : (
                            <div className="w-full aspect-[4/3] bg-white border border-[#171717]/8 flex flex-col items-center justify-center p-2 text-center">
                              <FileText className="w-7 h-7 text-[#B69A68] mb-1" />
                              <span className="text-[11px] text-[#171717]/70 truncate max-w-full">
                                {file.mimeType === 'application/pdf' ? 'PDF Document' : 'Loading...'}
                              </span>
                            </div>
                          )}
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] text-[#171717] truncate">
                              {file.originalFilename}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDownloadFile(file)}
                              aria-label={`Download ${file.originalFilename}`}
                              className="p-1 text-[#171717]/70 hover:text-[#171717] shrink-0"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Status & Internal Notes Editor */}
              <div className="border-t border-[#171717]/10 pt-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label
                      htmlFor="reqStatus"
                      className="block text-xs uppercase tracking-[0.12em] text-[#171717]/60"
                    >
                      Request Status
                    </label>
                    <select
                      id="reqStatus"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as OrderRequestStatus)}
                      className="w-full px-3 py-2 border border-[#171717]/20 text-sm"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label
                      htmlFor="reqNotes"
                      className="block text-xs uppercase tracking-[0.12em] text-[#171717]/60"
                    >
                      Internal Studio Notes (Private)
                    </label>
                    <input
                      id="reqNotes"
                      type="text"
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Fabric sourcing thoughts, client follow-up notes..."
                      className="w-full px-3 py-2 border border-[#171717]/20 text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveUpdate}
                    className="px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717] disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Update'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
