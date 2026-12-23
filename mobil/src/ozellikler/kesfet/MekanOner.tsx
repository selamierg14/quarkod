import { useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { renkler, yazi, bosluk, yaricap } from "../../tasarim";
import { api } from "../../api/istemci";
import { useOturum } from "../../store/oturum";
import { Basilabilir } from "../../bilesenler/Basilabilir";
import { AnaDugme, FormAlani, HataMetni } from "../../bilesenler/Form";
import { Ikon } from "../../bilesenler/Ikon";
import { iki } from "../../dil";

/**
 * Arama sonuçsuz kalınca: "Bu mekan Biyerlere'de yok — öner".
 *
 * Boş ekran bir çıkmaz sokaktı; şimdi kullanıcıya bir eylem veriyor ve
 * platform hangi kafelerle konuşacağını öğreniyor (panel → Mekan
 * önerileri). Ad alanı aranan kelimeyle dolu geliyor: kullanıcı büyük
 * ihtimalle tam da o mekanı aradı.
 */
export function MekanOner({ arama }: { arama: string }) {
  const router = useRouter();
  const kullanici = useOturum((s) => s.kullanici);
  const [acik, setAcik] = useState(false);
  const [ad, setAd] = useState(arama);
  const [semt, setSemt] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  const [gonderildi, setGonderildi] = useState(false);

  async function gonder() {
    setHata(null);
    setBekliyor(true);
    const sonuc = await api.post("/api/app/mekan-oneri", { ad, semt });
    setBekliyor(false);
    if (!sonuc.ok) return setHata(sonuc.hata);
    setGonderildi(true);
  }

  if (gonderildi) {
    return (
      <View style={[stiller.kart, stiller.tesekkur]}>
        <Ikon ad="tikDaire" boyut={20} renk={renkler.basari} />
        <Text style={[yazi.govde, { flex: 1 }]}>
          {iki(
            "Teşekkürler! Önerini aldık; mekanla konuşmaya çalışacağız.",
            "Thanks! We got your suggestion and will reach out to the venue.",
          )}
        </Text>
      </View>
    );
  }

  if (!acik) {
    return (
      <Basilabilir
        style={[stiller.kart, stiller.satir]}
        onPress={() => (kullanici ? setAcik(true) : router.push("/giris"))}
        accessibilityRole="button"
      >
        <View style={stiller.simge}>
          <Ikon ad="konum" boyut={18} renk={renkler.vurgu} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={yazi.kartBasligi}>
            {iki("Aradığın mekan burada yok mu?", "Can't find the place?")}
          </Text>
          <Text style={yazi.kucuk}>
            {iki("Bize öner, Biyerlere'ye eklemeye çalışalım.", "Suggest it and we'll try to add it.")}
          </Text>
        </View>
        <Ikon ad="ileri" boyut={18} renk={renkler.metin.soluk} />
      </Basilabilir>
    );
  }

  return (
    <View style={[stiller.kart, { gap: bosluk.m }]}>
      <Text style={yazi.kartBasligi}>{iki("Mekan öner", "Suggest a place")}</Text>
      <FormAlani
        etiket={iki("Mekanın adı", "Place name")}
        value={ad}
        onChangeText={setAd}
        maxLength={80}
        editable={!bekliyor}
      />
      <FormAlani
        etiket={iki("Semt (isteğe bağlı)", "Neighbourhood (optional)")}
        value={semt}
        onChangeText={setSemt}
        placeholder={iki("Kadıköy, Moda", "e.g. Kadıköy, Moda")}
        maxLength={60}
        editable={!bekliyor}
      />
      <HataMetni mesaj={hata} />
      <AnaDugme
        metin={iki("Öneriyi gönder", "Send suggestion")}
        bekleyenMetin={iki("Gönderiliyor…", "Sending…")}
        bekliyor={bekliyor}
        devreDisi={ad.trim().length < 2}
        onPress={gonder}
      />
    </View>
  );
}

const stiller = StyleSheet.create({
  kart: {
    marginHorizontal: bosluk.xl,
    padding: bosluk.l,
    borderRadius: yaricap.l,
    backgroundColor: renkler.katman,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: renkler.cizgi,
  },
  satir: { flexDirection: "row", alignItems: "center", gap: bosluk.m },
  tesekkur: { flexDirection: "row", alignItems: "center", gap: bosluk.m },
  simge: {
    width: 40,
    height: 40,
    borderRadius: yaricap.m,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: renkler.vurguSoluk,
  },
});
