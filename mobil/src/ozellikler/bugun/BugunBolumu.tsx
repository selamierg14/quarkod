import { View, Text, StyleSheet, ScrollView } from "react-native";
import type { Bugun } from "../../api/tipler";
import { renkler, yazi, bosluk, fontlar } from "../../tasarim";
import { Basilabilir } from "../../bilesenler/Basilabilir";
import { iki } from "../../dil";
import { EtkinlikKarti, IndirimKarti, useDakikaSaati } from "./BugunKartlari";

/** Keşfet şeridinde gösterilen etkinlik sayısı; gerisi takvimde. */
const SERITTE_ETKINLIK = 8;

/**
 * Keşfet'in "Bugün" bölümü: çevrede şu an geçerli indirimler ve yaklaşan
 * etkinlikler.
 *
 * Mekan listesi her gün aynı; kullanıcıyı her gün geri getiren şey her
 * gün değişen bu bölüm. Boş şerit çizilmiyor: hiç indirim yokken
 * "İndirim yok" demek, uygulamanın ölü olduğu izlenimini verirdi.
 */
export function BugunBolumu({
  veri,
  onMekan,
  onTumu,
}: {
  veri: Bugun | null;
  onMekan: (slug: string) => void;
  onTumu: () => void;
}) {
  const simdi = useDakikaSaati();
  if (!veri) return null;

  // Geri sayım bitmiş indirimler, bir sonraki yenilemeyi beklemeden düşsün.
  const indirimler = veri.indirimler.filter(
    (i) => !i.bitis || new Date(i.bitis).getTime() > simdi,
  );
  const etkinlikler = veri.etkinlikler.slice(0, SERITTE_ETKINLIK);
  if (indirimler.length === 0 && etkinlikler.length === 0) return null;

  return (
    <View style={{ gap: bosluk.xl }}>
      {indirimler.length > 0 ? (
        <View style={{ gap: bosluk.m }}>
          <Baslik metin={iki("Şu an indirimde", "Deals right now")} />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={stiller.serit}
            snapToInterval={260 + bosluk.m}
            decelerationRate="fast"
          >
            {indirimler.map((oge) => (
              <IndirimKarti
                key={oge.id}
                oge={oge}
                simdi={simdi}
                genislik={260}
                onPress={() => onMekan(oge.mekan.slug)}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {etkinlikler.length > 0 ? (
        <View style={{ gap: bosluk.m }}>
          <Baslik
            metin={iki("Bugün ve bu hafta", "Today and this week")}
            eylem={{ metin: iki("Takvim", "Calendar"), onPress: onTumu }}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={stiller.serit}
            snapToInterval={220 + bosluk.m}
            decelerationRate="fast"
          >
            {etkinlikler.map((oge) => (
              <EtkinlikKarti
                key={oge.id}
                oge={oge}
                dilim={oge.dilim}
                genislik={220}
                onPress={() => onMekan(oge.mekan.slug)}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

function Baslik({ metin, eylem }: { metin: string; eylem?: { metin: string; onPress: () => void } }) {
  return (
    <View style={stiller.baslikSatiri}>
      <Text style={stiller.baslik}>{metin}</Text>
      {eylem ? (
        <Basilabilir onPress={eylem.onPress} accessibilityRole="link" hitSlop={10}>
          <Text style={stiller.eylem}>{eylem.metin}</Text>
        </Basilabilir>
      ) : null}
    </View>
  );
}

const stiller = StyleSheet.create({
  serit: { paddingHorizontal: bosluk.xl, gap: bosluk.m },
  baslikSatiri: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    paddingHorizontal: bosluk.xl,
  },
  baslik: { ...yazi.bolumBasligi },
  eylem: { fontFamily: fontlar.yariKalin, fontSize: 14, color: renkler.vurgu },
});
