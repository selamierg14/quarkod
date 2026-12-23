import { useCallback, useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, RefreshControl, FlatList, Linking } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as Location from "expo-location";
import Animated, {
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  Extrapolation,
} from "react-native-reanimated";
import { renkler, temaKoyuMu, yazi, bosluk, yaricap, fontlar, SEKME_YUKSEKLIGI } from "../../src/tasarim";
import { TARA_DUGMESI_PAYI } from "../../src/bilesenler/TaraDugmesi";
import { Ikon } from "../../src/bilesenler/Ikon";
import { useVeri } from "../../src/api/useVeri";
import type { Bugun, EtkinlikListesi, MekanListesi, MekanOzet } from "../../src/api/tipler";
import { useOturum } from "../../src/store/oturum";
import { useBildirimler, yeniBildirimSayisi } from "../../src/store/bildirimler";
import { konumuBildir } from "../../src/push/konum";
import { Iskelet } from "../../src/bilesenler/Iskelet";
import { BosDurum } from "../../src/bilesenler/BosDurum";
import { MekanOner } from "../../src/ozellikler/kesfet/MekanOner";
import { BugunBolumu } from "../../src/ozellikler/bugun/BugunBolumu";
import { Basilabilir } from "../../src/bilesenler/Basilabilir";
import { MekanSayfasi } from "../../src/ozellikler/harita/MekanSayfasi";
import { Suzgec, BOS_SUZGEC, suzgecBosMu, type SuzgecDurumu } from "../../src/ozellikler/kesfet/Suzgec";
import { VitrinKarti } from "../../src/ozellikler/kesfet/VitrinKarti";
import { MekanKarti } from "../../src/ozellikler/kesfet/MekanKarti";
import { MekanSatiri, SATIR_YUKSEKLIGI } from "../../src/ozellikler/kesfet/MekanSatiri";
import { BULUSMA_AKTIF } from "../../src/ozellikler";
import { t, iki } from "../../src/dil";

const AnimasyonluListe = Animated.createAnimatedComponent(FlatList<MekanOzet>);

/** Selamlama satırının kaybolduğu kaydırma mesafesi. */
const BASLIK_YUKSEKLIGI = 58;

/**
 * Konum verildiğinde uygulanan yarıçap.
 *
 * Sunucunun varsayılanı 5 km ("çevremde" için doğru), ama Keşfet'in alt
 * listesi ŞEHRİN TAMAMINI göstermeli — 5 km'lik varsayılanla Kadıköy'deki
 * kullanıcı Beyoğlu'ndaki mekanların hiçbirini göremiyordu. Yakınlık
 * ayrı bir bölüm olarak zaten sunuluyor.
 */
const YARICAP_METRE = 50_000;

/** "Yakınında" bölümünün eşiği — bundan uzağı yakın sayılmaz. */
const YAKIN_ESIK_METRE = 3_000;

export default function KesfetEkrani() {
  const guvenliAlan = useSafeAreaInsets();
  const router = useRouter();
  const kullanici = useOturum((s) => s.kullanici);

  const [suzgec, setSuzgec] = useState<SuzgecDurumu>(BOS_SUZGEC);
  const [aramaGecikmeli, setAramaGecikmeli] = useState("");
  const [konum, setKonum] = useState<{ enlem: number; boylam: number } | null>(null);
  const [seciliId, setSeciliId] = useState<string | null>(null);

  // Her tuş vuruşunda istek atmak, 52 mekanlık listede saniyede beş
  // gereksiz sorgu demekti; kullanıcı yazmayı bırakınca aranıyor.
  useEffect(() => {
    const zamanlayici = setTimeout(() => setAramaGecikmeli(suzgec.arama.trim()), 300);
    return () => clearTimeout(zamanlayici);
  }, [suzgec.arama]);

  /**
   * Konum izni: "bilinmiyor" (henüz sorulmadı), "verildi", "reddedildi".
   *
   * Eskiden izin YALNIZCA QR okuturken isteniyordu; Keşfet "izin varsa
   * kullan, yoksa sorma" diyordu. Sonuç: yeni kullanıcı hiç sorulmadığı
   * için yakındaki mekanları göremiyor, liste alfabetik geliyordu. Şimdi
   * de açılışta izin penceresi FIRLATILMIYOR — listenin başında ne işe
   * yaradığını söyleyen bir kart var, izin kullanıcı ona dokununca
   * isteniyor (Apple da gerekçesiz açılış izinlerini hoş karşılamıyor).
   */
  const [konumIzni, setKonumIzni] = useState<"bilinmiyor" | "verildi" | "reddedildi" | null>(null);

  const konumuAl = useCallback(async () => {
    try {
      const son =
        (await Location.getLastKnownPositionAsync()) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      if (son) setKonum({ enlem: son.coords.latitude, boylam: son.coords.longitude });
    } catch {
      // Konum tamamen isteğe bağlı; alınamazsa ekran mesafesiz çalışır.
    }
  }, []);

  useEffect(() => {
    let iptal = false;
    void (async () => {
      try {
        const izin = await Location.getForegroundPermissionsAsync();
        if (iptal) return;
        if (izin.status === "granted") {
          setKonumIzni("verildi");
          void konumuAl();
        } else {
          setKonumIzni(izin.canAskAgain ? "bilinmiyor" : "reddedildi");
        }
      } catch {
        setKonumIzni(null);
      }
    })();
    return () => {
      iptal = true;
    };
  }, [konumuAl]);

  const konumIste = useCallback(async () => {
    if (konumIzni === "reddedildi") {
      // iOS ikinci kez sormaya izin vermiyor; tek yol Ayarlar.
      void Linking.openSettings();
      return;
    }
    const izin = await Location.requestForegroundPermissionsAsync();
    if (izin.status === "granted") {
      setKonumIzni("verildi");
      setSuzgec((s) => ({ ...s, siralama: "yakin" }));
      void konumuAl();
      if (kullanici) void konumuBildir();
    } else {
      setKonumIzni(izin.canAskAgain ? "bilinmiyor" : "reddedildi");
    }
  }, [konumIzni, konumuAl, kullanici]);

  useEffect(() => {
    if (kullanici) void konumuBildir();
  }, [kullanici]);

  // Zil rozeti için: liste bir kez çekiliyor, "en son ne zaman baktı"
  // izi de cihazdan okunuyor. İkisi olmadan rozette gösterilecek bir
  // sayı yok.
  const bildirimOgeleri = useBildirimler((s) => s.ogeler);
  const sonGorulme = useBildirimler((s) => s.sonGorulme);
  const bildirimleriYukle = useBildirimler((s) => s.yukle);
  const bildirimleriHazirla = useBildirimler((s) => s.hazirla);

  useEffect(() => {
    if (!kullanici) return;
    void bildirimleriHazirla();
    void bildirimleriYukle();
  }, [kullanici, bildirimleriHazirla, bildirimleriYukle]);

  const yeniBildirim = yeniBildirimSayisi(bildirimOgeleri, sonGorulme);

  // Kullanıcı buluşmaları: listenin başında yalnızca SAYI gösteriliyor,
  // kartların kendisi kendi ekranında. Keşfet zaten iki şerit taşıyor;
  // üçüncüsü ekranı asıl işinden (mekan bulmak) uzaklaştırırdı.
  const { veri: etkinlikVerisi } = useVeri<EtkinlikListesi>("/api/app/etkinlikler", {
    jetonlu: true,
    etkin: BULUSMA_AKTIF,
  });
  const bulusmaSayisi = etkinlikVerisi?.etkinlikler.length ?? 0;

  // Süzme SUNUCUDA: kurallar (özellik kesişimi, mesafe, sıralama) web ile
  // tek yerden paylaşılıyor — bkz. lib/kesfet.ts.
  const yol = useMemo(() => {
    const p = new URLSearchParams();
    if (aramaGecikmeli) p.set("q", aramaGecikmeli);
    if (suzgec.tur) p.set("tur", suzgec.tur);
    if (suzgec.ozellikler.length > 0) p.set("ozellik", suzgec.ozellikler.join(","));
    if (suzgec.yalnizcaAcik) p.set("acik", "1");
    if (suzgec.fiyat) p.set("segment", suzgec.fiyat);
    if (suzgec.siralama !== "onerilen") p.set("sirala", suzgec.siralama);
    if (konum) {
      p.set("enlem", String(konum.enlem));
      p.set("boylam", String(konum.boylam));
      p.set("mesafe", String(YARICAP_METRE));
    }
    const sorgu = p.toString();
    return `/api/app/mekanlar${sorgu ? `?${sorgu}` : ""}`;
  }, [
    aramaGecikmeli,
    suzgec.tur,
    suzgec.ozellikler,
    suzgec.yalnizcaAcik,
    suzgec.fiyat,
    suzgec.siralama,
    konum,
  ]);

  const { veri, yenileniyor, cevrimdisi, yenile } = useVeri<MekanListesi>(yol, {
    // Keşfet uygulamanın açılış ekranı: internet yokken burada boş bir
    // sayfa görmek, uygulamanın bozuk olduğu izlenimi veriyordu.
    onbellek: true,
  });

  const mekanlar = useMemo(() => veri?.mekanlar ?? [], [veri]);
  const suzuluyor = !suzgecBosMu({ ...suzgec, arama: aramaGecikmeli });

  const vitrin = useMemo(
    () =>
      mekanlar.find((m) => m.sponsorluMu) ??
      mekanlar.find((m) => m.etkinlikler.length > 0) ??
      mekanlar[0] ??
      null,
    [mekanlar],
  );
  const yakindakiler = useMemo(
    () =>
      konum
        ? mekanlar.filter(
            (m) => m.mesafeMetre !== null && m.mesafeMetre <= YAKIN_ESIK_METRE,
          ).slice(0, 10)
        : [],
    [mekanlar, konum],
  );
  // "Bugün" bölümü: indirimler ve etkinlikler. Mekan listesinden ayrı uç,
  // çünkü süzgeçten bağımsız: "Şimdi açık" süzgeci açıkken yarınki
  // etkinliği saklamak yanlış olurdu.
  const bugunYolu = konum
    ? `/api/app/bugun?enlem=${konum.enlem}&boylam=${konum.boylam}`
    : "/api/app/bugun";
  const { veri: bugun, yenile: bugunuYenile } = useVeri<Bugun>(bugunYolu, { onbellek: true });
  const takvimeGit = useCallback(() => {
    router.push(
      konum
        ? { pathname: "/takvim", params: { enlem: String(konum.enlem), boylam: String(konum.boylam) } }
        : "/takvim",
    );
  }, [router, konum]);

  const kaydirma = useSharedValue(0);
  const kaydirmaOlayi = useAnimatedScrollHandler((olay) => {
    kaydirma.value = olay.contentOffset.y;
  });

  // Kaydırınca selamlama satırı katlanıyor, arama ve çipler kalıyor:
  // ekranın üstündeki en kalıcı olması gereken şey filtre çubuğu.
  const selamlamaStili = useAnimatedStyle(() => ({
    height: interpolate(kaydirma.value, [0, BASLIK_YUKSEKLIGI], [BASLIK_YUKSEKLIGI, 0], Extrapolation.CLAMP),
    opacity: interpolate(kaydirma.value, [0, BASLIK_YUKSEKLIGI * 0.6], [1, 0], Extrapolation.CLAMP),
  }));

  // Kartlara dokunmak eskiden HİÇBİR ŞEY yapmıyordu: Keşfet'teki her kart
  // ölü bir düğmeydi. Haritadakiyle aynı panel açılıyor — ayrı bir detay
  // rotası, kullanıcıyı listedeki yerinden koparıp her mekan için geri
  // tuşuna basmaya zorlardı; panel kapanınca liste olduğu yerde kalıyor.
  const mekanaGit = useCallback((mekan: MekanOzet) => setSeciliId(mekan.id), []);
  const secili = useMemo(
    () => mekanlar.find((m) => m.id === seciliId) ?? null,
    [mekanlar, seciliId],
  );

  const listeBasligi = (
    <View style={{ gap: bosluk.xxl, paddingBottom: bosluk.xl }}>
      {konumIzni === "bilinmiyor" || konumIzni === "reddedildi" ? (
        <Basilabilir
          onPress={() => void konumIste()}
          style={stiller.konumKarti}
          olcek={0.985}
          accessibilityRole="button"
          accessibilityLabel={t("kesfet.konum.erisim")}
        >
          <View style={stiller.simgeKutusu}>
            <Ikon ad="konum" boyut={20} renk={renkler.vurgu} />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text style={yazi.kartBasligi}>{t("kesfet.konum.baslik")}</Text>
            <Text style={yazi.kucuk}>
              {konumIzni === "reddedildi"
                ? t("kesfet.konum.kapali")
                : t("kesfet.konum.aciklama")}
            </Text>
          </View>
          <Text style={stiller.konumDugmesi}>{konumIzni === "reddedildi" ? t("genel.ayarlar") : t("genel.ac")}</Text>
        </Basilabilir>
      ) : null}
      {vitrin ? <VitrinKarti mekan={vitrin} onPress={() => mekanaGit(vitrin)} /> : null}
      {yakindakiler.length > 0 ? (
        <Serit baslik={t("kesfet.yakininda")} mekanlar={yakindakiler} onSec={mekanaGit} />
      ) : null}
      {suzuluyor ? null : (
        <BugunBolumu
          veri={bugun}
          onMekan={(slug) => router.push(`/mekan/${slug}`)}
          onTumu={takvimeGit}
        />
      )}
      {BULUSMA_AKTIF && bulusmaSayisi > 0 ? (
        <Basilabilir
          onPress={() => router.push("/etkinlikler")}
          style={stiller.bulusmaSatiri}
          olcek={0.985}
          accessibilityRole="button"
          accessibilityLabel={iki(`Buluşmalar, ${bulusmaSayisi} yaklaşan`, `Meetups, ${bulusmaSayisi} upcoming`)}
        >
          <View style={stiller.simgeKutusu}>
            <Ikon ad="kisiler" boyut={20} renk={renkler.vurgu} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={yazi.kartBasligi} numberOfLines={1}>
              Buluşmalar
            </Text>
            <Text style={yazi.kucuk} numberOfLines={1}>
              {bulusmaSayisi} yaklaşan buluşma · kullanıcıların açtığı
            </Text>
          </View>
          <Ikon ad="ileri" boyut={18} renk={renkler.metin.soluk} />
        </Basilabilir>
      ) : null}

      <Text style={stiller.bolumBasligi}>
        {t(suzuluyor ? "kesfet.sonuclar" : "kesfet.tumMekanlar", { sayi: mekanlar.length })}
      </Text>
    </View>
  );

  return (
    <View style={stiller.kap}>
      <View style={[stiller.ustBlok, { paddingTop: guvenliAlan.top + bosluk.s }]}>
        <Animated.View style={[stiller.selamlama, selamlamaStili]}>
          {/* İsim KÜÇÜK satırda, soru büyük satırda. Önce ikisi tek
              satırdaydı ("Muhammed, bugün nereye?") ve puan çipiyle
              birlikte uzun isimlerde asıl soru kırpılıyordu — ekranın en
              büyük yazısı yarım kalıyordu. */}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={yazi.kucuk} numberOfLines={1}>
              {kullanici ? `${selamlama()}, ${kullanici.name.split(" ")[0]}` : selamlama()}
            </Text>
            <Text style={stiller.ekranBasligi} numberOfLines={1}>
              {t("kesfet.soru")}
            </Text>
          </View>
          {kullanici ? (
            <>
              <Basilabilir
                onPress={() => router.push("/bildirimler")}
                olcek={0.9}
                style={stiller.zil}
                accessibilityRole="button"
                accessibilityLabel={
                  yeniBildirim > 0
                    ? t("kesfet.bildirimlerYeni", { sayi: yeniBildirim })
                    : t("kesfet.bildirimler")
                }
              >
                <Ikon ad="bildirim" boyut={20} renk={renkler.metin.ana} />
                {/* Rozet SAYI TAŞIMIYOR, yalnızca "yeni var" diyor:
                    ziline 23 yazan bir uygulama, kullanıcıyı temizlemesi
                    gereken bir görev listesiyle karşılıyor. */}
                {yeniBildirim > 0 ? <View style={stiller.zilNoktasi} /> : null}
              </Basilabilir>
              <Basilabilir
                onPress={() => router.push("/profil")}
                olcek={0.92}
                style={stiller.puanCipi}
                accessibilityLabel={iki(`${kullanici.puan} kaşif puanı`, `${kullanici.puan} explorer points`)}
              >
                <Ikon ad="simsek" boyut={14} renk={renkler.odul} dolu />
                <Text style={stiller.puanMetni}>{kullanici.puan}</Text>
              </Basilabilir>
            </>
          ) : null}
        </Animated.View>

        <Suzgec durum={suzgec} onDegis={setSuzgec} konumVar={konum !== null} />
      </View>

      {cevrimdisi ? (
        <View style={stiller.cevrimdisiSerit}>
          <Text style={stiller.cevrimdisiMetni}>
            {veri
              ? t("kesfet.cevrimdisiListe")
              : t("kesfet.cevrimdisi")}
          </Text>
          <Basilabilir onPress={yenile} olcek={0.94} style={stiller.tekrarDene}>
            <Text style={stiller.tekrarDeneMetni}>{t("genel.tekrarDene")}</Text>
          </Basilabilir>
        </View>
      ) : null}

      {!veri ? (
        cevrimdisi ? (
          <BosDurum
            cizim="arama"
            baslik={t("kesfet.baglantiYok")}
            aciklama={t("kesfet.baglantiYokAciklama")}
            butonMetni={t("genel.tekrarDene")}
            onButon={yenile}
          />
        ) : (
          <YuklemeIskeleti />
        )
      ) : mekanlar.length === 0 ? (
        <View style={{ flex: 1 }}>
          <BosDurum
            cizim="arama"
            baslik={t("kesfet.sonucYok")}
            aciklama={t("kesfet.sonucYokAciklama")}
            butonMetni={t("kesfet.filtreleriTemizle")}
            onButon={() => setSuzgec(BOS_SUZGEC)}
          />
          {/* Aranan kelime değişince form da baştan başlasın (key). */}
          {aramaGecikmeli.length >= 2 ? (
            <View style={{ paddingBottom: bosluk.xxl }}>
              <MekanOner key={aramaGecikmeli} arama={aramaGecikmeli} />
            </View>
          ) : null}
        </View>
      ) : (
        <AnimasyonluListe
          data={mekanlar}
          keyExtractor={(mekan) => mekan.id}
          onScroll={kaydirmaOlayi}
          scrollEventThrottle={16}
          ListHeaderComponent={listeBasligi}
          renderItem={({ item }) => (
            <MekanSatiri mekan={item} onPress={() => mekanaGit(item)} />
          )}
          // Satır yüksekliği sabit; ölçüm atlanınca 52 satırlık liste
          // gözle görülür biçimde daha akıcı kayıyor.
          getItemLayout={(_veri, indis) => ({
            length: SATIR_YUKSEKLIGI + bosluk.m,
            offset: (SATIR_YUKSEKLIGI + bosluk.m) * indis,
            index: indis,
          })}
          contentContainerStyle={{
            paddingTop: bosluk.l,
            // Yüzen tara düğmesi çubuğun üstünde duruyor; son satır
            // sürekli onun altında kalmasın diye fazladan pay.
            paddingBottom: SEKME_YUKSEKLIGI + guvenliAlan.bottom + TARA_DUGMESI_PAYI,
          }}
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="on-drag"
          refreshControl={
            <RefreshControl
              refreshing={yenileniyor}
              onRefresh={() => {
                yenile();
                bugunuYenile();
              }}
              tintColor={renkler.vurguParlak}
            />
          }
        />
      )}

      <MekanSayfasi mekan={secili} onKapat={() => setSeciliId(null)} />
    </View>
  );
}

function selamlama(): string {
  const saat = new Date().getHours();
  if (saat < 6) return t("kesfet.selam.gece");
  if (saat < 12) return t("kesfet.selam.sabah");
  if (saat < 18) return t("kesfet.selam.gun");
  return t("kesfet.selam.aksam");
}

/**
 * Yatay kaydırılabilir mekan şeridi.
 *
 * `snapToInterval` ile kart kart duruyor — serbest kaydırma şeridi yarım
 * kalmış bir kartla bırakıyordu.
 */
function Serit({
  baslik,
  mekanlar,
  onSec,
}: {
  baslik: string;
  mekanlar: MekanOzet[];
  onSec: (mekan: MekanOzet) => void;
}) {
  const genislik = 200;
  return (
    <View style={{ gap: bosluk.m }}>
      <Text style={stiller.bolumBasligi}>{baslik}</Text>
      <Animated.ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: bosluk.xl, gap: bosluk.m }}
        snapToInterval={genislik + bosluk.m}
        decelerationRate="fast"
      >
        {mekanlar.map((mekan, sira) => (
          <MekanKarti
            key={mekan.id}
            mekan={mekan}
            genislik={genislik}
            sira={sira}
            onPress={() => onSec(mekan)}
          />
        ))}
      </Animated.ScrollView>
    </View>
  );
}

function YuklemeIskeleti() {
  return (
    <View style={{ gap: bosluk.xl, paddingTop: bosluk.l }}>
      <Iskelet yukseklik={228} kose={yaricap.xl} stil={{ marginHorizontal: bosluk.xl }} />
      <View style={{ gap: bosluk.m }}>
        <Iskelet genislik={140} yukseklik={20} stil={{ marginHorizontal: bosluk.xl }} />
        <View style={{ flexDirection: "row", gap: bosluk.m, paddingHorizontal: bosluk.xl }}>
          <Iskelet genislik={200} yukseklik={124} kose={yaricap.l} />
          <Iskelet genislik={200} yukseklik={124} kose={yaricap.l} />
        </View>
      </View>
      <View style={{ gap: bosluk.m, paddingHorizontal: bosluk.xl }}>
        <Iskelet yukseklik={SATIR_YUKSEKLIGI} kose={yaricap.l} />
        <Iskelet yukseklik={SATIR_YUKSEKLIGI} kose={yaricap.l} />
      </View>
    </View>
  );
}

const stiller = StyleSheet.create({
  kap: { flex: 1, backgroundColor: renkler.zemin },
  ustBlok: {
    paddingBottom: bosluk.m,
    gap: bosluk.m,
    backgroundColor: renkler.zemin,
    // Liste altından kayarken üst blok üstte kalsın.
    zIndex: 2,
  },
  selamlama: {
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.m,
    paddingHorizontal: bosluk.xl,
    overflow: "hidden",
  },
  ekranBasligi: { ...yazi.ekranBasligi, fontSize: 32, lineHeight: 36 },
  puanCipi: {
    minHeight: 0,
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: bosluk.m,
    borderRadius: yaricap.tam,
    backgroundColor: renkler.odulSoluk,
  },
  zil: {
    minHeight: 0,
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: yaricap.tam,
    backgroundColor: renkler.katman,
  },
  zilNoktasi: {
    position: "absolute",
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: renkler.uyari,
    borderWidth: 1.5,
    borderColor: renkler.katman,
  },
  puanMetni: {
    fontSize: 15,
    fontFamily: fontlar.kalin,
    color: renkler.odul,
    fontVariant: ["tabular-nums"],
  },
  bolumBasligi: { ...yazi.bolumBasligi, paddingHorizontal: bosluk.xl },
  bulusmaSatiri: {
    marginHorizontal: bosluk.xl,
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.m,
    padding: bosluk.m,
    borderRadius: yaricap.l,
    backgroundColor: renkler.katman,
  },
  simgeKutusu: {
    width: 44,
    height: 44,
    borderRadius: yaricap.m,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: renkler.vurguSoluk,
  },
  konumKarti: {
    marginHorizontal: bosluk.xl,
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.m,
    padding: bosluk.l,
    borderRadius: yaricap.l,
    backgroundColor: renkler.katman,
  },
  konumDugmesi: { ...yazi.kartBasligi, color: renkler.vurgu },
  cevrimdisiSerit: {
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.m,
    marginHorizontal: bosluk.xl,
    marginBottom: bosluk.s,
    paddingHorizontal: bosluk.m,
    paddingVertical: bosluk.s,
    borderRadius: yaricap.m,
    backgroundColor: temaKoyuMu ? "rgba(255,122,102,0.14)" : "#FBE4DF",
  },
  cevrimdisiMetni: { ...yazi.kucuk, flex: 1, color: renkler.uyari },
  tekrarDene: {
    minHeight: 0,
    paddingHorizontal: bosluk.m,
    paddingVertical: 5,
    borderRadius: yaricap.tam,
    backgroundColor: renkler.katmanYuksek,
  },
  tekrarDeneMetni: { ...yazi.kucuk, fontSize: 12, color: renkler.metin.ana, fontFamily: fontlar.yariKalin },
});
