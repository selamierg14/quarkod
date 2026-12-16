import { Ikon, type IkonAdi } from "../src/bilesenler/Ikon";
import { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  useWindowDimensions,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { renkler, yazi, bosluk, yaricap } from "../src/tasarim";
import { Basilabilir } from "../src/bilesenler/Basilabilir";
import { tanitimiGorulduIsaretle } from "../src/ozellikler/tanitim/tanitimDurumu";
import { t } from "../src/dil";

type Sayfa = { anahtar: string; simge: IkonAdi; baslik: string; metin: string };

/**
 * Üç sayfa, üç vaat — ve hepsi uygulamanın GERÇEKTEN yaptığı şeyler.
 * Konum ya da bildirim izni burada İSTENMİYOR: izin, ihtiyacın doğduğu
 * anda ve gerekçesiyle isteniyor (Keşfet'teki konum kartı, QR tarama).
 */
const SAYFALAR: Sayfa[] = [
  {
    anahtar: "kesfet",
    simge: "pusula",
    baslik: t("tanitim.1.baslik"),
    metin: t("tanitim.1.metin"),
  },
  {
    anahtar: "dogrula",
    simge: "tara",
    baslik: t("tanitim.2.baslik"),
    metin: t("tanitim.2.metin"),
  },
  {
    anahtar: "yorum",
    simge: "hediye",
    baslik: t("tanitim.3.baslik"),
    metin: t("tanitim.3.metin"),
  },
];

export default function TanitimEkrani() {
  const guvenliAlan = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const liste = useRef<FlatList<Sayfa>>(null);
  const [sira, setSira] = useState(0);
  const sonSayfa = sira === SAYFALAR.length - 1;

  async function bitir() {
    await tanitimiGorulduIsaretle();
    router.replace("/kesfet");
  }

  function ileri() {
    if (sonSayfa) {
      void bitir();
      return;
    }
    liste.current?.scrollToIndex({ index: sira + 1, animated: true });
  }

  function kaydirildi(olay: NativeSyntheticEvent<NativeScrollEvent>) {
    setSira(Math.round(olay.nativeEvent.contentOffset.x / width));
  }

  return (
    <View style={[stiller.kap, { paddingTop: guvenliAlan.top, paddingBottom: guvenliAlan.bottom + bosluk.l }]}>
      <View style={stiller.ustSatir}>
        {!sonSayfa ? (
          <Basilabilir onPress={() => void bitir()} titresim="yok" accessibilityRole="button">
            <Text style={stiller.atla}>{t("tanitim.atla")}</Text>
          </Basilabilir>
        ) : null}
      </View>

      <FlatList
        ref={liste}
        data={SAYFALAR}
        keyExtractor={(s) => s.anahtar}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={kaydirildi}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        renderItem={({ item }) => (
          <View style={[stiller.sayfa, { width }]}>
            <View style={stiller.simgeKutusu}>
              <Ikon ad={item.simge} boyut={52} renk={renkler.vurgu} kalinlik={1.6} />
            </View>
            <Text style={[yazi.ekranBasligi, stiller.ortali]}>{item.baslik}</Text>
            <Text style={[yazi.govde, stiller.ortali, stiller.metin]}>{item.metin}</Text>
          </View>
        )}
      />

      <View style={stiller.alt}>
        <View style={stiller.noktalar} accessibilityLabel={`Sayfa ${sira + 1} / ${SAYFALAR.length}`}>
          {SAYFALAR.map((s, i) => (
            <View key={s.anahtar} style={[stiller.nokta, i === sira && stiller.noktaAktif]} />
          ))}
        </View>
        <Basilabilir style={stiller.dugme} onPress={ileri} titresim="orta" accessibilityRole="button">
          <Text style={yazi.buton}>{sonSayfa ? t("tanitim.basla") : t("genel.devam")}</Text>
        </Basilabilir>
      </View>
    </View>
  );
}

const stiller = StyleSheet.create({
  kap: { flex: 1, backgroundColor: renkler.zemin },
  ustSatir: { height: 44, alignItems: "flex-end", justifyContent: "center", paddingHorizontal: bosluk.xl },
  atla: { ...yazi.govde, color: renkler.metin.soluk },
  sayfa: { flex: 1, alignItems: "center", justifyContent: "center", gap: bosluk.l, paddingHorizontal: bosluk.xxl },
  simgeKutusu: {
    width: 120,
    height: 120,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: renkler.vurguSoluk,
    marginBottom: bosluk.l,
  },
  ortali: { textAlign: "center" },
  metin: { maxWidth: 320 },
  alt: { gap: bosluk.xl, paddingHorizontal: bosluk.xl },
  noktalar: { flexDirection: "row", justifyContent: "center", gap: bosluk.s },
  nokta: { width: 8, height: 8, borderRadius: 4, backgroundColor: renkler.cizgiBelirgin },
  noktaAktif: { width: 22, backgroundColor: renkler.vurgu },
  dugme: {
    height: 52,
    borderRadius: yaricap.tam,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: renkler.vurgu,
  },
});
