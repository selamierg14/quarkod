import { Appearance } from "react-native";

/**
 * Biyerlere koyu tema paleti.
 *
 * Saf siyah (#000) BİLEREK yok: OLED'de siyah, üstündeki koyu gri kartla
 * arasında "kenar" hissi bırakmıyor ve arayüz katmansız/ucuz görünüyor.
 * Bunun yerine çok koyu bir gece grisi zemin + iki kademe yükseltilmiş
 * yüzey kullanılıyor; derinlik kenarlık çizgisiyle değil, yüzeyin bir ton
 * açılmasıyla anlatılıyor (Material 3'ün "elevation tint" ilkesi).
 */

const koyuPalet: Palet = {
  /** Ana zemin — ekranın en alt katmanı. */
  zemin: "#121214",
  /** Kartlar, listeler, giriş alanları. */
  katman: "#1A1A1E",
  /** Basılı/aktif/öne çıkan yüzeyler — bir ton daha yakın. */
  katmanYuksek: "#252528",

  /**
   * Kenarlıklar yalnızca GEREKTİĞİNDE (cam yüzeyin sınırı, ayraç).
   * Kart çevresine çizgi çekmek yerine gölge tercih ediliyor.
   */
  cizgi: "rgba(255,255,255,0.06)",
  cizgiBelirgin: "rgba(255,255,255,0.12)",

  metin: {
    /** Başlıklar — kristal beyaz. */
    ana: "#FFFFFF",
    /** Gövde metni. */
    govde: "rgba(255,255,255,0.72)",
    /** İpucu, alt bilgi. Asla okunamayacak kadar silik değil. */
    soluk: "rgba(255,255,255,0.45)",
    /** Renkli zemin üstündeki metin. */
    ters: "#121214",
    /** Vurgu renkli düğmenin üstündeki metin — iki temada da beyaz. */
    dugme: "#FFFFFF",
  },

  /**
   * Birincil aksiyon rengi — mevcut Biyerlere web kimliğinin indigo'su,
   * mobilde bir tık daha canlı/moru kuvvetli tonu.
   */
  vurgu: "#7C6BFF",
  vurguParlak: "#A395FF",
  vurguSoluk: "rgba(124,107,255,0.14)",

  /**
   * Oyunlaştırma rengi (puan, rozet, seviye). Aksiyon renginden AYRI:
   * "kazandın" ile "buraya bas" aynı renkte olursa ödül hissi kayboluyor.
   */
  odul: "#F5A524",
  odulParlak: "#FFC65C",
  odulSoluk: "rgba(245,165,36,0.14)",

  basari: "#10B981",
  uyari: "#FF6B4A",
  bilgi: "#38BDF8",

  /** Cam yüzeylerin altındaki yarı saydam katman. */
  cam: "rgba(26,26,30,0.72)",
  camKoyu: "rgba(18,18,20,0.82)",

  /** Fotoğraflı başlığın zemine eridiği perde (üst ve alt ucu). */
  perdeUst: "rgba(18,18,20,0.45)",
  perdeAlt: "rgba(18,18,20,0.98)",
  /** İskelet yükleniyor parıltısı. */
  parilti: "rgba(255,255,255,0.07)",
  /**
   * Fotoğraf üstündeki koyu perdenin metinleri — temadan BAĞIMSIZ.
   * Perde iki temada da koyu (fotoğrafın üstünde okunurluk için);
   * açık temanın koyu metni orada kayboluyordu.
   */
  fotoUstu: {
    ana: "#FFFFFF",
    govde: "rgba(255,255,255,0.80)",
    soluk: "rgba(255,255,255,0.60)",
    puan: "#FFC65C",
    rozet: "rgba(18,18,20,0.72)",
    cizgi: "rgba(255,255,255,0.18)",
  },
};

/**
 * Açık tema paleti.
 *
 * Koyu paletin birebir tersi DEĞİL: açık zeminde aynı mor ve turuncu
 * metin olarak okunmuyordu (WCAG AA altında), o yüzden vurgu ve ödül
 * renkleri birer kademe koyulaştırıldı. Zemin saf beyaz değil, kartlar
 * beyaz — derinlik yine yüzeyin tonuyla anlatılıyor.
 */
const acikPalet: Palet = {
  zemin: "#F4F4F7",
  katman: "#FFFFFF",
  katmanYuksek: "#EAEAF0",
  cizgi: "rgba(17,17,24,0.08)",
  cizgiBelirgin: "rgba(17,17,24,0.16)",
  metin: {
    ana: "#111118",
    govde: "rgba(17,17,24,0.72)",
    soluk: "rgba(17,17,24,0.50)",
    ters: "#FFFFFF",
    dugme: "#FFFFFF",
  },
  vurgu: "#5A48E8",
  vurguParlak: "#4936D6",
  vurguSoluk: "rgba(90,72,232,0.10)",
  odul: "#D98200",
  odulParlak: "#B86A00",
  odulSoluk: "rgba(217,130,0,0.12)",
  basari: "#059669",
  uyari: "#E0472B",
  bilgi: "#0284C7",
  cam: "rgba(255,255,255,0.88)",
  camKoyu: "rgba(244,244,247,0.90)",
  perdeUst: "rgba(17,17,24,0.30)",
  perdeAlt: "rgba(244,244,247,0.98)",
  parilti: "rgba(17,17,24,0.06)",
  /**
   * Fotoğraf üstündeki koyu perdenin metinleri — temadan BAĞIMSIZ.
   * Perde iki temada da koyu (fotoğrafın üstünde okunurluk için);
   * açık temanın koyu metni orada kayboluyordu.
   */
  fotoUstu: {
    ana: "#FFFFFF",
    govde: "rgba(255,255,255,0.80)",
    soluk: "rgba(255,255,255,0.60)",
    puan: "#FFC65C",
    rozet: "rgba(18,18,20,0.72)",
    cizgi: "rgba(255,255,255,0.18)",
  },
};

type Palet = {
  zemin: string;
  katman: string;
  katmanYuksek: string;
  cizgi: string;
  cizgiBelirgin: string;
  metin: { ana: string; govde: string; soluk: string; ters: string; dugme: string };
  vurgu: string;
  vurguParlak: string;
  vurguSoluk: string;
  odul: string;
  odulParlak: string;
  odulSoluk: string;
  basari: string;
  uyari: string;
  bilgi: string;
  cam: string;
  camKoyu: string;
  perdeUst: string;
  perdeAlt: string;
  parilti: string;
  fotoUstu: {
    ana: string;
    govde: string;
    soluk: string;
    puan: string;
    rozet: string;
    cizgi: string;
  };
};

/**
 * Tema AÇILIŞTA cihazın görünüm ayarından seçiliyor.
 *
 * Neden çalışma anında değişmiyor: renkler bütün ekranlarda modül
 * düzeyindeki `StyleSheet.create` içinde kullanılıyor; anlık geçiş her
 * stil dosyasını hook'a çevirmeyi gerektirirdi. Kullanıcı sistem temasını
 * değiştirip uygulamaya döndüğünde yeni tema bir sonraki açılışta geliyor
 * — iOS'ta uygulamalar arka planda zaten sık yeniden başlatılıyor.
 */
export const temaKoyuMu = Appearance.getColorScheme() !== "light";

export const renkler: Palet = temaKoyuMu ? koyuPalet : acikPalet;

/** Mekan türüne göre pin/etiket rengi — haritayla listeler aynı dili konuşsun. */
export const turRenkleri: Record<string, string> = {
  yeme_icme: "#F5A524",
  balikci: "#38BDF8",
  gece_kulubu: "#A78BFA",
};

/** Mekan türüne göre simge. */
export const turSimgeleri: Record<string, string> = {
  yeme_icme: "☕",
  balikci: "🐟",
  gece_kulubu: "🍸",
};
