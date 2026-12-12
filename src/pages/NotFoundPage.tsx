import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useStorefront } from '../context/StorefrontContext.tsx';

export function NotFoundPage() {
  const { navigate } = useStorefront();

  return (
    <section className="py-24 lg:py-36">
      <div className="max-w-3xl mx-auto px-4 sm:px-8 text-center space-y-6">
        <p className="text-xs uppercase tracking-[0.2em] text-[#B69A68] font-semibold">404</p>
        <h1 className="font-serif text-4xl sm:text-6xl font-medium text-[#171717]">
          Page Not Found
        </h1>
        <p className="text-base text-[#171717]/75 max-w-md mx-auto">
          The page you are looking for may have moved or is no longer available.
        </p>
        <div className="pt-4 flex flex-wrap justify-center gap-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="inline-flex items-center gap-2 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] bg-[#171717] text-[#F5F1E9] hover:bg-[#B69A68] hover:text-[#171717]"
          >
            <span>Return Home</span>
            <ArrowRight className="w-4 h-4" />
          </a>
          <a
            href="/collections"
            onClick={(e) => {
              e.preventDefault();
              navigate('/collections');
            }}
            className="inline-flex items-center gap-2 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] border border-[#171717]/25 hover:border-[#171717]"
          >
            <span>Explore Collections</span>
          </a>
        </div>
      </div>
    </section>
  );
}
