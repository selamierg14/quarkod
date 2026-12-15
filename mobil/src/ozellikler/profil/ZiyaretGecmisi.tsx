import { View, Text, StyleSheet, Linking, Platform } from "react-native";
import { useRouter } from "expo-router";
import { Gorsel } from "../../bilesenler/Gorsel";
import { Basilabilir } from "../../bilesenler/Basilabilir";
import { renkler, yazi, bosluk, yaricap } from "../../tasarim";
import type { ProfilYaniti } from "../../api/tipler";
import { t, yerelAyar } from "../../dil";

type Ziyaret = ProfilYaniti["sonZiyaretler"][number];

/**
 * "Son ziyaretlerin" listesi.
 *
 * Bu veri sunucudan HER ZAMAN geliyordu (`/api/app/profil` → sonZiyaretler)
 * ama mobilde hiç çizilmiyordu. Kullanıcı karekod okutup puan kazanıyor,
 * sonra nereye gittiğini gösteren bir yer bulamıyordu — oysa ziyaret
 * geçmişi, puanların nereden geldiğini açıklayan tek ekran.
 *
 * Tarih GÖRECELİ yazılıyor ("dün", "3 gün önce"): "14.09.2026" bir
 * kullanıcıya hiçbir şey hissettirmiyor, "dün" hatırlatıyor.
 */
/** Aynı mekana yapılan ziyaretler tek satırda: "3 kez · Dün". */
export type MekanZiyareti = { son: Ziyaret; adet: number; degerlendirilecek: Ziyaret | null };

export function mekanaGoreGrupla(ziyaretler: Ziyaret[]): MekanZiyareti[] {
  const gruplar = new Map<string, MekanZiyareti>();
  // Liste sunucudan en yeni ilk geliyor; ilk görülen ziyaret "son"dur.
  for (const z of ziyaretler) {
    const grup = gruplar.get(z.mekan.id);
    if (grup) {
      grup.adet += 1;
      if (!grup.degerlendirilecek && z.degerlendirilebilir) grup.degerlendirilecek = z;
    } else {
      gruplar.set(z.mekan.id, { son: z, adet: 1, degerlendirilecek: z.degerlendirilebilir ? z : null });
    }
  }
  return [...gruplar.values()];
}

function yolTarifiAc(enlem: number, boylam: number) {
  const adres = Platform.select({
    ios: `http://maps.apple.com/?daddr=${enlem},${boylam}`,
    default: `https://www.google.com/maps/dir/?api=1&destination=${enlem},${boylam}`,
  });
  void Linking.openURL(adres);
}

/*
 * Mekan başına tek satır ve iki eylem: "Tekrar git" yol tarifini açıyor
 * (sevdiği yere dönmek isteyen kişinin asıl ihtiyacı), "Değerlendir"
 * ise yalnızca ziyaret hâlâ değerlendirilebiliyorsa görünüyor — QR
 * sonrası "Sonra" diyen kullanıcının geri dönebileceği yer burası.
 */
export function ZiyaretGecmisi({ ziyaretler }: { ziyaretler: Ziyaret[] }) {
  const router = useRouter();
  if (ziyaretler.length === 0) return null;
  const gruplar = mekanaGoreGrupla(ziyaretler);

  return (
    <View style={{ gap: bosluk.m }}>
      <Text style={yazi.bolumBasligi}>{t("profil.sonZiyaretler")}</Text>
      <View style={{ gap: bosluk.s }}>
        {gruplar.map(({ son, adet, degerlendirilecek }) => {
          const { enlem, boylam } = son.mekan;
          const konumVar = typeof enlem === "number" && typeof boylam === "number";
          return (
            <View key={son.mekan.id} style={stiller.satir}>
              <Basilabilir
                onPress={() => router.push(`/mekan/${son.mekan.slug}`)}
                style={stiller.ust}
                olcek={0.985}
                accessibilityRole="button"
                accessibilityLabel={`${son.mekan.ad}, ${adet} ziyaret, son ${goreceliTarih(son.tarih)}`}
              >
                <View style={stiller.gorsel}>
                  <Gorsel
                    kaynak={son.mekan.logoUrl}
                    markaRengi={renkler.vurgu}
                    stil={StyleSheet.absoluteFill}
                  />
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text style={yazi.kartBasligi} numberOfLines={1}>
                    {son.mekan.ad}
                  </Text>
                  <Text style={yazi.kucuk}>
                    {adet > 1 ? t("profil.kezGittin", { sayi: adet }) : ""}
                    {goreceliTarih(son.tarih)}
                  </Text>
                </View>
                <Text style={stiller.ok}>›</Text>
              </Basilabilir>
              {degerlendirilecek || konumVar ? (
                <View style={stiller.eylemler}>
                  {degerlendirilecek ? (
                    <Basilabilir
                      style={[stiller.eylem, stiller.eylemVurgulu]}
                      titresim="hafif"
                      onPress={() =>
                        router.push({
                          pathname: "/degerlendir",
                          params: { ziyaretId: degerlendirilecek.id },
                        })
                      }
                    >
                      <Text style={stiller.eylemMetniVurgulu}>★ {t("degerlendir.baslik")}</Text>
                    </Basilabilir>
                  ) : null}
                  {konumVar ? (
                    <Basilabilir
                      style={stiller.eylem}
                      titresim="hafif"
                      onPress={() => yolTarifiAc(enlem, boylam)}
                      accessibilityLabel={`${son.mekan.ad} için yol tarifi`}
                    >
                      <Text style={stiller.eylemMetni}>{t("profil.tekrarGit")}</Text>
                    </Basilabilir>
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

/**
 * "Bugün", "dün", "3 gün önce", sonra tarih.
 *
 * Eşik bir haftada: ondan sonrası için "23 gün önce" demek, okuyanın
 * kafasında tarihe çevirmesi gereken bir sayı üretiyor.
 */
export function goreceliTarih(isoTarih: string): string {
  const tarih = new Date(isoTarih);
  if (Number.isNaN(tarih.getTime())) return "";

  // Gün farkı TAKVİM GÜNÜ üzerinden: saat farkını 24'e bölmek, dün
  // 23:00'te yapılan ziyareti bugün 08:00'de "bugün" gösteriyordu.
  const gunBasi = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const fark = Math.round((gunBasi(new Date()) - gunBasi(tarih)) / 86_400_000);

  if (fark <= 0) return t("profil.bugun");
  if (fark === 1) return t("profil.dun");
  if (fark < 7) return t("profil.gunOnce", { sayi: fark });
  return tarih.toLocaleDateString(yerelAyar, { day: "numeric", month: "long" });
}

const stiller = StyleSheet.create({
  ust: { flexDirection: "row", alignItems: "center", gap: bosluk.m },
  eylemler: { flexDirection: "row", gap: bosluk.s, paddingLeft: 44 + bosluk.m },
  eylem: {
    minHeight: 0,
    height: 34,
    paddingHorizontal: bosluk.m,
    borderRadius: yaricap.tam,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: renkler.katmanYuksek,
  },
  eylemVurgulu: { backgroundColor: renkler.vurguSoluk },
  eylemMetni: { ...yazi.kucuk, color: renkler.metin.ana },
  eylemMetniVurgulu: { ...yazi.kucuk, color: renkler.vurguParlak },
  satir: {
    gap: bosluk.s,
    padding: bosluk.s,
    borderRadius: yaricap.l,
    backgroundColor: renkler.katman,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: renkler.cizgi,
  },
  gorsel: {
    width: 44,
    height: 44,
    borderRadius: yaricap.m,
    overflow: "hidden",
    backgroundColor: renkler.katmanYuksek,
  },
  ok: { fontSize: 20, color: renkler.metin.soluk, paddingRight: bosluk.xs },
});
