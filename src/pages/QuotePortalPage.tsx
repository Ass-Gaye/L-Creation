import React, { useEffect, useState } from 'react';
import { CheckCircle2, MessageCircle, XCircle } from 'lucide-react';
import type { QuotationRecord } from '../types/domain.ts';
import { formatCurrencyAmount } from '../utils/whatsapp.ts';
import { useStorefront } from '../context/StorefrontContext.tsx';

interface QuotePortalPayload {
  quotation: QuotationRecord;
  studio: {
    brandName: string;
    email: string;
    locationLabel: string;
  };
  whatsappUrl: string | null;
}

export function QuotePortalPage({ token }: { token: string }) {
  const { navigate } = useStorefront();
  const [data, setData] = useState<QuotePortalPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/api/public/quotes/${encodeURIComponent(token)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Quotation not found.');
        }
        return json as QuotePortalPayload;
      })
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load quotation.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleRespond = async (decision: 'accepted' | 'declined') => {
    setSubmitting(true);
    setFeedback(null);
    setError(null);
    try {
      const res = await fetch(`/api/public/quotes/${encodeURIComponent(token)}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, note }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Unable to submit response.');
      }
      setData((prev) =>
        prev
          ? {
              ...prev,
              quotation: {
                ...prev.quotation,
                status: json.status,
                customerResponseNote: note || prev.quotation.customerResponseNote,
                respondedAt: json.respondedAt,
              },
              whatsappUrl: json.whatsappUrl ?? prev.whatsappUrl,
            }
          : prev,
      );
      setFeedback(
        decision === 'accepted'
          ? 'Quotation accepted. You can now send your confirmed order summary directly to L Creation on WhatsApp.'
          : 'Quotation declined. Thank you for reviewing this proposal.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record response.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <section className="py-24">
        <div className="max-w-3xl mx-auto px-4 text-center text-sm text-[#171717]/65">
          Loading personalized quotation...
        </div>
      </section>
    );
  }

  if (error && !data) {
    return (
      <section className="py-24">
        <div className="max-w-2xl mx-auto px-4 bg-white border border-[#171717]/15 p-10 text-center space-y-5">
          <h1 className="font-serif text-3xl text-[#171717]">Quotation Unavailable</h1>
          <p className="text-sm text-[#171717]/75">{error}</p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9]"
          >
            Return Home
          </button>
        </div>
      </section>
    );
  }

  if (!data) return null;
  const { quotation, studio, whatsappUrl } = data;

  return (
    <section className="py-14 lg:py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-8">
        <div className="bg-white border border-[#171717]/15 p-8 sm:p-12 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-8 border-b border-[#171717]/10">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.18em] text-[#B69A68] font-semibold">
                {studio.brandName} · Personalized Quotation
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
                {quotation.title}
              </h1>
              <p className="text-sm text-[#171717]/65">
                Prepared for {quotation.customerName} · Quote{' '}
                <span className="tabular-nums font-semibold text-[#171717]">
                  {quotation.quoteNumber}
                </span>
              </p>
            </div>
            <div className="text-left sm:text-right space-y-1">
              <p className="text-xs uppercase tracking-[0.14em] text-[#171717]/55">Status</p>
              <p className="text-sm font-semibold uppercase tracking-[0.1em] text-[#171717]">
                {quotation.status}
              </p>
              <p className="text-xs text-[#171717]/60 tabular-nums">
                Valid until {quotation.expiresAt}
              </p>
            </div>
          </div>

          {feedback && (
            <div className="border border-[#3A7728]/30 bg-[#3A7728]/5 px-5 py-4 text-sm text-[#171717] flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#3A7728] mt-0.5 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {error && (
            <div className="border border-[#CE1126]/30 bg-[#CE1126]/5 px-5 py-4 text-sm text-[#CE1126]">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <h2 className="text-xs uppercase tracking-[0.16em] text-[#171717]/55 font-semibold">
              Design Description
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#171717]/80 whitespace-pre-line">
              {quotation.designDescription}
            </p>
            <p className="text-xs text-[#171717]/65 pt-1">
              Estimated completion: <strong>{quotation.estimatedCompletionText}</strong>
            </p>
          </div>

          {/* Line Items Table */}
          <div className="overflow-x-auto border-t border-b border-[#171717]/12">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#171717]/10 text-xs uppercase tracking-[0.12em] text-[#171717]/55">
                  <th className="py-3.5 pr-4 font-semibold">Item / Craftsmanship</th>
                  <th className="py-3.5 px-3 font-semibold text-right">Qty</th>
                  <th className="py-3.5 px-3 font-semibold text-right">Unit Price</th>
                  <th className="py-3.5 pl-3 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171717]/8">
                {quotation.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-3.5 pr-4 text-[#171717]">{item.description}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums">{item.quantity}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums">
                      {formatCurrencyAmount(item.unitPrice, quotation.currency)}
                    </td>
                    <td className="py-3.5 pl-3 text-right font-medium tabular-nums">
                      {formatCurrencyAmount(item.lineTotal, quotation.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-[#171717]/20">
                  <td colSpan={3} className="py-4 text-right text-xs uppercase tracking-[0.14em] font-semibold">
                    Total Quotation
                  </td>
                  <td className="py-4 pl-3 text-right font-serif text-2xl font-semibold text-[#171717] tabular-nums">
                    {formatCurrencyAmount(quotation.totalAmount, quotation.currency)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {quotation.status === 'sent' ? (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="quoteNote" className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#171717]/75">
                  Optional Note for Lamin Marega
                </label>
                <textarea
                  id="quoteNote"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Any sizing note, fabric confirmation, or questions..."
                  className="w-full px-4 py-3 bg-[#F5F1E9]/50 border border-[#171717]/20 text-sm focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleRespond('accepted')}
                  className="inline-flex items-center gap-2 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717] disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Accept Quotation</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleRespond('declined')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] border border-[#171717]/30 hover:border-[#CE1126] hover:text-[#CE1126] disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Decline</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <p className="text-sm text-[#171717]/75">
                This quotation is currently marked as <strong>{quotation.status}</strong>.
              </p>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send Order to WhatsApp</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
