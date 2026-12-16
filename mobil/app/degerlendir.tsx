import { Ikon } from "../src/bilesenler/Ikon";
import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { renkler, yazi, bosluk, yaricap } from "../src/tasarim";
import { api } from "../src/api/istemci";
import { useVeri } from "../src/api/useVeri";
import { Basilabilir } from "../src/bilesenler/Basilabilir";
import { AnaDugme, EkranBasligi, HataMetni } from "../src/bilesenler/Form";
import { BosDurum } from "../src/bilesenler/BosDurum";
import { t } from "../src/dil";

type FormVerisi = {
  mekanAdi: string;
  kategoriler: string[];
  izin: boolean;
  mesaj: string | null;
};

const PUAN_ETIKETI = [
  "",
  t("degerlendir.puan.1"),
  t("degerlendir.puan.2"),
  t("degerlendir.puan.3"),
  t("degerlendir.puan.4"),
  t("degerlendir.puan.5"),
];
const EN_UZUN_YORUM = 2000;

/**
 * Doğrulanmış ziyaretin değerlendirmesi.
 *
 * QR okutup ziyareti doğrulandıktan hemen sonra açılıyor (bkz. tara.tsx →
 * OdulSayfasi). Yorum mekan sayfasında "doğrulanmış yorum" olarak adınla
 * görünüyor; bunu formun altında açıkça söylüyoruz — insanlar yazdıklarının
 * herkese açık olduğunu göndermeden önce bilmeli.
 *
 * Kategori puanları İSTEĞE BAĞLI: genel puan tek dokunuş; ayrıntı vermek
 * isteyen verir. Zorunlu tutmak formu yarıda bıraktırırdı.
 */
export default function DegerlendirEkrani() {
  const guvenliAlan = useSafeAreaInsets();
  const router = useRouter();
  const { ziyaretId } = useLocalSearchParams<{ ziyaretId: string }>();

  const { veri, hata: yuklemeHatasi } = useVeri<FormVerisi>(
    `/api/app/degerlendirme?ziyaretId=${encodeURIComponent(ziyaretId ?? "")}`,
    { jetonlu: true, etkin: Boolean(ziyaretId) },
  );

  const [puan, setPuan] = useState(0);
  const [kategoriPuanlari, setKategoriPuanlari] = useState<Record<string, number>>({});
  const [yorum, setYorum] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [bitti, setBitti] = useState<number | null>(null);

  function kapat() {
    if (router.canGoBack()) router.back();
    else router.replace("/kesfet");
  }

  async function gonder() {
    if (puan === 0) {
      setHata(t("degerlendir.puanVer"));
      return;
    }
    setHata(null);
    setGonderiliyor(true);
    const sonuc = await api.post<{ kazanilanPuan: number }>("/api/app/degerlendirme", {
      ziyaretId,
      puan,
      kategoriPuanlari,
      yorum: yorum.trim(),
    });
    setGonderiliyor(false);
    if (!sonuc.ok) {
      setHata(sonuc.hata);
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setBitti(sonuc.veri.kazanilanPuan);
  }

  const ust = <EkranBasligi baslik={t("degerlendir.baslik")} onGeri={kapat} />;

  if (bitti !== null) {
    return (
      <View style={[stiller.kap, { paddingTop: guvenliAlan.top }]}>
        {ust}
        <View style={stiller.ortala}>
          <View style={stiller.buyukSimge}>
            <Ikon ad="tikDaire" boyut={40} renk={renkler.vurgu} />
          </View>
          <Text style={yazi.ekranBasligi}>{t("degerlendir.tesekkurler")}</Text>
          <Text style={[yazi.govde, { textAlign: "center" }]}>
            {yorum.trim() ? t("degerlendir.iletildiYorumlu") : t("degerlendir.iletildi")}
          </Text>
          <Text style={stiller.odul}>+{bitti} {t("degerlendir.puanBirimi")}</Text>
          <AnaDugme metin={t("genel.tamam")} onPress={kapat} />
        </View>
      </View>
    );
  }

  if (!veri) {
    return (
      <View style={[stiller.kap, { paddingTop: guvenliAlan.top }]}>
        {ust}
        <View style={stiller.ortala}>
          {yuklemeHatasi ? (
            <BosDurum cizim="arama" baslik={t("degerlendir.acilamadi")} aciklama={yuklemeHatasi} />
          ) : (
            <ActivityIndicator color={renkler.vurgu} />
          )}
        </View>
      </View>
    );
  }

  if (!veri.izin) {
    return (
      <View style={[stiller.kap, { paddingTop: guvenliAlan.top }]}>
        {ust}
        <View style={stiller.ortala}>
          <BosDurum cizim="favori" baslik={veri.mekanAdi} aciklama={veri.mesaj ?? ""} />
          <AnaDugme metin={t("genel.tamam")} onPress={kapat} />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[stiller.kap, { paddingTop: guvenliAlan.top }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {ust}
      <ScrollView
        contentContainerStyle={[stiller.icerik, { paddingBottom: guvenliAlan.bottom + bosluk.xxl }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ gap: bosluk.xs }}>
          <Text style={yazi.ekranBasligi}>{veri.mekanAdi}</Text>
          <Text style={yazi.govde}>{t("degerlendir.nasildi")}</Text>
        </View>

        <View style={{ gap: bosluk.s, alignItems: "center" }}>
          <YildizSecici deger={puan} onSec={setPuan} boyut={40} etiket={t("degerlendir.genelPuan")} />
          <Text style={stiller.puanEtiketi}>{PUAN_ETIKETI[puan] || t("degerlendir.yildizaDokun")}</Text>
        </View>

        {veri.kategoriler.length > 0 ? (
          <View style={stiller.kart}>
            <Text style={yazi.kartBasligi}>{t("degerlendir.ayrinti")}</Text>
            {veri.kategoriler.map((kategori) => (
              <View key={kategori} style={stiller.kategoriSatiri}>
                <Text style={[yazi.govde, { flex: 1 }]} numberOfLines={1}>
                  {kategori}
                </Text>
                <YildizSecici
                  deger={kategoriPuanlari[kategori] ?? 0}
                  onSec={(p) => setKategoriPuanlari((k) => ({ ...k, [kategori]: p }))}
                  boyut={24}
                  etiket={kategori}
                />
              </View>
            ))}
          </View>
        ) : null}

        <View style={{ gap: bosluk.s }}>
          <Text style={yazi.kartBasligi}>{t("degerlendir.yorum")}</Text>
          <TextInput
            value={yorum}
            onChangeText={setYorum}
            placeholder={t("degerlendir.yorumIpucu")}
            placeholderTextColor={renkler.metin.soluk}
            multiline
            maxLength={EN_UZUN_YORUM}
            style={stiller.yorumAlani}
            accessibilityLabel={t("degerlendir.yorum")}
          />
          <Text style={yazi.kucuk}>{t("degerlendir.herkeseAcik")}</Text>
        </View>

        <HataMetni mesaj={hata} />
        <AnaDugme
          metin={t("genel.gonder")}
          bekleyenMetin={t("genel.gonderiliyor")}
          bekliyor={gonderiliyor}
          devreDisi={puan === 0}
          onPress={gonder}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function YildizSecici({
  deger,
  onSec,
  boyut,
  etiket,
}: {
  deger: number;
  onSec: (puan: number) => void;
  boyut: number;
  etiket: string;
}) {
  return (
    <View style={{ flexDirection: "row", gap: boyut > 30 ? bosluk.s : 2 }} accessibilityRole="adjustable" accessibilityLabel={etiket}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Basilabilir
          key={n}
          onPress={() => onSec(n)}
          titresim="hafif"
          accessibilityRole="button"
          accessibilityLabel={`${etiket}: ${n} / 5`}
          accessibilityState={{ selected: deger === n }}
        >
          <Ikon
            ad="yildiz"
            boyut={boyut}
            renk={n <= deger ? renkler.odul : renkler.cizgiBelirgin}
            dolu={n <= deger}
            kalinlik={1.6}
          />
        </Basilabilir>
      ))}
    </View>
  );
}

const stiller = StyleSheet.create({
  kap: { flex: 1, backgroundColor: renkler.zemin },
  icerik: { padding: bosluk.xl, gap: bosluk.xxl },
  ortala: { flex: 1, alignItems: "center", justifyContent: "center", gap: bosluk.l, padding: bosluk.xl },
  buyukSimge: {
    width: 88,
    height: 88,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: renkler.vurguSoluk,
  },
  odul: { ...yazi.bolumBasligi, color: renkler.odulParlak },
  puanEtiketi: { ...yazi.kartBasligi, color: renkler.metin.govde },
  kart: {
    gap: bosluk.m,
    padding: bosluk.l,
    borderRadius: yaricap.l,
    backgroundColor: renkler.katman,
  },
  kategoriSatiri: { flexDirection: "row", alignItems: "center", gap: bosluk.m },
  yorumAlani: {
    ...yazi.govde,
    color: renkler.metin.ana,
    minHeight: 110,
    textAlignVertical: "top",
    padding: bosluk.l,
    borderRadius: yaricap.l,
    backgroundColor: renkler.katman,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: renkler.cizgiBelirgin,
  },
});
