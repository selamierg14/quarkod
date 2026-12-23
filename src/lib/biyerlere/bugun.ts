import "server-only";
import { prisma } from "../cekirdek/db";
import { gunBaslangici } from "../cekirdek/gun";
import { duyuruTuru } from "../isletme/duyuru";
import { duyuruGorselAdresi, gorselAdresi } from "../isletme/gorsel-adres";
import { GORUNURLUK_KOSULU } from "./kesfet-veri";
import { bugunSirala, type ZamanDilimi } from "./bugun-kurallari";
import type { Koordinat } from "./mekan";

export type BugunOgesi = {
  id: string;
  baslik: string;
  aciklama: string | null;
  gorselUrl: string | null;
  baslangic: Date | null;
  bitis: Date | null;
  mesafeMetre: number | null;
  mekan: {
    slug: string;
    ad: string;
    tur: string;
    logoUrl: string | null;
    kapakUrl: string | null;
    markaRengi: string;
  };
};

export type Bugun = {
  /** Şu an geçerli flaş indirimler, yakından uzağa. */
  indirimler: BugunOgesi[];
  /** Bugünden 7 gün ileriye etkinlikler, zaman dilimine göre. */
  etkinlikler: (BugunOgesi & { dilim: ZamanDilimi })[];
};

const EN_FAZLA_INDIRIM = 15;
const EN_FAZLA_ETKINLIK = 40;

/**
 * Keşfet'in "Bugün" bölümü: çevrede şu an geçerli indirimler ve yaklaşan
 * etkinlikler.
 *
 * Eskiden bu bilgi yalnızca mekan sayfasının içindeydi; Keşfet'teki
 * "Etkinlik var" şeridi mekanın ADINI gösteriyordu, ne olduğunu değil.
 * Flaş indirimin bildirimini kaçıran kullanıcı onu hiç bulamıyordu.
 *
 * Görünürlük kuralı Keşfet listesiyle aynı (GORUNURLUK_KOSULU): listede
 * olmayan bir mekanın etkinliği burada da yok.
 */
export async function bugunGetir(konum: Koordinat | null): Promise<Bugun> {
  const simdi = new Date();
  const duyurular = await prisma.duyuru.findMany({
    where: {
      aktif: true,
      // Kabaca eleme; asıl kural bugunSirala'da (gün/an ayrımı orada).
      OR: [{ bitis: null }, { bitis: { gte: gunBaslangici(simdi) } }],
      business: {
        latitude: { not: null },
        longitude: { not: null },
        account: GORUNURLUK_KOSULU(simdi),
      },
    },
    take: 500,
    select: {
      id: true,
      baslik: true,
      aciklama: true,
      imageUrl: true,
      baslangic: true,
      bitis: true,
      aktif: true,
      tur: true,
      business: {
        select: {
          id: true,
          slug: true,
          name: true,
          type: true,
          logoUrl: true,
          coverUrl: true,
          brandColor: true,
          latitude: true,
          longitude: true,
        },
      },
    },
  });

  const { indirimler, etkinlikler } = bugunSirala(
    duyurular.map((d) => ({
      ...d,
      tur: duyuruTuru(d.tur),
      mekanKonumu:
        d.business.latitude !== null && d.business.longitude !== null
          ? { enlem: d.business.latitude, boylam: d.business.longitude }
          : null,
    })),
    konum,
    simdi,
  );

  const disariya = (d: (typeof indirimler)[number]): BugunOgesi => ({
    id: d.id,
    baslik: d.baslik,
    aciklama: d.aciklama,
    gorselUrl: duyuruGorselAdresi(d.id, d.imageUrl),
    baslangic: d.baslangic,
    bitis: d.bitis,
    mesafeMetre: d.mesafeMetre,
    mekan: {
      slug: d.business.slug,
      ad: d.business.name,
      tur: d.business.type,
      logoUrl: gorselAdresi(d.business.id, "logo", d.business.logoUrl),
      kapakUrl: gorselAdresi(d.business.id, "kapak", d.business.coverUrl),
      markaRengi: d.business.brandColor,
    },
  });

  return {
    indirimler: indirimler.slice(0, EN_FAZLA_INDIRIM).map(disariya),
    etkinlikler: etkinlikler
      .slice(0, EN_FAZLA_ETKINLIK)
      .map((e) => ({ ...disariya(e), dilim: e.dilim })),
  };
}
