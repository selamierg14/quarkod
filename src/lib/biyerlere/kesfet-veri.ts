import "server-only";
import { trIcerir } from "@/lib/cekirdek/text";
import { prisma } from "../cekirdek/db";
import { sponsorMu } from "./sponsorluk";
import { duyuruAktifMi, duyuruDurumu, duyuruTuru, type DuyuruTuru } from "../isletme/duyuru";
import { ozellikleriCoz } from "./mekan";
import { duyuruGorselAdresi, gorselAdresi, urunGorselAdresi } from "../isletme/gorsel-adres";
import { parseAlerjenler, parseOzelBilesenler, parseTags } from "../isletme/menu";
import { listeyiSirala, mekanlariSuz, sinirKutusu, type KesfetSorgusu } from "./kesfet";
import {
  GUNLER,
  GUN_ADLARI,
  acikMi,
  gunMetni,
  saatleriCoz,
} from "../isletme/calisma-saati";
import { EN_FAZLA_FOTOGRAF, galeriAdresi } from "./galeri";
import { SADAKAT_SECIMI, sadakatAyari } from "./sadakat-ayar";
import { MODERASYON_EYLEMLERI, gizlenecekYorumlar, yazarKimligi } from "./sikayet";

/** Mekan sayfasında gösterilen doğrulanmış yorum sayısı. */
const YORUM_SAYISI = 12;

/**
 * Keşfet listesi ve mekan detayının veri katmanı.
 *
 * `/api/app/mekanlar*` (mobil/native istemciler için JSON uç) ve Biyerlere
 * web sayfaları (`src/app/(biyerlere)/**`) AYNI sorguyu iki kez yazmasın
 * diye buradan besleniyor. Next.js'te bir Server Component'in kendi
 * API'sini `fetch` ile çağırması (ekstra bir HTTP turu, kendi kendine
 * istek) önerilmez — ikisi de doğrudan bu fonksiyonları çağırıyor.
 *
 * Görünürlük kuralı ÜÇÜ BİRDEN sağlanmalı (bkz. api/app/mekanlar/route.ts
 * ve mekanlar/[slug]/route.ts'in eski hâlindeki aynı yorum):
 *   1. Hesabın "kesfet" modülü açık,
 *   2. Hesap aktif ve aboneliği dolmamış,
 *   3. Sahibi aktif (askıya alınmış tek sahibi olan işletme görünmemeli).
 */

export const GORUNURLUK_KOSULU = (simdi: Date) => ({
  active: true,
  OR: [{ expiresAt: null }, { expiresAt: { gt: simdi } }],
  users: {
    some: { role: "owner" as const, active: true, moduller: { has: "kesfet" } },
  },
});

export type MekanOzet = {
  id: string;
  slug: string;
  ad: string;
  tur: string;
  adres: string | null;
  logoUrl: string | null;
  kapakUrl: string | null;
  markaRengi: string;
  instagram: string | null;
  konum: { enlem: number | null; boylam: number | null };
  mesafeMetre: number | null;
  fiyatSegmenti: string | null;
  ozellikler: string[];
  /**
   * "şu an açık mı" — keşfet ve haritadaki en görünür bilgi.
   *
   * `bilinmiyor` ile `kapali` AYRI: saati girilmemiş bir mekana "kapalı"
   * demek yalan söylemek ve kullanıcıyı o mekandan vazgeçirmek olur.
   */
  acik: "acik" | "kapali" | "bilinmiyor";
  /** Kapalıysa "yarın 09:00" gibi bir ipucu; yoksa null. */
  sonrakiAcilis: string | null;
  puan: number | null;
  degerlendirmeSayisi: number;
  /** Bu hafta satın alınmış hero banner sponsorluğu (bkz. admin/sponsorlar). */
  sponsorluMu: boolean;
  etkinlikler: {
    id: string;
    baslik: string;
    aciklama: string | null;
    gorselUrl: string | null;
    baslangic: Date | null;
    bitis: Date | null;
    tur: DuyuruTuru;
  }[];
};

export type EtkinlikOzet = {
  id: string;
  baslik: string;
  aciklama: string | null;
  gorselUrl: string | null;
  baslangic: Date | null;
  bitis: Date | null;
  tur: DuyuruTuru;
  mekan: { id: string; slug: string; ad: string; logoUrl: string | null; markaRengi: string };
};

/**
 * `/etkinlikler` takviminin ham verisi — TÜM görünür mekanların duyuru/
 * etkinlik akışını tek bir listede topluyor. `mekanlariGetir` her mekanın
 * KENDİ duyurularını döndürüyordu; burası bunun tersi: tek bir mekan değil,
 * tüm şehrin akışı.
 *
 * BİLEREK `duyuruAktifMi`'yi KULLANMIYOR: o fonksiyon "şu an mekanda canlı
 * mı" sorusuna cevap veriyor (mekan profilindeki "Bu haftaki etkinlikler"
 * için doğru soru bu), ileri tarihli bir duyuruyu henüz başlamadığı için
 * ELİYOR. Ama bir TAKVİMİN bütün amacı "yaklaşan ne var" — ileri tarihli
 * bir etkinliği göstermemek takvimi işlevsiz kılardı. Burada tek kural:
 * bitmemiş olmak (bitis yoksa ya da hâlâ gelecekte).
 */
export async function etkinlikleriGetir(): Promise<EtkinlikOzet[]> {
  const simdi = new Date();

  const isletmeler = await prisma.business.findMany({
    where: {
      account: GORUNURLUK_KOSULU(simdi),
      duyurular: { some: { aktif: true } },
    },
    select: {
      id: true,
      slug: true,
      name: true,
      logoUrl: true,
      brandColor: true,
      duyurular: {
        where: { aktif: true },
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          baslik: true,
          aciklama: true,
          imageUrl: true,
          baslangic: true,
          tur: true,
          bitis: true,
          aktif: true,
        },
      },
    },
    take: 200,
  });

  const etkinlikler = isletmeler.flatMap((m) =>
    m.duyurular
      // "Bitmemiş" = panelin "Süresi doldu" demediği; bitiş günü dahil
      // (bkz. lib/isletme/duyuru.ts). Ham an karşılaştırması duyuruyu son
      // gününün 03:00'ünde düşürüyordu.
      .filter((d) => duyuruDurumu(d, simdi) !== "suresi-doldu")
      .map((d) => ({
        id: d.id,
        baslik: d.baslik,
        aciklama: d.aciklama,
        gorselUrl: duyuruGorselAdresi(d.id, d.imageUrl),
        tur: duyuruTuru(d.tur),
        baslangic: d.baslangic,
        bitis: d.bitis,
        mekan: {
          id: m.id,
          slug: m.slug,
          ad: m.name,
          logoUrl: gorselAdresi(m.id, "logo", m.logoUrl),
          markaRengi: m.brandColor,
        },
      })),
  );

  // Tarihi belli olanlar en yakın tarihe göre öne, tarihsiz (süresiz)
  // duyurular en sona — "bu hafta ne var" sorusuna cevap veren bir takvim.
  etkinlikler.sort((a, b) => {
    if (a.baslangic && b.baslangic) return a.baslangic.getTime() - b.baslangic.getTime();
    if (a.baslangic) return -1;
    if (b.baslangic) return 1;
    return 0;
  });

  return etkinlikler;
}

/** Keşfet listesi — StoriesBar, HeroBanner ve MekanKarti'nin ham verisi. */
export async function mekanlariGetir(
  sorgu: KesfetSorgusu,
): Promise<{ adet: number; mekanlar: MekanOzet[] }> {
  const simdi = new Date();
  const kutu = sorgu.konum ? sinirKutusu(sorgu.konum, sorgu.yaricapMetre) : null;

  const isletmeler = await prisma.business.findMany({
    where: {
      latitude: { not: null },
      longitude: { not: null },
      account: GORUNURLUK_KOSULU(simdi),
      ...(sorgu.arama
        ? { AND: [{ OR: trIcerir("name", sorgu.arama) }] }
        : {}),
      ...(kutu
        ? {
            latitude: { gte: kutu.enlemMin, lte: kutu.enlemMax },
            longitude: { gte: kutu.boylamMin, lte: kutu.boylamMax },
          }
        : {}),
    },
    select: {
      id: true,
      slug: true,
      name: true,
      type: true,
      address: true,
      logoUrl: true,
      coverUrl: true,
      brandColor: true,
      instagramUrl: true,
      latitude: true,
      longitude: true,
      priceSegment: true,
      mekanOzellikleri: true,
      calismaSaatleri: true,
      sponsorHaftasi: true,
      createdAt: true,
      duyurular: {
        where: { aktif: true },
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          baslik: true,
          aciklama: true,
          imageUrl: true,
          baslangic: true,
          tur: true,
          bitis: true,
          aktif: true,
        },
      },
      _count: { select: { feedbacks: true } },
    },
    take: 200,
  });

  const puanlar = await prisma.feedback.groupBy({
    by: ["businessId"],
    where: { businessId: { in: isletmeler.map((b) => b.id) } },
    _avg: { overallRating: true },
  });
  const puanHaritasi = new Map(puanlar.map((p) => [p.businessId, p._avg.overallRating]));

  const suzulmus = mekanlariSuz(isletmeler, sorgu);

  const liste = suzulmus.map((m) => ({
      id: m.id,
      slug: m.slug,
      ad: m.name,
      tur: m.type,
      adres: m.address,
      logoUrl: gorselAdresi(m.id, "logo", m.logoUrl),
      kapakUrl: gorselAdresi(m.id, "kapak", m.coverUrl),
      markaRengi: m.brandColor,
      instagram: m.instagramUrl,
      konum: { enlem: m.latitude, boylam: m.longitude },
      mesafeMetre: m.mesafeMetre,
      fiyatSegmenti: m.priceSegment,
      ozellikler: ozellikleriCoz(m.mekanOzellikleri),
      ...acikOzeti(m.calismaSaatleri, simdi),
      puan: puanHaritasi.get(m.id) ?? null,
      degerlendirmeSayisi: m._count.feedbacks,
      sponsorluMu: sponsorMu(m.sponsorHaftasi, simdi),
      eklenme: m.createdAt,
      etkinlikler: m.duyurular
        .filter((d) => duyuruAktifMi(d))
        .map((d) => ({
          id: d.id,
          baslik: d.baslik,
          aciklama: d.aciklama,
          gorselUrl: duyuruGorselAdresi(d.id, d.imageUrl),
        tur: duyuruTuru(d.tur),
          baslangic: d.baslangic,
          bitis: d.bitis,
        })),
    }));

  /**
   * "Şimdi açık" süzgeci BURADA, listenin kurulmasından sonra.
   *
   * Sebebi `acik` alanının veritabanından gelmemesi: ham saat metni
   * (`calismaSaatleri`) o anki zamana göre çözülünce ortaya çıkıyor.
   * Süzgeci `mekanlariSuz` içine koymak, saf ve test edilebilir bir
   * fonksiyonu "şu an saat kaç" sorusuna bağımlı kılardı.
   *
   * "bilinmiyor" olanlar DA eleniyor. Saatini girmemiş bir mekanı "açık"
   * saymak, kullanıcıyı kapalı bir kapıya göndermek demek; filtrenin
   * verdiği sözü tutan tek davranış bu.
   */
  const acikSuzulmus = sorgu.yalnizcaAcik ? liste.filter((m) => m.acik === "acik") : liste;
  // `eklenme` yalnızca sıralama için; istemciye gitmiyor.
  const sonuc = listeyiSirala(acikSuzulmus, sorgu.siralama).map((m) => {
    // `eklenme` yalnızca sıralama için; yanıta girmiyor.
    const { eklenme, ...kalan } = m;
    void eklenme;
    return kalan;
  });

  return { adet: sonuc.length, mekanlar: sonuc };
}

export type MekanDetay = MekanOzet & {
  menu: {
    fiyatGuncelleme: Date | null;
    bolumler: {
      id: string;
      ad: string;
      urunler: {
        id: string;
        ad: string;
        aciklama: string | null;
        fiyatKurus: number | null;
        gorselUrl: string | null;
        etiketler: string[];
        tukendi: boolean;
        icindekiler: string | null;
        kaloriKcal: number | null;
        alerjenler: string[];
        ozelBilesenler: string[];
        bilgilerDogrulandi: boolean;
      }[];
    }[];
  };
  siparisLinkleri: {
    yemeksepeti: string | null;
    getir: string | null;
    trendyol: string | null;
    migros: string | null;
  };
  /** +905XXXXXXXXX — hem "Ara" hem "WhatsApp'ta yaz" düğmesi bunu kullanır. */
  telefon: string | null;
  /** Biyerlere Plus üyelerine günde bir ücretsiz kahve veren anlaşmalı mekan mı. */
  biyerlerePlusOrtagi: boolean;
  /**
   * Uygulamadan masa ayırtılabiliyor mu.
   *
   * İşletme anahtarı (Business.rezervasyonAcik) tek başına yetmiyor:
   * kat planında hiç masa yoksa müsait saat listesi de boş çıkar ve
   * kullanıcı "Masa ayırt" düğmesine dokunup boş bir ekranla karşılaşır.
   * O yüzden karar burada, veriyle birlikte veriliyor.
   */
  rezervasyonAcik: boolean;
  /** Galeri fotoğraflarının adresleri, panelde dizilen sırayla (en fazla 8). */
  fotograflar: string[];
  /**
   * Sadakat damga kartı — yalnızca işletme açtıysa (bkz. sadakat-ayar.ts).
   * Mekan sayfası "10 ziyarette bir ücretsiz kahve" bilgisini buradan
   * gösteriyor; kapalıysa null ve hiçbir şey vaat edilmiyor.
   */
  sadakat: { esik: number; odul: string } | null;
  /**
   * %100 doğrulanmış masa yorumları — yalnızca anketi dolduran kişi AYNI
   * ANDA Biyerlere'ye de girişliyse (bkz. Feedback.appUserId, lib/davet.ts
   * DEĞİL, submitFeedback'teki appJeton bağlantısı). Girişsiz bırakılan
   * anketler burada hiç görünmez — "doğrulanmış" iddiası ancak kimliği
   * bilinen biri için anlamlı.
   */
  acik: "acik" | "kapali" | "bilinmiyor";
  sonrakiAcilis: string | null;
  haftalikSaatler: { gun: string; ad: string; metin: string }[];
  dogrulanmisYorumlar: {
    id: string;
    isim: string;
    /** Yazanın opak kimliği — uygulamadaki "engelle" için (bkz. sikayet.ts). */
    yazar: string;
    yorum: string;
    puan: number;
    tarih: Date;
    rozetler: string[];
    /** İşletmenin herkese açık yanıtı (panel → geri bildirim detayı). */
    isletmeYaniti: { metin: string; tarih: Date } | null;
  }[];
};

/**
 * "Şu an açık mı" özeti — hem liste hem detay aynı yerden besleniyor.
 *
 * Kural lib/isletme/calisma-saati.ts'te ve saf; burası yalnızca sunuma
 * çeviriyor. İkisinin ayrı olmasının sebebi, aynı kuralın rezervasyon ve
 * etkinlik tarafından da kullanılacak olması — orada "metin" değil
 * "izin ver / verme" cevabı gerekiyor.
 */
function acikOzeti(
  ham: string | null,
  simdi: Date,
): { acik: "acik" | "kapali" | "bilinmiyor"; sonrakiAcilis: string | null } {
  const durum = acikMi(saatleriCoz(ham), simdi);
  if (durum.durum === "acik") return { acik: "acik", sonrakiAcilis: null };
  if (durum.durum === "bilinmiyor") return { acik: "bilinmiyor", sonrakiAcilis: null };
  return {
    acik: "kapali",
    sonrakiAcilis: durum.sonrakiAcilis
      ? `${GUN_ADLARI[durum.sonrakiAcilis.gun]} ${durum.sonrakiAcilis.saat}`
      : null,
  };
}

/** Tek mekanın canlı profili — Adım 4'ün ham verisi. */
export async function mekanDetayGetir(slug: string): Promise<MekanDetay | null> {
  const simdi = new Date();

  const mekan = await prisma.business.findFirst({
    where: {
      slug,
      latitude: { not: null },
      longitude: { not: null },
      account: GORUNURLUK_KOSULU(simdi),
    },
    select: {
      id: true,
      slug: true,
      name: true,
      type: true,
      address: true,
      logoUrl: true,
      coverUrl: true,
      brandColor: true,
      instagramUrl: true,
      phone: true,
      latitude: true,
      longitude: true,
      priceSegment: true,
      mekanOzellikleri: true,
      calismaSaatleri: true,
      sponsorHaftasi: true,
      biyerlerePlusOrtagi: true,
      menuPriceUpdatedAt: true,
      yemeksepetiUrl: true,
      getirUrl: true,
      trendyolUrl: true,
      migrosUrl: true,
      duyurular: {
        where: { aktif: true },
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          baslik: true,
          aciklama: true,
          imageUrl: true,
          baslangic: true,
          tur: true,
          bitis: true,
          aktif: true,
        },
      },
      menuCategories: {
        where: { active: true },
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          name: true,
          items: {
            where: { active: true },
            orderBy: { sortOrder: "asc" },
            select: {
              id: true,
              name: true,
              description: true,
              priceKurus: true,
              imageUrl: true,
              tags: true,
              soldOut: true,
              icindekiler: true,
              kaloriKcal: true,
              alerjenler: true,
              ozelBilesenler: true,
              bilgilerDogrulandi: true,
            },
          },
        },
      },
      rezervasyonAcik: true,
      ...SADAKAT_SECIMI,
      fotograflar: {
        orderBy: [{ sira: "asc" }, { createdAt: "asc" }],
        take: EN_FAZLA_FOTOGRAF,
        // `veri` (data URI) BİLEREK çekilmiyor: fotoğraf kendi adresinden
        // önbellekli iniyor, burada yalnızca kimlik lazım.
        select: { id: true },
      },
      _count: { select: { feedbacks: true, tables: { where: { active: true } } } },
    },
  });
  if (!mekan) return null;

  const [puan, dogrulanmisHam] = await Promise.all([
    prisma.feedback.aggregate({
      where: { businessId: mekan.id },
      _avg: { overallRating: true },
    }),
    prisma.feedback.findMany({
      // Kapatılmış hesapların (moderasyonla ya da askıya alınarak)
      // yorumları da yayından düşüyor.
      where: {
        businessId: mekan.id,
        appUserId: { not: null },
        appUser: { active: true },
        comment: { not: null },
      },
      orderBy: { createdAt: "desc" },
      // Şikayetle gizlenenler düşülünce yine 12 kalsın diye biraz fazla.
      take: YORUM_SAYISI + 8,
      select: {
        id: true,
        appUserId: true,
        comment: true,
        overallRating: true,
        createdAt: true,
        acikYanit: true,
        acikYanitAt: true,
        appUser: {
          select: { name: true, rozetler: { select: { rozet: true }, take: 3 } },
        },
      },
    }),
  ]);

  // Yeterince farklı kişinin şikayet ettiği yorumlar, platform bakana
  // kadar gösterilmiyor (bkz. lib/biyerlere/sikayet.ts).
  const moderasyon = dogrulanmisHam.length
    ? await prisma.auditLog.findMany({
        where: {
          action: { in: [...MODERASYON_EYLEMLERI] },
          entityId: { in: dogrulanmisHam.map((f) => f.id) },
        },
        select: { action: true, entityId: true, actorId: true, createdAt: true },
      })
    : [];
  const gizli = gizlenecekYorumlar(
    moderasyon.map((m) => ({
      action: m.action,
      entityId: m.entityId,
      kimlik: m.actorId,
      createdAt: m.createdAt,
    })),
  );
  const dogrulanmis = dogrulanmisHam.filter((f) => !gizli.has(f.id)).slice(0, YORUM_SAYISI);

  return {
    id: mekan.id,
    slug: mekan.slug,
    ad: mekan.name,
    tur: mekan.type,
    adres: mekan.address,
    logoUrl: gorselAdresi(mekan.id, "logo", mekan.logoUrl),
    kapakUrl: gorselAdresi(mekan.id, "kapak", mekan.coverUrl),
    markaRengi: mekan.brandColor,
    instagram: mekan.instagramUrl,
    konum: { enlem: mekan.latitude, boylam: mekan.longitude },
    mesafeMetre: null,
    fiyatSegmenti: mekan.priceSegment,
    ozellikler: ozellikleriCoz(mekan.mekanOzellikleri),
    ...acikOzeti(mekan.calismaSaatleri, simdi),
    // Haftanın tamamı: mekan sayfasında "bugün 09:00-23:00" satırının
    // altındaki açılır liste için.
    haftalikSaatler: GUNLER.map((gun) => ({
      gun,
      ad: GUN_ADLARI[gun],
      metin: gunMetni(saatleriCoz(mekan.calismaSaatleri)[gun]),
    })),
    puan: puan._avg.overallRating,
    degerlendirmeSayisi: mekan._count.feedbacks,
    sponsorluMu: sponsorMu(mekan.sponsorHaftasi, simdi),
    siparisLinkleri: {
      yemeksepeti: mekan.yemeksepetiUrl,
      getir: mekan.getirUrl,
      trendyol: mekan.trendyolUrl,
      migros: mekan.migrosUrl,
    },
    telefon: mekan.phone,
    biyerlerePlusOrtagi: mekan.biyerlerePlusOrtagi,
    rezervasyonAcik: mekan.rezervasyonAcik && mekan._count.tables > 0,
    fotograflar: mekan.fotograflar.map((f) => galeriAdresi(f.id)),
    sadakat: (() => {
      const ayar = sadakatAyari(mekan);
      return ayar ? { esik: ayar.esik, odul: ayar.odul } : null;
    })(),
    etkinlikler: mekan.duyurular
      .filter((d) => duyuruAktifMi(d))
      .map((d) => ({
        id: d.id,
        baslik: d.baslik,
        aciklama: d.aciklama,
        gorselUrl: duyuruGorselAdresi(d.id, d.imageUrl),
        tur: duyuruTuru(d.tur),
        baslangic: d.baslangic,
        bitis: d.bitis,
      })),
    menu: {
      fiyatGuncelleme: mekan.menuPriceUpdatedAt,
      bolumler: mekan.menuCategories
        .filter((k) => k.items.length > 0)
        .map((k) => ({
          id: k.id,
          ad: k.name,
          urunler: k.items.map((u) => ({
            id: u.id,
            ad: u.name,
            aciklama: u.description,
            fiyatKurus: u.priceKurus,
            gorselUrl: urunGorselAdresi(u.id, u.imageUrl),
            etiketler: parseTags(u.tags),
            tukendi: u.soldOut,
            icindekiler: u.icindekiler,
            kaloriKcal: u.kaloriKcal,
            alerjenler: parseAlerjenler(u.alerjenler),
            ozelBilesenler: parseOzelBilesenler(u.ozelBilesenler),
            bilgilerDogrulandi: u.bilgilerDogrulandi,
          })),
        })),
    },
    dogrulanmisYorumlar: dogrulanmis.map((f) => ({
      id: f.id,
      isim: f.appUser!.name,
      yazar: yazarKimligi(f.appUserId!),
      yorum: f.comment!,
      puan: f.overallRating,
      tarih: f.createdAt,
      rozetler: f.appUser!.rozetler.map((r) => r.rozet),
      isletmeYaniti:
        f.acikYanit && f.acikYanitAt ? { metin: f.acikYanit, tarih: f.acikYanitAt } : null,
    })),
  };
}
