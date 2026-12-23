import { iki } from "../../dil";
import { useEffect } from "react";
import { View, Text, StyleSheet, Linking, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import {
  renkler,
  yazi,
  bosluk,
  yaricap,
  golge,
  turRenkleri,
  fontlar,
  SEKME_YUKSEKLIGI,
} from "../../tasarim";
import { kalanMetni, useDakikaSaati } from "../bugun/BugunKartlari";
import { Ikon, turIkonu } from "../../bilesenler/Ikon";
import { TARA_TASMASI } from "../../bilesenler/TaraDugmesi";
import { Basilabilir } from "../../bilesenler/Basilabilir";
import { AcikRozeti } from "../../bilesenler/AcikRozeti";
import type { MekanOzet } from "../../api/tipler";

/**
 * Pin'e dokununca alttan çıkan mekan kartı.
 *
 * Yeni bir ekrana gitmek yerine alttan açılan bir panel: kullanıcı
 * haritadaki yerini kaybetmiyor, karta bakıp kapatınca aynı noktada
 * kalıyor. Tam ekran bir detay sayfası, "şuradaki üç mekana da bakayım"
 * akışını her seferinde geri tuşuna basmaya çeviriyordu.
 *
 * Giriş/çıkış `withTiming` + yumuşama eğrisiyle: panel yalnızca
 * belirmiyor, aşağıdan yukarı kayarak geliyor — nereden geldiği
 * görüldüğü için kapatıldığında nereye gittiği de belli oluyor.
 */
export function MekanSayfasi({
  mekan,
  onKapat,
}: {
  mekan: MekanOzet | null;
  onKapat: () => void;
}) {
  const guvenliAlan = useSafeAreaInsets();
  const router = useRouter();
  const acilma = useSharedValue(0);
  const simdi = useDakikaSaati();

  useEffect(() => {
    acilma.value = withTiming(mekan ? 1 : 0, {
      duration: mekan ? 320 : 220,
      easing: mekan ? Easing.out(Easing.cubic) : Easing.in(Easing.quad),
    });
  }, [mekan, acilma]);

  const animasyon = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - acilma.value) * 260 }],
    opacity: acilma.value,
  }));

  // Kapanma animasyonu bitene kadar son mekan ekranda kalmalı; `mekan`
  // null olur olmaz sökülürse panel kayarak değil, aniden yok oluyor.
  if (!mekan) return null;

  const turRengi = turRenkleri[mekan.tur] ?? renkler.vurgu;
  const etkinlik = mekan.etkinlikler.find((e) => e.tur === "indirim") ?? mekan.etkinlikler[0] ?? null;

  return (
    <Animated.View
      style={[
        stiller.kap,
        // Sekme çubuğunun ortasındaki QR düğmesi çubuğun üstüne TARA_TASMASI
        // kadar taşıyor; panel onun da üstünde durmalı — eskiden yüzen QR
        // düğmesi bu panelin iki("Yol tarifi", "Directions")/"Mekana git" düğmelerinin üstüne
        // biniyordu.
        { bottom: SEKME_YUKSEKLIGI + guvenliAlan.bottom + TARA_TASMASI + bosluk.s },
        golge("l"),
        animasyon,
      ]}
      accessibilityViewIsModal
    >
      {/* Tutamak: panelin sürüklenebilir/kapatılabilir olduğunu söyleyen
          evrensel işaret. */}
      <View style={stiller.tutamak} />

      <View style={stiller.ustSatir}>
        <View style={[stiller.turRozeti, { backgroundColor: `${turRengi}26` }]}>
          <Ikon ad={turIkonu(mekan.tur)} boyut={20} renk={turRengi} />
        </View>

        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={yazi.kartBasligi} numberOfLines={1}>
            {mekan.ad}
          </Text>
          <Text style={yazi.kucuk} numberOfLines={1}>
            {mekan.puan !== null
              ? `★ ${mekan.puan.toFixed(1)} · ${mekan.degerlendirmeSayisi} ${iki("değerlendirme", "reviews")}`
              : iki("Henüz puan yok", "No ratings yet")}
            {mekan.mesafeMetre !== null ? `  ·  ${mesafeYazisi(mekan.mesafeMetre)}` : ""}
          </Text>
          {/* Panel haritadan ve Keşfet'ten açılıyor; kullanıcı buradan
              "yol tarifi"ne basıp yola çıkabiliyor. Açıklık tam da bu
              kararın yanında durmalı — kapalıysa da yazıyor. */}
          <AcikRozeti
            durum={mekan.acik}
            sonrakiAcilis={mekan.sonrakiAcilis}
            boyut="kucuk"
          />
        </View>

        <Basilabilir style={stiller.kapatButonu} onPress={onKapat} accessibilityLabel={iki("Kapat", "Close")}>
          <Ikon ad="kapat" boyut={16} renk={renkler.metin.govde} kalinlik={2.4} />
        </Basilabilir>
      </View>

      {etkinlik ? (
        <View style={stiller.etkinlik}>
          <Ikon ad={etkinlik.tur === "indirim" ? "indirim" : "alev"} boyut={14} renk={renkler.odul} />
          <Text style={stiller.etkinlikMetni} numberOfLines={1}>
            {etkinlik.tur === "indirim"
              ? [etkinlik.baslik, kalanMetni(etkinlik.bitis, simdi)].filter(Boolean).join(" · ")
              : etkinlik.baslik}
          </Text>
        </View>
      ) : null}

      <View style={stiller.butonlar}>
        <Basilabilir
          style={[stiller.buton, stiller.butonIkincil]}
          titresim="hafif"
          onPress={() => {
            const { enlem, boylam } = mekan.konum;
            if (enlem === null || boylam === null) return;
            // Apple Haritalar / Google Haritalar: platformun kendi
            // uygulamasını açmak, gömülü bir yol tarifi çizmekten hem
            // daha doğru hem de kullanıcının alışık olduğu yol.
            const adres = Platform.select({
              ios: `http://maps.apple.com/?daddr=${enlem},${boylam}`,
              default: `https://www.google.com/maps/dir/?api=1&destination=${enlem},${boylam}`,
            });
            void Linking.openURL(adres);
          }}
        >
          <Text style={yazi.butonIkincil}>{iki("Yol tarifi", "Directions")}</Text>
        </Basilabilir>

        <Basilabilir
          style={[stiller.buton, { backgroundColor: renkler.vurgu }]}
          titresim="orta"
          onPress={() => {
            // iki("Detay", "Details") düğmesi eskiden yalnızca paneli kapatıyordu — açacak
            // bir detay sayfası yoktu. Panel kapanıp ardından sayfa
            // açılıyor: geri dönüldüğünde harita, panelin altında kalmış
            // eski hâliyle değil temiz hâliyle karşılıyor.
            const hedef = mekan.slug;
            onKapat();
            router.push(`/mekan/${hedef}`);
          }}
        >
          <Text style={yazi.buton}>{iki("Detay", "Details")}</Text>
        </Basilabilir>
      </View>
    </Animated.View>
  );
}

function mesafeYazisi(metre: number): string {
  return metre < 1000 ? `${Math.round(metre)} m` : `${(metre / 1000).toFixed(1)} km`;
}

const stiller = StyleSheet.create({
  kap: {
    position: "absolute",
    left: bosluk.l,
    right: bosluk.l,
    backgroundColor: renkler.katman,
    borderRadius: yaricap.xl,
    paddingHorizontal: bosluk.l,
    paddingBottom: bosluk.l,
    paddingTop: bosluk.s,
    gap: bosluk.m,
    overflow: "hidden",
  },
  tutamak: {
    alignSelf: "center",
    width: 36,
    height: 4,
    borderRadius: yaricap.tam,
    backgroundColor: renkler.cizgiBelirgin,
  },
  ustSatir: { flexDirection: "row", alignItems: "center", gap: bosluk.m },
  turRozeti: {
    width: 42,
    height: 42,
    borderRadius: yaricap.m,
    alignItems: "center",
    justifyContent: "center",
  },
  kapatButonu: {
    width: 32,
    height: 32,
    minHeight: 32,
    borderRadius: yaricap.tam,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: renkler.katmanYuksek,
  },
  etkinlik: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: renkler.odulSoluk,
    paddingHorizontal: bosluk.m,
    paddingVertical: 5,
    borderRadius: yaricap.tam,
  },
  etkinlikMetni: { ...yazi.kucuk, color: renkler.odul, fontFamily: fontlar.yariKalin },
  butonlar: { flexDirection: "row", gap: bosluk.m },
  buton: {
    flex: 1,
    minHeight: 46,
    borderRadius: yaricap.m,
    alignItems: "center",
    justifyContent: "center",
  },
  butonIkincil: { backgroundColor: renkler.katmanYuksek },
});
