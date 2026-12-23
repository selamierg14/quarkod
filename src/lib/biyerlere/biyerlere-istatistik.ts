import "server-only";
import { prisma } from "../cekirdek/db";
import { ZIYARET_PUANI, ANKET_KATILIM_PUANI } from "./ziyaret";
import { KUPON_AKTIF } from "./kupon";

export type BiyerlereIstatistik = {
  goruntuleme: number;
  yolTarifi: number;
  kuponKullanildi: number;
  puanVerildi: number;
};

/**
 * Admin panosundaki "Biyerlere bu hafta" kartının ham verisi.
 *
 * Son 7 gün: panonun diğer kartları da aynı pencereyi kullanıyor (bkz.
 * page.tsx'teki `son7`), tutarlı bir "bu hafta" tanımı için.
 *
 * "Puan verildi" yalnızca BU işletmeye doğrudan atfedilebilen puanları
 * sayıyor — doğrulanmış ziyaret (ZIYARET_PUANI) ve masa anketi
 * (ANKET_KATILIM_PUANI). Rozet/rota/davet puanları kasıtlı DIŞARIDA:
 * onlar tek bir işletmeye değil kullanıcının genel Biyerlere geçmişine
 * bağlı, bir işletmenin "bu hafta ne kazandırdı" sorusuna yanlış cevap
 * verirdi.
 */
export async function biyerlereIstatistikGetir(businessIds: string[]): Promise<BiyerlereIstatistik> {
  if (businessIds.length === 0) {
    return { goruntuleme: 0, yolTarifi: 0, kuponKullanildi: 0, puanVerildi: 0 };
  }

  const yediGunOnce = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [etkilesimler, kuponKullanildi, ziyaretSayisi, anketPuanliSayisi] = await Promise.all([
    prisma.mekanEtkilesim.groupBy({
      by: ["tur"],
      where: { businessId: { in: businessIds }, createdAt: { gte: yediGunOnce } },
      _count: true,
    }),
    // Kupon kapalı: panelde "kupon kullanıldı" sayacı hep 0 kalıyor
    // (bkz. lib/biyerlere/kupon.ts).
    KUPON_AKTIF
      ? prisma.coupon.count({
          where: {
            businessId: { in: businessIds },
            used: true,
            usedAt: { gte: yediGunOnce },
          },
        })
      : Promise.resolve(0),
    prisma.appVisit.count({
      where: { businessId: { in: businessIds }, createdAt: { gte: yediGunOnce } },
    }),
    prisma.feedback.count({
      where: {
        businessId: { in: businessIds },
        appUserId: { not: null },
        createdAt: { gte: yediGunOnce },
      },
    }),
  ]);

  const goruntuleme = etkilesimler.find((e) => e.tur === "goruntuleme")?._count ?? 0;
  const yolTarifi = etkilesimler.find((e) => e.tur === "yolTarifi")?._count ?? 0;

  return {
    goruntuleme,
    yolTarifi,
    kuponKullanildi,
    puanVerildi: ziyaretSayisi * ZIYARET_PUANI + anketPuanliSayisi * ANKET_KATILIM_PUANI,
  };
}

/** Bir dönemin Biyerlere sayıları — panel → Biyerlere sayfasındaki özet. */
export type DonemSayilari = {
  goruntuleme: number;
  yolTarifi: number;
  /** Doğrulanmış (karekodlu) ziyaret sayısı. */
  ziyaret: number;
  /** O ziyaretleri yapan farklı kişi sayısı. */
  ziyaretci: number;
  yeniFavori: number;
  yeniYorum: number;
  /** Dönemdeki uygulama yorumlarının ortalama puanı; yorum yoksa null. */
  ortalamaPuan: number | null;
};

export type DonemOzeti = {
  gun: number;
  simdi: DonemSayilari;
  onceki: DonemSayilari;
  /** Dönemden bağımsız, bugünkü toplam favori. */
  toplamFavori: number;
};

const GUN_MS = 24 * 60 * 60 * 1000;

async function donemSayilari(businessId: string, bas: Date, son: Date): Promise<DonemSayilari> {
  const aralik = { gte: bas, lt: son };
  const [etkilesimler, ziyaret, ziyaretciler, yeniFavori, yorumlar] = await Promise.all([
    prisma.mekanEtkilesim.groupBy({
      by: ["tur"],
      where: { businessId, createdAt: aralik },
      _count: true,
    }),
    prisma.appVisit.count({ where: { businessId, createdAt: aralik } }),
    prisma.appVisit.groupBy({ by: ["appUserId"], where: { businessId, createdAt: aralik } }),
    prisma.appFavorite.count({ where: { businessId, createdAt: aralik } }),
    prisma.feedback.aggregate({
      where: { businessId, appUserId: { not: null }, createdAt: aralik },
      _count: true,
      _avg: { overallRating: true },
    }),
  ]);
  return {
    goruntuleme: etkilesimler.find((e) => e.tur === "goruntuleme")?._count ?? 0,
    yolTarifi: etkilesimler.find((e) => e.tur === "yolTarifi")?._count ?? 0,
    ziyaret,
    ziyaretci: ziyaretciler.length,
    yeniFavori,
    yeniYorum: yorumlar._count,
    ortalamaPuan: yorumlar._count > 0 ? yorumlar._avg.overallRating : null,
  };
}

/**
 * Son `gun` gün ve ondan önceki aynı uzunlukta dönem.
 *
 * Önceki dönem, sayının tek başına söylemediği şeyi söylüyor: "84
 * görüntülenme" iyi mi kötü mü, ancak geçen ayla yan yana anlam kazanıyor.
 * Reklam satılmaya başladığında işletmenin "bana ne kazandırdı" sorusunun
 * cevabı da bu ekran.
 */
export async function biyerlereDonemOzeti(businessId: string, gun = 30): Promise<DonemOzeti> {
  const simdi = new Date();
  const bas = new Date(simdi.getTime() - gun * GUN_MS);
  const oncekiBas = new Date(bas.getTime() - gun * GUN_MS);
  const [simdiSayilar, oncekiSayilar, toplamFavori] = await Promise.all([
    donemSayilari(businessId, bas, simdi),
    donemSayilari(businessId, oncekiBas, bas),
    prisma.appFavorite.count({ where: { businessId } }),
  ]);
  return { gun, simdi: simdiSayilar, onceki: oncekiSayilar, toplamFavori };
}
