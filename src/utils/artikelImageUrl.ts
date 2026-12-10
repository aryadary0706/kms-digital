/** URL cover artikel: backend menyimpan nama file, disajikan statis di `/images`. */
export function artikelImageUrl(image?: string | null): string | null {
  if (!image) return null;
  if (/^(https?:|data:|blob:)/.test(image)) return image;
  const base = (import.meta.env.VITE_BASE_URL ?? '').replace(/\/+$/, '');
  return `${base}/images/${image.replace(/^\/+/, '')}`;
}