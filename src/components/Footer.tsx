import React from 'react';
import { MapPin, Mail, Phone, ArrowUpRight } from 'lucide-react';
import { useStorefront } from '../context/StorefrontContext.tsx';
import { formatPhoneDisplay } from '../utils/whatsapp.ts';

export function SocialLinks({ light = false }: { light?: boolean }) {
  const { settings } = useStorefront();
  const instagram = settings?.instagramUrl || 'https://www.instagram.com/l_creation___fashions/';
  const tiktok = settings?.tiktokUrl || 'https://www.tiktok.com/@l.creation5';
  const facebook = settings?.facebookUrl || 'https://www.facebook.com/share/1RjX5ayTW1/';

  const baseClass = light
    ? 'inline-flex items-center gap-1.5 text-sm text-[#F5F1E9]/80 hover:text-[#B69A68] transition-colors'
    : 'inline-flex items-center gap-1.5 text-sm text-[#171717]/80 hover:text-[#B69A68] transition-colors';

  return (
    <div className="flex flex-wrap items-center gap-5">
      <a href={instagram} target="_blank" rel="noopener noreferrer" className={baseClass}>
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
        <span>Instagram</span>
      </a>
      <a href={tiktok} target="_blank" rel="noopener noreferrer" className={baseClass}>
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
        </svg>
        <span>TikTok</span>
      </a>
      <a href={facebook} target="_blank" rel="noopener noreferrer" className={baseClass}>
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
        <span>Facebook</span>
      </a>
    </div>
  );
}

export function Footer() {
  const { settings, navigate } = useStorefront();

  const handleNav = (e: React.MouseEvent, to: string) => {
    e.preventDefault();
    navigate(to);
  };

  const phoneDisplay = settings
    ? formatPhoneDisplay(settings.phoneCountryCode, settings.phoneNumber)
    : '877498438';

  return (
    <footer className="bg-[#171717] text-[#F5F1E9] border-t border-[#171717]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-4 bg-white p-2.5 border border-[#B9AA98]/40">
              <img
                src="/assets/aistudio/IMG_3727.JPG_352bd30d.jpeg"
                alt="L Creation Official Emblem"
                className="w-14 h-14 object-contain"
              />
              <div className="pr-2">
                <p className="font-serif text-lg font-semibold tracking-[0.12em] text-[#171717]">
                  L CREATION
                </p>
                <p className="text-xs text-[#171717]/70">Mandinari, The Gambia · Est. 2020</p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[#F5F1E9]/75 max-w-md">
              Independent Gambian fashion house founded by Lamin Marega, uniting traditional West
              African tailoring with contemporary European-inspired silhouettes.
            </p>
            <div className="flex items-center gap-2 pt-1" aria-hidden="true">
              <span className="h-0.5 w-6 bg-[#CE1126]" />
              <span className="h-0.5 w-6 bg-[#0C1C8C]" />
              <span className="h-0.5 w-6 bg-[#3A7728]" />
            </div>
          </div>

          {/* Explore Links */}
          <div className="md:col-span-3 space-y-4">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.15em] text-[#B69A68]">
              Explore
            </h2>
            <ul className="space-y-2.5 text-sm text-[#F5F1E9]/80">
              <li>
                <a href="/" onClick={(e) => handleNav(e, '/')} className="hover:text-[#B69A68]">
                  Home
                </a>
              </li>
              <li>
                <a href="/collections" onClick={(e) => handleNav(e, '/collections')} className="hover:text-[#B69A68]">
                  Collections
                </a>
              </li>
              <li>
                <a href="/services" onClick={(e) => handleNav(e, '/services')} className="hover:text-[#B69A68]">
                  Services
                </a>
              </li>
              <li>
                <a href="/about" onClick={(e) => handleNav(e, '/about')} className="hover:text-[#B69A68]">
                  About Lamin Marega
                </a>
              </li>
              <li>
                <a href="/gallery" onClick={(e) => handleNav(e, '/gallery')} className="hover:text-[#B69A68]">
                  Gallery
                </a>
              </li>
              <li>
                <a href="/request" onClick={(e) => handleNav(e, '/request')} className="hover:text-[#B69A68]">
                  Request a Custom Design
                </a>
              </li>
            </ul>
          </div>

          {/* Contact & Social */}
          <div className="md:col-span-4 space-y-4">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.15em] text-[#B69A68]">
              Atelier &amp; Contact
            </h2>
            <div className="space-y-3 text-sm text-[#F5F1E9]/80">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 mt-0.5 text-[#B69A68] shrink-0" />
                <span>{settings?.locationLabel || 'Mandinari, The Gambia'}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#B69A68] shrink-0" />
                <a
                  href={`mailto:${settings?.email || 'laminmarega28@gmail.com'}`}
                  className="hover:text-[#B69A68]"
                >
                  {settings?.email || 'laminmarega28@gmail.com'}
                </a>
              </p>
              <p className="flex items-center gap-2.5 tabular-nums">
                <Phone className="w-4 h-4 text-[#B69A68] shrink-0" />
                <span>{phoneDisplay}</span>
              </p>
              {settings?.mapsUrl && (
                <a
                  href={settings.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.12em] text-[#B69A68] hover:underline pt-1"
                >
                  <span>Directions to Mandinari</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
            <div className="pt-2">
              <SocialLinks light />
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#F5F1E9]/55">
          <p>
            © {new Date().getFullYear()} L Creation · Founded by Lamin Marega · Brand of the Year
            2026, Gambia Fashion Awards
          </p>
          <a
            href="/admin"
            onClick={(e) => handleNav(e, '/admin')}
            className="hover:text-[#F5F1E9] transition-colors"
          >
            Studio Administration
          </a>
        </div>
      </div>
    </footer>
  );
}
