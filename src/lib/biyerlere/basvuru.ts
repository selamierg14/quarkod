/**
 * Biyerlere'de listelenme başvurusunun kuralları — saf, veritabanına
 * dokunmuyor (bkz. admin/(panel)/biyerlere-basvuru).
 */

export const BASVURU_DURUMLARI = {
  bekliyor: "İnceleniyor",
  onaylandi: "Onaylandı",
  reddedildi: "Reddedildi",
} as const;

export type BasvuruDurumu = keyof typeof BASVURU_DURUMLARI;

export function basvuruDurumuMu(deger: string): deger is BasvuruDurumu {
  return deger in BASVURU_DURUMLARI;
}

export const EN_UZUN_BASVURU_NOTU = 500;
export const EN_UZUN_KARAR_NOTU = 500;

/**
 * Sahibin başvuru sayfasında ne göreceği.
 *
 * Modül asıl gerçek: platform modülü elle kapattıysa eski "onaylandı"
 * kaydı sahibi kilitlememeli, yeniden başvurabilmeli. Tersine, modülü
 * başvurusuz açılmış (elle verilmiş) bir hesap zaten listede.
 */
export type BasvuruGorunumu = "listede" | "bekliyor" | "reddedildi" | "basvurabilir";

export function basvuruGorunumu(
  kesfetAcik: boolean,
  basvuru: { durum: string } | null,
): BasvuruGorunumu {
  if (kesfetAcik) return "listede";
  if (basvuru?.durum === "bekliyor") return "bekliyor";
  if (basvuru?.durum === "reddedildi") return "reddedildi";
  return "basvurabilir";
}

/** Serbest metni kırpar, boşsa null; sınırı aşarsa hata metni döner. */
export function notuDogrula(
  ham: FormDataEntryValue | null,
  enUzun: number,
): { ok: true; deger: string | null } | { ok: false; hata: string } {
  const metin = typeof ham === "string" ? ham.trim() : "";
  if (metin.length > enUzun) return { ok: false, hata: `Not en fazla ${enUzun} karakter olabilir.` };
  return { ok: true, deger: metin || null };
}
