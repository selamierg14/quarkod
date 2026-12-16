import { iki } from "../../dil";
import { View, Text, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn } from "react-native-reanimated";
import { Basilabilir } from "../../bilesenler/Basilabilir";
import { Gorsel } from "../../bilesenler/Gorsel";
import type { MekanOzet } from "../../api/tipler";
import { renkler, yazi, bosluk, yaricap, golge, fontlar } from "../../tasarim";
import { mesafeMetni, puanMetni, turAdi, turKisaAdi } from "../mekan/etiketler";
import { Ikon } from "../../bilesenler/Ikon";
import { BiletKesigi } from "../../bilesenler/BiletKesigi";

/**
 * Ekranın en üstündeki tam genişlikte vitrin kartı.
 *
 * Keşfet'te her şey aynı boyda kartlardan oluşuyordu; göz nereye
 * bakacağını bilmiyor ve ekran "liste" gibi duruyordu. Tek bir büyük
 * görsel, sayfaya bir giriş noktası ve editoryal bir ses veriyor —
 * "bugün şuraya bak" diyen bir vitrin.
 *
 * İçerik seçimi öncelik sırasıyla: sponsorlu mekan, sonra bu hafta
 * etkinliği olan, sonra en yakın/ilk mekan. Sponsorluk zaten ücretli bir
 * yerleşim; en görünür alanı ona ayırmak ürünün gelir modeliyle tutarlı.
 *
 * "Vapur" düzeni: fotoğrafta yalnızca vitrin başlığı (etkinlik ya da
 * mekan), bilet kesiğinin altındaki beyaz koçanda mekan adı, semt/mesafe
 * satırı ve puan. Bilet kesiği tasarımın imzası; ilk bakılan yer burası.
 */
export function VitrinKarti({
  mekan,
  onPress,
}: {
  mekan: MekanOzet;
  onPress?: () => void;
}) {
  const etkinlik = mekan.etkinlikler[0] ?? null;
  const puan = puanMetni(mekan.puan);
  const mesafe = mesafeMetni(mekan.mesafeMetre);

  const ustEtiket = mekan.sponsorluMu
    ? iki("ÖNE ÇIKAN", "FEATURED")
    : etkinlik
      ? iki("BU HAFTA", "THIS WEEK")
      : iki("BUGÜN NEREYE?", "WHERE TO TODAY?");

  return (
    <Animated.View entering={FadeIn.duration(420)} style={{ paddingHorizontal: bosluk.xl }}>
      <Basilabilir
        onPress={onPress}
        olcek={0.985}
        style={[stiller.kart, golge("l")]}
        accessibilityRole="button"
        accessibilityLabel={`${ustEtiket}: ${mekan.ad}`}
      >
        <View style={stiller.foto}>
          <Gorsel
            kaynak={mekan.kapakUrl}
            markaRengi={mekan.markaRengi}
            oncelik="high"
            stil={StyleSheet.absoluteFill}
          />
          {/* Perde yalnızca başlığın arkasında: açık renkli fotoğrafta
              beyaz başlık kaybolmasın. */}
          <LinearGradient
            colors={["rgba(14,21,18,0.45)", "transparent", "rgba(14,21,18,0.85)"]}
            locations={[0, 0.35, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={stiller.etiket}>
            <Text style={stiller.etiketMetni}>{ustEtiket}</Text>
          </View>
          <Text style={stiller.baslik} numberOfLines={2}>
            {etkinlik ? etkinlik.baslik : mekan.ad}
          </Text>
        </View>

        <BiletKesigi zemin={renkler.zemin} />

        <View style={stiller.kocan}>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text style={yazi.kartBasligi} numberOfLines={1}>
              {etkinlik ? mekan.ad : turAdi(mekan.tur)}
            </Text>
            <Text style={yazi.etiket} numberOfLines={1}>
              {[turKisaAdi(mekan.tur), mesafe].filter(Boolean).join(" · ")}
            </Text>
          </View>
          {puan ? (
            <View style={stiller.puan}>
              <Ikon ad="yildiz" boyut={15} renk={renkler.odul} dolu />
              <Text style={stiller.puanMetni}>{puan}</Text>
            </View>
          ) : null}
        </View>
      </Basilabilir>
    </Animated.View>
  );
}

const stiller = StyleSheet.create({
  kart: {
    borderRadius: yaricap.xl,
    overflow: "hidden",
    backgroundColor: renkler.katman,
  },
  foto: {
    height: 176,
    justifyContent: "flex-end",
    backgroundColor: renkler.katmanYuksek,
  },
  etiket: {
    position: "absolute",
    top: bosluk.m,
    left: bosluk.m,
    paddingHorizontal: bosluk.s,
    paddingVertical: 5,
    borderRadius: yaricap.tam,
    backgroundColor: renkler.fotoUstu.rozet,
  },
  etiketMetni: {
    ...yazi.etiket,
    color: renkler.fotoUstu.ana,
  },
  baslik: {
    padding: bosluk.l,
    fontFamily: fontlar.baslik,
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.5,
    color: renkler.fotoUstu.ana,
  },
  kocan: {
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.m,
    paddingHorizontal: bosluk.l,
    paddingTop: 2,
    paddingBottom: bosluk.l,
  },
  puan: { flexDirection: "row", alignItems: "center", gap: 4 },
  puanMetni: { fontFamily: fontlar.kalin, fontSize: 15, color: renkler.metin.ana },
});
