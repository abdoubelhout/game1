'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ImagePlus, Plus, Trash2, Upload, X } from 'lucide-react';
import { api, Product } from '@/lib/api';
import { generateSku } from '@/lib/sku';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newSku, setNewSku] = useState('');
  const [skuTouched, setSkuTouched] = useState(false);
  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [newImagePreview, setNewImagePreview] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const uploadRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const newImageInputRef = useRef<HTMLInputElement | null>(null);

  const load = async () => {
    const data = await api.get<Product[]>('/products/all', true);
    setProducts(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  // Cleans up the preview's object URL when it's replaced or on unmount.
  useEffect(() => {
    return () => {
      if (newImagePreview) URL.revokeObjectURL(newImagePreview);
    };
  }, [newImagePreview]);

  const existingSkus = useMemo(() => new Set(products.map((p) => p.sku.toUpperCase())), [products]);

  const flash = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 2000);
  };

  const handleNameChange = (value: string) => {
    setNewName(value);
    if (!skuTouched) {
      setNewSku(value.trim() ? generateSku(value, existingSkus) : '');
    }
  };

  const handleSkuChange = (value: string) => {
    setNewSku(value);
    setSkuTouched(true);
  };

  const handlePickImage = (file: File | null) => {
    setNewImageFile(file);
    setNewImagePreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return file ? URL.createObjectURL(file) : null;
    });
  };

  const canCreate = newName.trim().length > 0 && newSku.trim().length > 0 && !!newImageFile;

  const resetCreateForm = () => {
    setNewName('');
    setNewSku('');
    setSkuTouched(false);
    handlePickImage(null);
    if (newImageInputRef.current) newImageInputRef.current.value = '';
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate || !newImageFile) return;
    setCreating(true);
    try {
      const { url } = await api.uploadImage(newImageFile);
      await api.post('/products', { name: newName.trim(), sku: newSku.trim(), imageUrl: url }, true);
      resetCreateForm();
      await load();
      flash('Product added');
    } finally {
      setCreating(false);
    }
  };

  const handleUpload = async (id: number, file: File) => {
    const { url } = await api.uploadImage(file);
    await api.put(`/products/${id}`, { imageUrl: url }, true);
    await load();
    flash('Image updated');
  };

  const handleToggleActive = async (p: Product) => {
    await api.put(`/products/${p.id}`, { active: !p.active }, true);
    await load();
  };

  const handleRename = async (p: Product, name: string, sku: string) => {
    await api.put(`/products/${p.id}`, { name, sku }, true);
    await load();
  };

  const handleConfirmDelete = async () => {
    if (confirmDeleteId === null) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${confirmDeleteId}`, true);
      setConfirmDeleteId(null);
      await load();
      flash('Product removed');
    } finally {
      setDeleting(false);
    }
  };

  const activeCount = products.filter((p) => p.active).length;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-[var(--g1-ink)]">Product Images</h1>
          <p className="mt-1 text-sm text-[var(--g1-ink-muted)]">
            These are the cards players match. {activeCount} active right now.
          </p>
        </div>
        {message && (
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--g1-success)]">
            <CheckCircle2 className="h-4 w-4" /> {message}
          </span>
        )}
      </div>

      <form
        onSubmit={handleCreate}
        className="flex flex-wrap items-end gap-4 rounded-2xl border border-[var(--g1-border-soft)] bg-white p-5"
      >
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--g1-ink)]">
            Image <span className="text-[var(--g1-danger)]">*</span>
          </label>
          <input
            ref={newImageInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handlePickImage(e.target.files?.[0] || null)}
          />
          {newImagePreview ? (
            <div className="relative h-16 w-16 overflow-hidden rounded-xl border border-[var(--g1-border-soft)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={newImagePreview} alt="New product preview" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => handlePickImage(null)}
                aria-label="Remove selected image"
                className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => newImageInputRef.current?.click()}
              className="flex h-16 w-16 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[var(--g1-border-soft)] text-[var(--g1-ink-muted)] hover:border-[var(--g1-primary)] hover:text-[var(--g1-primary)]"
            >
              <ImagePlus className="h-5 w-5" />
              <span className="text-[9px] font-semibold">Choose</span>
            </button>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--g1-ink)]">
            Name <span className="text-[var(--g1-danger)]">*</span>
          </label>
          <input
            value={newName}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="e.g. Glide 8K"
            className="h-10 w-44 rounded-lg border border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] px-3 text-sm focus:border-[var(--g1-primary)] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--g1-ink)]">
            SKU <span className="font-normal text-[var(--g1-ink-muted)]">(auto)</span>
          </label>
          <input
            value={newSku}
            onChange={(e) => handleSkuChange(e.target.value)}
            placeholder="auto-generated"
            className="h-10 w-32 rounded-lg border border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] px-3 font-mono-g1 text-sm focus:border-[var(--g1-primary)] focus:bg-white focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={creating || !canCreate}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--g1-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--g1-primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          {creating ? 'Adding…' : 'Add product'}
        </button>
        {!canCreate && (
          <p className="w-full text-xs text-[var(--g1-ink-muted)]">An image and a name are required to add a product.</p>
        )}
      </form>

      {loading ? (
        <p className="text-sm text-[var(--g1-ink-muted)]">Loading…</p>
      ) : (
        <div className="space-y-3">
          {products.map((p) => (
            <div
              key={p.id}
              className={`flex flex-wrap items-center gap-4 rounded-2xl border bg-white p-4 ${
                p.active ? 'border-[var(--g1-border-soft)]' : 'border-dashed border-[var(--g1-border-soft)] opacity-60'
              }`}
            >
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[var(--g1-surface-container)]">
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={api.fileUrl(p.imageUrl)} alt={p.name} className="h-full w-full object-cover" />
                ) : null}
              </div>

              <div className="min-w-[160px] flex-1 space-y-1">
                <input
                  defaultValue={p.name}
                  onBlur={(e) => handleRename(p, e.target.value, p.sku)}
                  className="w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold text-[var(--g1-ink)] hover:border-[var(--g1-border-soft)] focus:border-[var(--g1-primary)] focus:outline-none"
                />
                <input
                  defaultValue={p.sku}
                  onBlur={(e) => handleRename(p, p.name, e.target.value)}
                  className="w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 font-mono-g1 text-xs text-[var(--g1-ink-muted)] hover:border-[var(--g1-border-soft)] focus:border-[var(--g1-primary)] focus:outline-none"
                />
              </div>

              <input
                ref={(el) => {
                  uploadRefs.current[p.id] = el;
                }}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleUpload(p.id, file);
                }}
              />
              <button
                type="button"
                onClick={() => uploadRefs.current[p.id]?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--g1-border-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--g1-ink)] hover:border-[var(--g1-primary)] hover:text-[var(--g1-primary)]"
              >
                <Upload className="h-3.5 w-3.5" />
                Image
              </button>

              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--g1-ink-muted)]">
                <input
                  type="checkbox"
                  checked={p.active}
                  onChange={() => handleToggleActive(p)}
                  className="rounded border-[var(--g1-border-soft)] text-[var(--g1-primary)] focus:ring-[var(--g1-primary)]"
                />
                Active
              </label>

              <button
                type="button"
                onClick={() => setConfirmDeleteId(p.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-transparent px-3 py-1.5 text-xs font-semibold text-[var(--g1-danger)] hover:border-[var(--g1-danger-bg)] hover:bg-[var(--g1-danger-bg)]/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteId !== null}
        title="Remove this product?"
        message="It will be removed from the game deck and can't be recovered."
        confirmLabel="Remove"
        danger
        busy={deleting}
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
