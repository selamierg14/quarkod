import { hataIzlemeyleSar } from "../src/hata-izleme";
import { useEffect } from "react";
import { View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import {
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
} from "@expo-google-fonts/figtree";
import {
  BricolageGrotesque_700Bold,
  BricolageGrotesque_800ExtraBold,
} from "@expo-google-fonts/bricolage-grotesque";
import { JetBrainsMono_500Medium } from "@expo-google-fonts/jetbrains-mono";
import { renkler, temaKoyuMu } from "../src/tasarim";
import { useOturum } from "../src/store/oturum";
import { useBildirimYonlendirme } from "../src/push/yonlendirme";

// Fontlar yüklenmeden açılış ekranı kapanmasın: aksi hâlde arayüz bir
// kare sistem fontuyla çizilip sonra asıl fonta atlıyor ve metinler
// gözle görülür şekilde kayıyor.
void SplashScreen.preventAutoHideAsync();

function KokLayout() {
  // "Vapur" tasarımı: gövde Figtree, başlık Bricolage Grotesque, kupon
  // kodu JetBrains Mono (bkz. src/tasarim/tipografi.ts).
  const [fontlarHazir] = useFonts({
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
    JetBrainsMono_500Medium,
  });

  const hazirla = useOturum((s) => s.hazirla);
  const oturumDurumu = useOturum((s) => s.durum);

  // Kök layout, yönlendirici hazırken çalışan en dış bileşen: bildirimle
  // açılışta hedef sayfaya buradan gidiliyor.
  useBildirimYonlendirme();

  useEffect(() => {
    void hazirla();
  }, [hazirla]);

  useEffect(() => {
    // İkisi de bitmeden açılmıyor: font hazır ama oturum bilinmiyorsa
    // kullanıcı bir an giriş ekranını görüp ana ekrana atlıyordu.
    if (fontlarHazir && oturumDurumu !== "yukleniyor") {
      void SplashScreen.hideAsync();
    }
  }, [fontlarHazir, oturumDurumu]);

  if (!fontlarHazir) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: renkler.zemin }}>
      <SafeAreaProvider>
        <View style={{ flex: 1, backgroundColor: renkler.zemin }}>
          <StatusBar style={temaKoyuMu ? "light" : "dark"} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: renkler.zemin },
              // Yeni ekranlar sağdan kayarak gelsin (iOS'un kendi hissi),
              // Android'de de aynı olsun ki iki platform aynı uygulama
              // gibi dursun.
              animation: "slide_from_right",
            }}
          />
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default hataIzlemeyleSar(KokLayout);
