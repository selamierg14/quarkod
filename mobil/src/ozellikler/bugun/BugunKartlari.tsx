import { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import type { BugunOgesi, ZamanDilimi } from "../../api/tipler";
import { renkler, yazi, bosluk, yaricap, golge, fontlar } from "../../tasarim";
import { Basilabilir } from "../../bilesenler/Basilabilir";
import { Gorsel } from "../../bilesenler/Gorsel";
import { Ikon } from "../../bilesenler/Ikon";
import { iki, yerelAyar } from "../../dil";
import { mesafeMetni } from "../mekan/etiketler";
import { azKaldiMi, kalanSure } from "./zaman";

/**
 * Geri sayımın dakikada bir yenilenmesi için ortak saat. Her kart kendi
 * zamanlayıcısını kurmak yerine tek bir değer okuyor.
 */
export function useDakikaSaati(): number {
  const [simdi, setSimdi] = useState(() => Date.now());
  useEffect(() => {
    const z = setInterval(() => setSimdi(Date.now()), 30_000);
    return () => clearInterval(z);
  }, []);
  return simdi;
}

export function kalanMetni(bitis: string | null, simdi: number): string | null {
  const k = kalanSure(bitis, simdi);
  if (!k) return null;
  if (k.saat === 0) return iki(`${k.dakika} dk kaldı`, `${k.dakika} min left`);
  if (k.dakika === 0) return iki(`${k.saat} sa kaldı`, `${k.saat} h left`);
  return iki(`${k.saat} sa ${k.dakika} dk kaldı`, `${k.saat} h ${k.dakika} min left`);
}

export function dilimMetni(dilim: ZamanDilimi, baslangic: string | null): string {
  switch (dilim) {
    case "bugun":
      return iki("Bugün", "Today");
    case "yarin":
      return iki("Yarın", "Tomorrow");
    case "surekli":
      return iki("Sürekli", "Ongoing");
    case "hafta":
      return baslangic
        ? new Date(baslangic).toLocaleDateString(yerelAyar, {
            weekday: "long",
            day: "numeric",
            month: "short",
          })
        : iki("Bu hafta", "This week");
  }
}

/**
 * Flaş indirim kartı — çay turuncusu (ödül rengi), kalan süre büyük ve
 * önde: "gitmeye değer mi" kararını veren bilgi indirimin ne kadar
 * süreceği. Son bir saatte geri sayım uyarı rengine dönüyor.
 */
export function IndirimKarti({
  oge,
  simdi,
  genislik,
  onPress,
}: {
  oge: BugunOgesi;
  simdi: number;
  genislik?: number;
  onPress: () => void;
}) {
  const kalan = kalanMetni(oge.bitis, simdi);
  const acil = azKaldiMi(oge.bitis, simdi);
  const mesafe = mesafeMetni(oge.mesafeMetre);

  return (
    <Basilabilir
      onPress={onPress}
      style={[stiller.indirim, genislik ? { width: genislik } : null, golge("s")]}
      olcek={0.97}
      accessibilityRole="button"
      accessibilityLabel={[oge.mekan.ad, oge.baslik, kalan, mesafe].filter(Boolean).join(", ")}
    >
      <View style={stiller.indirimUst}>
        <View style={stiller.indirimRozeti}>
          <Ikon ad="indirim" boyut={14} renk={renkler.metin.dugme} />
          <Text style={stiller.indirimRozetMetni}>{iki("İNDİRİM", "DEAL")}</Text>
        </View>
        {kalan ? (
          <View style={[stiller.sure, acil && stiller.sureAcil]}>
            <Ikon ad="saat" boyut={12} renk={acil ? renkler.uyari : renkler.odul} />
            <Text style={[stiller.sureMetni, acil && { color: renkler.uyari }]}>{kalan}</Text>
          </View>
        ) : null}
      </View>
      <Text style={stiller.indirimBaslik} numberOfLines={2}>
        {oge.baslik}
      </Text>
      <Text style={stiller.alt} numberOfLines={1}>
        {[oge.mekan.ad, mesafe].filter(Boolean).join(" · ")}
      </Text>
    </Basilabilir>
  );
}

/**
 * Etkinlik kartı — görsel (yoksa mekanın kapağı), üstte gün etiketi.
 * Etkinlik tarihleri gün olarak giriliyor; saat gösterilmiyor çünkü
 * panelde saat alanı yok, uydurmak yanlış bilgi olurdu.
 */
export function EtkinlikKarti({
  oge,
  dilim,
  genislik,
  onPress,
}: {
  oge: BugunOgesi;
  dilim: ZamanDilimi;
  genislik?: number;
  onPress: () => void;
}) {
  const mesafe = mesafeMetni(oge.mesafeMetre);
  const gun = dilimMetni(dilim, oge.baslangic);
  return (
    <Basilabilir
      onPress={onPress}
      style={[stiller.etkinlik, genislik ? { width: genislik } : null, golge("s")]}
      olcek={0.97}
      accessibilityRole="button"
      accessibilityLabel={[gun, oge.baslik, oge.mekan.ad, mesafe].filter(Boolean).join(", ")}
    >
      <View style={stiller.gorselKutu}>
        <Gorsel
          kaynak={oge.gorselUrl ?? oge.mekan.kapakUrl}
          markaRengi={oge.mekan.markaRengi}
          stil={StyleSheet.absoluteFill}
        />
        <View style={[stiller.gunEtiketi, dilim === "bugun" && stiller.gunEtiketiBugun]}>
          <Text style={[stiller.gunMetni, dilim === "bugun" && { color: renkler.metin.dugme }]}>
            {gun}
          </Text>
        </View>
      </View>
      <View style={stiller.etkinlikGovde}>
        <Text style={stiller.etkinlikBaslik} numberOfLines={2}>
          {oge.baslik}
        </Text>
        <Text style={stiller.alt} numberOfLines={1}>
          {[oge.mekan.ad, mesafe].filter(Boolean).join(" · ")}
        </Text>
      </View>
    </Basilabilir>
  );
}

const stiller = StyleSheet.create({
  indirim: {
    padding: bosluk.l,
    gap: bosluk.s,
    borderRadius: yaricap.l,
    backgroundColor: renkler.odulSoluk,
    borderWidth: 1,
    borderColor: renkler.odul,
    minHeight: 132,
  },
  indirimUst: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: bosluk.s },
  indirimRozeti: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: bosluk.s,
    paddingVertical: 3,
    borderRadius: yaricap.tam,
    backgroundColor: renkler.odul,
  },
  indirimRozetMetni: { ...yazi.etiket, fontSize: 10, color: renkler.metin.dugme },
  sure: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: bosluk.s,
    paddingVertical: 3,
    borderRadius: yaricap.tam,
    backgroundColor: renkler.katman,
  },
  sureAcil: { borderWidth: 1, borderColor: renkler.uyari },
  sureMetni: { fontFamily: fontlar.yariKalin, fontSize: 12, color: renkler.odul },
  indirimBaslik: { ...yazi.kartBasligi, fontFamily: fontlar.baslik, fontSize: 18, lineHeight: 22 },
  alt: { ...yazi.kucuk, color: renkler.metin.soluk },
  etkinlik: {
    borderRadius: yaricap.l,
    backgroundColor: renkler.katman,
    overflow: "hidden",
  },
  gorselKutu: { height: 112, backgroundColor: renkler.katmanYuksek },
  gunEtiketi: {
    position: "absolute",
    left: bosluk.s,
    top: bosluk.s,
    paddingHorizontal: bosluk.s,
    paddingVertical: 3,
    borderRadius: yaricap.tam,
    backgroundColor: renkler.katman,
  },
  gunEtiketiBugun: { backgroundColor: renkler.vurgu },
  gunMetni: { fontFamily: fontlar.yariKalin, fontSize: 12, color: renkler.metin.ana },
  etkinlikGovde: { padding: bosluk.m, gap: 2 },
  etkinlikBaslik: { ...yazi.kartBasligi, fontSize: 15, lineHeight: 20 },
});
