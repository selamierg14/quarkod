import { useState } from "react";
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { renkler, yazi, bosluk, fontlar } from "../src/tasarim";
import { useOturum } from "../src/store/oturum";
import { Basilabilir } from "../src/bilesenler/Basilabilir";
import { AnaDugme, FormAlani, HataMetni } from "../src/bilesenler/Form";
import { YasalNot } from "../src/bilesenler/YasalNot";
import { SosyalGirisDugmeleri } from "../src/bilesenler/SosyalGirisDugmeleri";
import { t, iki } from "../src/dil";

/**
 * Kayıt ekranı.
 *
 * UYGULAMADA HİÇ YOKTU: store'da `kayitOl` fonksiyonu yazılmıştı ama hiçbir
 * ekrandan çağrılmıyordu, `/kayit` açılınca Expo'nun "Unmatched Route"
 * sayfası geliyordu. Yani uygulamayı indiren yeni bir kişi hesap
 * açamıyordu — mağazaya çıkmış bir uygulama için en temel eksik.
 *
 * `?ref=KOD` ile açılırsa davet kodu önceden dolu: arkadaşının paylaştığı
 * bağlantıya dokunan kişi kodu elle yazmak zorunda kalmıyor.
 *
 * Kurallar İSTEMCİDE ÖN KONTROL, sunucuda kesin: şifre uzunluğu ve
 * kullanıcı adı biçimi burada gönderilmeden söyleniyor (gereksiz ağ turu
 * ve bekleme yok), ama asıl doğrulama /api/app/kayit'te.
 */

const KULLANICI_ADI_DESENI = /^[a-z0-9._-]{3,32}$/;

export default function KayitEkrani() {
  const router = useRouter();
  const guvenliAlan = useSafeAreaInsets();
  const kayitOl = useOturum((s) => s.kayitOl);
  const { ref } = useLocalSearchParams<{ ref?: string }>();

  const [ad, setAd] = useState("");
  const [username, setUsername] = useState("");
  const [sifre, setSifre] = useState("");
  const [sifreTekrar, setSifreTekrar] = useState("");
  const [davetKodu, setDavetKodu] = useState(ref?.toUpperCase() ?? "");
  const [hata, setHata] = useState<string | null>(null);
  const [gonderiliyor, setGonderiliyor] = useState(false);

  const uyusmazlik = sifreTekrar.length > 0 && sifre !== sifreTekrar;
  const adBicimiHatali = username.length > 0 && !KULLANICI_ADI_DESENI.test(username);

  async function gonder() {
    setHata(null);
    if (!ad.trim()) return setHata(iki("Adını yaz.", "Enter your name."));
    if (!KULLANICI_ADI_DESENI.test(username)) {
      return setHata(iki("Kullanıcı adı 3-32 karakter; harf, rakam, nokta, tire ve alt çizgi.", "Username: 3–32 characters; letters, digits, dots, hyphens and underscores."));
    }
    if (sifre.length < 8) return setHata(iki("Şifre en az 8 karakter olmalı.", "Password must be at least 8 characters."));
    if (/^\d+$/.test(sifre)) return setHata(iki("Şifre sadece rakamlardan oluşmasın.", "Password can't be digits only."));
    if (sifre !== sifreTekrar) return setHata(iki("Şifreler birbiriyle uyuşmuyor.", "Passwords don't match."));

    setGonderiliyor(true);
    const sonuc = await kayitOl(ad.trim(), username, sifre, davetKodu.trim() || undefined);
    setGonderiliyor(false);
    if (!sonuc.ok) {
      setHata(sonuc.hata ?? iki("Kayıt oluşturulamadı.", "Couldn't create your account."));
      return;
    }
    router.replace("/kesfet");
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: renkler.zemin }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          padding: bosluk.xl,
          paddingTop: guvenliAlan.top + bosluk.xxl,
          paddingBottom: guvenliAlan.bottom + bosluk.xxl,
          gap: bosluk.xl,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View entering={FadeInDown.duration(420).springify()} style={{ gap: bosluk.xs }}>
          <Text style={yazi.ekranBasligi}>{iki("Biyerlere'ye katıl", "Join Biyerlere")}</Text>
          <Text style={yazi.govde}>{iki("Ücretsiz kaydol, puan biriktir, rozet kazan.", "Sign up free, collect points, earn badges.")}</Text>
        </Animated.View>

        <SosyalGirisDugmeleri ustte onBasarili={() => router.replace("/kesfet")} />

        <View style={{ gap: bosluk.m }}>
          <FormAlani
            etiket={iki("Adın", "Your name")}
            value={ad}
            onChangeText={setAd}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            maxLength={80}
          />
          <FormAlani
            etiket={iki("Kullanıcı adı", "Username")}
            value={username}
            // Sunucu küçük harfe çeviriyor; kullanıcı yazarken görsün.
            onChangeText={(d) => setUsername(d.toLowerCase().trim())}
            autoComplete="username-new"
            textContentType="username"
            maxLength={32}
            hataVar={adBicimiHatali}
            ipucu={
              adBicimiHatali
                ? iki("Harf, rakam, nokta, tire ve alt çizgi; en az 3 karakter.", "Letters, digits, dots, hyphens and underscores; at least 3 characters.")
                : undefined
            }
          />
          <FormAlani
            etiket={iki("Şifre", "Password")}
            value={sifre}
            onChangeText={setSifre}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            maxLength={128}
            ipucu={iki("En az 8 karakter.", "At least 8 characters.")}
          />
          <FormAlani
            etiket={iki("Şifre (tekrar)", "Password (again)")}
            value={sifreTekrar}
            onChangeText={setSifreTekrar}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            maxLength={128}
            hataVar={uyusmazlik}
            ipucu={uyusmazlik ? iki("İki şifre birbiriyle uyuşmuyor.", "The two passwords don't match.") : undefined}
          />
          <FormAlani
            etiket={iki("Davet kodu (isteğe bağlı)", "Invite code (optional)")}
            value={davetKodu}
            onChangeText={(d) => setDavetKodu(d.toUpperCase())}
            autoCapitalize="characters"
            maxLength={16}
            placeholder={iki("Bir arkadaşın davet etti mi?", "Did a friend invite you?")}
          />

          <HataMetni mesaj={hata} />

          <YasalNot eylem={t("yasal.kayit")} />

          <AnaDugme
            metin={iki("Ücretsiz kaydol", "Sign up free")}
            bekleyenMetin={iki("Kaydolunuyor…", "Signing up…")}
            bekliyor={gonderiliyor}
            devreDisi={uyusmazlik}
            onPress={gonder}
          />

        </View>

        <View style={stiller.altSatir}>
          <Text style={yazi.govde}>{iki("Zaten hesabın var mı?", "Already have an account?")}</Text>
          <Basilabilir
            onPress={() => router.replace("/giris")}
            style={stiller.metinBaglanti}
            olcek={0.96}
            accessibilityRole="link"
          >
            <Text style={stiller.baglantiMetni}>{iki("Giriş yap", "Sign in")}</Text>
          </Basilabilir>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const stiller = StyleSheet.create({
  metinBaglanti: { minHeight: 36, justifyContent: "center" },
  baglantiMetni: { ...yazi.govde, color: renkler.vurguParlak, fontFamily: fontlar.yariKalin },
  altSatir: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: bosluk.xs,
  },
});
