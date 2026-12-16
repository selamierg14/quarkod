import { Linking, Text, StyleSheet } from "react-native";
import { API_TABAN } from "../api/istemci";
import { renkler, yazi, fontlar } from "../tasarim";
import { t } from "../dil";

/** Yasal metinlerin adresi — web sitesinde, uygulamayla aynı sunucuda. */
export const GIZLILIK_ADRESI = `${API_TABAN}/gizlilik`;
export const KOSULLAR_ADRESI = `${API_TABAN}/kullanim-kosullari`;

export function yasalMetniAc(adres: string) {
  void Linking.openURL(adres);
}

/**
 * "Devam ederek … kabul edersin" satırı — kayıt ve giriş ekranlarında.
 *
 * App Store kullanıcı içeriği kuralı (1.2), yorum yazılabilen
 * uygulamalarda kullanıcının kötü içeriğe tahammül olmadığını söyleyen
 * koşulları KABUL etmesini istiyor; KVKK de aydınlatma metnine kayıt
 * anında erişilebilmesini. Sosyal giriş de hesap açtığı için satır
 * e-postalı kayıtla birlikte o düğmeleri de kapsıyor.
 */
export function YasalNot({ eylem }: { eylem: string }) {
  return (
    <Text style={stiller.metin}>
      {eylem}
      {t("yasal.onEk")}
      <Baglanti adres={KOSULLAR_ADRESI}>{t("yasal.kosullar")}</Baglanti>
      {t("yasal.kosullarEki")}
      <Baglanti adres={GIZLILIK_ADRESI}>{t("yasal.gizlilik")}</Baglanti>
      {t("yasal.gizlilikEki")}
    </Text>
  );
}

function Baglanti({ adres, children }: { adres: string; children: string }) {
  return (
    <Text
      style={stiller.baglanti}
      onPress={() => yasalMetniAc(adres)}
      accessibilityRole="link"
      suppressHighlighting={false}
    >
      {children}
    </Text>
  );
}

const stiller = StyleSheet.create({
  metin: { ...yazi.kucuk, textAlign: "center", lineHeight: 18 },
  baglanti: { color: renkler.vurguParlak, fontFamily: fontlar.yariKalin },
});
