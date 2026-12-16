import { iki } from "../../dil";
import { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import Svg, { Circle } from "react-native-svg";
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Basilabilir } from "../../bilesenler/Basilabilir";
import { Ikon } from "../../bilesenler/Ikon";
import { BiletKesigi } from "../../bilesenler/BiletKesigi";
import { renkler, temaKoyuMu, yazi, bosluk, yaricap, golge, fontlar } from "../../tasarim";

/**
 * Bilet renkleri — "Vapur": kupon MÜREKKEP renkli koyu bir bilet; açık
 * temada sayfadaki tek koyu yüzey olduğu için gözü ilk ona çekiyor.
 * Koyu temada zeminden ayrışsın diye bir kat açık yeşil-siyah.
 */
const BILET = {
  zemin: temaKoyuMu ? "#22322B" : "#14211C",
  ana: "#FFFFFF",
  soluk: "rgba(255,255,255,0.72)",
  vurgu: "#E8B04A",
  cizgi: "rgba(255,255,255,0.22)",
};

const AnimasyonluDaire = Animated.createAnimatedComponent(Circle);

type Kupon = {
  id: string;
  indirim: string;
  sonKullanma: string | null;
  mekan: { ad: string };
  kod: string;
  kodKalanSaniye: number;
};

/**
 * Kupon — fiziksel bir bilet gibi.
 *
 * Düz bir kart, kuponu ekrandaki diğer kartlardan ayırmıyordu; oysa
 * kupon kullanıcının KAZANDIĞI şey ve cüzdanın tek nedeni. Bilet
 * biçimi (iki yanda çentik, ortada delik sırası) bunu tek bakışta
 * söylüyor — üstelik öğrenilmesi gereken yeni bir görsel dil değil,
 * herkesin sinema biletinden tanıdığı bir şekil.
 *
 * Çentikler SVG maskesiyle değil, ZEMİN RENGİNDE iki daireyle
 * yapılıyor (BiletKesigi): maske react-native-svg'de Android'de tutarsız
 * çalışıyor.
 */
export function KuponBileti({ kupon }: { kupon: Kupon }) {
  const [kopyalandi, setKopyalandi] = useState(false);

  async function kopyala() {
    await Clipboard.setStringAsync(kupon.kod);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setKopyalandi(true);
  }

  useEffect(() => {
    if (!kopyalandi) return;
    const zamanlayici = setTimeout(() => setKopyalandi(false), 2000);
    return () => clearTimeout(zamanlayici);
  }, [kopyalandi]);

  return (
    <View style={[stiller.kap, golge("m")]}>
      <View style={stiller.ust}>
        <Text style={stiller.ustEtiket}>{iki("Kupon", "Coupon")}</Text>
        <Text style={stiller.indirim}>{kupon.indirim}</Text>
        <Text style={stiller.mekan} numberOfLines={1}>
          {kupon.mekan.ad}
          {kupon.sonKullanma ? iki(` · son gün ${tarihMetni(kupon.sonKullanma)}`, ` · ends ${tarihMetni(kupon.sonKullanma)}`) : ""}
        </Text>
      </View>

      <BiletKesigi zemin={renkler.zemin} cizgi={BILET.cizgi} />

      <View style={stiller.alt}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[yazi.etiket, { color: BILET.soluk }]}>{iki("Kasada göster", "Show at the till")}</Text>
          <Basilabilir
            onPress={kopyala}
            olcek={0.95}
            titresim="yok"
            style={stiller.kodKutusu}
            accessibilityRole="button"
            accessibilityLabel={`Kupon kodu ${kupon.kod}, kopyala`}
          >
            <Text style={stiller.kodMetni}>{kupon.kod}</Text>
            <View style={stiller.kopyalaSatiri}>
              {kopyalandi ? <Ikon ad="tik" boyut={11} renk={BILET.soluk} kalinlik={2.6} /> : null}
              <Text style={stiller.kopyala}>{kopyalandi ? iki("kopyalandı", "copied") : iki("kopyala", "copy")}</Text>
            </View>
          </Basilabilir>
        </View>

        <GeriSayimHalkasi kalanSaniye={kupon.kodKalanSaniye} />
      </View>
    </View>
  );
}

/**
 * Kodun tazeliğini gösteren halka.
 *
 * Kod belirli aralıklarla yenileniyor (sunucu `kodKalanSaniye`
 * gönderiyor). Sayı yazmak yerine boşalan bir halka: kasada telefonu
 * uzatan kullanıcı saniye okumak istemiyor, "hâlâ geçerli mi" sorusunun
 * cevabını bir bakışta istiyor.
 */
function GeriSayimHalkasi({ kalanSaniye }: { kalanSaniye: number }) {
  const boyut = 46;
  const kalinlik = 3.5;
  const r = (boyut - kalinlik) / 2;
  const cevre = 2 * Math.PI * r;
  const ilerleme = useSharedValue(1);

  useEffect(() => {
    const guvenli = Math.max(1, kalanSaniye);
    ilerleme.value = 1;
    ilerleme.value = withTiming(0, { duration: guvenli * 1000, easing: Easing.linear });
  }, [kalanSaniye, ilerleme]);

  const animasyonlu = useAnimatedProps(() => ({
    strokeDashoffset: cevre * (1 - ilerleme.value),
  }));

  return (
    <View style={{ width: boyut, height: boyut }}>
      <Svg width={boyut} height={boyut}>
        <Circle
          cx={boyut / 2}
          cy={boyut / 2}
          r={r}
          stroke={BILET.cizgi}
          strokeWidth={kalinlik}
          fill="none"
        />
        <AnimasyonluDaire
          cx={boyut / 2}
          cy={boyut / 2}
          r={r}
          stroke={BILET.vurgu}
          strokeWidth={kalinlik}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={cevre}
          animatedProps={animasyonlu}
          // Saat 12'den başlasın; sağdan başlayan bir geri sayım
          // "ne kadar kaldı" hissi vermiyor.
          transform={`rotate(-90 ${boyut / 2} ${boyut / 2})`}
        />
      </Svg>
      <View style={stiller.halkaIci}>
        <Ikon ad="saat" boyut={16} renk={BILET.soluk} />
      </View>
    </View>
  );
}

function tarihMetni(iso: string): string {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return "";
  return t.toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
}

const stiller = StyleSheet.create({
  kap: {
    borderRadius: yaricap.xl,
    overflow: "hidden",
    backgroundColor: BILET.zemin,
  },
  ust: { padding: bosluk.l, paddingBottom: bosluk.m, gap: 4 },
  ustEtiket: { ...yazi.etiket, color: BILET.vurgu },
  mekan: { ...yazi.kucuk, color: BILET.soluk },
  indirim: {
    fontFamily: fontlar.baslik,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.5,
    color: BILET.ana,
  },
  alt: {
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.m,
    padding: bosluk.l,
    paddingTop: bosluk.m,
  },
  kodKutusu: {
    minHeight: 0,
    alignSelf: "flex-start",
    gap: 2,
  },
  // Monospace: kasiyer kodu harf harf okuyor; "O" ile "0" karışmasın.
  kodMetni: {
    fontFamily: fontlar.kod,
    fontSize: 24,
    letterSpacing: 3,
    color: BILET.ana,
  },
  kopyalaSatiri: { flexDirection: "row", alignItems: "center", gap: 3 },
  kopyala: { ...yazi.kucuk, fontSize: 11, color: BILET.soluk },
  halkaIci: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
});
