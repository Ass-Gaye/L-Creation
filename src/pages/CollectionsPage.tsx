import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useStorefront } from '../context/StorefrontContext.tsx';
import { ImageWithFallback } from '../components/ImageWithFallback.tsx';
import { LightboxModal } from '../components/LightboxModal.tsx';

const COLLECTION_SUMMARIES: Record<string, { heading: string; note: string }> = {
  'Traditional African': {
    heading: 'Traditional African Tailoring',
    note: 'Rich damask, brocade, and embroidered kaftans & agbada robes rooted in West African craftsmanship.',
  },
  'Suits & Formalwear': {
    heading: 'European-Style Suits & Formalwear',
    note: 'Structured blazers, statement tuxedos, and tailored silhouettes balancing crisp structure with bold detailing.',
  },
  'Wedding & Occasion': {
    heading: 'Wedding & Occasion Ensembles',
    note: 'Bespoke bridal, groom, and celebration pieces crafted individually for milestone gatherings.',
  },
  'Contemporary Fashion': {
    heading: 'Contemporary & Streetwear Capsules',
    note: 'Modern cut-and-sew outerwear, wide pleated silhouettes, and custom graphic co-ord sets.',
  },
  'Atelier & Heritage': {
    heading: 'Gambian Heritage & Atelier Studies',
    note: 'Studio craft details, Gambian-flag inspired pieces, and garments photographed directly in the workshop.',
  },
};

export function CollectionsPage() {
  const { gallery, navigate } = useStorefront();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(gallery.map((g) => g.category)));
    return ['All', ...unique];
  }, [gallery]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return gallery;
    return gallery.filter((g) => g.category === selectedCategory);
  }, [gallery, selectedCategory]);

  const activeSummary =
    selectedCategory !== 'All' ? COLLECTION_SUMMARIES[selectedCategory] : undefined;

  return (
    <div className="pb-24">
      <section className="border-b border-[#171717]/10 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-6">
          <p className="text-xs uppercase tracking-[0.2em] text-[#B69A68] font-semibold">
            Curated Lookbook
          </p>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#171717] max-w-2xl">
              Selected Designs &amp; Studio Photography
            </h1>
            <p className="text-sm sm:text-base text-[#171717]/75 max-w-xl">
              Every look below comes directly from L Creation’s portfolio. Pieces are made to order
              or tailored individually—select any look to inspect details or request a custom design.
            </p>
          </div>

          {/* Interactive Category Filter Controls */}
          <div className="pt-4 flex flex-wrap gap-2">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 text-xs uppercase tracking-[0.12em] font-medium whitespace-nowrap transition-colors border ${
                    active
                      ? 'bg-[#171717] text-[#F5F1E9] border-[#171717]'
                      : 'bg-white text-[#171717]/75 border-[#171717]/15 hover:border-[#171717]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-10">
          {activeSummary && (
            <div className="bg-white border border-[#171717]/10 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-serif text-2xl font-medium text-[#171717]">
                  {activeSummary.heading}
                </h2>
                <p className="text-sm text-[#171717]/75">{activeSummary.note}</p>
              </div>
              <a
                href="/request"
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/request?reference=${encodeURIComponent(activeSummary.heading)}`);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717] whitespace-nowrap shrink-0"
              >
                <span>Request a Quote</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {filteredItems.length === 0 ? (
            <div className="bg-white border border-[#171717]/10 p-12 text-center text-sm text-[#171717]/65">
              No looks are currently published in this category.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
              {filteredItems.map((item, idx) => (
                <article key={item.id} className="group flex flex-col">
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="relative aspect-[3/4] overflow-hidden bg-white text-left focus-visible:outline-2 focus-visible:outline-[#B69A68]"
                  >
                    <ImageWithFallback
                      src={item.imageUrl}
                      alt={item.altText}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </button>
                  <div className="pt-4 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs uppercase tracking-[0.14em] text-[#171717]/55">
                        {item.category}
                      </p>
                      <h3 className="font-serif text-xl font-medium text-[#171717]">
                        {item.title}
                      </h3>
                      {item.description && (
                        <p className="text-xs leading-relaxed text-[#171717]/65 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <LightboxModal
        items={filteredItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
        onRequestDesign={(item) =>
          navigate(`/request?reference=${encodeURIComponent(item.title)}`)
        }
      />
    </div>
  );
}
