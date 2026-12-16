import { StyleSheet } from "react-native";
import { renkler } from "./renkler";

/**
 * Tipografi — "Vapur".
 *
 * İki aile, iki görev:
 * - BAŞLIK (Bricolage Grotesque): ekran ve mekan adları. Karakterli,
 *   biraz kalın-yumuşak; Inter'in "her uygulama" görüntüsünü kıran şey bu.
 * - GÖVDE (Figtree): her şeyin geri kalanı. Küçük puntoda bile açık.
 * - KOD (JetBrains Mono): kupon kodu — kasada harf harf okunacak.
 *
 * Hiyerarşi boyut + aile ile kuruluyor; gövde tarafında iki punto ve üç
 * ağırlık yeterli.
 */

export const fontlar = {
  normal: "Figtree_400Regular",
  orta: "Figtree_500Medium",
  yariKalin: "Figtree_600SemiBold",
  kalin: "Figtree_700Bold",
  baslik: "BricolageGrotesque_700Bold",
  baslikKalin: "BricolageGrotesque_800ExtraBold",
  kod: "JetBrainsMono_500Medium",
} as const;

export const yazi = StyleSheet.create({
  /** Ekran başlığı — "Profilim", "Keşfet". */
  ekranBasligi: {
    fontFamily: fontlar.baslikKalin,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -1,
    color: renkler.metin.ana,
  },
  /** Bölüm başlığı — "Rozet vitrini". */
  bolumBasligi: {
    fontFamily: fontlar.baslik,
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -0.4,
    color: renkler.metin.ana,
  },
  /** Kart başlığı. */
  kartBasligi: {
    fontFamily: fontlar.kalin,
    fontSize: 15,
    lineHeight: 20,
    color: renkler.metin.ana,
  },
  govde: {
    fontFamily: fontlar.normal,
    fontSize: 14,
    lineHeight: 20,
    color: renkler.metin.govde,
  },
  kucuk: {
    fontFamily: fontlar.normal,
    fontSize: 13,
    lineHeight: 18,
    color: renkler.metin.soluk,
  },
  /** Vurgu renkli (birincil) düğmenin metni. */
  buton: {
    fontFamily: fontlar.kalin,
    fontSize: 15,
    lineHeight: 20,
    color: renkler.metin.dugme,
  },
  /** Yüzey renkli (ikincil) düğmenin metni — temanın ana metin rengi. */
  butonIkincil: {
    fontFamily: fontlar.kalin,
    fontSize: 15,
    lineHeight: 20,
    color: renkler.metin.ana,
  },
  /** Büyük sayı — puan, ziyaret sayacı. Tabular: rakam değişince zıplamaz. */
  sayi: {
    fontFamily: fontlar.baslik,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.6,
    color: renkler.metin.ana,
    fontVariant: ["tabular-nums" as const],
  },
  /**
   * Etiket — bilet koçanı satırı ("KADIKÖY · 1,2 KM"): büyük harf, geniş
   * aralık. Vapur biletinin üst satırından alınma imza öğe.
   */
  etiket: {
    fontFamily: fontlar.kalin,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.2,
    textTransform: "uppercase" as const,
    color: renkler.metin.soluk,
  },
});
