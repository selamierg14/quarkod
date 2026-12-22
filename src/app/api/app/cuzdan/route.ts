import { NextResponse } from "next/server";
import { prisma } from "@/lib/cekirdek/db";
import { MEKAN_OZETI_SECIMI, mekanOzeti } from "@/lib/isletme/gorsel-adres";
import { guncelKupon } from "@/lib/biyerlere/kupon-kod";
import { sadakatDurumuHesapla } from "@/lib/biyerlere/sadakat";
import { appKullaniciGerekli } from "@/lib/kimlik/app-api";
import { KUPON_AKTIF } from "@/lib/biyerlere/kupon";
import {
  gorunurKuponFiltresi,
  SADAKAT_SECIMI,
  sadakatAyari,
} from "@/lib/biyerlere/sadakat-ayar";

export const dynamic = "force-dynamic";

/**
 * Cüzdan: kullanılmamış kuponlar, sadakat damga kartları ve geçmiş kuponlar.
 *
 * Kod her istekte YENİDEN üretiliyor ve 15 dakikalık pencereye bağlı
 * (bkz. lib/kupon-kod.ts). Veritabanında saklanan sabit bir kod olsaydı
 * ekran görüntüsü sonsuza kadar geçerli kalır, tek kupon bir grupta
 * paylaşılırdı.
 */
export async function GET(request: Request) {
  const oturum = await appKullaniciGerekli(request);
  if ("yanit" in oturum) return oturum.yanit;

  const simdi = new Date();

  // Global kupon bayrağı kapalıyken (bkz. lib/biyerlere/kupon.ts) yalnızca
  // SADAKAT kuponları listeleniyor: onları işletme kendisi açtı ve kasada
  // karşılamayı üstlendi (bkz. lib/biyerlere/sadakat-ayar.ts).
  const kuponTuru = gorunurKuponFiltresi(KUPON_AKTIF);

  const [aktifKuponlar, gecmisKuponlar, ziyaretGruplari] = await Promise.all([
    prisma.coupon.findMany({
      where: {
        appUserId: oturum.kullanici.id,
        used: false,
        OR: [{ expiresAt: null }, { expiresAt: { gt: simdi } }],
        ...kuponTuru,
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        discount: true,
        expiresAt: true,
        createdAt: true,
        business: { select: MEKAN_OZETI_SECIMI },
      },
    }),
    // Geçmiş: kullanılmış YA DA süresi dolmuş — "şu an ne kullanabilirim"
    // sorusunun tersi, "elimden ne geçti" dökümü. En yeni 20 kayıt yeterli.
    prisma.coupon.findMany({
      where: {
        appUserId: oturum.kullanici.id,
        OR: [{ used: true }, { expiresAt: { lte: simdi } }],
        ...kuponTuru,
      },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        discount: true,
        used: true,
        usedAt: true,
        expiresAt: true,
        business: { select: MEKAN_OZETI_SECIMI },
      },
    }),
    // Sadakat damga kartı: kullanıcının gittiği ve sadakati AÇIK olan
    // mekanlar. Damga sayımı aşağıda, her mekanın kendi başlangıcından.
    prisma.appVisit.findMany({
      where: {
        appUserId: oturum.kullanici.id,
        business: { sadakatAktif: true },
      },
      distinct: ["businessId"],
      select: {
        business: { select: { ...MEKAN_OZETI_SECIMI, ...SADAKAT_SECIMI } },
      },
    }),
  ]);

  const sadakatliMekanlar = ziyaretGruplari
    .map((z) => ({ isletme: z.business, ayar: sadakatAyari(z.business) }))
    .filter(
      (m): m is typeof m & { ayar: NonNullable<typeof m.ayar> } =>
        m.ayar !== null,
    );
  const damgaSayilari = await Promise.all(
    sadakatliMekanlar.map((m) =>
      prisma.appVisit.count({
        where: {
          appUserId: oturum.kullanici.id,
          businessId: m.isletme.id,
          createdAt: { gte: m.ayar.baslangic },
        },
      }),
    ),
  );

  return NextResponse.json({
    kuponlar: aktifKuponlar.map((k) => {
      const { kod, kalanSaniye } = guncelKupon(k.id, simdi);
      return {
        id: k.id,
        indirim: k.discount,
        sonKullanma: k.expiresAt,
        mekan: mekanOzeti(k.business),
        // Kasada okutulacak kod ve pencerenin bitişine kalan süre.
        // Mobil taraf geri sayımı gösterip süre bitince listeyi yeniliyor.
        kod,
        kodKalanSaniye: kalanSaniye,
      };
    }),
    gecmisKuponlar: gecmisKuponlar.map((k) => ({
      id: k.id,
      indirim: k.discount,
      kullanildi: k.used,
      kullanilmaTarihi: k.usedAt,
      sonKullanma: k.expiresAt,
      mekan: mekanOzeti(k.business),
    })),
    sadakatKartlari: sadakatliMekanlar.map((m, i) => ({
      mekan: mekanOzeti(m.isletme),
      odul: m.ayar.odul,
      ...sadakatDurumuHesapla(damgaSayilari[i], m.ayar.esik),
    })),
  });
}
