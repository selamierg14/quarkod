/**
 * Mekan fotoğraf galerisi — saf kurallar.
 *
 * Fotoğraflar logo ve kapak gibi data URI olarak saklanıyor (dış depolama
 * servisi yok); tarayıcıda ~1200px'e küçültülüp yükleniyor.
 */

/** Mekan başına en fazla fotoğraf. Galeri bir vitrin, albüm değil. */
export const EN_FAZLA_FOTOGRAF = 8;

/** Data URI'nin üst sınırı (base64 metin uzunluğu, ~1.1 MB bayt). */
export const EN_BUYUK_VERI = 1_500_000;

/** Kabul edilen tipler — SVG bilerek yok (betik taşıyabilir). */
export const GALERI_TIPLERI = ["image/jpeg", "image/png", "image/webp"] as const;

export type GaleriDogrulama = { ok: true } | { ok: false; hata: string };

export function galeriVerisiDogrula(veri: string): GaleriDogrulama {
  if (!veri) return { ok: false, hata: "Fotoğraf seçin." };
  if (veri.length > EN_BUYUK_VERI) {
    return { ok: false, hata: "Fotoğraf çok büyük. Daha küçük bir dosya deneyin." };
  }
  const eslesme = /^data:(image\/[\w+.-]+);base64,[A-Za-z0-9+/=\s]+$/.exec(veri);
  if (!eslesme || !(GALERI_TIPLERI as readonly string[]).includes(eslesme[1])) {
    return { ok: false, hata: "Yalnızca JPEG, PNG ya da WebP yüklenebilir." };
  }
  return { ok: true };
}

/** Herkese açık fotoğraf adresi (bkz. app/g/foto/[id]). */
export function galeriAdresi(id: string): string {
  return `/g/foto/${id}`;
}
