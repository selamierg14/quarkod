import { useState } from "react";
import { View, Text, ScrollView, StyleSheet, TextInput } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { Cip } from "../../bilesenler/Cip";
import { Gorsel } from "../../bilesenler/Gorsel";
import type { MekanDetay, MekanUrunu } from "../../api/tipler";
import { renkler, yazi, bosluk, yaricap, fontlar } from "../../tasarim";
import { aramaAnahtari } from "./arama";
import { t, yerelAyar } from "../../dil";

/** Kuruşu okunur fiyata çevirir: 14000 → "₺140". */
function fiyat(kurus: number): string {
  const lira = kurus / 100;
  const tam = Number.isInteger(lira) ? String(lira) : lira.toFixed(2);
  return `₺${tam.replace(".", ",")}`;
}

/**
 * Mekanın canlı menüsü.
 *
 * Bütün bölümleri alt alta dökmek yerine bölüm çipleri: "Kahveler,
 * Tatlılar, Ana Yemekler" arasında gezinmek için kırk ürün kaydırmak
 * gerekmiyor. Tek bölüm varsa çip çubuğu hiç çizilmiyor — tek seçenekli
 * bir seçici, seçim olmadığını gizleyen bir gürültü.
 *
 * "Tükendi" ürünü listeden ÇIKARMIYORUZ, soluklaştırıp işaretliyoruz:
 * müşteri menüde gördüğü bir şeyin bugün olmadığını bilmek istiyor;
 * ürünün sessizce kaybolması "menüde yok muydu?" sorusunu doğuruyor.
 */
/** Bu kadar üründen kısa menüde arama kutusu gürültü olur. */
const ARAMA_ESIGI = 10;

export function MenuBolumu({ menu }: { menu: MekanDetay["menu"] }) {
  const [seciliId, setSeciliId] = useState<string | null>(null);
  const [arama, setArama] = useState("");
  const bolumler = menu.bolumler;

  if (bolumler.length === 0) return null;

  const secili = bolumler.find((b) => b.id === seciliId) ?? bolumler[0];
  const toplamUrun = bolumler.reduce((t, b) => t + b.urunler.length, 0);

  // Arama BÜTÜN bölümlerde: "latte hangi bölümdeydi" diye çip çip gezmek
  // tam da aramanın çözmesi gereken şey.
  const anahtar = aramaAnahtari(arama.trim());
  const bulunanlar = anahtar
    ? bolumler.flatMap((b) =>
        b.urunler.filter(
          (u) =>
            aramaAnahtari(u.ad).includes(anahtar) ||
            (u.aciklama ? aramaAnahtari(u.aciklama).includes(anahtar) : false),
        ),
      )
    : null;

  return (
    <View style={{ gap: bosluk.m }}>
      <View style={stiller.baslikSatiri}>
        <Text style={yazi.bolumBasligi}>{t("mekan.menu")}</Text>
        {menu.fiyatGuncelleme ? (
          <Text style={yazi.kucuk}>{t("mekan.fiyatGuncel", { tarih: tarihMetni(menu.fiyatGuncelleme) })}</Text>
        ) : null}
      </View>

      {toplamUrun >= ARAMA_ESIGI ? (
        <TextInput
          value={arama}
          onChangeText={setArama}
          placeholder={t("mekan.menuAra", { sayi: toplamUrun })}
          placeholderTextColor={renkler.metin.soluk}
          style={stiller.arama}
          autoCorrect={false}
          clearButtonMode="while-editing"
          returnKeyType="search"
          accessibilityLabel={t("mekan.menu")}
        />
      ) : null}

      {bulunanlar ? (
        <View style={{ gap: bosluk.s }}>
          {bulunanlar.length === 0 ? (
            <Text style={yazi.govde}>{t("mekan.menuSonucYok", { arama: arama.trim() })}</Text>
          ) : (
            bulunanlar.map((urun) => <UrunSatiri key={urun.id} urun={urun} />)
          )}
        </View>
      ) : null}

      {!bulunanlar && bolumler.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: bosluk.s, paddingRight: bosluk.xl }}
        >
          {bolumler.map((bolum) => (
            <Cip
              key={bolum.id}
              metin={bolum.ad}
              secili={bolum.id === secili.id}
              onPress={() => setSeciliId(bolum.id)}
            />
          ))}
        </ScrollView>
      ) : null}

      {!bulunanlar ? (
        <Animated.View key={secili.id} entering={FadeIn.duration(220)} style={{ gap: bosluk.s }}>
          {secili.urunler.map((urun) => (
            <UrunSatiri key={urun.id} urun={urun} />
          ))}
        </Animated.View>
      ) : null}
    </View>
  );
}

function UrunSatiri({ urun }: { urun: MekanUrunu }) {
  return (
    <View style={[stiller.urun, urun.tukendi && stiller.urunTukendi]}>
      {urun.gorselUrl ? (
        <Gorsel kaynak={urun.gorselUrl} stil={stiller.urunGorseli} />
      ) : null}

      <View style={{ flex: 1, gap: 3 }}>
        <View style={stiller.urunBaslikSatiri}>
          <Text style={stiller.urunAdi} numberOfLines={1}>
            {urun.ad}
          </Text>
          {urun.tukendi ? <Text style={stiller.tukendi}>{t("mekan.tukendi")}</Text> : null}
        </View>
        {urun.aciklama ? (
          <Text style={yazi.kucuk} numberOfLines={2}>
            {urun.aciklama}
          </Text>
        ) : null}
        {urun.kaloriKcal !== null || urun.alerjenler.length > 0 ? (
          <Text style={stiller.detay}>
            {urun.kaloriKcal !== null ? `${urun.kaloriKcal} kcal` : ""}
            {urun.kaloriKcal !== null && urun.alerjenler.length > 0 ? "  ·  " : ""}
            {urun.alerjenler.length > 0 ? `Alerjen: ${urun.alerjenler.join(", ")}` : ""}
          </Text>
        ) : null}
      </View>

      <Text style={stiller.fiyat}>{fiyat(urun.fiyatKurus)}</Text>
    </View>
  );
}

function tarihMetni(iso: string): string {
  const tarih = new Date(iso);
  if (Number.isNaN(tarih.getTime())) return "";
  return tarih.toLocaleDateString(yerelAyar, { day: "numeric", month: "long" });
}

const stiller = StyleSheet.create({
  baslikSatiri: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: bosluk.s,
  },
  urun: {
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.m,
    padding: bosluk.m,
    borderRadius: yaricap.m,
    backgroundColor: renkler.katman,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: renkler.cizgi,
  },
  urunTukendi: { opacity: 0.45 },
  arama: {
    height: 42,
    paddingHorizontal: bosluk.l,
    borderRadius: yaricap.tam,
    backgroundColor: renkler.katman,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: renkler.cizgi,
    fontFamily: fontlar.normal,
    fontSize: 14,
    color: renkler.metin.ana,
  },
  urunGorseli: { width: 52, height: 52, borderRadius: yaricap.s },
  urunBaslikSatiri: { flexDirection: "row", alignItems: "center", gap: bosluk.s },
  urunAdi: {
    fontFamily: fontlar.orta,
    fontSize: 14,
    color: renkler.metin.ana,
    flexShrink: 1,
  },
  tukendi: {
    fontFamily: fontlar.yariKalin,
    fontSize: 9,
    letterSpacing: 0.6,
    color: renkler.uyari,
  },
  detay: { ...yazi.kucuk, fontSize: 11 },
  fiyat: {
    fontFamily: fontlar.yariKalin,
    fontSize: 14,
    color: renkler.metin.ana,
    fontVariant: ["tabular-nums"],
  },
});
