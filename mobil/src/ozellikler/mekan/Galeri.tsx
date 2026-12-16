import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Modal,
  FlatList,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Gorsel } from "../../bilesenler/Gorsel";
import { Ikon } from "../../bilesenler/Ikon";
import { Basilabilir } from "../../bilesenler/Basilabilir";
import { renkler, yazi, bosluk, yaricap } from "../../tasarim";
import { t } from "../../dil";

/**
 * Mekan fotoğraf galerisi.
 *
 * Mekan sayfasında tek bir kapak fotoğrafı vardı ve çoğu zaman mekana ait
 * değildi; kullanıcı "içerisi nasıl" sorusuna cevap bulamıyordu.
 * Fotoğrafları işletme panelden yüklüyor (en fazla 8). Şerit yatay
 * kayıyor; dokununca tam ekran, kaydırılabilir görünüm açılıyor.
 */
export function Galeri({ fotograflar, mekanAdi }: { fotograflar: string[]; mekanAdi: string }) {
  const [acikSira, setAcikSira] = useState<number | null>(null);
  if (fotograflar.length === 0) return null;

  return (
    <View style={{ gap: bosluk.s }}>
      <Text style={yazi.bolumBasligi}>{t("mekan.fotograflar")}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: bosluk.s, paddingRight: bosluk.xl }}
      >
        {fotograflar.map((adres, i) => (
          <Basilabilir
            key={adres}
            onPress={() => setAcikSira(i)}
            olcek={0.97}
            style={stiller.kutu}
            accessibilityRole="imagebutton"
            accessibilityLabel={t("mekan.fotografEtiketi", { ad: mekanAdi, sira: i + 1 })}
          >
            <Gorsel kaynak={adres} stil={StyleSheet.absoluteFill} />
          </Basilabilir>
        ))}
      </ScrollView>

      <TamEkran
        fotograflar={fotograflar}
        baslangic={acikSira}
        onKapat={() => setAcikSira(null)}
      />
    </View>
  );
}

function TamEkran({
  fotograflar,
  baslangic,
  onKapat,
}: {
  fotograflar: string[];
  baslangic: number | null;
  onKapat: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const guvenliAlan = useSafeAreaInsets();
  const [sira, setSira] = useState(0);

  return (
    <Modal
      visible={baslangic !== null}
      animationType="fade"
      transparent
      onRequestClose={onKapat}
      onShow={() => setSira(baslangic ?? 0)}
      statusBarTranslucent
    >
      <View style={stiller.perde}>
        {baslangic !== null ? (
          <FlatList
            data={fotograflar}
            keyExtractor={(a) => a}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={baslangic}
            getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
            onMomentumScrollEnd={(e) => setSira(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item }) => (
              <View style={{ width, height, justifyContent: "center" }}>
                <Gorsel
                  kaynak={item}
                  contentFit="contain"
                  markaRengi="transparent"
                  stil={{ width, height: height * 0.75 }}
                />
              </View>
            )}
          />
        ) : null}
        <View style={[stiller.ust, { top: guvenliAlan.top + bosluk.s }]}>
          <Text style={stiller.sayac}>
            {sira + 1} / {fotograflar.length}
          </Text>
          <Basilabilir
            onPress={onKapat}
            style={stiller.kapat}
            accessibilityRole="button"
            accessibilityLabel={t("genel.kapat")}
          >
            <Ikon ad="kapat" boyut={20} renk={renkler.fotoUstu.ana} kalinlik={2.4} />
          </Basilabilir>
        </View>
      </View>
    </Modal>
  );
}

const stiller = StyleSheet.create({
  kutu: {
    width: 220,
    height: 150,
    borderRadius: yaricap.l,
    overflow: "hidden",
    backgroundColor: renkler.katmanYuksek,
  },
  // Tam ekran görünüm iki temada da koyu: fotoğraf en iyi koyu zeminde durur.
  perde: { flex: 1, backgroundColor: "rgba(0,0,0,0.94)" },
  ust: {
    position: "absolute",
    left: bosluk.l,
    right: bosluk.l,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sayac: { ...yazi.govde, color: renkler.fotoUstu.govde, fontVariant: ["tabular-nums"] },
  kapat: {
    width: 40,
    height: 40,
    minHeight: 40,
    borderRadius: yaricap.tam,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
  },
});
