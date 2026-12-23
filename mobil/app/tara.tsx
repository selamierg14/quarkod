import { iki } from "../src/dil";
import { useCallback, useRef, useState } from "react";
import { Ikon, type IkonAdi } from "../src/bilesenler/Ikon";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn } from "react-native-reanimated";
import { renkler, yazi, bosluk, yaricap, isima } from "../src/tasarim";
import { api } from "../src/api/istemci";
import type { ZiyaretYaniti } from "../src/api/tipler";
import { useOturum } from "../src/store/oturum";
import { Basilabilir } from "../src/bilesenler/Basilabilir";
import { qrCoz } from "../src/ozellikler/tara/qrCoz";
import { ziyaretAkisi } from "../src/ozellikler/tara/ziyaretAkisi";
import { Nisangah, PENCERE } from "../src/ozellikler/tara/Nisangah";
import { OdulSayfasi } from "../src/ozellikler/tara/OdulSayfasi";

type Durum =
  | { ad: "tariyor" }
  | { ad: "gonderiyor" }
  | { ad: "basarili"; sonuc: ZiyaretYaniti }
  | { ad: "hatali"; mesaj: string; yenidenDenenebilir: boolean };

/**
 * Masadaki karekodu okutma ekranı.
 *
 * Doğrulanmış ziyaret uygulamanın çekirdek eylemi — puan, rozet, sadakat
 * damgası ve kupon yalnızca buradan geliyor. Sunucu ucu (/api/app/ziyaret)
 * en baştan bu akış için yazılmıştı ama uygulamada onu tetikleyen hiçbir
 * yer yoktu: kullanıcı karekodu telefonun kamerasıyla okuyup tarayıcıya
 * düşüyor ve puanını hiç alamıyordu.
 *
 * Doğrulama iki ayaklı ve ikisi de burada toplanıyor: fiziksel karekod
 * (uzaktan tahmin edilemez) + GPS mesafesi. Konum izni tam da burada
 * isteniyor — Keşfet'i açmak izin istemek için gerekçe değil, ama "bu
 * ziyareti doğrula" demek tam olarak öyle bir gerekçe.
 */
export default function TaraEkrani() {
  const guvenliAlan = useSafeAreaInsets();
  const router = useRouter();
  const oturum = useOturum();
  const [izin, izinIste] = useCameraPermissions();

  const [durum, setDurum] = useState<Durum>({ ad: "tariyor" });
  const [fener, setFener] = useState(false);
  // Kamera saniyede onlarca kare için geri çağırıyor; ilk okumadan sonra
  // kilitlenmezse aynı karekod için art arda istek gidiyor.
  const kilit = useRef(false);

  const kapat = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/kesfet");
  }, [router]);

  const yenidenDene = useCallback(() => {
    kilit.current = false;
    setDurum({ ad: "tariyor" });
  }, []);

  const okundu = useCallback(
    async ({ data }: { data: string }) => {
      if (kilit.current) return;
      kilit.current = true;

      // Akışın KARARLARI ziyaretAkisi'nde ve test edilmiş durumda; burada
      // kalan iş titreşim ve çizim.
      const hedefTanindi = qrCoz(data) !== null;
      void (hedefTanindi
        ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
        : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
      if (hedefTanindi) setDurum({ ad: "gonderiyor" });

      const durum = await ziyaretAkisi(data, {
        konumAl: async () => {
          try {
            const { granted } =
              await Location.requestForegroundPermissionsAsync();
            if (!granted) return null;
            const nokta = await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            });
            return {
              enlem: nokta.coords.latitude,
              boylam: nokta.coords.longitude,
            };
          } catch {
            return null;
          }
        },
        gonder: (govde) => api.post<ZiyaretYaniti>("/api/app/ziyaret", govde),
      });

      setDurum(durum);
      if (durum.ad === "basarili") {
        // Puan başka ekranlarda da okunuyor (Keşfet'teki çip, Profil).
        void oturum.yenile();
      } else if (hedefTanindi) {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Warning,
        );
      }
    },
    [oturum],
  );

  if (oturum.durum === "cikisli") {
    return (
      <Bilgi
        ustBosluk={guvenliAlan.top}
        simge="kilit"
        baslik={iki("Önce giriş yap", "Sign in first")}
        aciklama={iki(
          "Ziyaretlerin ve puanların hesabına işlensin diye karekod okutmak giriş gerektiriyor.",
          "Scanning requires an account so your visits and points are saved.",
        )}
        butonMetni={iki("Giriş yap", "Sign in")}
        onButon={() => router.replace("/giris")}
        onKapat={kapat}
      />
    );
  }

  if (Platform.OS === "web") {
    // Web önizlemesinde kamera akışı çalışsa bile bu ekranın hedefi
    // telefondaki fiziksel karekod; kullanıcıyı boş bir kameraya
    // bakmakla oyalamak yerine durumu söylüyoruz.
    return (
      <Bilgi
        ustBosluk={guvenliAlan.top}
        simge="telefon"
        baslik={iki("Karekod okutma telefonda", "Scanning works on your phone")}
        aciklama={iki(
          "Bu ekran masadaki fiziksel karekodu okutmak için; uygulamayı telefonunda aç.",
          "This screen scans the QR code on the table; open the app on your phone.",
        )}
        onKapat={kapat}
      />
    );
  }

  if (!izin) {
    return (
      <View style={stiller.merkez}>
        <ActivityIndicator color={renkler.vurguParlak} />
      </View>
    );
  }

  if (!izin.granted) {
    return (
      <Bilgi
        ustBosluk={guvenliAlan.top}
        simge="kamera"
        baslik={iki("Kamera izni gerekiyor", "Camera access needed")}
        aciklama={iki(
          "Masadaki karekodu okutabilmek için kameraya erişmemiz gerekiyor. Fotoğraf çekmiyor, kaydetmiyoruz.",
          "We need the camera to scan the QR code on your table. We don't take or store photos.",
        )}
        butonMetni={
          izin.canAskAgain
            ? iki("İzin ver", "Allow")
            : iki("Ayarları aç", "Open Settings")
        }
        onButon={() => void izinIste()}
        onKapat={kapat}
      />
    );
  }

  if (durum.ad === "basarili") {
    return (
      <OdulSayfasi
        sonuc={durum.sonuc}
        onKapat={kapat}
        onCuzdan={() => router.replace("/cuzdan")}
        onDegerlendir={() =>
          router.replace({
            pathname: "/degerlendir",
            params: { ziyaretId: durum.sonuc.ziyaret.id },
          })
        }
      />
    );
  }

  return (
    <View style={stiller.kap}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={fener}
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        onBarcodeScanned={durum.ad === "tariyor" ? okundu : undefined}
      />

      {/* Karartma: pencere dışında kalan dört dikdörtgen. */}
      <Karartma />
      <Nisangah />

      <View
        style={[stiller.ustCubuk, { paddingTop: guvenliAlan.top + bosluk.s }]}
      >
        <Basilabilir
          style={stiller.yuvarlakDugme}
          onPress={kapat}
          accessibilityLabel={iki("Kapat", "Close")}
        >
          <Ikon ad="kapat" boyut={20} renk={renkler.metin.ana} kalinlik={2.4} />
        </Basilabilir>
        <Basilabilir
          style={[stiller.yuvarlakDugme, fener && stiller.dugmeAktif]}
          onPress={() => setFener((f) => !f)}
          accessibilityLabel={
            fener
              ? iki("Feneri kapat", "Turn off flashlight")
              : iki("Feneri aç", "Turn on flashlight")
          }
        >
          <Ikon
            ad={fener ? "fener" : "fenerKapali"}
            boyut={20}
            renk={renkler.metin.ana}
          />
        </Basilabilir>
      </View>

      <View
        style={[
          stiller.altPanel,
          { paddingBottom: guvenliAlan.bottom + bosluk.xl },
        ]}
      >
        {durum.ad === "gonderiyor" ? (
          <Animated.View
            entering={FadeIn.duration(200)}
            style={stiller.durumKutusu}
          >
            <ActivityIndicator color={renkler.vurguParlak} />
            <Text style={yazi.govde}>
              {iki("Ziyaretin doğrulanıyor…", "Verifying your visit…")}
            </Text>
          </Animated.View>
        ) : durum.ad === "hatali" ? (
          <Animated.View
            entering={FadeIn.duration(220)}
            style={stiller.durumKutusu}
          >
            <Text style={stiller.hataMetni}>{durum.mesaj}</Text>
            {durum.yenidenDenenebilir ? (
              <Basilabilir
                style={stiller.birincilButon}
                onPress={yenidenDene}
                titresim="orta"
              >
                <Text style={yazi.buton}>
                  {iki("Tekrar dene", "Try again")}
                </Text>
              </Basilabilir>
            ) : null}
          </Animated.View>
        ) : (
          <View style={stiller.ipucu}>
            <Text style={stiller.ipucuBasligi}>
              {iki("Masadaki karekodu okut", "Scan the QR code on your table")}
            </Text>
            <Text style={yazi.kucuk}>
              {iki(
                "Ziyaretin doğrulansın, puan ve rozetlerin hesabına işlensin.",
                "Verify your visit to earn points and badges.",
              )}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

/** Pencere dışını karartan dört dikdörtgen (maske yerine — bkz. Nisangah). */
function Karartma() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={stiller.perde} />
      <View style={stiller.ortaSatir}>
        <View style={stiller.perde} />
        <View style={{ width: PENCERE, height: PENCERE }} />
        <View style={stiller.perde} />
      </View>
      <View style={stiller.perde} />
    </View>
  );
}

function Bilgi({
  ustBosluk,
  simge,
  baslik,
  aciklama,
  butonMetni,
  onButon,
  onKapat,
}: {
  ustBosluk: number;
  simge: IkonAdi;
  baslik: string;
  aciklama: string;
  butonMetni?: string;
  onButon?: () => void;
  onKapat: () => void;
}) {
  return (
    <View style={[stiller.merkez, { paddingTop: ustBosluk + bosluk.xxl }]}>
      <View style={stiller.durumSimgesi}>
        <Ikon ad={simge} boyut={30} renk={renkler.vurgu} />
      </View>
      <Text style={[yazi.bolumBasligi, { textAlign: "center" }]}>{baslik}</Text>
      <Text style={[yazi.govde, { textAlign: "center", maxWidth: 300 }]}>
        {aciklama}
      </Text>
      <View style={{ width: "100%", gap: bosluk.s, maxWidth: 340 }}>
        {butonMetni && onButon ? (
          <Basilabilir
            style={[stiller.birincilButon, isima(renkler.vurgu)]}
            onPress={onButon}
            titresim="orta"
          >
            <Text style={yazi.buton}>{butonMetni}</Text>
          </Basilabilir>
        ) : null}
        <Basilabilir style={stiller.ikincilButon} onPress={onKapat}>
          <Text style={yazi.butonIkincil}>{iki("Kapat", "Close")}</Text>
        </Basilabilir>
      </View>
    </View>
  );
}

const stiller = StyleSheet.create({
  kap: { flex: 1, backgroundColor: "#000000" },
  merkez: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: bosluk.l,
    padding: bosluk.xl,
    backgroundColor: renkler.zemin,
  },
  perde: { flex: 1, backgroundColor: "rgba(14,21,18,0.78)" },
  ortaSatir: { flexDirection: "row", height: PENCERE },
  ustCubuk: {
    position: "absolute",
    top: 0,
    left: bosluk.l,
    right: bosluk.l,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  yuvarlakDugme: {
    width: 42,
    height: 42,
    minHeight: 42,
    borderRadius: yaricap.tam,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: renkler.cam,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: renkler.cizgiBelirgin,
  },
  dugmeAktif: { backgroundColor: renkler.vurgu },
  durumSimgesi: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: renkler.vurguSoluk,
  },
  altPanel: {
    position: "absolute",
    left: bosluk.l,
    right: bosluk.l,
    bottom: 0,
  },
  ipucu: { alignItems: "center", gap: 4 },
  ipucuBasligi: { ...yazi.bolumBasligi, fontSize: 17, textAlign: "center" },
  durumKutusu: {
    alignItems: "center",
    gap: bosluk.m,
    padding: bosluk.l,
    borderRadius: yaricap.l,
    backgroundColor: renkler.camKoyu,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: renkler.cizgiBelirgin,
  },
  hataMetni: { ...yazi.govde, color: renkler.metin.ana, textAlign: "center" },
  birincilButon: {
    backgroundColor: renkler.vurgu,
    borderRadius: yaricap.m,
    minHeight: 50,
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "center",
  },
  ikincilButon: {
    backgroundColor: renkler.katman,
    borderRadius: yaricap.m,
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: renkler.cizgiBelirgin,
  },
});
