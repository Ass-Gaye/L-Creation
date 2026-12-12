import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { GalleryItem, PublicBusinessSettings, ServiceItem } from '../types/domain.ts';

interface StorefrontContextValue {
  settings: PublicBusinessSettings | null;
  services: ServiceItem[];
  gallery: GalleryItem[];
  loading: boolean;
  error: string | null;
  currentPath: string;
  searchParams: URLSearchParams;
  navigate: (to: string) => void;
  refreshPublicData: () => Promise<void>;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

export function StorefrontProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<PublicBusinessSettings | null>(null);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [locationHref, setLocationHref] = useState(() => window.location.pathname + window.location.search);

  const loadBootstrap = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) {
        throw new Error('Failed to load studio catalog.');
      }
      const data = await res.json();
      setSettings(data.settings ?? null);
      setServices(Array.isArray(data.services) ? data.services : []);
      setGallery(Array.isArray(data.gallery) ? data.gallery : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load storefront.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    const onPopState = () => {
      setLocationHref(window.location.pathname + window.location.search);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to === window.location.pathname + window.location.search) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', to);
    setLocationHref(to);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const [pathname, search = ''] = locationHref.split('?');
  const currentPath = pathname || '/';
  const searchParams = new URLSearchParams(search);

  return (
    <StorefrontContext.Provider
      value={{
        settings,
        services,
        gallery,
        loading,
        error,
        currentPath,
        searchParams,
        navigate,
        refreshPublicData: loadBootstrap,
      }}
    >
      {children}
    </StorefrontContext.Provider>
  );
}

export function useStorefront() {
  const ctx = useContext(StorefrontContext);
  if (!ctx) {
    throw new Error('useStorefront must be used inside StorefrontProvider');
  }
  return ctx;
}
