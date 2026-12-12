import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  FileText,
  Image,
  Inbox,
  LayoutDashboard,
  LogOut,
  Package,
  Scissors,
  Settings,
} from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from '../../lib/firebase.ts';
import { useStorefront } from '../../context/StorefrontContext.tsx';
import type { OrderRequestRecord } from '../../types/domain.ts';
import { AdminOverviewTab } from './AdminOverviewTab.tsx';
import { AdminOrderRequestsTab } from './AdminOrderRequestsTab.tsx';
import { AdminQuotationsTab } from './AdminQuotationsTab.tsx';
import { AdminOrdersTab } from './AdminOrdersTab.tsx';
import {
  AdminGalleryTab,
  AdminServicesTab,
  AdminSettingsTab,
} from './AdminCatalogTabs.tsx';

const ADMIN_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'order-requests', label: 'Order Requests', icon: Inbox },
  { id: 'quotations', label: 'Quotations', icon: FileText },
  { id: 'orders', label: 'Orders', icon: Package },
  { id: 'gallery', label: 'Gallery', icon: Image },
  { id: 'services', label: 'Services', icon: Scissors },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const;

export function AdminDashboard() {
  const { navigate } = useStorefront();
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [verifiedAdmin, setVerifiedAdmin] = useState<{
    email: string;
    role: string;
    displayName: string | null;
  } | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [checkingRole, setCheckingRole] = useState(false);

  const [activeTab, setActiveTab] = useState<string>('overview');
  const [draftOrderRequestForQuote, setDraftOrderRequestForQuote] =
    useState<OrderRequestRecord | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      setAuthError(null);
      if (!user) {
        setVerifiedAdmin(null);
        return;
      }

      setCheckingRole(true);
      try {
        const res = await authFetch('/api/admin/me');
        const json = await res.json();
        if (!res.ok || json.admin?.role !== 'owner') {
          throw new Error(
            json.error || 'Access restricted: Only the website owner can access Studio Admin.',
          );
        }
        setVerifiedAdmin(json.admin);
      } catch (err) {
        setVerifiedAdmin(null);
        setAuthError(err instanceof Error ? err.message : 'Owner verification failed.');
      } finally {
        setCheckingRole(false);
      }
    });
    return () => unsub();
  }, []);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in was cancelled or failed.');
    }
  };

  if (!authReady || checkingRole) {
    return (
      <div className="min-h-screen bg-[#F5F1E9] flex items-center justify-center p-6">
        <p className="text-sm text-[#171717]/70">Verifying owner session...</p>
      </div>
    );
  }

  if (!firebaseUser || !verifiedAdmin) {
    return (
      <div className="min-h-screen bg-[#F5F1E9] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-[#171717]/15 p-8 sm:p-10 space-y-6">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/IMG_3727.JPG_352bd30d.jpeg"
              alt="L Creation"
              className="w-12 h-12 object-contain border border-[#171717]/10"
            />
            <div>
              <p className="font-serif text-xl font-semibold tracking-[0.1em] text-[#171717]">
                L CREATION
              </p>
              <p className="text-xs text-[#171717]/60">Owner Studio Portal</p>
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="font-serif text-3xl font-medium text-[#171717]">
              Website Owner Sign-In
            </h1>
            <p className="text-sm text-[#171717]/70">
              Access to L Creation Studio Admin is restricted exclusively to the website owner. Sign
              in with the authorized owner Google account to continue.
            </p>
          </div>

          {authError && (
            <div className="border border-[#CE1126]/30 bg-[#CE1126]/5 px-4 py-3 text-sm text-[#CE1126]">
              {authError}
            </div>
          )}

          {firebaseUser && !verifiedAdmin ? (
            <div className="space-y-3">
              <p className="text-xs text-[#171717]/70">
                Signed in as <strong>{firebaseUser.email}</strong> (not an authorized owner account)
              </p>
              <button
                type="button"
                onClick={() => logOut()}
                className="w-full py-3 text-xs font-semibold uppercase tracking-[0.12em] border border-[#171717]/30 hover:border-[#171717]"
              >
                Sign Out &amp; Switch Account
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full py-3.5 text-xs font-semibold uppercase tracking-[0.14em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717]"
            >
              Sign In with Owner Google Account
            </button>
          )}

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-xs uppercase tracking-[0.12em] text-[#171717]/60 hover:text-[#171717]"
            >
              Return to Public Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F1E9] text-[#171717] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-[#171717] text-[#F5F1E9] flex flex-col justify-between">
        <div>
          <div className="p-6 border-b border-white/10 flex items-center justify-between lg:block">
            <div>
              <p className="font-serif text-xl font-semibold tracking-[0.12em]">L CREATION</p>
              <p className="text-xs text-[#B69A68] mt-0.5">Studio Manager</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="lg:mt-3 text-xs text-[#F5F1E9]/65 hover:text-white underline"
            >
              View Public Site
            </button>
          </div>

          <nav aria-label="Admin sections" className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 text-xs uppercase tracking-[0.11em] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#B69A68] text-[#171717] font-semibold'
                      : 'text-[#F5F1E9]/80 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-5 border-t border-white/10 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium truncate">
              {verifiedAdmin.displayName || verifiedAdmin.email}
            </p>
            <p className="text-[11px] text-[#F5F1E9]/55 truncate">{verifiedAdmin.email}</p>
          </div>
          <button
            type="button"
            onClick={() => logOut()}
            aria-label="Sign out"
            className="p-2 text-[#F5F1E9]/70 hover:text-[#B69A68] shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10 max-w-7xl">
        {activeTab === 'overview' && <AdminOverviewTab onNavigateTab={setActiveTab} />}
        {activeTab === 'order-requests' && (
          <AdminOrderRequestsTab
            onCreateQuoteFromRequest={(req) => {
              setDraftOrderRequestForQuote(req);
              setActiveTab('quotations');
            }}
          />
        )}
        {activeTab === 'quotations' && (
          <AdminQuotationsTab
            draftOrderRequest={draftOrderRequestForQuote}
            onClearDraftOrderRequest={() => setDraftOrderRequestForQuote(null)}
            onOrderCreated={() => setActiveTab('orders')}
          />
        )}
        {activeTab === 'orders' && <AdminOrdersTab />}
        {activeTab === 'gallery' && <AdminGalleryTab />}
        {activeTab === 'services' && <AdminServicesTab />}
        {activeTab === 'settings' && <AdminSettingsTab />}
      </main>
    </div>
  );
}
