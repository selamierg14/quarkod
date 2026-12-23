import { gunBaslangici, gunEkle } from "@/lib/cekirdek/gun";
import { duyuruDurumu } from "@/lib/isletme/duyuru";
import { mesafeMetre, type Koordinat } from "./mekan";

/**
 * "Bugün" bölümünün saf kuralları — hangi indirim/etkinlik gösterilir, hangi
 * sırayla. Sorgu `bugun.ts`'te; burası veritabanına dokunmadan test ediliyor.
 */

/** Etkinliğin hangi zaman başlığı altında görüneceği. */
export type ZamanDilimi = "bugun" | "yarin" | "hafta" | "surekli";

export type HamOge = {
  id: string;
  tur: "etkinlik" | "indirim";
  aktif: boolean;
  baslangic: Date | null;
  bitis: Date | null;
  mekanKonumu: Koordinat | null;
};

/** Takvimin kaç gün ilerisine bakılıyor. */
export const ETKINLIK_UFKU_GUN = 7;
/** Konum varken bu yarıçapın dışı listelenmiyor: şehrin öbür ucu "çevrende" değil. */
export const BUGUN_YARICAP_METRE = 20_000;

export function zamanDilimi(
  oge: Pick<HamOge, "baslangic" | "bitis">,
  simdi: Date,
): ZamanDilimi {
  const bugun = gunBaslangici(simdi);
  const yarin = gunEkle(bugun, 1);
  const bas = oge.baslangic ? gunBaslangici(oge.baslangic) : null;

  // Tarihsiz duyuru ("her cuma canlı müzik") ve bitişi olmayan, çoktan
  // başlamış duyuru sürekli; bugüne özel değil.
  if (!bas) return oge.bitis ? "bugun" : "surekli";
  if (bas <= bugun) return oge.bitis ? "bugun" : "surekli";
  if (bas.getTime() === yarin.getTime()) return "yarin";
  return "hafta";
}

const SIRA: Record<ZamanDilimi, number> = { bugun: 0, yarin: 1, hafta: 2, surekli: 3 };

export function bugunSirala<T extends HamOge>(
  ogeler: T[],
  konum: Koordinat | null,
  simdi: Date,
): {
  indirimler: (T & { mesafeMetre: number | null })[];
  etkinlikler: (T & { mesafeMetre: number | null; dilim: ZamanDilimi })[];
} {
  const ufuk = gunEkle(gunBaslangici(simdi), ETKINLIK_UFKU_GUN);

  const mesafeli = ogeler
    .map((o) => ({
      ...o,
      mesafeMetre: konum && o.mekanKonumu ? mesafeMetre(konum, o.mekanKonumu) : null,
    }))
    .filter((o) => o.mesafeMetre === null || o.mesafeMetre <= BUGUN_YARICAP_METRE);

  const yakinOnce = (a: { mesafeMetre: number | null }, b: { mesafeMetre: number | null }) =>
    (a.mesafeMetre ?? Infinity) - (b.mesafeMetre ?? Infinity);

  const indirimler = mesafeli
    .filter((o) => o.tur === "indirim" && duyuruDurumu(o, simdi) === "yayinda")
    .sort(yakinOnce);

  const etkinlikler = mesafeli
    .filter((o) => {
      if (o.tur !== "etkinlik") return false;
      const durum = duyuruDurumu(o, simdi);
      if (durum !== "yayinda" && durum !== "planlandi") return false;
      return !o.baslangic || gunBaslangici(o.baslangic) <= ufuk;
    })
    .map((o) => ({ ...o, dilim: zamanDilimi(o, simdi) }))
    .sort((a, b) => {
      const d = SIRA[a.dilim] - SIRA[b.dilim];
      if (d !== 0) return d;
      if (a.dilim === "hafta" && a.baslangic && b.baslangic) {
        const t = a.baslangic.getTime() - b.baslangic.getTime();
        if (t !== 0) return t;
      }
      return yakinOnce(a, b);
    });

  return { indirimler, etkinlikler };
}
