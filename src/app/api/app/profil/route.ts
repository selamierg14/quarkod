import { NextResponse } from "next/server";
import { prisma } from "@/lib/cekirdek/db";
import { MEKAN_OZETI_SECIMI, mekanOzeti } from "@/lib/isletme/gorsel-adres";
import {
  ROZETLER,
  ROZET_ANAHTARLARI,
  gecerliRozetMi,
  seviye,
  sonrakiSeviyeyeKalan,
} from "@/lib/biyerlere/rozet";
import { appKullaniciGerekli } from "@/lib/kimlik/app-api";
import { KUPON_AKTIF } from "@/lib/biyerlere/kupon";
import { degerlendirmeDurumu } from "@/lib/biyerlere/degerlendirme";

export const dynamic = "force-dynamic";

/**
 * Profil ekranı: seviye, rozet koleksiyonu ve son ziyaretler.
 *
 * Rozet listesi KAZANILMAYANLARI da içeriyor. Profil ekranının işi
 * yalnızca başarıyı sergilemek değil, bir sonraki hedefi göstermek:
 * "Usta Kaşif — 10 farklı mekan" yazısını gören kullanıcı nereye
 * gideceğini biliyor. Kazanılmamış rozetler `kazanildi: false` ile
 * geliyor, mobil taraf onları soluk gösteriyor.
 */
export async function GET(request: Request) {
  const oturum = await appKullaniciGerekli(request);
  if ("yanit" in oturum) return oturum.yanit;

  const [rozetler, ziyaretler, ziyaretSayisi, kuponSayisi, davetSayisi] = await Promise.all([
    prisma.appBadge.findMany({
      where: { appUserId: oturum.kullanici.id },
      select: { rozet: true, createdAt: true },
    }),
    prisma.appVisit.findMany({
      where: { appUserId: oturum.kullanici.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        createdAt: true,
        business: { select: { ...MEKAN_OZETI_SECIMI, latitude: true, longitude: true } },
      },
    }),
    prisma.appVisit.count({ where: { appUserId: oturum.kullanici.id } }),
    // Kupon kapalıyken sayaç 0; sorgu da atlanıyor (bkz. lib/biyerlere/kupon.ts).
    KUPON_AKTIF
      ? prisma.coupon.count({
          where: { appUserId: oturum.kullanici.id, used: false },
        })
      : Promise.resolve(0),
    prisma.appUser.count({ where: { referredById: oturum.kullanici.id } }),
  ]);

  // Hangi ziyaretler hâlâ değerlendirilebilir: son 24 saat içinde ve
  // ziyaretten sonra o mekana geri bildirim yazılmamış olanlar. Kural
  // /api/app/degerlendirme ile aynı (lib/biyerlere/degerlendirme.ts);
  // listede "Değerlendir" düğmesi açılıp sonra 409 almasın diye.
  const simdi = new Date();
  const adaylar = ziyaretler.filter(
    (z) =>
      degerlendirmeDurumu(z.createdAt, simdi, false).izin,
  );
  const sonGeriBildirimler = adaylar.length
    ? await prisma.feedback.findMany({
        where: {
          appUserId: oturum.kullanici.id,
          businessId: { in: adaylar.map((z) => z.business.id) },
          createdAt: { gte: adaylar[adaylar.length - 1].createdAt },
        },
        select: { businessId: true, createdAt: true },
      })
    : [];
  const degerlendirilebilir = new Set(
    adaylar
      .filter(
        (z) =>
          !sonGeriBildirimler.some(
            (f) => f.businessId === z.business.id && f.createdAt >= z.createdAt,
          ),
      )
      .map((z) => z.id),
  );

  const kazanilanlar = new Map(
    rozetler
      .filter((r) => gecerliRozetMi(r.rozet))
      .map((r) => [r.rozet, r.createdAt]),
  );

  return NextResponse.json({
    kullanici: {
      ...oturum.kullanici,
      seviye: seviye(oturum.kullanici.puan),
      sonrakiSeviyeyeKalan: sonrakiSeviyeyeKalan(oturum.kullanici.puan),
      dogrulanmisZiyaret: ziyaretSayisi,
      ...(KUPON_AKTIF ? { cuzdandakiKupon: kuponSayisi } : {}),
      davetEttigiKisiSayisi: davetSayisi,
    },
    rozetler: ROZET_ANAHTARLARI.map((anahtar) => ({
      anahtar,
      ad: ROZETLER[anahtar].ad,
      aciklama: ROZETLER[anahtar].aciklama,
      puan: ROZETLER[anahtar].puan,
      kazanildi: kazanilanlar.has(anahtar),
      kazanilmaTarihi: kazanilanlar.get(anahtar) ?? null,
    })),
    sonZiyaretler: ziyaretler.map((z) => ({
      id: z.id,
      tarih: z.createdAt,
      mekan: {
        ...mekanOzeti(z.business),
        enlem: z.business.latitude,
        boylam: z.business.longitude,
      },
      degerlendirilebilir: degerlendirilebilir.has(z.id),
    })),
  });
}
