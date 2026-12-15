import { createHash } from "node:crypto";

/**
 * Biyerlere yorum şikayeti ve engelleme — saf kurallar.
 *
 * NEDEN VAR: App Store kullanıcı içeriği kuralı (1.2), başkalarının
 * yazdığı içeriği gösteren uygulamalardan üç şey istiyor: içeriği şikayet
 * etme, yazanı engelleme ve geliştiricinin şikayete zamanında müdahalesi.
 * Mekan sayfasındaki "doğrulanmış yorumlar" tam olarak böyle bir içerik.
 *
 * YENİ TABLO AÇILMADI: şikayetler denetim kaydına ("biyerlere.sikayet")
 * yazılıyor. Platform yöneticisi onları Denetim kaydında zaten görüyor ve
 * paylaşılan veritabanına göç uygulamadan bu özellik canlıya çıkabiliyor.
 */

/** Şikayet sebepleri — uygulamadaki seçeneklerle aynı anahtarlar. */
export const SIKAYET_SEBEPLERI = {
  uygunsuz: "Uygunsuz ya da hakaret içeriyor",
  spam: "Spam ya da reklam",
  yaniltici: "Yanıltıcı ya da sahte",
  kisisel: "Kişisel bilgi paylaşıyor",
} as const;
export type SikayetSebebi = keyof typeof SIKAYET_SEBEPLERI;

export function sikayetSebebiMi(deger: unknown): deger is SikayetSebebi {
  return typeof deger === "string" && Object.hasOwn(SIKAYET_SEBEPLERI, deger);
}

/**
 * Bu kadar FARKLI kişiden şikayet alan yorum, platform bakana kadar
 * herkesten gizleniyor.
 *
 * Tek şikayette gizlemek, bir kişinin her olumsuz yorumu tek dokunuşla
 * kaldırabilmesi demekti; hiç gizlememek ise müdahalenin tamamen elle
 * olması. Şikayet eden kişi yorumu zaten kendi ekranında hemen
 * görmüyor (uygulama tarafında gizleniyor).
 */
export const GIZLEME_ESIGI = 3;

/** Moderasyon kaydı — denetim kaydındaki satırların ihtiyaç duyulan kısmı. */
export type ModerasyonSatiri = {
  action: string;
  entityId: string | null;
  /** Şikayet satırlarında şikayet edenin kimliği (kullanıcı ya da IP özeti). */
  kimlik: string | null;
  createdAt: Date;
};

/** Mekan sayfasında aranan moderasyon eylemleri. */
export const MODERASYON_EYLEMLERI = [
  "biyerlere.sikayet",
  "biyerlere.yorum.kaldir",
  "biyerlere.sikayet.reddet",
] as const;

/**
 * Herkesten gizlenecek yorumlar.
 *
 * - Platform yorumu kaldırdıysa: gizli.
 * - Yoksa: son "reddet" kararından SONRA gelen, en az `esik` FARKLI
 *   kişiden şikayet varsa gizli. Reddedilen bir yorum, aynı eski
 *   şikayetlerle yeniden gizlenmiyor; yeni şikayetler yeniden sayılıyor.
 */
export function gizlenecekYorumlar(satirlar: ModerasyonSatiri[], esik = GIZLEME_ESIGI): Set<string> {
  const kaldirilan = new Set<string>();
  const sonRet = new Map<string, number>();
  for (const s of satirlar) {
    if (!s.entityId) continue;
    if (s.action === "biyerlere.yorum.kaldir") kaldirilan.add(s.entityId);
    if (s.action === "biyerlere.sikayet.reddet") {
      sonRet.set(s.entityId, Math.max(sonRet.get(s.entityId) ?? 0, s.createdAt.getTime()));
    }
  }

  const kisiler = new Map<string, Set<string>>();
  for (const s of satirlar) {
    if (s.action !== "biyerlere.sikayet" || !s.entityId || !s.kimlik) continue;
    if (s.createdAt.getTime() <= (sonRet.get(s.entityId) ?? 0)) continue;
    const kume = kisiler.get(s.entityId) ?? new Set<string>();
    kume.add(s.kimlik);
    kisiler.set(s.entityId, kume);
  }

  const gizli = new Set(kaldirilan);
  for (const [id, kume] of kisiler) if (kume.size >= esik) gizli.add(id);
  return gizli;
}

/**
 * Yorumu yazan kişinin uygulamaya giden opak kimliği — "engelle" için.
 *
 * Gerçek kullanıcı kimliği gönderilmiyor: yorum listesi, kişileri
 * izlenebilir kılan bir dizine dönüşmemeli. Özet tek yönlü; uygulama
 * yalnızca "bu kişinin yorumlarını bana gösterme" diye saklıyor.
 */
export function yazarKimligi(appUserId: string): string {
  return createHash("sha256").update(`biyerlere-yazar:${appUserId}`).digest("hex").slice(0, 20);
}

export type SikayetDosyasi = {
  entityId: string;
  durum: "bekliyor" | "kaldirildi" | "reddedildi";
  /** Son karardan sonraki (ya da hiç karar yoksa tüm) şikayet sayısı. */
  yeniSikayet: number;
  toplamSikayet: number;
  sebepler: string[];
  sonSikayet: Date;
};

/**
 * Panelin şikayet listesi: denetim satırlarını yorum başına tek dosyada
 * topluyor. Kaldırılan yorum "kaldırıldı" kalır; reddedilmiş bir yorum
 * yeni şikayet gelirse yeniden "bekliyor"a döner.
 */
export function sikayetDosyalari(
  satirlar: (ModerasyonSatiri & { detail: string | null })[],
): SikayetDosyasi[] {
  const gruplar = new Map<string, (ModerasyonSatiri & { detail: string | null })[]>();
  for (const s of satirlar) {
    if (!s.entityId) continue;
    const liste = gruplar.get(s.entityId) ?? [];
    liste.push(s);
    gruplar.set(s.entityId, liste);
  }

  const dosyalar: SikayetDosyasi[] = [];
  for (const [entityId, liste] of gruplar) {
    const sikayetler = liste.filter((s) => s.action === "biyerlere.sikayet");
    if (sikayetler.length === 0) continue;
    const kaldirildi = liste.some((s) => s.action === "biyerlere.yorum.kaldir");
    const sonRet = Math.max(
      0,
      ...liste.filter((s) => s.action === "biyerlere.sikayet.reddet").map((s) => s.createdAt.getTime()),
    );
    const yeni = sikayetler.filter((s) => s.createdAt.getTime() > sonRet);
    const sebepler = Object.values(SIKAYET_SEBEPLERI).filter((metin) =>
      sikayetler.some((s) => s.detail?.includes(metin)),
    );
    dosyalar.push({
      entityId,
      durum: kaldirildi ? "kaldirildi" : yeni.length > 0 ? "bekliyor" : "reddedildi",
      yeniSikayet: yeni.length,
      toplamSikayet: sikayetler.length,
      sebepler,
      sonSikayet: new Date(Math.max(...sikayetler.map((s) => s.createdAt.getTime()))),
    });
  }

  const sira = { bekliyor: 0, reddedildi: 1, kaldirildi: 2 } as const;
  return dosyalar.sort(
    (a, b) => sira[a.durum] - sira[b.durum] || b.sonSikayet.getTime() - a.sonSikayet.getTime(),
  );
}
