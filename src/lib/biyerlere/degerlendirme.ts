/**
 * Uygulama içinden puan ve yorum — saf kurallar.
 *
 * NEDEN VAR: "doğrulanmış yorum" uygulamanın en güçlü vaadi ama yorum
 * yalnızca web anketinden, tarayıcıda Biyerlere oturumu açık kişiden
 * geliyordu. Uygulamada QR okutan kullanıcı ziyaretini doğruluyor ama
 * yorum bırakamıyordu.
 *
 * YORUM BİR ZİYARETE BAĞLI. Kullanıcı yalnızca GPS + QR ile doğrulanmış
 * kendi ziyareti için, ziyaretten sonraki belirli süre içinde ve ziyaret
 * başına BİR KEZ değerlendirme bırakabiliyor. Yorumun "masada oturan
 * kişiden" geldiği iddiası buna dayanıyor.
 */

/** Ziyaretten sonra değerlendirme bırakılabilecek süre. */
export const DEGERLENDIRME_SURESI_SAAT = 24;

/** Yorum metninin üst sınırı — web anketiyle aynı. */
export const EN_UZUN_YORUM = 2000;

export type DegerlendirmeDurumu =
  | { izin: true }
  | { izin: false; neden: "sure-doldu" | "zaten-degerlendirildi" };

export function degerlendirmeDurumu(
  ziyaretTarihi: Date,
  simdi: Date,
  zatenDegerlendirildi: boolean,
): DegerlendirmeDurumu {
  if (zatenDegerlendirildi) return { izin: false, neden: "zaten-degerlendirildi" };
  const gecen = simdi.getTime() - ziyaretTarihi.getTime();
  if (gecen > DEGERLENDIRME_SURESI_SAAT * 60 * 60 * 1000) return { izin: false, neden: "sure-doldu" };
  return { izin: true };
}

export function degerlendirmeRedMesaji(neden: "sure-doldu" | "zaten-degerlendirildi"): string {
  return neden === "sure-doldu"
    ? `Değerlendirme ziyaretten sonraki ${DEGERLENDIRME_SURESI_SAAT} saat içinde bırakılabiliyor.`
    : "Bu ziyaret için değerlendirmeni zaten aldık, teşekkürler.";
}

/** 1–5 arası tam sayı mı. */
export function gecerliPuanMi(deger: unknown): deger is number {
  return typeof deger === "number" && Number.isInteger(deger) && deger >= 1 && deger <= 5;
}

/**
 * İstemciden gelen kategori puanlarını işletmenin tanımlı kategorilerine
 * göre süzer; tanımsız ad ya da geçersiz puan sessizce atılır (web
 * anketiyle aynı kural).
 */
export function kategoriPuanlariniSuz(
  gelen: unknown,
  izinliAdlar: string[],
): Record<string, number> {
  const sonuc: Record<string, number> = {};
  if (!gelen || typeof gelen !== "object" || Array.isArray(gelen)) return sonuc;
  const izinli = new Set(izinliAdlar);
  for (const [ad, deger] of Object.entries(gelen as Record<string, unknown>)) {
    if (izinli.has(ad) && gecerliPuanMi(deger)) sonuc[ad] = deger;
  }
  return sonuc;
}
