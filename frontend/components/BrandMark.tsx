'use client';

import { useRouter } from 'next/navigation';
import { useTheme } from './ThemeProvider';
import { api } from '@/lib/api';

interface BrandMarkProps {
  /** When true, the logo is just a visual mark (used inside the admin
   * console itself). When false (the default, used on the player's game
   * page) clicking the logo is the hidden door into /admin/login. */
  staticMark?: boolean;
}

export function BrandMark({ staticMark = false }: BrandMarkProps) {
  const router = useRouter();
  const { settings } = useTheme();
  const logoText = settings?.logoText || 'Vektor';
  const logoUrl = api.fileUrl(settings?.logoUrl);

  const inner = (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span className="relative inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-[10px] bg-[var(--g1-primary)] text-white shadow-sm">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt={logoText} className="h-full w-full object-cover" />
        ) : (
          <span className="font-display text-xl leading-none tracking-tight">
            {logoText.charAt(0).toUpperCase()}
          </span>
        )}
        {!logoUrl && (
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[var(--g1-accent-blue)]" />
        )}
      </span>
      <span className="font-display text-xl tracking-tight text-[var(--g1-ink)]">
        {logoText}
      </span>
    </span>
  );

  if (staticMark) {
    return <span className="inline-flex items-center shrink-0">{inner}</span>;
  }

  return (
    <button
      type="button"
      onClick={() => router.push('/admin/login')}
      className="inline-flex items-center shrink-0 cursor-pointer focus:outline-none"
      aria-label="Vektor home — admin access"
      title="Psst — click to open the admin console"
    >
      {inner}
    </button>
  );
}
