import { Appearance } from "react-native";

/**
 * "VAPUR" — Biyerlere'nin renk dili.
 *
 * İstanbul'un vapur biletinden ve çay bahçesinden: ÇINAR YEŞİLİ aksiyon
 * ("bas, git"), DEMLİ ÇAY turuncusu ödül ("kazandın": puan, damga, kupon).
 * İkisi asla yer değiştirmez. Önceki palet (gece grisi + mor) her yapay
 * zekâ uygulamasının varsayılan görünümüydü; Biyerlere'ye ait hiçbir şey
 * söylemiyordu. Tasarım maketi: claude.ai artifact "Biyerlere — Vapur".
 *
 * Nötrler saf gri değil, hafif yeşile çalan "çınar" tonları — vurguyla
 * aynı aileden seçildi.
 */

const koyuPalet: Palet = {
  /** Ana zemin — gece Boğazı, yeşile çalan siyah. */
  zemin: "#0E1512",
  /** Kartlar, listeler, giriş alanları. */
  katman: "#17211C",
  /** Basılı/aktif/öne çıkan yüzeyler. */
  katmanYuksek: "#213029",
  cizgi: "rgba(236,241,236,0.08)",
  cizgiBelirgin: "rgba(236,241,236,0.16)",
  metin: {
    ana: "#ECF1EC",
    govde: "rgba(236,241,236,0.74)",
    soluk: "rgba(236,241,236,0.52)",
    ters: "#0E1512",
    /** Vurgu düğmesinin metni: açık yeşil zeminde koyu mürekkep. */
    dugme: "#0B1F18",
  },
  vurgu: "#5FC79A",
  vurguParlak: "#86DDB6",
  vurguSoluk: "rgba(95,199,154,0.14)",
  odul: "#F08A4B",
  odulParlak: "#F7A877",
  odulSoluk: "rgba(240,138,75,0.15)",
  basari: "#5FC79A",
  uyari: "#FF7A66",
  bilgi: "#7CB7FF",
  cam: "rgba(23,33,28,0.80)",
  camKoyu: "rgba(14,21,18,0.88)",
  perdeUst: "rgba(14,21,18,0.40)",
  perdeAlt: "rgba(14,21,18,0.98)",
  parilti: "rgba(236,241,236,0.07)",
  fotoUstu: {
    ana: "#FFFFFF",
    govde: "rgba(255,255,255,0.82)",
    soluk: "rgba(255,255,255,0.64)",
    puan: "#F7A877",
    rozet: "rgba(14,21,18,0.66)",
    cizgi: "rgba(255,255,255,0.20)",
  },
};

/**
 * Açık tema — varsayılan görünüm (çoğu kullanıcı açık temada).
 * Kontrast: gövde ve soluk metin #EFF1EB zeminde WCAG AA'yı geçiyor;
 * ödül turuncusu beyaz kart üstünde metin olarak 4.5:1'in üstünde.
 */
const acikPalet: Palet = {
  zemin: "#EFF1EB",
  katman: "#FFFFFF",
  katmanYuksek: "#E3E7DE",
  cizgi: "#D5DACF",
  cizgiBelirgin: "#BCC4B6",
  metin: {
    ana: "#14211C",
    govde: "#3D4A44",
    soluk: "#5F6A64",
    ters: "#FFFFFF",
    dugme: "#FFFFFF",
  },
  vurgu: "#0E5A45",
  vurguParlak: "#0A4535",
  vurguSoluk: "#DCE8DF",
  odul: "#C4521C",
  odulParlak: "#A94415",
  odulSoluk: "#F6E3D6",
  basari: "#1F8A5B",
  uyari: "#C9361F",
  bilgi: "#1F5FA8",
  cam: "rgba(255,255,255,0.90)",
  camKoyu: "rgba(239,241,235,0.92)",
  perdeUst: "rgba(14,21,18,0.28)",
  perdeAlt: "rgba(239,241,235,0.98)",
  parilti: "rgba(20,33,28,0.06)",
  fotoUstu: {
    ana: "#FFFFFF",
    govde: "rgba(255,255,255,0.84)",
    soluk: "rgba(255,255,255,0.66)",
    puan: "#F7A877",
    rozet: "rgba(14,21,18,0.62)",
    cizgi: "rgba(255,255,255,0.22)",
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
  yeme_icme: temaKoyuMu ? "#F08A4B" : "#C4521C",
  balikci: temaKoyuMu ? "#7CB7FF" : "#1F5FA8",
  gece_kulubu: temaKoyuMu ? "#C3A6FF" : "#6B46C1",
};
