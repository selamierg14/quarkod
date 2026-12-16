import { View, StyleSheet } from "react-native";
import { renkler } from "../tasarim";

/**
 * Bilet koçanı kesiği — "Vapur" tasarımının imzası.
 *
 * Vapur biletinin yırtma çizgisi: kesik çizgi + iki yanda yarım daire
 * delik. YALNIZCA iki yerde kullanılıyor: vitrin/mekan kartının fotoğrafla
 * bilgi bölümü arası ve ödül/kupon bileti. Her karta konursa imza olmaktan
 * çıkıp süse dönüşür.
 *
 * Kesik çizgi tek tek parçalardan çiziliyor: RN'de `borderStyle: dashed`
 * yalnızca dört kenar birden tanımlıyken iOS'ta güvenilir çalışıyor.
 *
 * `zemin` deliklerin rengi — kartın DURDUĞU yüzeyin rengi olmalı ki delik
 * gerçekten oyulmuş gibi görünsün.
 */
export function BiletKesigi({
  zemin = renkler.zemin,
  cizgi = renkler.cizgi,
  delik = 20,
}: {
  zemin?: string;
  cizgi?: string;
  delik?: number;
}) {
  const yari = delik / 2;
  return (
    <View
      style={[stiller.kap, { height: delik }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View
        style={[
          stiller.delik,
          { width: delik, height: delik, borderRadius: yari, left: -yari, backgroundColor: zemin },
        ]}
      />
      <View style={[stiller.cizgiSatiri, { marginHorizontal: yari + 6 }]}>
        {Array.from({ length: 40 }, (_, i) => (
          <View key={i} style={[stiller.parca, { backgroundColor: cizgi }]} />
        ))}
      </View>
      <View
        style={[
          stiller.delik,
          { width: delik, height: delik, borderRadius: yari, right: -yari, backgroundColor: zemin },
        ]}
      />
    </View>
  );
}

const stiller = StyleSheet.create({
  kap: { justifyContent: "center", overflow: "visible" },
  delik: { position: "absolute", top: 0 },
  cizgiSatiri: {
    flexDirection: "row",
    gap: 5,
    overflow: "hidden",
    height: 2,
  },
  parca: { width: 7, height: 2, borderRadius: 1 },
});
