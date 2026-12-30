'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Plus, Trash2, Upload } from 'lucide-react';
import { api, Product } from '@/lib/api';

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newSku, setNewSku] = useState('');
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState('');
  const uploadRefs = useRef<Record<number, HTMLInputElement | null>>({});

  const load = async () => {
    const data = await api.get<Product[]>('/products/all', true);
    setProducts(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const flash = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 2000);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newSku.trim()) return;
    setCreating(true);
    try {
      await api.post('/products', { name: newName.trim(), sku: newSku.trim() }, true);
      setNewName('');
      setNewSku('');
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

  const handleDelete = async (id: number) => {
    if (!confirm('Remove this product from the game deck?')) return;
    await api.delete(`/products/${id}`, true);
    await load();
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
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-[var(--g1-border-soft)] bg-white p-5"
      >
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--g1-ink)]">Name</label>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Glide 8K"
            className="h-10 w-44 rounded-lg border border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] px-3 text-sm focus:border-[var(--g1-primary)] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--g1-ink)]">SKU</label>
          <input
            value={newSku}
            onChange={(e) => setNewSku(e.target.value)}
            placeholder="e.g. VK-09"
            className="h-10 w-32 rounded-lg border border-[var(--g1-border-soft)] bg-[var(--g1-surface-low)] px-3 font-mono-g1 text-sm focus:border-[var(--g1-primary)] focus:bg-white focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={creating}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--g1-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--g1-primary-deep)] disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          Add product
        </button>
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
                onClick={() => handleDelete(p.id)}
                className="inline-flex items-center gap-1.5 rounded-full border border-transparent px-3 py-1.5 text-xs font-semibold text-[var(--g1-danger)] hover:border-[var(--g1-danger-bg)] hover:bg-[var(--g1-danger-bg)]/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
