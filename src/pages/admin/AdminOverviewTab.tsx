import React, { useEffect, useState } from 'react';
import { authFetch } from '../../lib/firebase.ts';
import type { ActivityLogRecord, AdminOverviewStats } from '../../types/domain.ts';

interface AdminOverviewTabProps {
  onNavigateTab: (tab: string) => void;
}

export function AdminOverviewTab({ onNavigateTab }: AdminOverviewTabProps) {
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [activity, setActivity] = useState<ActivityLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    authFetch('/api/admin/overview')
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load overview');
        return json;
      })
      .then((data) => {
        if (!cancelled) {
          setStats(data.stats);
          setActivity(data.recentActivity ?? []);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load overview.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return <p className="text-sm text-[#171717]/60">Loading studio metrics...</p>;
  }

  if (error || !stats) {
    return (
      <div className="border border-[#CE1126]/30 bg-[#CE1126]/5 p-4 text-sm text-[#CE1126]">
        {error || 'Unable to load dashboard overview.'}
      </div>
    );
  }

  const kpis = [
    { label: 'Total Order Requests', value: stats.totalOrderRequests, tab: 'order-requests' },
    { label: 'Pending Requests', value: stats.pendingRequests, tab: 'order-requests' },
    { label: 'Under Review', value: stats.underReviewRequests, tab: 'order-requests' },
    { label: 'Quotes Awaiting Reply', value: stats.quotationsAwaitingResponse, tab: 'quotations' },
    { label: 'Confirmed Orders', value: stats.confirmedOrders, tab: 'orders' },
    { label: 'Orders in Production', value: stats.ordersInProduction, tab: 'orders' },
    { label: 'Completed Orders', value: stats.completedOrders, tab: 'orders' },
  ];

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-serif text-3xl font-medium text-[#171717]">Studio Overview</h1>
        <p className="text-sm text-[#171717]/65 mt-1">
          Live counts from your Mandinari studio database.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigateTab(kpi.tab)}
            className="bg-white border border-[#171717]/12 p-4 text-left hover:border-[#B69A68] transition-colors"
          >
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#171717]/60">
              {kpi.label}
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-[#171717] tabular-nums">
              {kpi.value}
            </p>
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#171717]/12 p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#171717]/10 pb-3">
          <h2 className="font-serif text-2xl font-medium text-[#171717]">Recent Activity</h2>
          <span className="text-xs text-[#171717]/55 tabular-nums">{activity.length} events</span>
        </div>

        {activity.length === 0 ? (
          <p className="text-sm text-[#171717]/60 py-6">
            No customer requests or studio updates have been recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-[#171717]/10">
            {activity.map((item) => (
              <li key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                <span className="text-[#171717]">{item.summary}</span>
                <span className="text-xs text-[#171717]/55 tabular-nums shrink-0">
                  {new Date(item.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
