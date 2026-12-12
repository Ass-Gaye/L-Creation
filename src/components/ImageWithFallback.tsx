import React, { useState } from 'react';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  objectPosition?: string;
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  loading = 'lazy',
  objectPosition = 'object-top',
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-[#B9AA98]/25 flex flex-col items-center justify-center p-6 text-center ${className}`}
      >
        <span className="font-serif text-lg text-[#171717]/70">L Creation</span>
        <span className="text-xs text-[#171717]/50 mt-1">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${objectPosition} ${className}`}
    />
  );
}
