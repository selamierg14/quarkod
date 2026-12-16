import { useEffect } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Ikon, type IkonAdi } from "../../bilesenler/Ikon";
import { Basilabilir } from "../../bilesenler/Basilabilir";
import { Konfeti } from "../../bilesenler/Konfeti";
import { renkler, yazi, bosluk, yaricap, golge, fontlar } from "../../tasarim";
import type { ZiyaretYaniti } from "../../api/tipler";
import { t, iki } from "../../dil";

/**
 * Ziyaret doğrulandıktan sonraki ödül ekranı.
 *
 * Uygulamanın tek "kazandın" anı burası: karekodu okutmak dışında puan
 * kazandıran başka bir eylem yok. Bu yüzden ekran bir bildirim değil, bir
 * kutlama — konfeti, sıçrayan puan rozeti ve haptik onay birlikte
 * çalışıyor. Bir toast mesajı aynı bilgiyi verirdi ama uygulamanın
 * tekrar açılma sebebini vermezdi.
 *
 * Sıralama bilinçli: önce ne kazandığı (puan), sonra nerede kazandığı
 * (mekan), sonra varsa ekstralar (rozet, damga, kupon, rota). Kullanıcı
 * ilk yarım saniyede yalnızca ilk satırı okuyor.
 */
export function OdulSayfasi({
  sonuc,
  onKapat,
  onCuzdan,
  onDegerlendir,
}: {
  sonuc: ZiyaretYaniti;
  onKapat: () => void;
  onCuzdan: () => void;
  /** "Nasıldı?" — doğrulanmış ziyaretin puan/yorum ekranı. */
  onDegerlendir: () => void;
}) {
  const rozet = sonuc.yeniRozetler[0] ?? null;
  // `sadakat` sunucudan HİÇ GELMEYEBİLİR: kupon/sadakat özelliği kapalıyken
  // alan gönderilmiyor ve o zaman bu ekranda damga satırı da, kupon satırı
  // da çizilmiyor. Bayrağa değil VERİNİN VARLIĞINA bakıyoruz; böylece
  // özellik sunucudan geri açıldığında uygulamanın yeni bir sürümü
  // gerekmeden yeniden görünüyor.
  const sadakat = sonuc.sadakat ?? null;
  const kupon = sadakat?.kazanilanKupon ?? null;
  const rota = sonuc.tamamlananRotalar[0] ?? null;

  const sicrama = useSharedValue(0);

  useEffect(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    sicrama.value = withSequence(
      withSpring(1.12, { damping: 9, stiffness: 190 }),
      withSpring(1, { damping: 14, stiffness: 200 }),
    );
  }, [sicrama]);

  const puanStili = useAnimatedStyle(() => ({ transform: [{ scale: sicrama.value }] }));

  return (
    <View style={stiller.kap}>
      <Konfeti etkin />

      <ScrollView
        contentContainerStyle={stiller.icerik}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(420).springify()} style={{ alignItems: "center", gap: bosluk.s }}>
          <Animated.View style={[stiller.puanRozeti, golge("l", renkler.odul), puanStili]}>
            <LinearGradient
              colors={[renkler.odulParlak, renkler.odul]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Text style={stiller.puanSayisi}>+{sonuc.kazanilanPuan}</Text>
            <Text style={stiller.puanEtiketi}>{iki("PUAN", "POINTS")}</Text>
          </Animated.View>

          <Text style={stiller.baslik}>{iki("Ziyaretin doğrulandı", "Visit verified")}</Text>
          <Text style={stiller.mekan}>{sonuc.ziyaret.mekanAdi}</Text>
          <Text style={yazi.kucuk}>
            Toplam {sonuc.toplamPuan} puan · Seviye {sonuc.seviye}
          </Text>
        </Animated.View>

        <View style={{ gap: bosluk.m, width: "100%" }}>
          {rozet ? (
            <OdulSatiri
              gecikme={140}
              simge="rozet"
              vurgulu
              baslik={`Yeni rozet: ${rozet.ad}`}
              aciklama={`${rozet.aciklama} (+${rozet.puan} puan)`}
            />
          ) : null}

          {kupon ? (
            <OdulSatiri
              gecikme={220}
              simge="bilet"
              vurgulu
              baslik={iki("Sadakat kartın doldu!", "Loyalty card complete!")}
              aciklama={iki(`${kupon.indirim} — kuponun cüzdanında.`, `${kupon.indirim} — it's in your wallet.`)}
            />
          ) : sadakat ? (
            <OdulSatiri
              gecikme={220}
              simge="kahve"
              baslik={iki(`Sadakat kartı ${sadakat.damgaSayisi}/${sadakat.esik}`, `Loyalty card ${sadakat.damgaSayisi}/${sadakat.esik}`)}
              aciklama={iki(`${sadakat.kalanZiyaret} ziyaret sonra: ${sadakat.odul ?? "ücretsiz kahve"}.`, `${sadakat.kalanZiyaret} more visits: ${sadakat.odul ?? "free coffee"}.`)}
            />
          ) : null}

          {rota ? (
            <OdulSatiri
              gecikme={300}
              simge="rota"
              vurgulu
              baslik={iki(`Rota tamamlandı: ${rota.ad}`, `Route completed: ${rota.ad}`)}
              aciklama={`+${sonuc.rotaTamamlamaPuani} bonus puan.`}
            />
          ) : null}
        </View>

        <View style={{ gap: bosluk.s, width: "100%" }}>
          {/* Değerlendirme ziyaretin hemen ardından en kolay: kullanıcı hâlâ
              masada ve deneyim taze. Doğrulanmış yorumların kaynağı burası. */}
          <Basilabilir
            style={stiller.birincilButon}
            onPress={onDegerlendir}
            titresim="orta"
            accessibilityRole="button"
          >
            <Text style={yazi.buton}>{t("degerlendir.dugme")}</Text>
          </Basilabilir>
          {kupon ? (
            <Basilabilir style={stiller.ikincilButon} onPress={onCuzdan} titresim="hafif">
              <Text style={yazi.butonIkincil}>{iki("Kuponu gör", "View coupon")}</Text>
            </Basilabilir>
          ) : null}
          <Basilabilir style={stiller.ikincilButon} onPress={onKapat} titresim="hafif">
            <Text style={yazi.butonIkincil}>{t("genel.sonra")}</Text>
          </Basilabilir>
        </View>
      </ScrollView>
    </View>
  );
}

function OdulSatiri({
  simge,
  baslik,
  aciklama,
  gecikme,
  vurgulu = false,
}: {
  simge: IkonAdi;
  baslik: string;
  aciklama: string;
  gecikme: number;
  vurgulu?: boolean;
}) {
  const gorunum = useSharedValue(0);

  useEffect(() => {
    gorunum.value = withDelay(gecikme, withTiming(1, { duration: 380 }));
  }, [gecikme, gorunum]);

  const animasyon = useAnimatedStyle(() => ({
    opacity: gorunum.value,
    transform: [{ translateY: (1 - gorunum.value) * 14 }],
  }));

  return (
    <Animated.View
      style={[stiller.odulSatiri, vurgulu && stiller.odulSatiriVurgulu, animasyon]}
    >
      <View style={[stiller.odulSimgesi, vurgulu && stiller.odulSimgesiVurgulu]}>
        <Ikon ad={simge} boyut={22} renk={vurgulu ? renkler.metin.ters : renkler.vurgu} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={stiller.odulBasligi}>{baslik}</Text>
        <Text style={yazi.kucuk}>{aciklama}</Text>
      </View>
    </Animated.View>
  );
}

const stiller = StyleSheet.create({
  kap: { flex: 1, backgroundColor: renkler.zemin },
  icerik: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: bosluk.xxl,
    padding: bosluk.xl,
  },
  puanRozeti: {
    width: 128,
    height: 128,
    borderRadius: yaricap.tam,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  puanSayisi: {
    fontFamily: fontlar.baslikKalin,
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -1.5,
    color: renkler.metin.ters,
    fontVariant: ["tabular-nums"],
  },
  puanEtiketi: {
    fontFamily: fontlar.yariKalin,
    fontSize: 11,
    letterSpacing: 2,
    color: renkler.metin.ters, opacity: 0.8,
  },
  baslik: { ...yazi.ekranBasligi, fontSize: 24, textAlign: "center" },
  mekan: { ...yazi.bolumBasligi, fontSize: 16, color: renkler.vurgu, textAlign: "center" },
  odulSatiri: {
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.m,
    padding: bosluk.l,
    borderRadius: yaricap.l,
    backgroundColor: renkler.katman,
  },
  odulSatiriVurgulu: {
    backgroundColor: renkler.odulSoluk,
  },
  odulSimgesi: {
    width: 44,
    height: 44,
    borderRadius: yaricap.m,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: renkler.vurguSoluk,
  },
  odulSimgesiVurgulu: { backgroundColor: renkler.odul },
  odulBasligi: { ...yazi.kartBasligi },
  birincilButon: {
    backgroundColor: renkler.vurgu,
    borderRadius: yaricap.tam,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  ikincilButon: {
    backgroundColor: renkler.katman,
    borderRadius: yaricap.tam,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: renkler.cizgi,
  },
});
