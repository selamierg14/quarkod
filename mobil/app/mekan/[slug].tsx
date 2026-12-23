import { useEffect } from "react";
import { View, Text, StyleSheet, Linking, Platform, Share, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import Animated, {
  FadeInDown,
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import { renkler, yazi, bosluk, yaricap, turRenkleri, fontlar } from "../../src/tasarim";
import { Ikon, turIkonu, type IkonAdi } from "../../src/bilesenler/Ikon";
import { API_TABAN } from "../../src/api/istemci";
import { useVeri } from "../../src/api/useVeri";
import type { MekanDetayYaniti } from "../../src/api/tipler";
import { Basilabilir } from "../../src/bilesenler/Basilabilir";
import { useOturum } from "../../src/store/oturum";
import { useFavoriler } from "../../src/store/favoriler";
import { Cip } from "../../src/bilesenler/Cip";
import { AcikRozeti } from "../../src/bilesenler/AcikRozeti";
import { ParalaksBaslik, KAPAK_YUKSEKLIGI } from "../../src/ozellikler/mekan/ParalaksBaslik";
import { MenuBolumu } from "../../src/ozellikler/mekan/MenuBolumu";
import { YorumBolumu } from "../../src/ozellikler/mekan/YorumBolumu";
import { CalismaSaatleri } from "../../src/ozellikler/mekan/CalismaSaatleri";
import { Galeri } from "../../src/ozellikler/mekan/Galeri";
import { BULUSMA_AKTIF } from "../../src/ozellikler";
import {
  fiyatIsareti,
  ozellikAdlari,
  ozellikSimgeleri,
  puanMetni,
  turAdi,
} from "../../src/ozellikler/mekan/etiketler";
import { t, iki } from "../../src/dil";
import { kalanMetni, useDakikaSaati } from "../../src/ozellikler/bugun/BugunKartlari";

/**
 * Mekan detay ekranı.
 *
 * Uygulamada bir mekanın tam sayfası HİÇ YOKTU: haritada ve Keşfet'te
 * alttan açılan küçük panel, ad ve puandan başka bir şey gösteremiyordu.
 * Menü, doğrulanmış yorumlar, özellikler ve sipariş bağlantıları
 * sunucuda hazır duruyordu ama mobilde hiçbir yerden görünmüyordu.
 *
 * Sayfanın omurgası paralaks kapak (bkz. ParalaksBaslik): kaydırma
 * değeri tek bir `SharedValue` üzerinden hem fotoğrafa hem karartmaya
 * hem de yapışkan çubuğa dağıtılıyor, hepsi UI thread'inde.
 */
export default function MekanEkrani() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const guvenliAlan = useSafeAreaInsets();
  const router = useRouter();
  const simdi = useDakikaSaati();

  // Önbellekli: daha önce açılmış bir mekan internetsiz de görüntülenebilsin.
  const { veri, hata, cevrimdisi, yenile } = useVeri<MekanDetayYaniti>(
    `/api/app/mekanlar/${slug}`,
    { onbellek: true },
  );

  const girisli = useOturum((s) => s.durum === "girisli");
  const favoriIdler = useFavoriler((s) => s.idler);
  const favoriDegistir = useFavoriler((s) => s.degistir);
  const favorileriYukle = useFavoriler((s) => s.yukle);
  const favoriMekanlar = useFavoriler((s) => s.mekanlar);

  // Liste bir kez çekiliyor; kalbin dolu mu boş mu olacağını bilmenin
  // başka yolu yok (detay ucu favori bilgisi taşımıyor).
  useEffect(() => {
    if (girisli && favoriMekanlar === null) void favorileriYukle();
  }, [girisli, favoriMekanlar, favorileriYukle]);
  const kaydirma = useSharedValue(0);
  const kaydirmaOlayi = useAnimatedScrollHandler((olay) => {
    kaydirma.value = olay.contentOffset.y;
  });

  /**
   * Geri dönüş.
   *
   * `canGoBack()` doğru dese bile geri gidilemeyebiliyor: sayfa derin
   * bağlantıyla (paylaşılan link, bildirim) doğrudan açıldığında yığında
   * geri dönülecek bir ekran olmuyor ve navigatör "GO_BACK was not
   * handled" diye uyarıyordu. Deneyip başarısız olursa Keşfet'e
   * düşüyoruz — kullanıcı hiçbir durumda çıkışsız kalmıyor.
   */
  const geri = () => {
    try {
      if (router.canGoBack()) {
        router.back();
        return;
      }
    } catch {
      // Aşağıdaki yedek yola düşülüyor.
    }
    router.replace("/kesfet");
  };

  /**
   * Hata ekranı SEBEBE GÖRE ayrılıyor. Önceden her hata iki("Mekan bulunamadı", "Venue not found")
   * diyordu — bağlantı koptuğunda da. Kullanıcı mekanın kapandığını ya da
   * silindiğini sanıyor, oysa yapması gereken yalnızca tekrar denemekti.
   */
  if (hata && !veri) {
    return (
      <View style={[stiller.merkez, { paddingTop: guvenliAlan.top }]}>
        <Text style={yazi.bolumBasligi}>
          {cevrimdisi ? iki("Bağlantı kurulamadı", "Couldn't connect") : iki("Mekan bulunamadı", "Venue not found")}
        </Text>
        <Text style={[yazi.govde, { textAlign: "center" }]}>
          {cevrimdisi ? iki("İnternetini kontrol edip tekrar dene.", "Check your connection and try again.") : hata}
        </Text>
        {cevrimdisi ? (
          <Basilabilir style={stiller.anaButon} onPress={yenile} titresim="orta">
            <Text style={yazi.buton}>{iki("Tekrar dene", "Try again")}</Text>
          </Basilabilir>
        ) : null}
        <Basilabilir
          style={[stiller.anaButon, cevrimdisi && { backgroundColor: renkler.katman }]}
          onPress={geri}
          titresim="orta"
        >
          <Text style={cevrimdisi ? yazi.butonIkincil : yazi.buton}>{iki("Geri dön", "Go back")}</Text>
        </Basilabilir>
      </View>
    );
  }

  if (!veri) {
    return (
      <View style={stiller.merkez}>
        <ActivityIndicator color={renkler.vurguParlak} />
      </View>
    );
  }

  const mekan = veri.mekan;
  const turRengi = turRenkleri[mekan.tur] ?? renkler.vurgu;
  const puan = puanMetni(mekan.puan);
  const fiyat = fiyatIsareti(mekan.fiyatSegmenti);
  // İndirim varsa önce o: süreli ve kaçırılabilir olan bu.
  const etkinlik = mekan.etkinlikler.find((e) => e.tur === "indirim") ?? mekan.etkinlikler[0] ?? null;
  const indirimKalan = etkinlik?.tur === "indirim" ? kalanMetni(etkinlik.bitis, simdi) : null;
  const ozellikler = mekan.ozellikler.filter((o) => o in ozellikAdlari);

  const konumVar = mekan.konum.enlem !== null && mekan.konum.boylam !== null;

  function yolTarifi() {
    if (!konumVar) return;
    const hedef = `${mekan.konum.enlem},${mekan.konum.boylam}`;
    // Apple Haritalar iOS'ta varsayılan; Android'de `geo:` şeması
    // kullanıcının kurulu harita uygulamasını açıyor.
    const adres =
      Platform.OS === "ios"
        ? `http://maps.apple.com/?daddr=${hedef}`
        : `geo:${hedef}?q=${hedef}(${encodeURIComponent(mekan.ad)})`;
    void Linking.openURL(adres);
  }

  /**
   * Favorileme kime ait olduğu bilinmesi gereken bir eylem; girişsiz
   * kullanıcı kalbe basınca giriş ekranına gidiyor (web'deki davranışın
   * aynısı). Kalp yine de GÖSTERİLİYOR: mekan sayfası herkese açık ve
   * düğmeyi gizlemek, özelliğin var olduğunu da gizlemek olurdu.
   */
  function favorile() {
    if (!girisli) {
      router.push("/giris");
      return;
    }
    void favoriDegistir({
      id: mekan.id,
      slug: mekan.slug,
      ad: mekan.ad,
      logoUrl: mekan.logoUrl,
      markaRengi: mekan.markaRengi,
    });
  }

  function paylas() {
    void Share.share({
      message: iki(`${mekan.ad} — Biyerlere'de keşfet: ${API_TABAN}/mekan/${mekan.slug}`, `${mekan.ad} — discover it on Biyerlere: ${API_TABAN}/mekan/${mekan.slug}`),
    });
  }

  const siparis = Object.entries(mekan.siparisLinkleri).filter(([, url]) => url) as [
    string,
    string,
  ][];

  return (
    <View style={stiller.kap}>
      <ParalaksBaslik
        kaydirma={kaydirma}
        kapakUrl={mekan.kapakUrl}
        markaRengi={mekan.markaRengi}
        ad={mekan.ad}
        ustBosluk={guvenliAlan.top}
        onGeri={geri}
        onPaylas={paylas}
        onFavori={favorile}
        favoriMi={girisli && favoriIdler.has(mekan.id)}
      />

      <Animated.ScrollView
        onScroll={kaydirmaOlayi}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: guvenliAlan.bottom + bosluk.xxxl }}
      >
        {/* Kapağın yüksekliği kadar saydam boşluk: içerik fotoğrafın
            üstünden başlayıp onu yukarı doğru örtüyor. */}
        <View style={{ height: KAPAK_YUKSEKLIGI - 72 }} pointerEvents="none" />

        <View style={stiller.govde}>
          <Animated.View entering={FadeInDown.duration(380).springify()} style={{ gap: bosluk.s }}>
            <View style={stiller.turSatiri}>
              <Ikon ad={turIkonu(mekan.tur)} boyut={14} renk={turRengi} kalinlik={2.2} />
              <Text style={[stiller.tur, { color: turRengi }]}>{turAdi(mekan.tur)}</Text>
              {mekan.biyerlerePlusOrtagi ? (
                <View style={stiller.plusRozeti}>
                  <Ikon ad="tac" boyut={11} renk={renkler.odul} kalinlik={2.4} />
                  <Text style={stiller.plusMetni}>{iki("Plus ortağı", "Plus partner")}</Text>
                </View>
              ) : null}
            </View>

            <Text style={stiller.baslik}>{mekan.ad}</Text>

            <View style={stiller.bilgiSatiri}>
              {puan ? (
                <Ikon ad="yildiz" boyut={15} renk={renkler.odul} dolu />
              ) : null}
              {puan ? (
                <Text style={stiller.puan}>
                  {puan}
                  <Text style={stiller.soluk}>
                    {"  "}({mekan.degerlendirmeSayisi} {iki("değerlendirme", mekan.degerlendirmeSayisi === 1 ? "review" : "reviews")})
                  </Text>
                </Text>
              ) : (
                <Text style={stiller.soluk}>{iki("Henüz puanlanmamış", "Not rated yet")}</Text>
              )}
              {fiyat ? <Text style={stiller.soluk}>·  {fiyat}</Text> : null}
            </View>

            {/* Mekan sayfası "gideyim mi" kararının verildiği yer: açıklık
                bilgisi yol tarifi düğmesinin hemen üstünde duruyor. */}
            <View style={{ flexDirection: "row" }}>
              <AcikRozeti durum={mekan.acik} sonrakiAcilis={mekan.sonrakiAcilis} />
            </View>

            {mekan.adres ? (
              <View style={stiller.adresSatiri}>
                <Ikon ad="konum" boyut={14} renk={renkler.metin.soluk} />
                <Text style={[yazi.kucuk, { flex: 1 }]}>{mekan.adres}</Text>
              </View>
            ) : null}
          </Animated.View>

          {/* Aksiyon satırı — sayfanın ilk ekranında görünen tek eylem
              kümesi; aşağıda tekrar etmiyor. */}
          <View style={stiller.aksiyonSatiri}>
            {konumVar ? (
              <AksiyonDugmesi
                etiket={iki("Yol tarifi", "Directions")}
                ikon="yolTarifi"
                birincil
                onPress={yolTarifi}
              />
            ) : null}
            {mekan.telefon ? (
              <AksiyonDugmesi
                etiket={iki("Ara", "Call")}
                ikon="telefon"
                onPress={() => void Linking.openURL(`tel:${mekan.telefon}`)}
              />
            ) : null}
            {mekan.instagram ? (
              <AksiyonDugmesi
                etiket="Instagram"
                ikon="kamera"
                onPress={() => void Linking.openURL(mekan.instagram!)}
              />
            ) : null}
            {/* Masa ayırtma yalnızca mekan gerçekten rezervasyon
                alıyorsa çıkıyor: her mekanda görünen ama yarısında
                "burası rezervasyon almıyor" diyen bir düğme, düğmeye
                olan güveni bitirir. */}
            {mekan.rezervasyonAcik ? (
              <AksiyonDugmesi
                etiket={iki("Masa ayırt", "Book a table")}
                ikon="yemek"
                onPress={() =>
                  router.push({
                    pathname: "/rezervasyon",
                    params: { slug: mekan.slug, mekanAd: mekan.ad },
                  })
                }
              />
            ) : null}
            {BULUSMA_AKTIF ? (
              <>
                {/* Buluşma açma akışı HER ZAMAN bir mekan sayfasından
                    başlıyor: "nerede buluşalım" kararı zaten burada veriliyor,
                    formun içinde 52 mekanlık bir seçiciyle tekrar sorulmuyor. */}
                <AksiyonDugmesi
                  etiket={iki("Buluşma aç", "Start a meetup")}
                  ikon="kisiler"
                  onPress={() =>
                    router.push({
                      pathname: "/etkinlik-ac",
                      params: { mekanId: mekan.id, mekanAd: mekan.ad },
                    })
                  }
                />
              </>
            ) : null}
          </View>

          {etkinlik ? (
            <Animated.View entering={FadeInDown.delay(80).duration(380).springify()}>
              <View style={stiller.etkinlikKarti}>
                <View style={stiller.etkinlikEtiketSatiri}>
                  <Ikon
                    ad={etkinlik.tur === "indirim" ? "indirim" : "alev"}
                    boyut={13}
                    renk={renkler.odul}
                    kalinlik={2.4}
                  />
                  <Text style={stiller.etkinlikEtiketi}>
                    {etkinlik.tur === "indirim"
                      ? [iki("İNDİRİM", "DEAL"), indirimKalan].filter(Boolean).join(" · ")
                      : iki("BU HAFTA", "THIS WEEK")}
                  </Text>
                </View>
                <Text style={stiller.etkinlikBasligi}>{etkinlik.baslik}</Text>
                {etkinlik.aciklama ? (
                  <Text style={yazi.govde}>{etkinlik.aciklama}</Text>
                ) : null}
              </View>
            </Animated.View>
          ) : null}

          {mekan.sadakat ? (
            // Yalnızca işletme sadakati AÇTIYSA bir vaat var; kapalıyken
            // bu kart hiç çizilmiyor (bkz. sunucuda sadakat-ayar.ts).
            <View style={stiller.sadakatKarti}>
              <View style={stiller.sadakatSimgesi}>
                <Ikon ad="hediye" boyut={22} renk={renkler.odul} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text style={yazi.kartBasligi}>{t("mekan.sadakatBaslik")}</Text>
                <Text style={yazi.govde}>
                  {t("mekan.sadakatMetin", { esik: mekan.sadakat.esik, odul: mekan.sadakat.odul })}
                </Text>
              </View>
            </View>
          ) : null}

          <Galeri fotograflar={mekan.fotograflar ?? []} mekanAdi={mekan.ad} />

          <CalismaSaatleri saatler={mekan.haftalikSaatler} />

          {ozellikler.length > 0 ? (
            <View style={{ gap: bosluk.s }}>
              <Text style={yazi.bolumBasligi}>{t("mekan.buMekanda")}</Text>
              <View style={stiller.ozellikIzgarasi}>
                {ozellikler.map((o) => (
                  <Cip key={o} metin={ozellikAdlari[o]} simge={ozellikSimgeleri[o]} />
                ))}
              </View>
            </View>
          ) : null}

          <MenuBolumu menu={mekan.menu} />

          {siparis.length > 0 ? (
            <View style={{ gap: bosluk.s }}>
              <Text style={yazi.bolumBasligi}>{t("mekan.eveSiparis")}</Text>
              <View style={stiller.ozellikIzgarasi}>
                {siparis.map(([ad, url]) => (
                  <Cip
                    key={ad}
                    metin={ad.charAt(0).toLocaleUpperCase("tr") + ad.slice(1)}
                    onPress={() => void Linking.openURL(url)}
                  />
                ))}
              </View>
            </View>
          ) : null}

          <YorumBolumu
            yorumlar={mekan.dogrulanmisYorumlar}
            toplamDegerlendirme={mekan.degerlendirmeSayisi}
          />

          {/* Uygulamanın çekirdek eylemi sayfanın sonunda hatırlatılıyor:
              ziyaret ancak masada karekod okutunca doğrulanıyor. */}
          <View style={stiller.ipucu}>
            <Text style={stiller.ipucuBasligi}>{t("mekan.puanKazan")}</Text>
            <Text style={yazi.govde}>{t("mekan.puanKazanAciklama")}</Text>
          </View>
        </View>
      </Animated.ScrollView>
    </View>
  );
}

function AksiyonDugmesi({
  etiket,
  ikon,
  birincil = false,
  onPress,
}: {
  etiket: string;
  ikon: IkonAdi;
  birincil?: boolean;
  onPress: () => void;
}) {
  return (
    <Basilabilir
      onPress={onPress}
      olcek={0.94}
      titresim="orta"
      style={[stiller.aksiyon, birincil ? stiller.aksiyonBirincil : stiller.aksiyonIkincil]}
      accessibilityRole="button"
      accessibilityLabel={etiket}
    >
      <Ikon ad={ikon} boyut={17} renk={birincil ? renkler.metin.dugme : renkler.metin.ana} />
      <Text style={[stiller.aksiyonMetni, birincil && { color: renkler.metin.dugme }]}>{etiket}</Text>
    </Basilabilir>
  );
}

const stiller = StyleSheet.create({
  sadakatKarti: {
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.m,
    padding: bosluk.l,
    borderRadius: yaricap.l,
    backgroundColor: renkler.katman,
  },
  sadakatSimgesi: {
    width: 44,
    height: 44,
    borderRadius: yaricap.m,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: renkler.odulSoluk,
  },
  adresSatiri: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  etkinlikEtiketSatiri: { flexDirection: "row", alignItems: "center", gap: 5 },
  kap: { flex: 1, backgroundColor: renkler.zemin },
  merkez: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: bosluk.l,
    padding: bosluk.xl,
    backgroundColor: renkler.zemin,
  },
  anaButon: {
    backgroundColor: renkler.vurgu,
    borderRadius: yaricap.m,
    paddingHorizontal: bosluk.xxl,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  govde: {
    paddingHorizontal: bosluk.xl,
    paddingTop: bosluk.l,
    gap: bosluk.xxl,
    // Sayfa gövdesi fotoğrafın üstüne biniyor; üst köşeler yuvarlak
    // olunca "fotoğrafın üstüne çekilmiş bir kağıt" hissi doğuyor.
    borderTopLeftRadius: yaricap.xxl,
    borderTopRightRadius: yaricap.xxl,
    backgroundColor: renkler.zemin,
  },
  turSatiri: { flexDirection: "row", alignItems: "center", gap: bosluk.xs },
  tur: { fontSize: 12, fontFamily: fontlar.kalin, letterSpacing: 1.2, textTransform: "uppercase" },
  plusRozeti: {
    marginLeft: bosluk.xs,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: bosluk.s,
    paddingVertical: 3,
    borderRadius: yaricap.tam,
    backgroundColor: renkler.odulSoluk,
  },
  plusMetni: { fontSize: 11, fontFamily: fontlar.kalin, color: renkler.odul },
  baslik: { ...yazi.ekranBasligi, fontSize: 32, lineHeight: 36 },
  bilgiSatiri: { flexDirection: "row", alignItems: "center", gap: bosluk.s, flexWrap: "wrap" },
  puan: { fontSize: 14, fontFamily: fontlar.kalin, color: renkler.metin.ana },
  soluk: { fontSize: 13, fontFamily: fontlar.normal, color: renkler.metin.soluk },
  aksiyonSatiri: { flexDirection: "row", gap: bosluk.s, flexWrap: "wrap" },
  aksiyon: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.s,
    paddingHorizontal: bosluk.l,
    borderRadius: yaricap.tam,
  },
  aksiyonBirincil: { backgroundColor: renkler.vurgu },
  aksiyonIkincil: {
    backgroundColor: renkler.katman,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: renkler.cizgi,
  },
  aksiyonMetni: { fontSize: 15, fontFamily: fontlar.kalin, color: renkler.metin.ana },
  etkinlikKarti: {
    gap: 6,
    padding: bosluk.l,
    borderRadius: yaricap.l,
    backgroundColor: renkler.odulSoluk,
  },
  etkinlikEtiketi: { ...yazi.etiket, color: renkler.odul },
  etkinlikBasligi: { ...yazi.bolumBasligi, fontSize: 17 },
  ozellikIzgarasi: { flexDirection: "row", flexWrap: "wrap", gap: bosluk.s },
  ipucu: {
    gap: 6,
    padding: bosluk.l,
    borderRadius: yaricap.l,
    backgroundColor: renkler.vurguSoluk,
  },
  ipucuBasligi: { ...yazi.kartBasligi, color: renkler.vurgu },
});
