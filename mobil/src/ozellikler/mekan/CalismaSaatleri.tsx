import { useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import type { MekanDetay } from "../../api/tipler";
import { renkler, yazi, bosluk, yaricap, fontlar } from "../../tasarim";
import { Basilabilir } from "../../bilesenler/Basilabilir";
import { t } from "../../dil";

/** Sunucudaki GUNLER sırası; JS'in getDay()'i pazardan başlıyor. */
const GUN_SIRASI = ["pazar", "pazartesi", "sali", "carsamba", "persembe", "cuma", "cumartesi"];

/**
 * Haftalık çalışma saatleri.
 *
 * Sunucu haftanın tamamını gönderiyordu ama uygulamada yalnızca "Şu an
 * açık" rozeti vardı: "yarın kaçta açılıyor", "pazar açık mı" soruları
 * cevapsızdı. Kapalıyken yalnızca BUGÜN görünüyor, dokununca hafta
 * açılıyor — sayfayı yedi satırla uzatmamak için.
 *
 * Bugün cihaz saatine göre bulunuyor; Türkiye'deki kullanıcı için
 * İstanbul günüyle aynı.
 */
export function CalismaSaatleri({ saatler }: { saatler: MekanDetay["haftalikSaatler"] }) {
  const [acik, setAcik] = useState(false);
  // Saat girilmemiş mekanda sunucu her günü "Kapalı" döndürüyor; bu
  // "bilinmiyor" demek, yedi gün kapalı demek değil — hiç gösterilmiyor.
  if (saatler.length === 0 || saatler.every((s) => s.metin === "Kapalı")) return null;

  const bugun = GUN_SIRASI[new Date().getDay()];
  const bugunku = saatler.find((s) => s.gun === bugun) ?? saatler[0];

  return (
    <View style={stiller.kart}>
      <Basilabilir
        onPress={() => setAcik((a) => !a)}
        style={stiller.ust}
        olcek={0.99}
        accessibilityRole="button"
        accessibilityState={{ expanded: acik }}
        accessibilityLabel={`${t("mekan.saatler")}. ${t("mekan.bugun", { saat: bugunku.metin })}`}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={yazi.kartBasligi}>{t("mekan.saatler")}</Text>
          <Text style={yazi.govde}>{t("mekan.bugun", { saat: bugunku.metin })}</Text>
        </View>
        <Text style={stiller.ok}>{acik ? "⌃" : "⌄"}</Text>
      </Basilabilir>

      {acik ? (
        <View style={stiller.liste}>
          {saatler.map((s) => (
            <View key={s.gun} style={stiller.satir}>
              <Text style={[stiller.gun, s.gun === bugun && stiller.bugun]}>{s.ad}</Text>
              <Text style={[stiller.saat, s.gun === bugun && stiller.bugun]}>{s.metin}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const stiller = StyleSheet.create({
  kart: {
    borderRadius: yaricap.l,
    backgroundColor: renkler.katman,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: renkler.cizgi,
    overflow: "hidden",
  },
  ust: { flexDirection: "row", alignItems: "center", gap: bosluk.m, padding: bosluk.l },
  ok: { fontSize: 18, color: renkler.metin.soluk },
  liste: {
    gap: bosluk.s,
    paddingHorizontal: bosluk.l,
    paddingBottom: bosluk.l,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: renkler.cizgi,
    paddingTop: bosluk.m,
  },
  satir: { flexDirection: "row", justifyContent: "space-between" },
  gun: { ...yazi.govde },
  saat: { ...yazi.govde, fontVariant: ["tabular-nums"] },
  bugun: { fontFamily: fontlar.yariKalin, color: renkler.metin.ana },
});
