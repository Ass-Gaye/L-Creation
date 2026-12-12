import React, { useMemo, useState } from 'react';
import { Expand } from 'lucide-react';
import { useStorefront } from '../context/StorefrontContext.tsx';
import { ImageWithFallback } from '../components/ImageWithFallback.tsx';
import { LightboxModal } from '../components/LightboxModal.tsx';

export function GalleryPage() {
  const { gallery, loading, navigate } = useStorefront();
  const [filter, setFilter] = useState('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const categories = useMemo(() => {
    const set = Array.from(new Set(gallery.map((g) => g.category)));
    return ['All', ...set];
  }, [gallery]);

  const items = useMemo(() => {
    if (filter === 'All') return gallery;
    return gallery.filter((g) => g.category === filter);
  }, [gallery, filter]);

  return (
    <div className="pb-24">
      <section className="border-b border-[#171717]/10 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-6">
          <p className="text-xs uppercase tracking-[0.2em] text-[#B69A68] font-semibold">
            Visual Archive
          </p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#171717]">
              L Creation Gallery
            </h1>
            <p className="text-xs uppercase tracking-[0.14em] text-[#171717]/60 tabular-nums">
              {items.length} Photographs
            </p>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {categories.map((cat) => {
              const active = filter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`px-4 py-2 text-xs uppercase tracking-[0.12em] font-medium border transition-colors ${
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
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          {loading ? (
            <div className="bg-white border border-[#171717]/10 p-12 text-center text-sm text-[#171717]/60">
              Loading gallery...
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white border border-[#171717]/10 p-12 text-center text-sm text-[#171717]/60">
              No images found for this filter.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {items.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="group relative aspect-[3/4] overflow-hidden bg-white text-left focus-visible:outline-2 focus-visible:outline-[#B69A68]"
                >
                  <ImageWithFallback
                    src={item.imageUrl}
                    alt={item.altText}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-4">
                    <div className="flex justify-end">
                      <span className="w-8 h-8 bg-white/90 text-[#171717] inline-flex items-center justify-center">
                        <Expand className="w-4 h-4" />
                      </span>
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.14em] text-[#B69A68]">
                        {item.category}
                      </p>
                      <p className="font-serif text-lg text-white leading-tight">{item.title}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <LightboxModal
        items={items}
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
