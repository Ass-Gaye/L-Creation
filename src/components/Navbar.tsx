import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useStorefront } from '../context/StorefrontContext.tsx';

const NAV_LINKS = [
  { label: 'Collections', href: '/collections' },
  { label: 'Services', href: '/services' },
  { label: 'About', href: '/about' },
  { label: 'Gallery', href: '/gallery' },
  { label: 'Contact', href: '/contact' },
];

export function Navbar() {
  const { currentPath, navigate } = useStorefront();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    setMobileOpen(false);
    navigate(href);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F5F1E9]/95 backdrop-blur-sm border-b border-[#171717]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-8">
        {/* Zone 1: Official brand logo emblem */}
        <a
          href="/"
          onClick={(e) => handleNav(e, '/')}
          aria-label="L Creation — Home"
          className="inline-flex items-center shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B69A68]"
        >
          <img
            src="/assets/aistudio/IMG_3727.JPG_352bd30d.jpeg"
            alt="L Creation"
            className="h-12 w-12 sm:h-14 sm:w-14 object-contain mix-blend-multiply"
          />
        </a>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#171717]/75"
        >
          {NAV_LINKS.map((link) => {
            const active = currentPath === link.href;
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleNav(e, link.href)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#171717] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B69A68] ${
                  active ? 'text-[#171717]' : ''
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 bottom-0 h-px bg-[#B69A68] transition-opacity ${
                    active ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA + mobile drawer toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="/request"
            onClick={(e) => handleNav(e, '/request')}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-xs font-medium tracking-[0.08em] uppercase bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B69A68]"
          >
            Request a Custom Design
          </a>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#171717] hover:text-[#B69A68] focus-visible:outline-2 focus-visible:outline-[#B69A68]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#171717]/10 bg-[#F5F1E9] px-4 py-5 space-y-4">
          <nav aria-label="Mobile" className="flex flex-col space-y-3">
            {NAV_LINKS.map((link) => {
              const active = currentPath === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleNav(e, link.href)}
                  className={`py-2 text-base font-medium border-b border-[#171717]/8 ${
                    active ? 'text-[#B69A68]' : 'text-[#171717]'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>
          <a
            href="/request"
            onClick={(e) => handleNav(e, '/request')}
            className="w-full inline-flex items-center justify-center px-5 py-3 text-xs font-medium tracking-[0.08em] uppercase bg-[#171717] text-[#F5F1E9]"
          >
            Request a Custom Design
          </a>
        </div>
      )}
    </header>
  );
}
