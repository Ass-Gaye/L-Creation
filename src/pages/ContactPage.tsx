import React from 'react';
import { ArrowRight, ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStorefront } from '../context/StorefrontContext.tsx';
import { SocialLinks } from '../components/Footer.tsx';
import { buildWhatsAppOrderUrl, formatPhoneDisplay } from '../utils/whatsapp.ts';

export function ContactPage() {
  const { settings, navigate } = useStorefront();

  const phoneDisplay = settings
    ? formatPhoneDisplay(settings.phoneCountryCode, settings.phoneNumber)
    : '877498438';

  const whatsappUrl = settings
    ? buildWhatsAppOrderUrl(
        settings,
        'Hello L Creation, I would like to inquire about a custom garment or order request.',
      )
    : null;

  const mapQuery = settings?.mapQuery?.trim() || '13.3703571,-16.6022345';
  const embedMapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&z=15&output=embed`;

  return (
    <div className="pb-24">
      <section className="border-b border-[#171717]/10 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-4">
          <p className="text-xs uppercase tracking-[0.2em] text-[#B69A68] font-semibold">
            Studio &amp; Inquiries
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#171717]">
            Contact L Creation
          </h1>
          <p className="text-base text-[#171717]/75 max-w-2xl">
            Reach our Mandinari studio by email or telephone, or submit a custom tailoring order
            request online.
          </p>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Contact Details */}
          <div className="lg:col-span-6 bg-white border border-[#171717]/10 p-8 sm:p-10 space-y-8">
            <div className="space-y-6">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#171717]/55">Email</p>
                <a
                  href={`mailto:${settings?.email || 'laminmarega28@gmail.com'}`}
                  className="mt-1 inline-flex items-center gap-2.5 font-serif text-2xl text-[#171717] hover:text-[#B69A68]"
                >
                  <Mail className="w-5 h-5 text-[#B69A68]" />
                  <span>{settings?.email || 'laminmarega28@gmail.com'}</span>
                </a>
              </div>

              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#171717]/55">Telephone</p>
                <p className="mt-1 inline-flex items-center gap-2.5 font-serif text-2xl text-[#171717] tabular-nums">
                  <Phone className="w-5 h-5 text-[#B69A68]" />
                  <span>{phoneDisplay}</span>
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#171717]/55">Location</p>
                <p className="mt-1 inline-flex items-center gap-2.5 font-serif text-2xl text-[#171717]">
                  <MapPin className="w-5 h-5 text-[#B69A68]" />
                  <span>{settings?.locationLabel || 'Mandinari, The Gambia'}</span>
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#171717]/70">
                  {settings?.locationNote ||
                    'Map coordinates mark the general Mandinari area rather than an exact studio entrance.'}
                </p>
              </div>
            </div>

            <div className="pt-6 border-t border-[#171717]/10 space-y-4">
              <p className="text-xs uppercase tracking-[0.16em] text-[#171717]/55">
                Follow L Creation
              </p>
              <SocialLinks />
            </div>

            <div className="pt-4 flex flex-wrap gap-3">
              <a
                href="/request"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/request');
                }}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717]"
              >
                <span>Request a Custom Design</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] border border-[#171717]/30 hover:border-[#171717]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Message on WhatsApp</span>
                </a>
              )}
            </div>
          </div>

          {/* Interactive Mandinari Area Map Card */}
          <div className="lg:col-span-6 bg-[#171717] text-[#F5F1E9] p-8 sm:p-10 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-[0.18em] text-[#B69A68] font-semibold">
                Directions · West Coast Region
              </p>
              <h2 className="font-serif text-3xl font-medium">
                {settings?.locationLabel || 'Mandinari, The Gambia'}
              </h2>
              <p className="text-sm leading-relaxed text-[#F5F1E9]/75">
                {settings?.locationNote ||
                  'The map below marks the general Mandinari area. Exact delivery or studio collection details are coordinated directly once your custom order is confirmed.'}
              </p>
            </div>

            <div className="w-full h-64 sm:h-72 border border-white/15 bg-black/30 overflow-hidden">
              <iframe
                title="L Creation — Mandinari Area Map"
                src={embedMapSrc}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full border-0"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
              <div className="text-xs text-[#B9AA98] tabular-nums">
                Area Pin: <span className="text-[#F5F1E9]">{mapQuery}</span>
              </div>

              {settings?.mapsUrl && (
                <a
                  href={settings.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#B69A68] text-[#171717] hover:bg-[#F5F1E9]"
                >
                  <span>Open Directions in Google Maps</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
