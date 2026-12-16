import { Text, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { Basilabilir } from "./Basilabilir";
import { Ikon, type IkonAdi } from "./Ikon";
import { renkler, bosluk, yaricap, fontlar } from "../tasarim";

/**
 * Küçük etiket/filtre düğmesi.
 *
 * İki işi var: seçilebilir filtre (Keşfet'in kategori çubuğu) ve salt
 * okunur rozet (kartın üstündeki "Bahçe"). Aynı bileşen olmaları
 * bilinçli — ikisi de aynı yükseklik ve yarıçapta olmalı, ayrı yazılınca
 * ilk gözden kaçan şey bu oluyor.
 *
 * Seçili hâl RENGİ değil ZEMİNİ değiştiriyor: koyu temada yalnızca metin
 * rengini değiştirmek, küçük bir çipte seçili olanı ayırt etmeye
 * yetmiyordu.
 */
export function Cip({
  metin,
  simge,
  secili = false,
  onPress,
  stil,
  erisimEtiketi,
}: {
  metin: string;
  /** Ekran okuyucu için metinden farklı ad ("₺₺" yerine "Orta fiyatlı"). */
  erisimEtiketi?: string;
  simge?: IkonAdi;
  secili?: boolean;
  /** Verilmezse çip basılamaz bir rozet olur. */
  onPress?: () => void;
  stil?: StyleProp<ViewStyle>;
}) {
  const govde = (
    <>
      {simge ? (
        <Ikon
          ad={simge}
          boyut={onPress ? 14 : 12}
          renk={secili ? renkler.metin.dugme : onPress ? renkler.metin.govde : renkler.vurgu}
          kalinlik={2.2}
        />
      ) : null}
      <Text
        style={[stiller.metin, secili && stiller.metinSecili]}
        numberOfLines={1}
      >
        {metin}
      </Text>
    </>
  );

  if (!onPress) {
    return (
      <Basilabilir
        disabled
        titresim="yok"
        style={[stiller.kap, stiller.rozet, stil]}
      >
        {govde}
      </Basilabilir>
    );
  }

  return (
    <Basilabilir
      onPress={onPress}
      olcek={0.93}
      accessibilityRole="button"
      accessibilityLabel={erisimEtiketi}
      accessibilityState={{ selected: secili }}
      style={[stiller.kap, secili ? stiller.secili : stiller.bos, stil]}
    >
      {govde}
    </Basilabilir>
  );
}

const stiller = StyleSheet.create({
  kap: {
    minHeight: 0,
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: bosluk.m,
    borderRadius: yaricap.tam,
  },
  bos: {
    backgroundColor: renkler.katman,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: renkler.cizgi,
  },
  // Seçili filtre mürekkep rengi: çınar yeşili "bas, git" düğmelerine
  // ayrıldı; filtrede de yeşil kullanmak ekranı yeşile boğuyordu.
  secili: {
    backgroundColor: renkler.metin.ana,
  },
  /** Salt okunur rozet: kart üstünde durduğu için daha alçak ve sessiz. */
  rozet: {
    height: 26,
    paddingHorizontal: bosluk.s,
    backgroundColor: renkler.vurguSoluk,
    opacity: 1,
  },
  metin: {
    fontFamily: fontlar.orta,
    fontSize: 13,
    color: renkler.metin.govde,
  },
  metinSecili: {
    fontFamily: fontlar.yariKalin,
    color: renkler.zemin,
  },
});
