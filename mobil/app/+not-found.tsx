import { iki } from "../src/dil";
import { Ikon } from "../src/bilesenler/Ikon";
import { View, Text, StyleSheet } from "react-native";
import { Stack, useRouter } from "expo-router";
import { renkler, yazi, bosluk } from "../src/tasarim";
import { AnaDugme } from "../src/bilesenler/Form";

/**
 * Tanınmayan yol.
 *
 * Bu dosya yokken Expo Router kendi geliştirici sayfasını gösteriyordu:
 * İngilizce "Unmatched Route" başlığı ve "Sitemap" bağlantısı. Eski bir
 * paylaşım bağlantısı ya da yanlış bir bildirim yolu kullanıcıyı oraya
 * düşürüyor ve uygulamadan çıkış yolu göstermiyordu.
 */
export default function BulunamadiEkrani() {
  const router = useRouter();
  return (
    <>
      <Stack.Screen options={{ title: iki("Bulunamadı", "Not found") }} />
      <View style={stiller.kap}>
        <Ikon ad="pusula" boyut={48} renk={renkler.vurgu} kalinlik={1.6} />
        <Text style={[yazi.ekranBasligi, { textAlign: "center" }]}>{iki("Burası boş çıktı", "Nothing here")}</Text>
        <Text style={[yazi.govde, { textAlign: "center" }]}>
          {iki("Aradığın sayfa taşınmış ya da hiç olmamış olabilir.", "The page you're looking for may have moved or never existed.")}
        </Text>
        <View style={{ alignSelf: "stretch" }}>
          <AnaDugme metin={iki("Keşfet'e dön", "Back to Explore")} onPress={() => router.replace("/kesfet")} />
        </View>
      </View>
    </>
  );
}

const stiller = StyleSheet.create({
  kap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: bosluk.m,
    padding: bosluk.xl,
    backgroundColor: renkler.zemin,
  },
});
