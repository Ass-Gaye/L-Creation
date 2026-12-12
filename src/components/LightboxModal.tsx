import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryItem } from '../types/domain.ts';

interface LightboxModalProps {
  items: GalleryItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
  onRequestDesign?: (item: GalleryItem) => void;
}

export function LightboxModal({
  items,
  activeIndex,
  onClose,
  onChangeIndex,
  onRequestDesign,
}: LightboxModalProps) {
  useEffect(() => {
    if (activeIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % items.length);
      } else if (e.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeIndex, items.length, onChangeIndex, onClose]);

  if (activeIndex === null || !items[activeIndex]) return null;

  const current = items[activeIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.title}
      className="fixed inset-0 z-50 bg-[#171717]/95 text-[#F5F1E9] flex flex-col"
    >
      <div className="flex items-center justify-between px-4 sm:px-8 py-4 border-b border-white/10">
        <div className="text-xs tracking-[0.14em] uppercase text-[#B9AA98] tabular-nums">
          {current.category} · {activeIndex + 1} / {items.length}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close image viewer"
          className="inline-flex items-center justify-center w-11 h-11 text-[#F5F1E9] hover:text-[#B69A68] focus-visible:outline-2 focus-visible:outline-[#B69A68]"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      <div className="flex-1 min-h-0 flex items-center justify-between px-2 sm:px-8 py-6 gap-4">
        <button
          type="button"
          onClick={() => onChangeIndex((activeIndex - 1 + items.length) % items.length)}
          aria-label="Previous look"
          className="inline-flex items-center justify-center w-11 h-11 shrink-0 border border-white/15 hover:border-[#B69A68] hover:text-[#B69A68]"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex-1 min-h-0 h-full flex flex-col lg:flex-row items-center justify-center gap-8 max-w-6xl mx-auto">
          <div className="relative h-full max-h-[68vh] lg:max-h-[78vh] flex items-center justify-center">
            <img
              src={current.imageUrl}
              alt={current.altText}
              referrerPolicy="no-referrer"
              className="max-h-[65vh] lg:max-h-[78vh] w-auto object-contain"
            />
          </div>

          <div className="w-full lg:w-80 shrink-0 space-y-4 text-left">
            <p className="text-xs uppercase tracking-[0.16em] text-[#B69A68]">
              {current.category}
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#F5F1E9]">
              {current.title}
            </h2>
            {current.description && (
              <p className="text-sm leading-relaxed text-[#F5F1E9]/75">{current.description}</p>
            )}
            {onRequestDesign && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestDesign(current);
                  }}
                  className="px-5 py-3 text-xs uppercase tracking-[0.12em] bg-[#B69A68] text-[#171717] font-semibold hover:bg-[#F5F1E9]"
                >
                  Request Custom Design
                </button>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
          aria-label="Next look"
          className="inline-flex items-center justify-center w-11 h-11 shrink-0 border border-white/15 hover:border-[#B69A68] hover:text-[#B69A68]"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
