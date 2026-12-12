import React from 'react';
import { StorefrontProvider, useStorefront } from './context/StorefrontContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { CollectionsPage } from './pages/CollectionsPage.tsx';
import { ServicesPage } from './pages/ServicesPage.tsx';
import { GalleryPage } from './pages/GalleryPage.tsx';
import { OrderRequestPage } from './pages/OrderRequestPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { QuotePortalPage } from './pages/QuotePortalPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { AdminDashboard } from './pages/admin/AdminDashboard.tsx';

function AppRouter() {
  const { currentPath } = useStorefront();
  const normalized = currentPath.replace(/\/+$/, '') || '/';

  if (normalized === '/admin' || normalized.startsWith('/admin/')) {
    return <AdminDashboard />;
  }

  let page: React.ReactNode;
  if (normalized === '/') {
    page = <HomePage />;
  } else if (normalized === '/about') {
    page = <AboutPage />;
  } else if (normalized === '/collections') {
    page = <CollectionsPage />;
  } else if (normalized === '/services') {
    page = <ServicesPage />;
  } else if (normalized === '/gallery') {
    page = <GalleryPage />;
  } else if (normalized === '/request' || normalized === '/book') {
    page = <OrderRequestPage />;
  } else if (normalized === '/contact') {
    page = <ContactPage />;
  } else if (normalized.startsWith('/quote/')) {
    const token = normalized.slice('/quote/'.length);
    page = token ? <QuotePortalPage token={token} /> : <NotFoundPage />;
  } else {
    page = <NotFoundPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F1E9] text-[#171717]">
      <Navbar />
      <main className="flex-1">{page}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <StorefrontProvider>
      <AppRouter />
    </StorefrontProvider>
  );
}
