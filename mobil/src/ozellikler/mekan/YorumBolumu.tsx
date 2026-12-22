import { useEffect } from "react";
import { View, Text, ScrollView, StyleSheet, Alert } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { MekanDetay } from "../../api/tipler";
import { api } from "../../api/istemci";
import { renkler, yazi, bosluk, yaricap, fontlar } from "../../tasarim";
import { Ikon } from "../../bilesenler/Ikon";
import { Basilabilir } from "../../bilesenler/Basilabilir";
import { onayIste } from "../../bilesenler/onay";
import { useEngellenenler } from "../../store/engellenenler";
import { t, iki, yerelAyar } from "../../dil";

type Yorum = MekanDetay["dogrulanmisYorumlar"][number];

/** Sunucudaki SIKAYET_SEBEPLERI ile aynı anahtarlar (bkz. lib/biyerlere/sikayet.ts). */
const SEBEPLER = [
  { anahtar: "uygunsuz", metin: t("yorum.sebep.uygunsuz") },
  { anahtar: "spam", metin: t("yorum.sebep.spam") },
  { anahtar: "yaniltici", metin: t("yorum.sebep.yaniltici") },
  { anahtar: "kisisel", metin: t("yorum.sebep.kisisel") },
] as const;

const KART_GENISLIGI = 268;

/**
 * "%100 doğrulanmış masa yorumları".
 *
 * Bu bölümün tamamı ürünün en güçlü satış argümanı: yorumlar yalnızca
 * masada oturup fiziksel karekodu okutmuş kişilerden geliyor, yani
 * uzaktan yazılamıyor. Rozet bunu her yorumun ÜSTÜNDE tekrar tekrar
 * söylemiyor — bir kez, bölüm başlığında söylüyor ve orada duruyor.
 *
 * Dikey liste yerine yatay kart şeridi: yorumlar detay sayfasının sonunda
 * duruyor ve dikey liste sayfayı iki katına çıkarıyordu; şeritte
 * "yorumlar var" bilgisi tek bakışta veriliyor, okumak isteyen kaydırıyor.
 */
export function YorumBolumu({
  yorumlar,
  toplamDegerlendirme,
}: {
  yorumlar: MekanDetay["dogrulanmisYorumlar"];
  toplamDegerlendirme: number;
}) {
  const engellenenYazarlar = useEngellenenler((s) => s.yazarlar);
  const gizlenenYorumlar = useEngellenenler((s) => s.yorumlar);
  const engellenenleriYukle = useEngellenenler((s) => s.yukle);
  useEffect(() => {
    void engellenenleriYukle();
  }, [engellenenleriYukle]);

  // Engellenen kişilerin ve şikayet edilen yorumların bu cihazda hiç
  // görünmemesi — sunucunun kararını beklemeden.
  const gorunenler = yorumlar.filter(
    (y) => !engellenenYazarlar.includes(y.yazar) && !gizlenenYorumlar.includes(y.id),
  );

  if (gorunenler.length === 0) {
    return (
      <View style={{ gap: bosluk.s }}>
        <Text style={yazi.bolumBasligi}>{t("yorum.baslik")}</Text>
        <View style={stiller.bosKart}>
          <Text style={yazi.govde}>
            {toplamDegerlendirme > 0
              ? t("yorum.bosPuanli")
              : t("yorum.bos")}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={{ gap: bosluk.m }}>
      <View style={{ gap: 2 }}>
        <Text style={yazi.bolumBasligi}>{t("yorum.dogrulanmis")}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <Ikon ad="dogrulandi" boyut={14} renk={renkler.vurgu} />
          <Text style={[yazi.kucuk, { flex: 1 }]}>
            Yalnızca masada oturup karekod okutan kişilerin yorumları
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: bosluk.m, paddingRight: bosluk.xl }}
        snapToInterval={KART_GENISLIGI + bosluk.m}
        decelerationRate="fast"
      >
        {gorunenler.map((yorum) => (
          <View key={yorum.id} style={stiller.kart}>
            <LinearGradient
              colors={[renkler.vurguSoluk, "transparent"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={stiller.ust}>
              <View style={stiller.avatar}>
                <Text style={stiller.avatarHarfi}>
                  {yorum.isim.trim().charAt(0).toLocaleUpperCase("tr")}
                </Text>
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={stiller.isim} numberOfLines={1}>
                  {yorum.isim}
                </Text>
                <Text style={stiller.tarih}>{tarihMetni(yorum.tarih)}</Text>
              </View>
              {yorum.puan !== null ? (
                <Text style={stiller.puan}>{"★".repeat(Math.round(yorum.puan))}</Text>
              ) : null}
              <Basilabilir
                onPress={() => yorumMenusu(yorum)}
                style={stiller.menuDugmesi}
                accessibilityRole="button"
                accessibilityLabel={`${yorum.isim} yorumu için seçenekler: şikayet et ya da engelle`}
              >
                <Text style={stiller.menuSimgesi}>⋯</Text>
              </Basilabilir>
            </View>
            <Text style={stiller.yorum} numberOfLines={4}>
              {yorum.yorum}
            </Text>
            {yorum.isletmeYaniti ? (
              <View style={stiller.yanit}>
                <Text style={stiller.yanitEtiketi}>{iki("MEKANIN YANITI", "REPLY FROM THE VENUE")}</Text>
                <Text style={stiller.yanitMetni} numberOfLines={3}>
                  {yorum.isletmeYaniti.metin}
                </Text>
              </View>
            ) : null}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

/**
 * Yorumun "⋯" menüsü: şikayet et / bu kişiyi engelle (App Store 1.2).
 *
 * Yalnızca iOS ve Android için: react-native-web'de `Alert` düğmeleri
 * çalışmıyor, ama mağaza kuralı yalnızca mağaza sürümünü ilgilendiriyor.
 */
function yorumMenusu(yorum: Yorum) {
  Alert.alert(`${yorum.isim} yorumu`, undefined, [
    { text: t("yorum.sikayetEt"), onPress: () => sebepSor(yorum) },
    { text: t("yorum.engelle"), style: "destructive", onPress: () => void engelle(yorum) },
    { text: t("genel.vazgec"), style: "cancel" },
  ]);
}

function sebepSor(yorum: Yorum) {
  Alert.alert(t("yorum.neden"), t("yorum.nedenAciklama"), [
    ...SEBEPLER.map((s) => ({ text: s.metin, onPress: () => void sikayetEt(yorum, s.anahtar) })),
    { text: t("genel.vazgec"), style: "cancel" as const },
  ]);
}

async function sikayetEt(yorum: Yorum, sebep: string) {
  const sonuc = await api.post("/api/app/sikayet", { yorumId: yorum.id, sebep });
  if (!sonuc.ok) {
    Alert.alert(t("yorum.gonderilemedi"), sonuc.hata);
    return;
  }
  useEngellenenler.getState().yorumuGizle(yorum.id);
  Alert.alert(
    t("yorum.sikayetAlindi"),
    t("yorum.sikayetAlindiAciklama"),
  );
}

async function engelle(yorum: Yorum) {
  const onay = await onayIste(
    t("yorum.engelSoru", { isim: yorum.isim }),
    t("yorum.engelAciklama"),
    t("yorum.engelDugme"),
  );
  if (onay) useEngellenenler.getState().yazariEngelle(yorum.yazar);
}

function tarihMetni(iso: string): string {
  const tarih = new Date(iso);
  if (Number.isNaN(tarih.getTime())) return "";
  return tarih.toLocaleDateString(yerelAyar, { day: "numeric", month: "long", year: "numeric" });
}

const stiller = StyleSheet.create({
  kart: {
    width: KART_GENISLIGI,
    gap: bosluk.m,
    padding: bosluk.l,
    borderRadius: yaricap.l,
    overflow: "hidden",
    backgroundColor: renkler.katman,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: renkler.cizgi,
  },
  ust: { flexDirection: "row", alignItems: "center", gap: bosluk.s },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: yaricap.tam,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: renkler.katmanYuksek,
  },
  avatarHarfi: {
    fontFamily: fontlar.kalin,
    fontSize: 14,
    color: renkler.vurguParlak,
  },
  isim: { fontFamily: fontlar.yariKalin, fontSize: 13, color: renkler.metin.ana },
  tarih: { ...yazi.kucuk, fontSize: 11 },
  puan: { fontSize: 12, color: renkler.odulParlak, letterSpacing: -1 },
  menuDugmesi: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: yaricap.tam,
  },
  menuSimgesi: { fontSize: 18, lineHeight: 20, color: renkler.metin.soluk },
  yorum: { ...yazi.govde, fontSize: 13, lineHeight: 19 },
  yanit: {
    marginTop: bosluk.s,
    paddingLeft: bosluk.m,
    borderLeftWidth: 2,
    borderLeftColor: renkler.vurgu,
    gap: 2,
  },
  yanitEtiketi: { ...yazi.etiket, fontSize: 10, color: renkler.vurgu },
  yanitMetni: { ...yazi.kucuk, color: renkler.metin.govde },
  bosKart: {
    padding: bosluk.l,
    borderRadius: yaricap.l,
    backgroundColor: renkler.katman,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: renkler.cizgi,
  },
});
