import { iki } from "../src/dil";
import { useState } from "react";
import { View, Text, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { renkler, yazi, bosluk } from "../src/tasarim";
import { api } from "../src/api/istemci";
import { AnaDugme, EkranBasligi, FormAlani, HataMetni } from "../src/bilesenler/Form";

/**
 * "Şifremi unuttum" — web'deki akışın aynısı, aynı uçlar:
 *
 *   kimlik → kullanıcı adı            POST  /api/app/sifre-kurtar
 *   kod    → SMS kodu (yalnız kod)    PUT   → kısa ömürlü bilet
 *   sifre  → yeni şifre, iki kez      PATCH → bilet + şifre
 *   bitti
 *
 * İKİNCİ ADIMA HER DURUMDA GEÇİLİYOR ve numara gösterilmiyor: sunucu
 * "böyle bir kullanıcı yok" ile "kod gönderildi"yi bilerek ayırt etmiyor,
 * arayüz de etmemeli. Aksi halde bu ekran kullanıcı adı sorgulama aracına
 * dönerdi.
 */

type Adim = "kimlik" | "kod" | "sifre" | "bitti";

export default function SifremiUnuttumEkrani() {
  const router = useRouter();
  const guvenliAlan = useSafeAreaInsets();

  const [adim, setAdim] = useState<Adim>("kimlik");
  const [kullaniciAdi, setKullaniciAdi] = useState("");
  const [kod, setKod] = useState("");
  const [bilet, setBilet] = useState("");
  const [yeniSifre, setYeniSifre] = useState("");
  const [yeniSifreTekrar, setYeniSifreTekrar] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);

  const uyusmazlik = yeniSifreTekrar.length > 0 && yeniSifre !== yeniSifreTekrar;

  async function kodIste() {
    setHata(null);
    setBekliyor(true);
    const sonuc = await api.acikPost("/api/app/sifre-kurtar", {
      kullaniciAdi: kullaniciAdi.trim().toLowerCase(),
    });
    setBekliyor(false);
    // Yalnızca hız sınırı ve biçim hatası gösteriliyor; geri kalan her
    // durumda ikinci adıma geçiliyor.
    if (!sonuc.ok) return setHata(sonuc.hata);
    setAdim("kod");
  }

  async function kodDogrula() {
    setHata(null);
    setBekliyor(true);
    const sonuc = await api.acikPut<{ bilet: string }>("/api/app/sifre-kurtar", {
      kullaniciAdi: kullaniciAdi.trim().toLowerCase(),
      kod,
    });
    setBekliyor(false);
    if (!sonuc.ok) return setHata(sonuc.hata);
    setBilet(sonuc.veri.bilet);
    setAdim("sifre");
  }

  async function sifreyiYaz() {
    setHata(null);
    if (yeniSifre !== yeniSifreTekrar) return setHata(iki("Şifreler birbiriyle uyuşmuyor.", "Passwords don't match."));
    setBekliyor(true);
    const sonuc = await api.acikPatch("/api/app/sifre-kurtar", {
      bilet,
      yeniSifre,
      yeniSifreTekrar,
    });
    setBekliyor(false);
    if (!sonuc.ok) return setHata(sonuc.hata);
    setAdim("bitti");
  }

  const geri = () => {
    // Kod adımından geri: kullanıcı adını düzeltmek için ilk adıma.
    if (adim === "kod") {
      setAdim("kimlik");
      setKod("");
      setHata(null);
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/giris");
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: renkler.zemin }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={{ paddingTop: guvenliAlan.top + bosluk.s }}>
        <EkranBasligi baslik={iki("Şifreni sıfırla", "Reset your password")} onGeri={geri} />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: bosluk.xl,
          paddingBottom: guvenliAlan.bottom + bosluk.xxl,
          gap: bosluk.m,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {adim === "kimlik" ? (
          <>
            <Text style={yazi.govde}>
              {iki("Kullanıcı adını yaz; hesabına kayıtlı e-postaya ya da numaraya bir kod gönderelim.", "Enter your username and we'll send a code to the email or number on your account.")}
            </Text>
            <FormAlani
              etiket={iki("Kullanıcı adı", "Username")}
              value={kullaniciAdi}
              onChangeText={setKullaniciAdi}
              autoComplete="username"
              maxLength={64}
              editable={!bekliyor}
            />
            <HataMetni mesaj={hata} />
            <AnaDugme
              metin={iki("Kod gönder", "Send code")}
              bekleyenMetin={iki("Gönderiliyor…", "Sending…")}
              bekliyor={bekliyor}
              devreDisi={!kullaniciAdi.trim()}
              onPress={kodIste}
            />
          </>
        ) : null}

        {adim === "kod" ? (
          <>
            <Text style={yazi.govde}>
              {iki("Kullanıcı adına doğrulanmış bir e-posta ya da numara kayıtlıysa 6 haneli kodu oraya gönderdik. Kod 3 dakika geçerli; e-postada bulamazsan spam klasörüne bak.", "If a verified email or number is linked to this username, we've sent a 6-digit code there. It's valid for 3 minutes; check spam if it's not in your inbox.")}
            </Text>
            <FormAlani
              etiket={iki("Doğrulama kodu", "Verification code")}
              value={kod}
              onChangeText={(d) => setKod(d.replace(/\D/g, "").slice(0, 6))}
              keyboardType="number-pad"
              autoComplete="sms-otp"
              textContentType="oneTimeCode"
              placeholder="000000"
              maxLength={6}
              editable={!bekliyor}
            />
            <HataMetni mesaj={hata} />
            <AnaDugme
              metin={iki("Kodu doğrula", "Verify code")}
              bekleyenMetin={iki("Doğrulanıyor…", "Verifying…")}
              bekliyor={bekliyor}
              devreDisi={kod.length !== 6}
              onPress={kodDogrula}
            />
            <Text style={[yazi.kucuk, { textAlign: "center" }]}>
              {iki(
                "Kod gelmediyse hesabında doğrulanmış bir e-posta ya da numara olmayabilir. Apple ya da Google ile kaydolduysan o düğmeyle giriş yap.",
                "No code? Your account may not have a verified email or number. If you signed up with Apple or Google, sign in with that button.",
              )}
            </Text>
          </>
        ) : null}

        {adim === "sifre" ? (
          <>
            <Text style={yazi.govde}>{iki("Kodun doğrulandı. Yeni şifreni iki kez yaz.", "Code verified. Enter your new password twice.")}</Text>
            <FormAlani
              etiket={iki("Yeni şifre", "New password")}
              value={yeniSifre}
              onChangeText={setYeniSifre}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              maxLength={128}
              ipucu={iki("En az 8 karakter.", "At least 8 characters.")}
              editable={!bekliyor}
            />
            <FormAlani
              etiket={iki("Yeni şifre (tekrar)", "New password (again)")}
              value={yeniSifreTekrar}
              onChangeText={setYeniSifreTekrar}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              maxLength={128}
              hataVar={uyusmazlik}
              ipucu={uyusmazlik ? iki("İki şifre birbiriyle uyuşmuyor.", "The two passwords don't match.") : undefined}
              editable={!bekliyor}
            />
            <HataMetni mesaj={hata} />
            <AnaDugme
              metin={iki("Şifremi kaydet", "Save password")}
              bekleyenMetin={iki("Kaydediliyor…", "Saving…")}
              bekliyor={bekliyor}
              devreDisi={uyusmazlik || !yeniSifre}
              onPress={sifreyiYaz}
            />
          </>
        ) : null}

        {adim === "bitti" ? (
          <>
            <Text style={yazi.bolumBasligi}>{iki("Şifren değişti", "Password changed")}</Text>
            <Text style={yazi.govde}>
              {iki("Yeni şifrenle giriş yapabilirsin. Açık kalmış diğer oturumların güvenlik için kapatıldı.", "You can now sign in with your new password. For security, your other open sessions were signed out.")}
            </Text>
            <AnaDugme metin={iki("Giriş yap", "Sign in")} onPress={() => router.replace("/giris")} />
          </>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
