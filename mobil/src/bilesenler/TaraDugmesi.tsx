import { iki } from "../dil";
import { View, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Basilabilir } from "./Basilabilir";
import { Ikon } from "./Ikon";
import { renkler, golge } from "../tasarim";

/**
 * Sekme çubuğunun ORTA yuvasındaki karekod okutma düğmesi.
 *
 * Uygulamanın tek puan/damga kazandıran eylemi bu, o yüzden diğer
 * sekmelerden ayrışıyor: mürekkep renkli kare, çubuğun üstüne hafifçe
 * taşıyor. Eskiden çubuğun ÜSTÜNDE yüzüyordu ve harita panelinin "Yol
 * tarifi" düğmelerini, listelerin son satırını örtüyordu; her ekran
 * bunu ayrı ayrı telafi etmek zorundaydı. Çubuğun içinde bir yuva olunca
 * örtme sorunu kökten kalktı ("Vapur" tasarımı).
 *
 * Yuva gerçek bir sekme değil: `(sekmeler)/okut` yalnızca yer tutucu, basınca
 * tam ekran okutucu (`/tara`) açılıyor.
 */
export function TaraDugmesi() {
  const router = useRouter();
  return (
    <View style={stiller.yuva} pointerEvents="box-none">
      <Basilabilir
        onPress={() => router.push("/tara")}
        olcek={0.9}
        titresim="orta"
        style={[stiller.dugme, golge("m")]}
        accessibilityRole="button"
        accessibilityLabel={iki("Karekod okut", "Scan QR code")}
      >
        <Ikon ad="tara" boyut={24} renk={renkler.zemin} kalinlik={2.2} />
      </Basilabilir>
    </View>
  );
}

const DUGME = 52;

/** Düğmenin sekme çubuğunun üst kenarından ne kadar taşdığı. */
export const TARA_TASMASI = 12;

/**
 * Kaydırılabilir ekranların alt payına sekme çubuğuna ek olarak eklenen
 * boşluk: yalnızca taşan kısım ve biraz nefes payı. (Yüzen düğme
 * döneminde 86 pikseldi.)
 */
export const TARA_DUGMESI_PAYI = TARA_TASMASI + 16;

const stiller = StyleSheet.create({
  yuva: {
    flex: 1,
    alignItems: "center",
  },
  dugme: {
    marginTop: -TARA_TASMASI,
    width: DUGME,
    height: DUGME,
    minHeight: DUGME,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: renkler.metin.ana,
    // Çubuğun zeminiyle aynı renkte halka: düğme çubuktan "oyulmuş" gibi
    // dursun, kenarı arkadaki içerikle karışmasın.
    borderWidth: 4,
    borderColor: renkler.katman,
  },
});
