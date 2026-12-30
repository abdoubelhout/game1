// Suggests a SKU from a product name, in the same style as the seeded
// catalog (e.g. "VK-01", "CP-02"): a 2-letter prefix plus a running number
// that doesn't collide with any SKU already in use. Admins can still edit the
// suggestion by hand before saving.
export function generateSku(name: string, existingSkus: Set<string>): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  let prefix: string;
  if (words.length === 0) {
    prefix = 'PR';
  } else if (words.length === 1) {
    const letters = words[0].replace(/[^a-zA-Z]/g, '').toUpperCase();
    prefix = (letters.slice(0, 2) || 'PR').padEnd(2, 'X');
  } else {
    prefix = words
      .slice(0, 2)
      .map((w) => (w.replace(/[^a-zA-Z]/g, '')[0] || 'X').toUpperCase())
      .join('');
  }

  for (let n = 1; n <= 999; n += 1) {
    const candidate = `${prefix}-${String(n).padStart(2, '0')}`;
    if (!existingSkus.has(candidate.toUpperCase())) return candidate;
  }
  return `${prefix}-${Date.now().toString().slice(-4)}`;
}
