import React, { useCallback, useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { useStorefront } from '../../context/StorefrontContext.tsx';
import type { OrderRecord, OrderStatus } from '../../types/domain.ts';
import { buildWhatsAppOrderUrl, formatCurrencyAmount } from '../../utils/whatsapp.ts';

const ORDER_STATUSES: { label: string; value: OrderStatus }[] = [
  { label: 'Confirmed', value: 'confirmed' },
  { label: 'Preparing Materials', value: 'preparing_materials' },
  { label: 'Cutting & Sewing', value: 'cutting_sewing' },
  { label: 'In Production', value: 'in_production' },
  { label: 'Ready for Collection / Delivery', value: 'ready_for_collection_delivery' },
  { label: 'Completed', value: 'completed' },
  { label: 'Cancelled', value: 'cancelled' },
];

export function AdminOrdersTab() {
  const { settings } = useStorefront();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [editing, setEditing] = useState<
    Record<
      number,
      {
        status: OrderStatus;
        estimatedCompletionDate: string;
        deliveryInfo: string;
        internalNotes: string;
      }
    >
  >({});

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch('/api/admin/orders');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load orders.');
      const list: OrderRecord[] = json.orders ?? [];
      setOrders(list);
      const map: typeof editing = {};
      for (const o of list) {
        map[o.id] = {
          status: o.status,
          estimatedCompletionDate: o.estimatedCompletionDate || '',
          deliveryInfo: o.deliveryInfo || '',
          internalNotes: o.internalNotes || '',
        };
      }
      setEditing(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleSaveOrder = async (orderId: number) => {
    const draft = editing[orderId];
    if (!draft) return;
    setError(null);
    setFeedback(null);
    try {
      const res = await authFetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        body: JSON.stringify(draft),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update order.');
      setOrders((prev) => prev.map((o) => (o.id === orderId ? json.order : o)));
      setFeedback(`Updated order ${json.order.orderNumber}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update order.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-medium text-[#171717]">Orders</h1>
        <p className="text-sm text-[#171717]/65 mt-1">
          Track confirmed commissions from material preparation through tailoring, collection or
          delivery, and completion.
        </p>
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

      <div className="space-y-4">
        {loading ? (
          <p className="text-sm text-[#171717]/60">Loading orders...</p>
        ) : orders.length === 0 ? (
          <div className="bg-white border border-[#171717]/12 p-8 text-center text-sm text-[#171717]/60">
            No orders yet. Orders are created when you convert an accepted quotation.
          </div>
        ) : (
          orders.map((order) => {
            const draft = editing[order.id] ?? {
              status: order.status,
              estimatedCompletionDate: order.estimatedCompletionDate || '',
              deliveryInfo: order.deliveryInfo || '',
              internalNotes: order.internalNotes || '',
            };
            const waClientUrl = buildWhatsAppOrderUrl(
              {
                whatsappEnabled: true,
                whatsappCountryCode: settings?.whatsappCountryCode || '',
                whatsappNumber: order.customerPhone,
              },
              `Hello ${order.customerName}, an update on your L Creation order ${order.orderNumber} (${order.title}): Status is now ${draft.status.replace(/_/g, ' ')}.`,
            );

            return (
              <div
                key={order.id}
                className="bg-white border border-[#171717]/12 p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#171717]/10 pb-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.14em] text-[#B69A68] font-semibold tabular-nums">
                      {order.orderNumber} · {formatCurrencyAmount(order.totalAmount, order.currency)}
                    </p>
                    <h2 className="font-serif text-2xl font-medium text-[#171717]">
                      {order.title}
                    </h2>
                    <p className="text-xs text-[#171717]/65 tabular-nums mt-0.5">
                      {order.customerName} · {order.customerPhone}
                      {order.customerEmail ? ` · ${order.customerEmail}` : ''}
                    </p>
                  </div>

                  {waClientUrl && (
                    <a
                      href={waClientUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs uppercase tracking-[0.1em] border border-[#171717]/25 hover:border-[#171717] self-start"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp Client</span>
                    </a>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs uppercase tracking-[0.12em] text-[#171717]/60">
                      Order Status
                    </label>
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        setEditing((prev) => ({
                          ...prev,
                          [order.id]: { ...draft, status: e.target.value as OrderStatus },
                        }))
                      }
                      className="w-full px-3 py-2 border border-[#171717]/20 text-sm"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs uppercase tracking-[0.12em] text-[#171717]/60">
                      Estimated Completion Date
                    </label>
                    <input
                      type="date"
                      value={draft.estimatedCompletionDate}
                      onChange={(e) =>
                        setEditing((prev) => ({
                          ...prev,
                          [order.id]: { ...draft, estimatedCompletionDate: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 border border-[#171717]/20 text-sm tabular-nums"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs uppercase tracking-[0.12em] text-[#171717]/60">
                      Delivery / Collection Info
                    </label>
                    <input
                      type="text"
                      value={draft.deliveryInfo}
                      onChange={(e) =>
                        setEditing((prev) => ({
                          ...prev,
                          [order.id]: { ...draft, deliveryInfo: e.target.value },
                        }))
                      }
                      placeholder="Address, city, or pickup notes..."
                      className="w-full px-3 py-2 border border-[#171717]/20 text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs uppercase tracking-[0.12em] text-[#171717]/60">
                      Internal Notes
                    </label>
                    <input
                      type="text"
                      value={draft.internalNotes}
                      onChange={(e) =>
                        setEditing((prev) => ({
                          ...prev,
                          [order.id]: { ...draft, internalNotes: e.target.value },
                        }))
                      }
                      placeholder="Measurements, production notes..."
                      className="w-full px-3 py-2 border border-[#171717]/20 text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleSaveOrder(order.id)}
                    className="px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717]"
                  >
                    Save Order Changes
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
