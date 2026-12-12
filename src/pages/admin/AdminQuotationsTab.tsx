import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Ban, Copy, MessageCircle, Plus, Send, Trash2 } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { useStorefront } from '../../context/StorefrontContext.tsx';
import type { OrderRequestRecord, QuotationLineItem, QuotationRecord } from '../../types/domain.ts';
import { buildWhatsAppOrderUrl, formatCurrencyAmount } from '../../utils/whatsapp.ts';

interface AdminQuotationsTabProps {
  draftOrderRequest: OrderRequestRecord | null;
  onClearDraftOrderRequest: () => void;
  onOrderCreated: () => void;
}

export function AdminQuotationsTab({
  draftOrderRequest,
  onClearDraftOrderRequest,
  onOrderCreated,
}: AdminQuotationsTabProps) {
  const { settings } = useStorefront();
  const [quotes, setQuotes] = useState<QuotationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Builder state
  const [orderRequestId, setOrderRequestId] = useState<number | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [title, setTitle] = useState('');
  const [designDescription, setDesignDescription] = useState('');
  const [currency, setCurrency] = useState(settings?.defaultCurrency || 'GMD');
  const [estimatedCompletionText, setEstimatedCompletionText] = useState('2 to 3 weeks');
  const [expiresAt, setExpiresAt] = useState(() => {
    const dt = new Date();
    dt.setDate(dt.getDate() + 14);
    return dt.toISOString().slice(0, 10);
  });
  const [internalNotes, setInternalNotes] = useState('');
  const [items, setItems] = useState<QuotationLineItem[]>([
    { description: '', quantity: 1, unitPrice: '0', lineTotal: '0.00' },
  ]);

  const loadQuotes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch('/api/admin/quotations');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load quotations.');
      setQuotes(json.quotations ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load quotations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQuotes();
  }, [loadQuotes]);

  useEffect(() => {
    if (!draftOrderRequest) return;
    setEditingId(null);
    setOrderRequestId(draftOrderRequest.id);
    setCustomerName(draftOrderRequest.customerName);
    setCustomerPhone(draftOrderRequest.whatsappNumber || draftOrderRequest.customerPhone);
    setCustomerEmail(draftOrderRequest.customerEmail || '');
    setTitle(`${draftOrderRequest.garmentCategory} — ${draftOrderRequest.customerName}`);
    setDesignDescription(
      [
        `Service: ${draftOrderRequest.serviceTitleSnapshot}`,
        `Category: ${draftOrderRequest.garmentCategory} (${draftOrderRequest.targetGender}) · Qty: ${draftOrderRequest.quantity}`,
        draftOrderRequest.fabricPreference ? `Fabric: ${draftOrderRequest.fabricPreference}` : '',
        draftOrderRequest.preferredColor ? `Colour: ${draftOrderRequest.preferredColor}` : '',
        draftOrderRequest.occasionUse ? `Occasion: ${draftOrderRequest.occasionUse}` : '',
        '',
        draftOrderRequest.designDescription,
        draftOrderRequest.additionalInstructions
          ? `\nAdditional Instructions: ${draftOrderRequest.additionalInstructions}`
          : '',
      ]
        .filter((line) => line !== undefined && line !== '')
        .join('\n'),
    );
    setCurrency(draftOrderRequest.budgetCurrency || settings?.defaultCurrency || 'GMD');
    setItems([
      {
        description: `${draftOrderRequest.serviceTitleSnapshot} (${draftOrderRequest.garmentCategory})`,
        quantity: draftOrderRequest.quantity || 1,
        unitPrice: '0',
        lineTotal: '0.00',
      },
    ]);
    setShowBuilder(true);
    onClearDraftOrderRequest();
  }, [draftOrderRequest, onClearDraftOrderRequest, settings?.defaultCurrency]);

  const resetBuilder = () => {
    setEditingId(null);
    setOrderRequestId(null);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setTitle('');
    setDesignDescription('');
    setCurrency(settings?.defaultCurrency || 'GMD');
    setEstimatedCompletionText('2 to 3 weeks');
    setInternalNotes('');
    setItems([{ description: '', quantity: 1, unitPrice: '0', lineTotal: '0.00' }]);
    setShowBuilder(false);
  };

  const openEditQuote = (q: QuotationRecord) => {
    setEditingId(q.id);
    setOrderRequestId(q.orderRequestId);
    setCustomerName(q.customerName);
    setCustomerPhone(q.customerPhone);
    setCustomerEmail(q.customerEmail || '');
    setTitle(q.title);
    setDesignDescription(q.designDescription);
    setCurrency(q.currency);
    setEstimatedCompletionText(q.estimatedCompletionText);
    setExpiresAt(q.expiresAt);
    setInternalNotes(q.internalNotes || '');
    setItems(
      q.items.length > 0
        ? q.items
        : [{ description: '', quantity: 1, unitPrice: '0', lineTotal: '0.00' }],
    );
    setShowBuilder(true);
  };

  const computedTotal = items.reduce((sum, item) => {
    const line = Number(item.quantity) * Number(item.unitPrice || 0);
    return sum + (Number.isFinite(line) ? line : 0);
  }, 0);

  const handleSaveQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      const payload = {
        orderRequestId,
        customerName,
        customerPhone,
        customerEmail,
        title,
        designDescription,
        currency,
        estimatedCompletionText,
        expiresAt,
        internalNotes,
        items: items.map((i) => ({
          description: i.description,
          quantity: Number(i.quantity),
          unitPrice: Number(i.unitPrice || 0),
        })),
      };

      const url = editingId ? `/api/admin/quotations/${editingId}` : '/api/admin/quotations';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await authFetch(url, { method, body: JSON.stringify(payload) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not save quotation.');
      setFeedback(`Saved quotation ${json.quotation.quoteNumber}.`);
      resetBuilder();
      await loadQuotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save quotation.');
    }
  };

  const handleSendQuote = async (id: number) => {
    setError(null);
    setFeedback(null);
    try {
      const res = await authFetch(`/api/admin/quotations/${id}/send`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to mark quotation as sent.');
      setFeedback(`Quotation ${json.quotation.quoteNumber} is now live for customer response.`);
      await loadQuotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send quotation.');
    }
  };

  const handleRevokeQuote = async (id: number) => {
    setError(null);
    setFeedback(null);
    try {
      const res = await authFetch(`/api/admin/quotations/${id}/revoke`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to revoke quotation link.');
      setFeedback(`Customer link revoked for quotation ${json.quotation.quoteNumber}.`);
      await loadQuotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to revoke quotation link.');
    }
  };

  const handleConvertToOrder = async (id: number) => {
    setError(null);
    setFeedback(null);
    try {
      const res = await authFetch(`/api/admin/quotations/${id}/convert-to-order`, {
        method: 'POST',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not convert quotation to order.');
      setFeedback(`Order ${json.order.orderNumber} created.`);
      await loadQuotes();
      onOrderCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to convert quotation.');
    }
  };

  const copyQuoteLink = async (token?: string) => {
    if (!token) return;
    const url = `${window.location.origin}/quote/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setFeedback('Customer quotation link copied to clipboard.');
    } catch {
      setFeedback(`Share link: ${url}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-[#171717]">
            Personalized Quotations
          </h1>
          <p className="text-sm text-[#171717]/65 mt-1">
            Create itemized quotes, share private client links, and convert accepted quotes into
            orders.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (showBuilder ? resetBuilder() : setShowBuilder(true))}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717]"
        >
          <Plus className="w-4 h-4" />
          <span>{showBuilder ? 'Close Builder' : 'New Quotation'}</span>
        </button>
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

      {showBuilder && (
        <form
          onSubmit={handleSaveQuote}
          className="bg-white border border-[#171717]/15 p-6 sm:p-8 space-y-6"
        >
          <h2 className="font-serif text-2xl font-medium text-[#171717]">
            {editingId ? 'Edit Draft Quotation' : 'Create Personalized Quotation'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer full name *"
              className="px-3.5 py-2.5 border border-[#171717]/20 text-sm"
            />
            <input
              type="text"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Customer phone / WhatsApp *"
              className="px-3.5 py-2.5 border border-[#171717]/20 text-sm"
            />
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="Customer email (optional)"
              className="px-3.5 py-2.5 border border-[#171717]/20 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Quotation title *"
              className="sm:col-span-2 px-3.5 py-2.5 border border-[#171717]/20 text-sm"
            />
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="px-3.5 py-2.5 border border-[#171717]/20 text-sm"
            >
              <option value="GMD">GMD</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
            </select>
            <input
              type="date"
              required
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="px-3.5 py-2.5 border border-[#171717]/20 text-sm tabular-nums"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <textarea
              rows={3}
              required
              value={designDescription}
              onChange={(e) => setDesignDescription(e.target.value)}
              placeholder="Design & fabric specification *"
              className="px-3.5 py-2.5 border border-[#171717]/20 text-sm"
            />
            <div className="space-y-3">
              <input
                type="text"
                required
                value={estimatedCompletionText}
                onChange={(e) => setEstimatedCompletionText(e.target.value)}
                placeholder="Estimated completion time (e.g. 2 to 3 weeks)"
                className="w-full px-3.5 py-2.5 border border-[#171717]/20 text-sm"
              />
              <input
                type="text"
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                placeholder="Internal notes (hidden from customer)"
                className="w-full px-3.5 py-2.5 border border-[#171717]/20 text-sm"
              />
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.14em] font-semibold text-[#171717]/70">
                Line Items
              </p>
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => [
                    ...prev,
                    { description: '', quantity: 1, unitPrice: '0', lineTotal: '0.00' },
                  ])
                }
                className="text-xs font-semibold text-[#B69A68] hover:underline"
              >
                + Add Line Item
              </button>
            </div>

            {items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  required
                  placeholder="Fabric / tailoring item"
                  value={item.description}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, description: e.target.value } : row)),
                    )
                  }
                  className="col-span-6 px-3 py-2 border border-[#171717]/20 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  required
                  value={item.quantity}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, quantity: Number(e.target.value) } : row,
                      ),
                    )
                  }
                  className="col-span-2 px-3 py-2 border border-[#171717]/20 text-sm tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={item.unitPrice}
                  onChange={(e) =>
                    setItems((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, unitPrice: e.target.value } : row)),
                    )
                  }
                  className="col-span-3 px-3 py-2 border border-[#171717]/20 text-sm tabular-nums"
                />
                <button
                  type="button"
                  disabled={items.length <= 1}
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 flex justify-center text-[#171717]/45 hover:text-[#CE1126] disabled:opacity-30"
                  aria-label="Remove line item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}

            <p className="text-right font-serif text-2xl font-medium text-[#171717] tabular-nums pt-2">
              Total: {formatCurrencyAmount(computedTotal, currency)}
            </p>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={resetBuilder}
              className="px-5 py-2.5 text-xs uppercase tracking-[0.12em] border border-[#171717]/25"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717]"
            >
              {editingId ? 'Save Changes' : 'Save Draft Quotation'}
            </button>
          </div>
        </form>
      )}

      {/* Quotations List */}
      <div className="bg-white border border-[#171717]/12 divide-y divide-[#171717]/10">
        {loading ? (
          <p className="p-6 text-sm text-[#171717]/60">Loading quotations...</p>
        ) : quotes.length === 0 ? (
          <p className="p-8 text-sm text-[#171717]/60 text-center">
            No quotations created yet. Create a quotation from an order request or click New
            Quotation.
          </p>
        ) : (
          quotes.map((q) => {
            const clientQuoteUrl = q.shareToken ? `${window.location.origin}/quote/${q.shareToken}` : '';
            const waClientMsg =
              settings && !q.isRevoked
                ? buildWhatsAppOrderUrl(
                    {
                      whatsappEnabled: true,
                      whatsappCountryCode: settings.whatsappCountryCode,
                      whatsappNumber: q.customerPhone,
                    },
                    `Hello ${q.customerName}, your personalized quotation (${q.quoteNumber}) from L Creation is ready. Total: ${q.currency} ${q.totalAmount}. View & respond here: ${clientQuoteUrl}`,
                  )
                : null;

            return (
              <div
                key={q.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-[0.12em] text-[#171717]/55 tabular-nums">
                    {q.quoteNumber} ·{' '}
                    <span className="font-semibold text-[#B69A68]">{q.status}</span>
                    {q.isRevoked && (
                      <span className="ml-2 px-1.5 py-0.5 text-[10px] bg-[#CE1126]/10 text-[#CE1126] font-semibold">
                        LINK REVOKED
                      </span>
                    )}{' '}
                    · Expires {q.expiresAt}
                  </p>
                  <h3 className="font-serif text-xl font-medium text-[#171717]">{q.title}</h3>
                  <p className="text-sm text-[#171717]/75">
                    {q.customerName} ({q.customerPhone}) ·{' '}
                    <strong className="tabular-nums">
                      {formatCurrencyAmount(q.totalAmount, q.currency)}
                    </strong>
                  </p>
                  {q.customerResponseNote && (
                    <p className="text-xs text-[#171717]/65">
                      Client Note: “{q.customerResponseNote}”
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {q.status === 'draft' && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditQuote(q)}
                        className="px-3.5 py-2 text-xs uppercase tracking-[0.1em] border border-[#171717]/20 hover:border-[#171717]"
                      >
                        Edit Draft
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendQuote(q.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717]"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Mark Sent</span>
                      </button>
                    </>
                  )}

                  {q.status !== 'draft' && !q.isRevoked && q.shareToken && (
                    <button
                      type="button"
                      onClick={() => copyQuoteLink(q.shareToken)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs uppercase tracking-[0.1em] border border-[#171717]/20 hover:border-[#171717]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Quote Link</span>
                    </button>
                  )}

                  {q.status === 'sent' && !q.isRevoked && waClientMsg && (
                    <a
                      href={waClientMsg}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs uppercase tracking-[0.1em] border border-[#171717]/20 hover:border-[#171717]"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Send via WhatsApp</span>
                    </a>
                  )}

                  {q.status !== 'draft' && !q.isRevoked && (
                    <button
                      type="button"
                      onClick={() => handleRevokeQuote(q.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs uppercase tracking-[0.1em] border border-[#CE1126]/30 text-[#CE1126] hover:bg-[#CE1126]/5"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Revoke Link</span>
                    </button>
                  )}

                  {q.status === 'accepted' && (
                    <button
                      type="button"
                      onClick={() => handleConvertToOrder(q.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] bg-[#B69A68] text-[#171717] hover:bg-[#171717] hover:text-[#F5F1E9]"
                    >
                      <span>Convert to Order</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
