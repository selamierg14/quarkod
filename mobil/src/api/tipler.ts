/**
 * `/api/app/*` yanıt tipleri.
 *
 * Backend'deki tiplerin ELLE kopyası değil, o uçların GERÇEKTEN döndüğü
 * gövdenin karşılığı: sunucu tarafında `MekanOzet` gibi bir tip var ama
 * JSON'a serileşince `Date` alanları `string` oluyor. Buradaki tipler o
 * "tel üstündeki" hâli tarif ediyor — aradaki farkı görmezden gelmek,
 * `tarih.getTime is not a function` olarak geri döner.
 */

export type AppKullanici = {
  id: string;
  /**
   * Cüzdan sekmesi gösterilsin mi: sadakati açık bir mekana gitmiş ya da
   * sadakat kuponu kazanmış. Eski sunucu göndermeyebilir.
   */
  cuzdanVar?: boolean;
  username: string;
  name: string;
  puan: number;
  referralCode: string;
  plusUyeMi: boolean;
  /**
   * Kullanıcının BİLDİĞİ bir şifresi var mı. Sosyal girişle açılan
   * hesapta false: hassas işlemlerde şifre yerine sağlayıcıdan taze
   * jeton isteniyor (bkz. src/kimlik/kanit.ts). İsteğe bağlı çünkü
   * alanı göndermeyen eski bir sunucu sürümünde "şifreli" varsayılıyor.
   */
  sifreBelirlendi?: boolean;
};

export type GirisYaniti = {
  jeton: string;
  kullanici: AppKullanici;
};

export type Rozet = {
  anahtar: string;
  ad: string;
  aciklama: string;
  puan: number;
  kazanildi: boolean;
  kazanilmaTarihi: string | null;
};

export type ProfilYaniti = {
  kullanici: AppKullanici & {
    seviye: number;
    sonrakiSeviyeyeKalan: number | null;
    dogrulanmisZiyaret: number;
    /** Kupon özelliği kapalıyken sunucu bu alanı HİÇ göndermiyor. */
    cuzdandakiKupon?: number;
    davetEttigiKisiSayisi: number;
  };
  rozetler: Rozet[];
  sonZiyaretler: {
    id: string;
    tarih: string;
    mekan: {
      id: string;
      slug: string;
      ad: string;
      logoUrl: string | null;
      /** Eski sunucu sürümü göndermeyebilir. */
      enlem?: number | null;
      boylam?: number | null;
    };
    /** Son 24 saatte ve henüz değerlendirilmemiş. Eski sunucuda yok. */
    degerlendirilebilir?: boolean;
  }[];
};

/**
 * `/api/app/bildirimler` öğesi.
 *
 * `href` SUNUCUDAN geliyor ve web yollarını taşıyor ("/profil",
 * "/mekan/<slug>"). Mobil yönlendirmesi de aynı yolları kullandığı için
 * doğrudan uygulanabiliyor; ayrışırlarsa eşleme burada değil, ekranda
 * yapılmalı.
 */
export type BildirimOgesi = {
  id: string;
  tur: "rozet" | "kupon" | "duyuru";
  tarih: string;
  baslik: string;
  aciklama: string | null;
  href: string;
};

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
  puan: number | null;
  degerlendirmeSayisi: number;
  sponsorluMu: boolean;
  /**
   * Mekan ŞU AN açık mı.
   *
   * "bilinmiyor", saatini hiç girmemiş mekan demek — "kapalı" ile aynı
   * şey değil ve öyle gösterilmemeli: kapalı yazmak, aslında açık olan
   * bir mekandan müşteri kaçırır.
   */
  acik: "acik" | "kapali" | "bilinmiyor";
  /** Kapalıyken bir sonraki açılış ("Salı 09:00"); açıkken null. */
  sonrakiAcilis: string | null;
  etkinlikler: {
    id: string;
    baslik: string;
    aciklama: string | null;
    gorselUrl: string | null;
    baslangic: string | null;
    bitis: string | null;
    /** Eski sunucularda alan yok; yoksa etkinlik sayılır. */
    tur?: "etkinlik" | "indirim";
  }[];
};

export type MekanListesi = { adet: number; mekanlar: MekanOzet[] };

/** `/api/app/bugun` öğesi — çevrede indirim ya da etkinlik. */
export type BugunOgesi = {
  id: string;
  baslik: string;
  aciklama: string | null;
  gorselUrl: string | null;
  baslangic: string | null;
  bitis: string | null;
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

export type ZamanDilimi = "bugun" | "yarin" | "hafta" | "surekli";

export type Bugun = {
  indirimler: BugunOgesi[];
  etkinlikler: (BugunOgesi & { dilim: ZamanDilimi })[];
};

/**
 * `/api/app/rotalar` öğesi.
 *
 * `ziyaretEdilenler` ve `tamamlandiMi` girişsiz istekte de GELİYOR ama
 * boş/false olarak — sunucu alanları hiç göndermemek yerine nötr değerle
 * dolduruyor, böylece istemci iki ayrı şekil için dallanmıyor.
 */
export type RotaOzet = {
  id: string;
  slug: string;
  ad: string;
  aciklama: string | null;
  duraklar: {
    id: string;
    businessId: string;
    slug: string;
    ad: string;
    logoUrl: string | null;
  }[];
  /** Ziyaret edilmiş durakların işletme kimlikleri. */
  ziyaretEdilenler: string[];
  tamamlandiMi: boolean;
};

export type RotaListesi = { rotalar: RotaOzet[] };

/**
 * `/api/app/etkinlikler` öğesi — KULLANICININ açtığı buluşma.
 *
 * `MekanOzet.etkinlikler` ile karıştırılmamalı: oradakiler İŞLETMENİN
 * duyuruları ("bu hafta canlı müzik"), burası müşterilerin çağrıları
 * ("cumartesi 20:00'de buradayım"). İkisinin güvenilirliği farklı ve
 * arayüzde de ayrı gösteriliyorlar.
 *
 * `acan` yalnızca AD taşıyor — kullanıcı adı ya da kimlik değil; liste
 * kişi arama dizinine dönüşmemeli.
 */
export type KullaniciEtkinligi = {
  id: string;
  baslik: string;
  aciklama: string | null;
  baslangic: string;
  acan: string;
  benimMi: boolean;
  mekan: MekanKisa;
  ilgiSayisi: number;
  ilgilendimMi: boolean;
};

export type EtkinlikListesi = { etkinlikler: KullaniciEtkinligi[] };

export type MekanKisa = {
  id: string;
  slug: string;
  ad: string;
  logoUrl: string | null;
};

export type CuzdanYaniti = {
  kuponlar: {
    id: string;
    indirim: string;
    sonKullanma: string | null;
    mekan: MekanKisa;
    /** Kasada okutulan, süreli olarak yenilenen kod. */
    kod: string;
    kodKalanSaniye: number;
  }[];
  gecmisKuponlar: {
    id: string;
    indirim: string;
    kullanildi: boolean;
    kullanilmaTarihi: string | null;
    sonKullanma: string | null;
    mekan: MekanKisa;
  }[];
  sadakatKartlari: {
    mekan: MekanKisa;
    toplamZiyaret: number;
    damgaSayisi: number;
    esik: number;
    kalanZiyaret: number;
    hediyeKazanildiMi: boolean;
    /** İşletmenin seçtiği ödül ("Ücretsiz kahve"). Eski sunucuda yok. */
    odul?: string;
  }[];
};

/**
 * `/api/app/mekanlar/[slug]` yanıtı.
 *
 * Listeden (`MekanOzet`) ayrı: menü onlarca ürün taşıyor ve bunu liste
 * yanıtına koymak, kullanıcının hiç açmayacağı kırk mekanın menüsünü de
 * indirmesi demekti (sunucudaki aynı gerekçe).
 */
export type MekanUrunu = {
  id: string;
  ad: string;
  aciklama: string | null;
  fiyatKurus: number;
  gorselUrl: string | null;
  etiketler: string[];
  tukendi: boolean;
  kaloriKcal: number | null;
  alerjenler: string[];
};

export type MekanDetay = MekanOzet & {
  /** Galeri fotoğrafları (panelden yüklenen, sıralı). Eski sunucuda yok. */
  fotograflar?: string[];
  /** Sadakat kartı — yalnızca işletme açtıysa; kapalıysa null. */
  sadakat?: { esik: number; odul: string } | null;
  /** Haftanın her günü — "Pazartesi · 09:00 – 23:00". Saat girilmemişse hepsi "Kapalı". */
  haftalikSaatler: { gun: string; ad: string; metin: string }[];
  siparisLinkleri: {
    yemeksepeti: string | null;
    getir: string | null;
    trendyol: string | null;
    migros: string | null;
  };
  telefon: string | null;
  biyerlerePlusOrtagi: boolean;
  /** Uygulamadan masa ayırtılabiliyor mu (işletme anahtarı + tanımlı masa). */
  rezervasyonAcik: boolean;
  menu: {
    fiyatGuncelleme: string | null;
    bolumler: { id: string; ad: string; urunler: MekanUrunu[] }[];
  };
  dogrulanmisYorumlar: {
    id: string;
    isim: string;
    /** Yazanın opak kimliği — "Bu kişiyi engelle" bunu saklıyor. */
    yazar: string;
    yorum: string;
    puan: number | null;
    tarih: string;
    rozetler: string[];
    /** İşletmenin herkese açık yanıtı; eski sunucularda alan hiç yok. */
    isletmeYaniti?: { metin: string; tarih: string } | null;
  }[];
};

export type MekanDetayYaniti = { mekan: MekanDetay };

/** `/api/app/ziyaret` başarı yanıtı (201). */
export type ZiyaretYaniti = {
  ziyaret: { id: string; mekanAdi: string; mesafeMetre: number | null; tarih: string };
  kazanilanPuan: number;
  yeniRozetler: { anahtar: string; ad: string; aciklama: string; puan: number }[];
  toplamPuan: number;
  seviye: number;
  /**
   * Sadakat damga kartı — sunucu bu özelliği kapatabiliyor ve o zaman alan
   * HİÇ GELMİYOR (bkz. sunucuda lib/biyerlere/kupon.ts). İsteğe bağlı
   * olması bilinçli: uygulamanın yayındaki sürümleri sunucu bayrağını
   * bilmiyor, verinin varlığına bakıp çiziyor. Böylece özellik geri
   * açıldığında yeni sürüm beklemeden yeniden görünüyor.
   */
  sadakat?: {
    damgaSayisi: number;
    esik: number;
    kalanZiyaret: number;
    /** İşletmenin seçtiği ödül. Eski sunucuda yok. */
    odul?: string;
    kazanilanKupon: { id: string; kod: string; indirim: string } | null;
  };
  tamamlananRotalar: { id: string; ad: string; slug: string }[];
  rotaTamamlamaPuani: number;
};

/** `/api/app/rezervasyon?mekan=…` — bir günün müsait saatleri. */
export type MusaitlikYaniti = {
  mekan: { slug: string; ad: string; telefon: string | null };
  tarih: string;
  enGecGun: number;
  sureDakika: number;
  saatler: { etiket: string; baslangic: string }[];
};

/** `/api/app/rezervasyon` — kullanıcının kendi rezervasyonları. */
export type RezervasyonKaydi = {
  id: string;
  baslangic: string;
  bitis: string;
  kisiSayisi: number;
  durum: string;
  durumMetni: string;
  not: string | null;
  gecmisMi: boolean;
  iptalEdilebilir: boolean;
  mekan: { id: string; slug: string; ad: string; logoUrl: string | null; telefon: string | null };
};

export type RezervasyonListesiYaniti = { rezervasyonlar: RezervasyonKaydi[] };
