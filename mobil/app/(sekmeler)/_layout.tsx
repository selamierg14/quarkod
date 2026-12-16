import { useEffect } from "react";
import { View, StyleSheet, Platform } from "react-native";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  interpolate,
} from "react-native-reanimated";
import { Ikon } from "../../src/bilesenler/Ikon";
import { CamYuzey } from "../../src/bilesenler/CamYuzey";
import { TaraDugmesi } from "../../src/bilesenler/TaraDugmesi";
import { renkler, bosluk, yaricap, fontlar, SEKME_YUKSEKLIGI } from "../../src/tasarim";
import { KUPON_AKTIF } from "../../src/ozellikler";
import { useOturum } from "../../src/store/oturum";
import { t } from "../../src/dil";

/**
 * Alt navigasyon — ekranın altında yüzen buzlu cam ada.
 *
 * Kenardan kenara opak bir çubuk yerine yüzen bir ada: içerik altından
 * geçerken görünüyor, uygulama "kat kat" hissediliyor. Aktif sekme
 * soluk griden parlak beyaza geçiyor VE ikonun arkasında renkli bir
 * kapsül beliriyor — yalnızca renk değiştirmek, küçük ikonlarda hangi
 * sekmede olduğunu yeterince anlatmıyordu.
 */
export default function SekmeLayout() {
  const guvenliAlan = useSafeAreaInsets();
  const cuzdanVar = useOturum((s) => s.kullanici?.cuzdanVar ?? false);

  return (
    <View style={{ flex: 1 }}>
      <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        sceneStyle: { backgroundColor: renkler.zemin },
        tabBarStyle: {
          position: "absolute",
          borderTopWidth: 0,
          backgroundColor: "transparent",
          elevation: 0,
          height: SEKME_YUKSEKLIGI + guvenliAlan.bottom,
        },
        tabBarBackground: () => (
          <CamYuzey
            yogunluk={60}
            stil={[
              StyleSheet.absoluteFill,
              {
                borderTopLeftRadius: yaricap.xl,
                borderTopRightRadius: yaricap.xl,
                borderTopWidth: StyleSheet.hairlineWidth,
                borderColor: renkler.cizgi,
              },
            ]}
          />
        ),
      }}
      screenListeners={{
        // Sekme değişimi parmakla da hissedilsin.
        tabPress: () => {
          if (Platform.OS !== "web") void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        },
      }}
    >
      <Tabs.Screen
        name="kesfet"
        options={{
          tabBarIcon: ({ focused }) => <Sekme ad={t("sekme.kesfet")} aktif={focused} simge="pusula" />,
        }}
      />
      <Tabs.Screen
        name="harita"
        options={{
          tabBarIcon: ({ focused }) => <Sekme ad={t("sekme.harita")} aktif={focused} simge="harita" />,
        }}
      />
      {/* Orta yuva: karekod okutma. Gerçek sekme değil — düğme `/tara`yı
          açıyor (bkz. TaraDugmesi). Cüzdan gizliyken tam ortada duruyor. */}
      <Tabs.Screen
        name="okut"
        options={{
          tabBarAccessibilityLabel: "Karekod okut",
          tabBarButton: (props) => (
            <View style={props.style}>
              <TaraDugmesi />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="rotalar"
        options={{
          tabBarIcon: ({ focused }) => <Sekme ad={t("sekme.rotalar")} aktif={focused} simge="rota" />,
        }}
      />
      <Tabs.Screen
        name="cuzdan"
        options={{
          // Kupon/sadakat kapalıyken sekme gizleniyor: içeriği yalnızca
          // kupon ve damga kartıydı, açık bırakmak kullanıcıyı kalıcı
          // olarak boş bir ekrana götürmek olurdu (bkz. src/ozellikler.ts).
          // `href: null` ekranı yönlendirmede tutuyor ama çubuktan
          // düşürüyor; dosyayı silmeye gerek kalmıyor.
          // Global kupon kapalıyken de kullanıcının elinde sadakat kartı
          // ya da kuponu varsa sekme açılıyor (sunucudaki `cuzdanVar`).
          href: KUPON_AKTIF || cuzdanVar ? undefined : null,
          tabBarIcon: ({ focused }) => <Sekme ad={t("sekme.cuzdan")} aktif={focused} simge="cuzdan" />,
        }}
      />
      <Tabs.Screen
        name="profil"
        options={{
          tabBarIcon: ({ focused }) => <Sekme ad={t("sekme.profil")} aktif={focused} simge="kisi" />,
        }}
      />
      </Tabs>

    </View>
  );
}

function Sekme({
  ad,
  aktif,
  simge,
}: {
  ad: string;
  aktif: boolean;
  simge: "pusula" | "harita" | "rota" | "cuzdan" | "kisi";
}) {
  const gecis = useSharedValue(aktif ? 1 : 0);

  // Paylaşılan değere RENDER SIRASINDA yazmak Reanimated'ın açıkça
  // uyardığı bir hata: React ağacı çizilirken UI thread'e dokunmak,
  // eşzamanlı (concurrent) render'da yarım kalmış bir çizimin
  // animasyonu tetiklemesine yol açabiliyor. Yazma efekte alındı.
  useEffect(() => {
    gecis.value = withSpring(aktif ? 1 : 0, { damping: 16, stiffness: 220 });
  }, [aktif, gecis]);

  const kapsul = useAnimatedStyle(() => ({
    opacity: gecis.value,
    transform: [{ scale: interpolate(gecis.value, [0, 1], [0.6, 1]) }],
  }));

  const ikonKap = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(gecis.value, [0, 1], [0, -2]) }],
  }));

  const etiket = useAnimatedStyle(() => ({
    opacity: interpolate(gecis.value, [0, 1], [0.55, 1]),
  }));

  return (
    <View style={stiller.sekme}>
      <Animated.View style={[stiller.kapsul, kapsul]} />
      <Animated.View style={ikonKap}>
        <Ikon ad={simge} boyut={22} renk={aktif ? renkler.vurgu : renkler.metin.soluk} kalinlik={aktif ? 2.2 : 1.9} />
      </Animated.View>
      <Animated.Text
        style={[stiller.etiket, { color: aktif ? renkler.vurgu : renkler.metin.soluk }, etiket]}
      >
        {ad}
      </Animated.Text>
    </View>
  );
}

const stiller = StyleSheet.create({
  sekme: {
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    width: 64,
    paddingTop: bosluk.s,
  },
  kapsul: {
    position: "absolute",
    top: 2,
    width: 46,
    height: 30,
    borderRadius: yaricap.tam,
    backgroundColor: renkler.vurguSoluk,
  },
  etiket: {
    fontFamily: fontlar.yariKalin,
    fontSize: 11,
    letterSpacing: 0.1,
  },
});
