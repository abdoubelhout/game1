'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ImageIcon, Palette, Save, Upload, X } from 'lucide-react';
import { api } from '@/lib/api';
import { useTheme } from '@/components/ThemeProvider';

const COLOR_FIELDS: { key: string; label: string; help: string }[] = [
  { key: 'primaryColor', label: 'Primary', help: 'Buttons, progress bar, highlights.' },
  { key: 'primaryDeepColor', label: 'Primary (hover/deep)', help: 'Hover states and gradients.' },
  { key: 'primaryContainerColor', label: 'Primary container', help: 'Soft tinted backgrounds.' },
  { key: 'surfaceLowColor', label: 'Page background', help: 'The page background behind cards.' },
  { key: 'surfaceContainerColor', label: 'Surface border', help: 'Subtle borders and dividers.' },
  { key: 'dangerColor', label: 'Danger', help: 'Wrong matches and time-out states.' },
  { key: 'inkColor', label: 'Text', help: 'Main text color.' },
];

export default function BrandingPage() {
  const { settings, refresh } = useTheme();
  const [form, setForm] = useState<Record<string, string>>({});
  const [logoText, setLogoText] = useState('');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [cardBackMode, setCardBackMode] = useState<'color' | 'image'>('color');
  const [cardBackImageUrl, setCardBackImageUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingCardBack, setUploadingCardBack] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cardBackInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (settings) {
      setForm({
        primaryColor: settings.primaryColor,
        primaryDeepColor: settings.primaryDeepColor,
        primaryContainerColor: settings.primaryContainerColor,
        surfaceLowColor: settings.surfaceLowColor,
        surfaceContainerColor: settings.surfaceContainerColor,
        dangerColor: settings.dangerColor,
        inkColor: settings.inkColor,
      });
      setLogoText(settings.logoText);
      setLogoUrl(settings.logoUrl);
      setCardBackMode(settings.cardBackMode === 'image' ? 'image' : 'color');
      setCardBackImageUrl(settings.cardBackImageUrl);
    }
  }, [settings]);

  const handleLogoUpload = async (file: File) => {
    setUploading(true);
    try {
      const { url } = await api.uploadImage(file);
      setLogoUrl(url);
    } finally {
      setUploading(false);
    }
  };

  const handleCardBackUpload = async (file: File) => {
    setUploadingCardBack(true);
    try {
      const { url } = await api.uploadImage(file);
      setCardBackImageUrl(url);
      setCardBackMode('image');
    } finally {
      setUploadingCardBack(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await api.put('/settings', { ...form, logoText, logoUrl, cardBackMode, cardBackImageUrl }, true);
      await refresh();
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl text-[var(--g1-ink)]">Branding &amp; Colors</h1>
        <p className="mt-1 text-sm text-[var(--g1-ink-muted)]">
          Changes apply instantly to both the player game and this admin console.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="rounded-2xl border border-[var(--g1-border-soft)] bg-white p-6">
          <h2 className="font-display text-lg text-[var(--g1-ink)]">Logo</h2>
          <div className="mt-4 flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl bg-[var(--g1-primary)] text-white">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={api.fileUrl(logoUrl)} alt="Logo" className="h-full w-full object-cover" />
              ) : (
                <span className="font-display text-2xl">{(logoText || 'G').charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleLogoUpload(file);
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--g1-border-soft)] bg-white px-4 py-2 text-xs font-semibold text-[var(--g1-ink)] hover:border-[var(--g1-primary)] hover:text-[var(--g1-primary)] disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Uploading…' : 'Upload logo image'}
              </button>
              {logoUrl && (
                <button
                  type="button"
                  onClick={() => setLogoUrl(null)}
                  className="text-xs font-semibold text-[var(--g1-danger)] hover:underline"
                >
                  Remove logo image (use initial instead)
                </button>
              )}
            </div>
          </div>

          <div className="mt-4">
            <label className="mb-1.5 block text-xs font-semibold text-[var(--g1-ink)]">Brand name</label>
            <input
              type="text"
              value={logoText}
              onChange={(e) => setLogoText(e.target.value)}
              maxLength={32}
              className="h-10 w-full max-w-xs rounded-lg border border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] px-3 text-sm text-[var(--g1-ink)] focus:border-[var(--g1-primary)] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--g1-border-soft)] bg-white p-6">
          <h2 className="font-display text-lg text-[var(--g1-ink)]">Colors</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {COLOR_FIELDS.map((field) => (
              <div key={field.key}>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--g1-ink)]">{field.label}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form[field.key] || '#000000'}
                    onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))}
                    className="h-10 w-12 cursor-pointer rounded-lg border border-[var(--g1-border-soft)] bg-white p-1"
                  />
                  <input
                    type="text"
                    value={form[field.key] || ''}
                    onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))}
                    className="h-10 flex-1 rounded-lg border border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] px-3 font-mono-g1 text-sm text-[var(--g1-ink)] focus:border-[var(--g1-primary)] focus:bg-white focus:outline-none"
                  />
                </div>
                <p className="mt-1 text-[11px] text-[var(--g1-ink-muted)]">{field.help}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--g1-border-soft)] bg-white p-6">
          <h2 className="font-display text-lg text-[var(--g1-ink)]">Card Back</h2>
          <p className="mt-1 text-sm text-[var(--g1-ink-muted)]">
            Choose what players see on the face-down side of every card before it's flipped.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setCardBackMode('color')}
              className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition ${
                cardBackMode === 'color'
                  ? 'border-[var(--g1-primary)] bg-[var(--g1-primary-container)]'
                  : 'border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] hover:border-[var(--g1-primary)]/50'
              }`}
            >
              <span
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  cardBackMode === 'color' ? 'bg-white/70 text-[var(--g1-primary-deep)]' : 'bg-white text-[var(--g1-ink-muted)]'
                }`}
              >
                <Palette className="h-4.5 w-4.5" />
              </span>
              <span>
                <span
                  className={`block text-sm font-semibold ${
                    cardBackMode === 'color' ? 'text-[var(--g1-primary-deep)]' : 'text-[var(--g1-ink)]'
                  }`}
                >
                  Color gradient
                </span>
                <span className="block text-xs text-[var(--g1-ink-muted)]">Uses your brand colors above.</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCardBackMode('image')}
              className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition ${
                cardBackMode === 'image'
                  ? 'border-[var(--g1-primary)] bg-[var(--g1-primary-container)]'
                  : 'border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] hover:border-[var(--g1-primary)]/50'
              }`}
            >
              <span
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  cardBackMode === 'image' ? 'bg-white/70 text-[var(--g1-primary-deep)]' : 'bg-white text-[var(--g1-ink-muted)]'
                }`}
              >
                <ImageIcon className="h-4.5 w-4.5" />
              </span>
              <span>
                <span
                  className={`block text-sm font-semibold ${
                    cardBackMode === 'image' ? 'text-[var(--g1-primary-deep)]' : 'text-[var(--g1-ink)]'
                  }`}
                >
                  Custom image
                </span>
                <span className="block text-xs text-[var(--g1-ink-muted)]">Upload a picture to use instead.</span>
              </span>
            </button>
          </div>

          <div className="mt-4 flex items-center gap-4">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[var(--g1-border-soft)]">
              {cardBackMode === 'image' && cardBackImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={api.fileUrl(cardBackImageUrl)} alt="Card back" className="h-full w-full object-cover" />
              ) : (
                <div className="card-back-gradient flex h-full w-full items-center justify-center text-white">
                  <span className="font-display text-lg">{(logoText || 'V').charAt(0).toUpperCase()}</span>
                </div>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <input
                ref={cardBackInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleCardBackUpload(file);
                }}
              />
              <button
                type="button"
                onClick={() => cardBackInputRef.current?.click()}
                disabled={uploadingCardBack}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--g1-border-soft)] bg-white px-4 py-2 text-xs font-semibold text-[var(--g1-ink)] hover:border-[var(--g1-primary)] hover:text-[var(--g1-primary)] disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploadingCardBack ? 'Uploading…' : cardBackImageUrl ? 'Replace image' : 'Upload image'}
              </button>
              {cardBackImageUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setCardBackImageUrl(null);
                    setCardBackMode('color');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--g1-danger)] hover:underline"
                >
                  <X className="h-3 w-3" />
                  Remove image &amp; use colors
                </button>
              )}
              {cardBackMode === 'image' && !cardBackImageUrl && (
                <p className="text-xs text-[var(--g1-ink-muted)]">
                  Upload an image above — until then the color gradient is shown.
                </p>
              )}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--g1-primary)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--g1-primary-deep)] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving…' : 'Save Branding'}
        </button>
        {saved && (
          <span className="ml-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--g1-success)]">
            <CheckCircle2 className="h-4 w-4" /> Saved
          </span>
        )}
      </form>
    </div>
  );
}
