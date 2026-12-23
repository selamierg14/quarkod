import { useMemo } from "react";
import { View, Text, StyleSheet, SectionList, RefreshControl } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { renkler, yazi, bosluk } from "../src/tasarim";
import { useVeri } from "../src/api/useVeri";
import { EkranBasligi } from "../src/bilesenler/Form";
import { BosDurum } from "../src/bilesenler/BosDurum";
import { Iskelet } from "../src/bilesenler/Iskelet";
import type { Bugun, BugunOgesi, ZamanDilimi } from "../src/api/tipler";
import {
  EtkinlikKarti,
  IndirimKarti,
  dilimMetni,
  useDakikaSaati,
} from "../src/ozellikler/bugun/BugunKartlari";
import { iki } from "../src/dil";

type Satir =
  | { tur: "indirim"; oge: BugunOgesi }
  | { tur: "etkinlik"; oge: BugunOgesi; dilim: ZamanDilimi };

const DILIM_SIRASI: ZamanDilimi[] = ["bugun", "yarin", "hafta", "surekli"];

/**
 * Takvim — çevrede şu an geçerli indirimler ve 7 gün içindeki etkinlikler,
 * gün gün.
 *
 * Keşfet'teki "Bugün" şeridi ilk 8 etkinliği gösteriyor; burası tamamı.
 * Konum Keşfet'ten parametreyle geliyor (izin yeniden sorulmasın); yoksa
 * liste mesafesiz ve şehir geneli.
 */
export default function TakvimEkrani() {
  const router = useRouter();
  const guvenliAlan = useSafeAreaInsets();
  const { enlem, boylam } = useLocalSearchParams<{ enlem?: string; boylam?: string }>();
  const yol = enlem && boylam ? `/api/app/bugun?enlem=${enlem}&boylam=${boylam}` : "/api/app/bugun";
  const { veri, yenileniyor, yenile, cevrimdisi } = useVeri<Bugun>(yol, { onbellek: true });
  const simdi = useDakikaSaati();

  const bolumler = useMemo(() => {
    if (!veri) return [];
    const sonuc: { baslik: string; data: Satir[] }[] = [];
    const indirimler = veri.indirimler.filter(
      (i) => !i.bitis || new Date(i.bitis).getTime() > simdi,
    );
    if (indirimler.length > 0) {
      sonuc.push({
        baslik: iki("Şu an indirimde", "Deals right now"),
        data: indirimler.map((oge) => ({ tur: "indirim" as const, oge })),
      });
    }
    for (const dilim of DILIM_SIRASI) {
      const ogeler = veri.etkinlikler.filter((e) => e.dilim === dilim);
      if (ogeler.length === 0) continue;
      // "Bu hafta" tek başlık yerine gün gün: cumartesiyle salı aynı satırda olmasın.
      if (dilim === "hafta") {
        const gunler = new Map<string, Satir[]>();
        for (const oge of ogeler) {
          const ad = dilimMetni("hafta", oge.baslangic);
          gunler.set(ad, [...(gunler.get(ad) ?? []), { tur: "etkinlik", oge, dilim }]);
        }
        for (const [ad, data] of gunler) sonuc.push({ baslik: ad, data });
      } else {
        sonuc.push({
          baslik: dilimMetni(dilim, null),
          data: ogeler.map((oge) => ({ tur: "etkinlik" as const, oge, dilim })),
        });
      }
    }
    return sonuc;
  }, [veri, simdi]);

  const mekanaGit = (slug: string) => router.push(`/mekan/${slug}`);

  return (
    <View style={[stiller.kap, { paddingTop: guvenliAlan.top + bosluk.s }]}>
      <EkranBasligi baslik={iki("Takvim", "Calendar")} onGeri={() => router.back()} />
      {!veri ? (
        cevrimdisi ? (
          <BosDurum
            cizim="arama"
            baslik={iki("Bağlantı kurulamadı", "Couldn't connect")}
            aciklama={iki("İnternetini kontrol edip tekrar dene.", "Check your connection and try again.")}
            butonMetni={iki("Tekrar dene", "Try again")}
            onButon={yenile}
          />
        ) : (
          <View style={{ padding: bosluk.xl, gap: bosluk.m }}>
            <Iskelet yukseklik={132} />
            <Iskelet yukseklik={180} />
            <Iskelet yukseklik={180} />
          </View>
        )
      ) : bolumler.length === 0 ? (
        <BosDurum
          cizim="arama"
          baslik={iki("Bu hafta çevrende bir şey yok", "Nothing nearby this week")}
          aciklama={iki(
            "Mekanlar etkinlik ya da indirim eklediğinde burada görünür. Favori mekanlarındaki yenilikler bildirim olarak da gelir.",
            "Events and deals show up here when venues add them. News from your favourite places also arrives as notifications.",
          )}
        />
      ) : (
        <SectionList
          sections={bolumler}
          keyExtractor={(s) => `${s.tur}-${s.oge.id}`}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={{
            paddingHorizontal: bosluk.xl,
            paddingBottom: guvenliAlan.bottom + bosluk.xxl,
          }}
          ItemSeparatorComponent={Ayirac}
          SectionSeparatorComponent={Ayirac}
          refreshControl={
            <RefreshControl refreshing={yenileniyor} onRefresh={yenile} tintColor={renkler.vurgu} />
          }
          renderSectionHeader={({ section }) => (
            <Text style={stiller.bolumBasligi}>{section.baslik}</Text>
          )}
          renderItem={({ item }) =>
            item.tur === "indirim" ? (
              <IndirimKarti oge={item.oge} simdi={simdi} onPress={() => mekanaGit(item.oge.mekan.slug)} />
            ) : (
              <EtkinlikKarti
                oge={item.oge}
                dilim={item.dilim}
                onPress={() => mekanaGit(item.oge.mekan.slug)}
              />
            )
          }
        />
      )}
    </View>
  );
}

function Ayirac() {
  return <View style={{ height: bosluk.m }} />;
}

const stiller = StyleSheet.create({
  kap: { flex: 1, backgroundColor: renkler.zemin },
  bolumBasligi: { ...yazi.bolumBasligi, marginTop: bosluk.l, textTransform: "capitalize" },
});
