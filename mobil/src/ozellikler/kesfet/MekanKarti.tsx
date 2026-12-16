import { View, Text, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Basilabilir } from "../../bilesenler/Basilabilir";
import { Gorsel } from "../../bilesenler/Gorsel";
import { AcikRozeti } from "../../bilesenler/AcikRozeti";
import type { MekanOzet } from "../../api/tipler";
import {
  renkler,
  yazi,
  bosluk,
  yaricap,
  golge,
  fontlar,
} from "../../tasarim";
import { Ikon, turIkonu } from "../../bilesenler/Ikon";
import { BiletKesigi } from "../../bilesenler/BiletKesigi";
import { fiyatIsareti, mesafeMetni, puanMetni, turAdi, turKisaAdi } from "../mekan/etiketler";

/**
 * Yatay şeritteki mekan kartı.
 *
 * Kart eskiden yalnızca ad, puan ve fiyat taşıyordu; mesafe ve tür
 * kullanıcının "buraya gider miyim" kararını veren iki bilgiydi ve ikisi
 * de yoktu. Şerit kartında yer dar olduğu için özellik rozetleri burada
 * değil, dikey listedeki satırda gösteriliyor (bkz. MekanSatiri).
 *
 * "Vapur" düzeni: üstte fotoğraf, bilet kesiği, altta beyaz koçan. Ad ve
 * puan artık fotoğrafın üstünde değil koçanda — açık renkli fotoğrafta
 * okunmama sorunu tamamen kalktı, perde yalnızca üst rozet için kaldı.
 */
export function MekanKarti({
  mekan,
  genislik,
  buyuk = false,
  sira = 0,
  onPress,
}: {
  mekan: MekanOzet;
  genislik: number;
  buyuk?: boolean;
  sira?: number;
  onPress?: () => void;
}) {
  const mesafe = mesafeMetni(mekan.mesafeMetre);
  const puan = puanMetni(mekan.puan);
  const fiyat = fiyatIsareti(mekan.fiyatSegmenti);

  return (
    <Animated.View entering={FadeInDown.delay(Math.min(sira, 6) * 55).duration(360).springify()}>
      <Basilabilir
        onPress={onPress}
        style={[{ width: genislik }, stiller.kart, golge("m")]}
        olcek={0.97}
        accessibilityRole="button"
        accessibilityLabel={`${mekan.ad}, ${turAdi(mekan.tur)}${puan ? `, ${puan} puan` : ""}`}
      >
        <View style={{ height: buyuk ? 140 : 104, backgroundColor: renkler.katmanYuksek }}>
          <Gorsel
            kaynak={mekan.kapakUrl}
            markaRengi={mekan.markaRengi}
            stil={StyleSheet.absoluteFill}
          />
          {/* Üst perde: açık renkli fotoğrafta (latte köpüğü) rozet kaybolmasın. */}
          <LinearGradient
            colors={["rgba(14,21,18,0.5)", "transparent"]}
            locations={[0, 0.55]}
            style={StyleSheet.absoluteFill}
          />
          <View style={stiller.ustSatir}>
            <View style={stiller.turRozeti}>
              <Ikon ad={turIkonu(mekan.tur)} boyut={12} renk={renkler.fotoUstu.ana} kalinlik={2.2} />
              <Text style={stiller.turMetni} numberOfLines={1}>
                {turKisaAdi(mekan.tur)}
              </Text>
            </View>
            {mekan.etkinlikler.length > 0 ? (
              <View style={stiller.etkinlikRozeti} accessibilityLabel="Bu hafta etkinlik var">
                <Ikon ad="alev" boyut={13} renk="#FFFFFF" kalinlik={2.2} />
              </View>
            ) : null}
          </View>
        </View>

        <BiletKesigi zemin={renkler.zemin} delik={16} />

        <View style={stiller.kocan}>
          <View style={stiller.adSatiri}>
            <Text style={[yazi.kartBasligi, stiller.ad]} numberOfLines={1}>
              {mekan.ad}
            </Text>
            {puan ? (
              <View style={stiller.puanKap}>
                <Ikon ad="yildiz" boyut={13} renk={renkler.odul} dolu />
                <Text style={stiller.puan}>{puan}</Text>
              </View>
            ) : null}
          </View>
          <Text style={yazi.etiket} numberOfLines={1}>
            {[turKisaAdi(mekan.tur), mesafe, fiyat].filter(Boolean).join(" · ")}
          </Text>
          {/* Kartta YALNIZCA "açık" gösteriliyor, kapalı gösterilmiyor:
              şeritler bir öneri vitrini; her kartın altına gri "kapalı"
              yazmak vitrini ölü bir listeye çeviriyor. Kapalı bilgisi dikey
              listede ve mekan sayfasında zaten var. */}
          {mekan.acik === "acik" ? <AcikRozeti durum="acik" boyut="kucuk" /> : null}
        </View>
      </Basilabilir>
    </Animated.View>
  );
}

const stiller = StyleSheet.create({
  kart: {
    borderRadius: yaricap.l,
    overflow: "hidden",
    backgroundColor: renkler.katman,
    minHeight: 0,
  },
  ustSatir: {
    position: "absolute",
    top: bosluk.s,
    left: bosluk.s,
    right: bosluk.s,
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.xs,
  },
  turRozeti: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    maxWidth: "75%",
    paddingHorizontal: bosluk.s,
    height: 24,
    borderRadius: yaricap.tam,
    backgroundColor: renkler.fotoUstu.rozet,
  },
  turMetni: { fontSize: 11, fontFamily: fontlar.kalin, color: renkler.fotoUstu.ana, letterSpacing: 0.3 },
  etkinlikRozeti: {
    marginLeft: "auto",
    width: 26,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: yaricap.tam,
    backgroundColor: renkler.odul,
  },
  kocan: {
    paddingHorizontal: bosluk.m,
    paddingTop: 2,
    paddingBottom: bosluk.m,
    gap: 3,
  },
  adSatiri: { flexDirection: "row", alignItems: "center", gap: bosluk.s },
  ad: { flex: 1 },
  puanKap: { flexDirection: "row", alignItems: "center", gap: 3 },
  puan: { fontSize: 13, fontFamily: fontlar.kalin, color: renkler.metin.ana },
});
