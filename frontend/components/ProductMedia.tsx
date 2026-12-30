'use client';

import { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductMediaProps {
  src?: string | null;
  alt: string;
  className?: string;
}

export function ProductMedia({ src, alt, className = '' }: ProductMediaProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <div className={`relative overflow-hidden bg-[var(--g1-surface-container)] ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[var(--g1-surface-container)] via-[var(--g1-surface-low)] to-[var(--g1-primary-container)] ${className}`}
    >
      <Package className="h-8 w-8 text-[var(--g1-primary)]" strokeWidth={1.6} />
    </div>
  );
}
