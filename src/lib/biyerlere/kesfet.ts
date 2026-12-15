import {
  gecerliKoordinatMi,
  gecerliSegmentMi,
  gecerliTurMu,
  mesafeMetre,
  ozellikleriCoz,
  type BusinessType,
  type FiyatSegmenti,
  type Koordinat,
  type MekanOzelligi,
} from "./mekan";
import { gecerliOzellikMi } from "./mekan";

/**
 * Biyerlere keşfet listesinin süzme ve sıralama kuralları.
 *
 * Saf tutuldu: mesafe eşiği, özellik kesişimi ve sıralama veritabanından
 * ve HTTP katmanından bağımsız test edilebilsin. Buradaki bir hata
 * doğrudan "kullanıcıya 20 km ötedeki kafe yakın diye gösteriliyor" ya da
 * "priz filtresi prizsiz mekanı geçiriyor" demek.
 */

/**
 * Liste sıralaması.
 *
 * - `onerilen`: eski davranış — konum varsa en yakından, yoksa ada göre.
 * - `yakin`: mesafeye göre (konum yoksa `onerilen`e düşer).
 * - `puan`: ortalama puana göre; az değerlendirmeli mekan tek bir 5
 *   yıldızla en üste fırlamasın diye değerlendirme sayısıyla dengelenir.
 * - `yeni`: sisteme en son eklenen mekan önce.
 */
export const SIRALAMALAR = ["onerilen", "yakin", "puan", "yeni"] as const;
export type Siralama = (typeof SIRALAMALAR)[number];

function gecerliSiralamaMi(deger: string): deger is Siralama {
  return (SIRALAMALAR as readonly string[]).includes(deger);
}

/** İstemciden gelen ham sorgu; hepsi isteğe bağlı. */
export type KesfetSorgusu = {
  siralama: Siralama;
  konum: Koordinat | null;
  /** Metre cinsinden yarıçap; konum yoksa dikkate alınmaz. */
  yaricapMetre: number;
  ozellikler: MekanOzelligi[];
  segment: FiyatSegmenti | null;
  /** Kategori — /ara sayfasının "Kafe/Restoran/Balıkçı" çiplerinden gelir. */
  tur: BusinessType | null;
  arama: string;
  /**
   * "Şimdi açık olanlar" — çalışma saatlerine göre süzme.
   *
   * Bu filtre diğerlerinden AYRI BİR YERDE uygulanıyor (bkz.
   * kesfet-veri.ts): buradaki `mekanlariSuz` yalnızca veritabanı
   * satırının kendi alanlarına bakıyor, açıklık ise ham saat metninin
   * O ANKİ ZAMANA göre çözülmesiyle bulunuyor. İkisini aynı yere koymak,
   * saf bir süzgeci "şu an saat kaç" sorusuna bağımlı kılardı.
   */
  yalnizcaAcik: boolean;
};

/** Varsayılan yarıçap: şehir içi "çevremde" için makul bir mesafe. */
export const VARSAYILAN_YARICAP_METRE = 5_000;

/**
 * En geniş yarıçap.
 *
 * Sınırsız bırakmak, tek istekle bütün veritabanını dökmek demekti —
 * hem sunucuyu hem de mobil tarafı gereksiz yorar.
 */
export const EN_BUYUK_YARICAP_METRE = 50_000;

function sayiCoz(ham: string | null, varsayilan: number): number {
  if (!ham) return varsayilan;
  const sayi = Number(ham);
  return Number.isFinite(sayi) ? sayi : varsayilan;
}

/**
 * URL sorgu parametrelerini süzme ölçütlerine çevirir.
 *
 * Tanınmayan değerler sessizce atılıyor (hata döndürmüyoruz): mobil
 * uygulamanın eski bir sürümü kaldırılmış bir özellik adı gönderirse
 * kullanıcı boş ekranla değil, o filtre yokmuş gibi bir listeyle
 * karşılaşsın.
 */
export function sorguCoz(params: URLSearchParams): KesfetSorgusu {
  const enlem = Number(params.get("enlem"));
  const boylam = Number(params.get("boylam"));
  const konumVar =
    params.has("enlem") && params.has("boylam") && gecerliKoordinatMi(enlem, boylam);

  const yaricap = sayiCoz(params.get("mesafe"), VARSAYILAN_YARICAP_METRE);
  const segment = params.get("segment") ?? "";
  const tur = params.get("tur") ?? "";

  const siralama = params.get("sirala") ?? "";

  return {
    siralama: gecerliSiralamaMi(siralama) ? siralama : "onerilen",
    konum: konumVar ? { enlem, boylam } : null,
    yaricapMetre: Math.min(Math.max(100, yaricap), EN_BUYUK_YARICAP_METRE),
    ozellikler: (params.get("ozellik") ?? "")
      .split(",")
      .map((o) => o.trim())
      .filter(gecerliOzellikMi),
    segment: gecerliSegmentMi(segment) ? segment : null,
    tur: gecerliTurMu(tur) ? tur : null,
    arama: (params.get("q") ?? "").trim().slice(0, 60),
    // Yalnızca "1" kabul ediliyor: "0", "false" ya da boş değer filtreyi
    // açmamalı — istemcinin filtreyi kapatırken parametreyi silmek yerine
    // "0" göndermesi yaygın bir kalıp.
    yalnizcaAcik: params.get("acik") === "1",
  };
}

/** Listelenecek mekanın süzme için gereken alanları. */
export type KesfetAdayi = {
  id: string;
  name: string;
  type: string;
  latitude: number | null;
  longitude: number | null;
  priceSegment: string | null;
  mekanOzellikleri: string | null;
};

export type MesafeliMekan<T extends KesfetAdayi> = T & {
  /** Konum verilmediyse null — "bilinmiyor" ile "0 metre" karışmasın. */
  mesafeMetre: number | null;
};

/**
 * Adayları süzer ve sıralar.
 *
 * Özellik filtresi KESİŞİM: "priz + bahçe" seçen kullanıcı ikisi birden
 * olan mekanları görür, biri olanı değil. Menü etiket filtresiyle aynı
 * mantık — kullanıcı filtre eklerken listeyi daraltmayı bekler.
 *
 * Sıralama: konum verilmişse en yakından uzağa, verilmemişse ada göre.
 * Mesafeye göre sıralarken koordinatsız mekan zaten listeye hiç girmiyor
 * (çağıran taraf onları eliyor), o yüzden null mesafe sonda kalma gibi
 * bir belirsizlik oluşmuyor.
 */
export function mekanlariSuz<T extends KesfetAdayi>(
  adaylar: T[],
  sorgu: KesfetSorgusu,
): MesafeliMekan<T>[] {
  const sonuc: MesafeliMekan<T>[] = [];

  for (const aday of adaylar) {
    if (sorgu.tur && aday.type !== sorgu.tur) continue;
    if (sorgu.segment && aday.priceSegment !== sorgu.segment) continue;

    if (sorgu.ozellikler.length > 0) {
      const mevcut = ozellikleriCoz(aday.mekanOzellikleri);
      const hepsiVar = sorgu.ozellikler.every((o) => mevcut.includes(o));
      if (!hepsiVar) continue;
    }

    let mesafe: number | null = null;
    if (sorgu.konum) {
      if (aday.latitude === null || aday.longitude === null) continue;
      mesafe = mesafeMetre(sorgu.konum, {
        enlem: aday.latitude,
        boylam: aday.longitude,
      });
      if (mesafe > sorgu.yaricapMetre) continue;
    }

    sonuc.push({ ...aday, mesafeMetre: mesafe });
  }

  sonuc.sort((a, b) => {
    if (a.mesafeMetre !== null && b.mesafeMetre !== null) {
      return a.mesafeMetre - b.mesafeMetre;
    }
    return a.name.localeCompare(b.name, "tr");
  });

  return sonuc;
}

/**
 * Yarıçapı kapsayan enlem/boylam sınırları.
 *
 * Mesafeyi veritabanında hesaplamak PostGIS ya da ham SQL isterdi; bunun
 * yerine önce ucuz bir dikdörtgenle aday kümesini daraltıp kesin mesafeyi
 * bellekte hesaplıyoruz. Dikdörtgen daireden geniş olduğu için
 * kaçırılan mekan olmuyor — fazladan gelenleri mekanlariSuz eliyor.
 */
export function sinirKutusu(merkez: Koordinat, yaricapMetre: number) {
  const enlemDerecesi = yaricapMetre / 111_320;
  // Boylam dereceleri kutuplara yaklaştıkça daralıyor; enlemin kosinüsüyle
  // düzeltilmezse yüksek enlemlerde kutu gereğinden dar kalır ve gerçekten
  // yakın mekanlar listeden düşerdi.
  const kosinus = Math.max(0.01, Math.cos((merkez.enlem * Math.PI) / 180));
  const boylamDerecesi = yaricapMetre / (111_320 * kosinus);

  return {
    enlemMin: merkez.enlem - enlemDerecesi,
    enlemMax: merkez.enlem + enlemDerecesi,
    boylamMin: merkez.boylam - boylamDerecesi,
    boylamMax: merkez.boylam + boylamDerecesi,
  };
}

/** Puan sıralamasında bir mekanın tam ağırlık kazanması için gereken değerlendirme. */
const PUAN_GUVEN_SAYISI = 5;
/** Değerlendirmesi az olan mekanın puanı bu ortalamaya doğru çekilir. */
const PUAN_ONCELI = 3.5;

/**
 * Sıralama için dengelenmiş puan (Bayes ortalaması).
 *
 * Tek değerlendirmeli 5.0'lık mekan, 80 değerlendirmeli 4.6'lık mekanın
 * önüne geçmesin: az veriyle gelen puan genel ortalamaya doğru çekiliyor.
 */
export function dengeliPuan(puan: number | null, sayi: number): number {
  if (puan === null || sayi <= 0) return 0;
  return (puan * sayi + PUAN_ONCELI * PUAN_GUVEN_SAYISI) / (sayi + PUAN_GUVEN_SAYISI);
}

/**
 * Kurulmuş listeyi kullanıcının seçtiği sıraya koyar.
 *
 * `mekanlariSuz` zaten "önerilen" sırayı veriyor; burada yalnızca diğer
 * seçenekler uygulanıyor. Puan veritabanı satırında olmadığı (ayrı bir
 * toplama sorgusundan geldiği) için bu adım süzmeden ayrı.
 */
export function listeyiSirala<
  T extends {
    ad: string;
    mesafeMetre: number | null;
    puan: number | null;
    degerlendirmeSayisi: number;
    eklenme: Date;
  },
>(liste: T[], siralama: Siralama): T[] {
  const kopya = [...liste];
  if (siralama === "puan") {
    kopya.sort(
      (a, b) =>
        dengeliPuan(b.puan, b.degerlendirmeSayisi) - dengeliPuan(a.puan, a.degerlendirmeSayisi) ||
        a.ad.localeCompare(b.ad, "tr"),
    );
  } else if (siralama === "yeni") {
    kopya.sort((a, b) => b.eklenme.getTime() - a.eklenme.getTime());
  } else if (siralama === "yakin") {
    kopya.sort((a, b) => {
      if (a.mesafeMetre === null && b.mesafeMetre === null) return a.ad.localeCompare(b.ad, "tr");
      if (a.mesafeMetre === null) return 1;
      if (b.mesafeMetre === null) return -1;
      return a.mesafeMetre - b.mesafeMetre;
    });
  }
  return kopya;
}
