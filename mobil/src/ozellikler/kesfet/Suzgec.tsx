import { View, Text, TextInput, ScrollView, StyleSheet, Alert } from "react-native";
import { Cip } from "../../bilesenler/Cip";
import { Basilabilir } from "../../bilesenler/Basilabilir";
import { renkler, bosluk, yaricap, fontlar } from "../../tasarim";
import {
  turAdlari,
  turSirasi,
  ozellikAdlari,
  ozellikSimgeleri,
  oneCikanOzellikler,
} from "../mekan/etiketler";
import { t } from "../../dil";

/** Sunucudaki SIRALAMALAR ile aynı anahtarlar (bkz. lib/biyerlere/kesfet.ts). */
export type Siralama = "onerilen" | "yakin" | "puan" | "yeni";

export const SIRALAMA_ADLARI: Record<Siralama, string> = {
  onerilen: t("suzgec.siralama.onerilen"),
  yakin: t("suzgec.siralama.yakin"),
  puan: t("suzgec.siralama.puan"),
  yeni: t("suzgec.siralama.yeni"),
};

/** Sunucudaki FIYAT_SEGMENTLERI anahtarları. */
const FIYATLAR = [
  { anahtar: "ucuz", isaret: "₺", ad: t("suzgec.fiyat.ucuz") },
  { anahtar: "orta", isaret: "₺₺", ad: t("suzgec.fiyat.orta") },
  { anahtar: "pahali", isaret: "₺₺₺", ad: t("suzgec.fiyat.pahali") },
] as const;

export type SuzgecDurumu = {
  arama: string;
  tur: string | null;
  ozellikler: string[];
  /** "Şimdi açık" — süzme sunucuda, çalışma saatlerine göre. */
  yalnizcaAcik: boolean;
  /** Fiyat düzeyi — sunucuda `segment`. */
  fiyat: string | null;
  siralama: Siralama;
};

export const BOS_SUZGEC: SuzgecDurumu = {
  arama: "",
  tur: null,
  ozellikler: [],
  yalnizcaAcik: false,
  fiyat: null,
  siralama: "onerilen",
};

/** Sıralama bir filtre değil: "Tümü" seçiliyken de korunuyor. */
export function suzgecBosMu(s: SuzgecDurumu): boolean {
  return (
    s.arama.trim() === "" &&
    s.tur === null &&
    s.ozellikler.length === 0 &&
    !s.yalnizcaAcik &&
    s.fiyat === null
  );
}

/**
 * Keşfet'in arama kutusu ve filtre çipleri.
 *
 * Uygulamada mekan aramanın hiçbir yolu yoktu: web'deki /ara sayfasının
 * kategori ve özellik filtreleri mobilde karşılıksızdı, kullanıcı 52
 * mekanı yatay şeritlerde kaydırmak zorundaydı.
 *
 * Süzme SUNUCUDA yapılıyor (bkz. lib/kesfet.ts) — istemcide filtrelemek
 * yalnızca o an inmiş listeyi daraltırdı, oysa liste sayfalanıyor ve
 * konuma göre sıralanıyor. Aynı kurallar web ve mobilde tek yerden
 * geliyor, "priz filtresi iki platformda farklı davranıyor" durumu
 * doğmuyor.
 */
export function Suzgec({
  durum,
  onDegis,
  konumVar,
}: {
  durum: SuzgecDurumu;
  onDegis: (yeni: SuzgecDurumu) => void;
  /** "En yakın" yalnızca konum biliniyorsa anlamlı. */
  konumVar: boolean;
}) {
  function siralamaSor() {
    const secenekler = (Object.keys(SIRALAMA_ADLARI) as Siralama[]).filter(
      (s) => s !== "yakin" || konumVar,
    );
    Alert.alert(t("suzgec.sirala"), undefined, [
      ...secenekler.map((s) => ({
        text: `${durum.siralama === s ? "✓ " : ""}${SIRALAMA_ADLARI[s]}`,
        onPress: () => onDegis({ ...durum, siralama: s }),
      })),
      { text: t("genel.vazgec"), style: "cancel" as const },
    ]);
  }

  function turSec(tur: string | null) {
    onDegis({ ...durum, tur: durum.tur === tur ? null : tur });
  }

  function ozellikSec(ozellik: string) {
    const varMi = durum.ozellikler.includes(ozellik);
    onDegis({
      ...durum,
      ozellikler: varMi
        ? durum.ozellikler.filter((o) => o !== ozellik)
        : [...durum.ozellikler, ozellik],
    });
  }

  return (
    <View style={{ gap: bosluk.m }}>
      <View style={stiller.aramaKutusu}>
        <Text style={stiller.aramaSimgesi}>🔍</Text>
        <TextInput
          value={durum.arama}
          onChangeText={(metin) => onDegis({ ...durum, arama: metin })}
          placeholder={t("suzgec.ara")}
          placeholderTextColor={renkler.metin.soluk}
          style={stiller.aramaGirdisi}
          returnKeyType="search"
          autoCorrect={false}
          // Koyu temada iOS varsayılan olarak koyu imleç çiziyor.
          selectionColor={renkler.vurguParlak}
          clearButtonMode="while-editing"
        />
        {/* Android'de `clearButtonMode` yok; kendi temizleme düğmemiz. */}
        {durum.arama.length > 0 ? (
          <Basilabilir
            onPress={() => onDegis({ ...durum, arama: "" })}
            olcek={0.85}
            accessibilityLabel={t("suzgec.temizle")}
            style={stiller.temizle}
          >
            <Text style={stiller.temizleMetni}>✕</Text>
          </Basilabilir>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={stiller.cipSeridi}
        keyboardShouldPersistTaps="handled"
      >
        {/* Sıralama en başta: liste her zaman BİR sıraya göre geliyor ve
            kullanıcı hangisi olduğunu görmeli. */}
        <Cip
          metin={`↕ ${SIRALAMA_ADLARI[durum.siralama]}`}
          secili={durum.siralama !== "onerilen"}
          onPress={siralamaSor}
        />
        <View style={stiller.ayirac} />
        <Cip
          metin={t("suzgec.tumu")}
          secili={suzgecBosMu({ ...durum, arama: "" })}
          onPress={() =>
            onDegis({ ...BOS_SUZGEC, arama: durum.arama, siralama: durum.siralama })
          }
        />
        {/* "Şimdi açık" çipler arasında EN BAŞTA ve ayracın solunda:
            kullanıcının en sık sorduğu soru bu ve kategori seçmeden de
            anlamlı — "şu an açık olan ne varsa göster". */}
        <Cip
          metin={t("suzgec.simdiAcik")}
          simge="🟢"
          secili={durum.yalnizcaAcik}
          onPress={() => onDegis({ ...durum, yalnizcaAcik: !durum.yalnizcaAcik })}
        />
        {turSirasi.map((tur) => (
          <Cip
            key={tur}
            metin={turAdlari[tur]}
            secili={durum.tur === tur}
            onPress={() => turSec(tur)}
          />
        ))}
        <View style={stiller.ayirac} />
        {FIYATLAR.map((f) => (
          <Cip
            key={f.anahtar}
            metin={f.isaret}
            secili={durum.fiyat === f.anahtar}
            onPress={() => onDegis({ ...durum, fiyat: durum.fiyat === f.anahtar ? null : f.anahtar })}
            erisimEtiketi={f.ad}
          />
        ))}
        <View style={stiller.ayirac} />
        {oneCikanOzellikler.map((ozellik) => (
          <Cip
            key={ozellik}
            metin={ozellikAdlari[ozellik]}
            simge={ozellikSimgeleri[ozellik]}
            secili={durum.ozellikler.includes(ozellik)}
            onPress={() => ozellikSec(ozellik)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const stiller = StyleSheet.create({
  aramaKutusu: {
    marginHorizontal: bosluk.xl,
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.s,
    paddingHorizontal: bosluk.m,
    borderRadius: yaricap.tam,
    backgroundColor: renkler.katman,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: renkler.cizgi,
  },
  aramaSimgesi: { fontSize: 15, opacity: 0.7 },
  aramaGirdisi: {
    flex: 1,
    fontFamily: fontlar.normal,
    fontSize: 15,
    color: renkler.metin.ana,
    // Android girdi alanına kendi dikey boşluğunu ekliyor.
    paddingVertical: 0,
  },
  temizle: {
    minHeight: 0,
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: yaricap.tam,
    backgroundColor: renkler.katmanYuksek,
  },
  temizleMetni: { fontSize: 11, color: renkler.metin.govde },
  cipSeridi: {
    paddingHorizontal: bosluk.xl,
    gap: bosluk.s,
    alignItems: "center",
  },
  ayirac: {
    width: StyleSheet.hairlineWidth,
    height: 20,
    backgroundColor: renkler.cizgiBelirgin,
    marginHorizontal: bosluk.xs,
  },
});
