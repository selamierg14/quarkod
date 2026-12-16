import { Ikon } from "../../src/bilesenler/Ikon";
import { useCallback, useEffect } from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useRouter } from "expo-router";
import { renkler, yazi, bosluk, yaricap, isima, SEKME_YUKSEKLIGI, fontlar } from "../../src/tasarim";
import { TARA_DUGMESI_PAYI } from "../../src/bilesenler/TaraDugmesi";
import { useVeri } from "../../src/api/useVeri";
import type { ProfilYaniti } from "../../src/api/tipler";
import { useOturum } from "../../src/store/oturum";
import { ProfilIskeleti } from "../../src/bilesenler/Iskelet";
import { Basilabilir } from "../../src/bilesenler/Basilabilir";
import { GIZLILIK_ADRESI, KOSULLAR_ADRESI, yasalMetniAc } from "../../src/bilesenler/YasalNot";
import { SeviyeHalkasi, IlerlemeCubugu } from "../../src/bilesenler/SeviyeHalkasi";
import { RozetVitrini } from "../../src/ozellikler/profil/RozetVitrini";
import { IstatistikSeridi } from "../../src/ozellikler/profil/IstatistikSeridi";
import { DavetKarti } from "../../src/ozellikler/profil/DavetKarti";
import { BildirimAnahtari } from "../../src/ozellikler/profil/BildirimAnahtari";
import { FavoriSeridi } from "../../src/ozellikler/profil/FavoriSeridi";
import { ZiyaretGecmisi } from "../../src/ozellikler/profil/ZiyaretGecmisi";
import { useFavoriler } from "../../src/store/favoriler";
import { t, iki } from "../../src/dil";

const SEVIYE_ADLARI: Record<number, string> = {
  1: iki("Meraklı", "Curious"),
  2: iki("Kaşif", "Explorer"),
  3: iki("Deneyimli Kaşif", "Seasoned Explorer"),
  4: iki("Usta Kaşif", "Master Explorer"),
  5: iki("Şehir Efsanesi", "City Legend"),
  6: iki("Biyerlere Lejantı", "Biyerlere Legend"),
};

/** Seviye eşikleri — ilerleme yüzdesi için (bkz. backend lib/rozet.ts). */
const SEVIYE_ESIKLERI = [0, 100, 300, 700, 1500, 3000];

export default function ProfilEkrani() {
  const guvenliAlan = useSafeAreaInsets();
  const router = useRouter();
  const oturum = useOturum();
  const {
    veri,
    yenileniyor,
    yenile: veriYenile,
  } = useVeri<ProfilYaniti>("/api/app/profil", {
    jetonlu: true,
    etkin: oturum.durum === "girisli",
  });

  const favoriler = useFavoriler((s) => s.mekanlar);
  const favorileriYukle = useFavoriler((s) => s.yukle);

  useEffect(() => {
    if (oturum.durum === "girisli") void favorileriYukle();
  }, [oturum.durum, favorileriYukle]);

  // Profil ekranı üç kaynağı birden tazeliyor: ekranın kendi verisi,
  // üstteki oturum (puan rozeti başka ekranlarda da okunuyor) ve favori
  // listesi — başka bir ekrandan favorilenen mekan burada görünsün.
  const yenile = useCallback(async () => {
    await Promise.all([veriYenile(), oturum.yenile(), favorileriYukle()]);
  }, [veriYenile, oturum, favorileriYukle]);

  if (oturum.durum === "cikisli") {
    return (
      <View style={[stiller.merkez, { paddingTop: guvenliAlan.top }]}>
        <Text style={yazi.bolumBasligi}>{iki("Profilini görmek için giriş yap", "Sign in to see your profile")}</Text>
        <Basilabilir
          style={[stiller.girisButonu, isima(renkler.vurgu)]}
          onPress={() => router.push("/giris")}
          titresim="orta"
        >
          <Text style={yazi.buton}>{iki("Giriş yap", "Sign in")}</Text>
        </Basilabilir>
      </View>
    );
  }

  const yukleniyor = oturum.durum === "yukleniyor" || !veri;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: renkler.zemin }}
      contentContainerStyle={{
        paddingTop: guvenliAlan.top + bosluk.l,
        paddingHorizontal: bosluk.xl,
        paddingBottom: SEKME_YUKSEKLIGI + guvenliAlan.bottom + TARA_DUGMESI_PAYI,
        gap: bosluk.xl,
      }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={yenileniyor}
          onRefresh={yenile}
          tintColor={renkler.vurguParlak}
        />
      }
    >
      {yukleniyor ? (
        <ProfilIskeleti />
      ) : (
        <>
          <ProfilBasligi veri={veri} onCikis={() => void oturum.cikisYap()} />

          <IstatistikSeridi
            puan={veri.kullanici.puan}
            ziyaret={veri.kullanici.dogrulanmisZiyaret}
            kupon={veri.kullanici.cuzdandakiKupon}
          />

          <BildirimAnahtari />

          {/* Kategori bazlı tercihler ayrı bir ekranda: üstteki kart
              CİHAZ iznini (bildirim alabiliyor muyuz) sorar, burası
              "hangilerini istiyorum" sorusunu. İkisini tek karta
              sıkıştırmak, izni kapatmakla kategoriyi kapatmayı
              karıştırmak olurdu. */}
          <Basilabilir
            onPress={() => router.push("/bildirim-tercihleri")}
            style={stiller.ayarSatiri}
            olcek={0.985}
            accessibilityRole="button"
            accessibilityLabel={iki("Bildirim tercihleri", "Notification preferences")}
          >
            <View style={stiller.ayarSimgesi}>
              <Ikon ad="bildirim" boyut={19} renk={renkler.vurgu} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={yazi.kartBasligi}>{iki("Bildirim tercihleri", "Notification preferences")}</Text>
              <Text style={yazi.kucuk} numberOfLines={1}>
                {iki("Fırsatlar, favori mekanlar, rozetler", "Deals, favourite places, badges")}
              </Text>
            </View>
            <Ikon ad="ileri" boyut={18} renk={renkler.metin.soluk} />
          </Basilabilir>

          {/* Rezervasyonlar profilde: talep mekanın onayını beklediği
              için kullanıcı "onaylandı mı" diye geri dönüyor ve bunun
              sabit bir adresi olmalı. */}
          <Basilabilir
            onPress={() => router.push("/rezervasyonlarim")}
            style={stiller.ayarSatiri}
            olcek={0.985}
            accessibilityRole="button"
            accessibilityLabel={iki("Rezervasyonlarım", "My bookings")}
          >
            <View style={stiller.ayarSimgesi}>
              <Ikon ad="yemek" boyut={19} renk={renkler.vurgu} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={yazi.kartBasligi}>{iki("Rezervasyonlarım", "My bookings")}</Text>
              <Text style={yazi.kucuk} numberOfLines={1}>
                {iki("Yaklaşan ve geçmiş masa rezervasyonların", "Your upcoming and past table bookings")}
              </Text>
            </View>
            <Ikon ad="ileri" boyut={18} renk={renkler.metin.soluk} />
          </Basilabilir>

          {/* Hesap güvenliği: şifre, kurtarma numarası, hesap silme. Sık
              gidilen bir yer değil ama ARANDIĞINDA bulunabilmeli. */}
          <Basilabilir
            onPress={() => router.push("/guvenlik")}
            style={stiller.ayarSatiri}
            olcek={0.985}
            accessibilityRole="button"
            accessibilityLabel={iki("Hesap güvenliği", "Account security")}
          >
            <View style={stiller.ayarSimgesi}>
              <Ikon ad="kalkan" boyut={19} renk={renkler.vurgu} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={yazi.kartBasligi}>{iki("Hesap güvenliği", "Account security")}</Text>
              <Text style={yazi.kucuk} numberOfLines={1}>
                {iki("Şifre, kurtarma numarası, hesabı silme", "Password, recovery number, delete account")}
              </Text>
            </View>
            <Ikon ad="ileri" boyut={18} renk={renkler.metin.soluk} />
          </Basilabilir>

          {favoriler ? <FavoriSeridi mekanlar={favoriler} /> : null}

          <ZiyaretGecmisi ziyaretler={veri.sonZiyaretler} />

          <DavetKarti
            davetKodu={veri.kullanici.referralCode}
            davetEdilenSayisi={veri.kullanici.davetEttigiKisiSayisi}
          />

          <RozetVitrini rozetler={veri.rozetler} />
        </>
      )}

      {/* Yasal metinler giriş yapmadan da ulaşılabilir olmalı (App Store
          5.1.1 ve KVKK aydınlatma yükümlülüğü). */}
      <View style={stiller.yasalSatir}>
        <Text
          style={stiller.yasalBaglanti}
          onPress={() => yasalMetniAc(GIZLILIK_ADRESI)}
          accessibilityRole="link"
        >
          {t("profil.gizlilik")}
        </Text>
        <Text style={yazi.kucuk}>·</Text>
        <Text
          style={stiller.yasalBaglanti}
          onPress={() => yasalMetniAc(KOSULLAR_ADRESI)}
          accessibilityRole="link"
        >
          {t("profil.kosullar")}
        </Text>
      </View>
    </ScrollView>
  );
}

function ProfilBasligi({ veri, onCikis }: { veri: ProfilYaniti; onCikis: () => void }) {
  const { kullanici } = veri;
  const seviyeAdi = SEVIYE_ADLARI[kullanici.seviye] ?? iki("Kaşif", "Explorer");

  // Bu seviyenin başlangıcı ile sonraki eşik arasında nerede olduğumuz.
  const taban = SEVIYE_ESIKLERI[kullanici.seviye - 1] ?? 0;
  const tavan = SEVIYE_ESIKLERI[kullanici.seviye] ?? kullanici.puan;
  const yuzde = tavan > taban ? (kullanici.puan - taban) / (tavan - taban) : 1;

  return (
    <Animated.View entering={FadeInDown.duration(420).springify()} style={{ gap: bosluk.l }}>
      <View style={stiller.baslikSatiri}>
        <SeviyeHalkasi yuzde={yuzde} boyut={78}>
          <LinearGradient
            colors={[renkler.vurgu, renkler.vurguParlak]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={stiller.avatar}
          >
            <Text style={stiller.avatarHarfi}>
              {kullanici.name.trim().charAt(0).toLocaleUpperCase("tr")}
            </Text>
          </LinearGradient>
        </SeviyeHalkasi>

        <View style={{ flex: 1, gap: 4 }}>
          <View style={stiller.adSatiri}>
            <Text style={[yazi.ekranBasligi, { fontSize: 22, flexShrink: 1 }]} numberOfLines={1}>
              {kullanici.name}
            </Text>
            {kullanici.plusUyeMi ? <PlusRozeti /> : null}
          </View>
          <View style={stiller.seviyeSatiri}>
            <Ikon ad="kupa" boyut={14} renk={renkler.odul} />
            <Text style={stiller.seviyeMetni}>
              Seviye {kullanici.seviye} · {seviyeAdi}
            </Text>
          </View>
        </View>

        <Basilabilir
          style={stiller.cikisButonu}
          onPress={onCikis}
          accessibilityRole="button"
          accessibilityLabel={iki("Çıkış yap", "Sign out")}
        >
          <Ikon ad="cikis" boyut={20} renk={renkler.metin.soluk} kalinlik={1.9} />
        </Basilabilir>
      </View>

      {kullanici.sonrakiSeviyeyeKalan !== null ? (
        <View style={{ gap: bosluk.s }}>
          <IlerlemeCubugu yuzde={yuzde} />
          <Text style={stiller.ilerlemeMetni}>
            {iki("Sonraki seviyeye ", "")}
            <Text style={{ color: renkler.metin.ana }}>{kullanici.sonrakiSeviyeyeKalan}</Text>
            {iki(" puan kaldı", " points to the next level")}
          </Text>
        </View>
      ) : null}
    </Animated.View>
  );
}

/**
 * Plus rozeti.
 *
 * Ad ile rozet aynı satırda ama kırpma YALNIZCA ada uygulanıyor
 * (`flexShrink` adda, rozette `shrink: 0`): uzun bir isim rozetin
 * üstüne binip "Plus" yazısını yarım bırakıyordu.
 */
function PlusRozeti() {
  return (
    <View style={stiller.plusRozeti}>
      <Ikon ad="tac" boyut={11} renk={renkler.odul} kalinlik={2.4} />
      <Text style={stiller.plusMetni}>Plus</Text>
    </View>
  );
}

const stiller = StyleSheet.create({
  ayarSimgesi: {
    width: 40,
    height: 40,
    borderRadius: yaricap.m,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: renkler.vurguSoluk,
  },
  seviyeSatiri: { flexDirection: "row", alignItems: "center", gap: 5 },
  yasalSatir: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: bosluk.s,
    paddingVertical: bosluk.l,
  },
  yasalBaglanti: { ...yazi.kucuk, color: renkler.metin.govde, textDecorationLine: "underline" },
  merkez: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: bosluk.l,
    padding: bosluk.xl,
    backgroundColor: renkler.zemin,
  },
  girisButonu: {
    backgroundColor: renkler.vurgu,
    borderRadius: yaricap.m,
    paddingHorizontal: bosluk.xxl,
    minHeight: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  baslikSatiri: { flexDirection: "row", alignItems: "center", gap: bosluk.l },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: yaricap.tam,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarHarfi: {
    ...yazi.sayi,
    fontSize: 26,
    color: renkler.metin.dugme,
  },
  adSatiri: { flexDirection: "row", alignItems: "center", gap: bosluk.s, minWidth: 0 },
  plusRozeti: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: renkler.odulSoluk,
    paddingHorizontal: bosluk.s,
    paddingVertical: 3,
    borderRadius: yaricap.tam,
  },
  plusMetni: {
    ...yazi.kucuk,
    fontSize: 11,
    color: renkler.odul,
    fontFamily: fontlar.yariKalin,
  },
  seviyeMetni: { ...yazi.govde, fontSize: 13, color: renkler.vurguParlak },
  cikisButonu: {
    width: 44,
    height: 44,
    minHeight: 44,
    borderRadius: yaricap.tam,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: renkler.katman,
  },
  ilerlemeMetni: { ...yazi.kucuk, textAlign: "center" },
  ayarSatiri: {
    flexDirection: "row",
    alignItems: "center",
    gap: bosluk.m,
    padding: bosluk.m,
    borderRadius: yaricap.l,
    backgroundColor: renkler.katman,
  },
});
