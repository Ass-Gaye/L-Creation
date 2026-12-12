import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useStorefront } from '../context/StorefrontContext.tsx';
import { ImageWithFallback } from '../components/ImageWithFallback.tsx';

export function ServicesPage() {
  const { services, loading, navigate } = useStorefront();

  return (
    <div className="pb-24">
      <section className="border-b border-[#171717]/10 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-5">
          <p className="text-xs uppercase tracking-[0.2em] text-[#B69A68] font-semibold">
            Atelier Services
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <h1 className="lg:col-span-7 font-serif text-4xl sm:text-5xl font-medium text-[#171717]">
              Custom Tailoring, Design &amp; Bespoke Craft
            </h1>
            <p className="lg:col-span-5 text-sm sm:text-base leading-relaxed text-[#171717]/75">
              Pricing is determined individually based on your garment design, fabric choice, and
              tailoring specifications. Select a service below to submit a custom order request and
              receive a personalized quotation.
            </p>
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-12">
          {loading ? (
            <div className="bg-white border border-[#171717]/10 p-12 text-center text-sm text-[#171717]/60">
              Loading services...
            </div>
          ) : services.length === 0 ? (
            <div className="bg-white border border-[#171717]/10 p-12 text-center text-sm text-[#171717]/60">
              No services are currently published.
            </div>
          ) : (
            services.map((service, idx) => {
              const reversed = idx % 2 === 1;
              return (
                <article
                  key={service.id}
                  className="bg-white border border-[#171717]/10 grid grid-cols-1 lg:grid-cols-12 items-stretch"
                >
                  <div
                    className={`lg:col-span-5 aspect-[4/5] lg:aspect-auto lg:min-h-[420px] overflow-hidden bg-[#F5F1E9] ${
                      reversed ? 'lg:order-2' : ''
                    }`}
                  >
                    <ImageWithFallback
                      src={service.coverImageUrl}
                      alt={service.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div
                    className={`lg:col-span-7 p-8 sm:p-12 flex flex-col justify-between space-y-6 ${
                      reversed ? 'lg:order-1' : ''
                    }`}
                  >
                    <div className="space-y-4">
                      <p className="text-xs uppercase tracking-[0.18em] text-[#B69A68] font-semibold tabular-nums">
                        {String(idx + 1).padStart(2, '0')} · Personalized Quotation
                      </p>
                      <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
                        {service.title}
                      </h2>
                      <p className="text-base leading-relaxed text-[#171717]/80">
                        {service.fullDescription}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#171717]/10 flex flex-wrap items-center justify-between gap-4">
                      <span className="text-xs text-[#171717]/60">
                        Personalized quote prepared after studio review
                      </span>
                      <a
                        href={`/request?service=${encodeURIComponent(service.slug)}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/request?service=${encodeURIComponent(service.slug)}`);
                        }}
                        className="inline-flex items-center gap-2.5 px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717]"
                      >
                        <span>Request a Quote</span>
                        <ArrowRight className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
