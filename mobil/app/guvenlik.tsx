import { iki } from "../src/dil";
import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useSunucuOzellikleri } from "../src/ozellikler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { renkler, yazi, bosluk, fontlar } from "../src/tasarim";
import { api } from "../src/api/istemci";
import { useOturum } from "../src/store/oturum";
import { Basilabilir } from "../src/bilesenler/Basilabilir";
import {
  AnaDugme,
  EkranBasligi,
  FormAlani,
  HataMetni,
} from "../src/bilesenler/Form";
import { kanitHazirla, sifreIleMi } from "../src/kimlik/kanit";
import { onayIste } from "../src/bilesenler/onay";

/**
 * Hesap güvenliği — web'deki "Şifre ve güvenlik" sayfasının mobil karşılığı.
 *
 * Üç ayrı iş, üç ayrı form:
 *   1. Şifre değiştirme — mevcut şifre + yeni şifre (iki kez), SMS yok.
 *   2. Kurtarma numarası — "şifremi unuttum"un çalışması buna bağlı.
 *   3. Hesabı silme — mağaza kuralı ve KVKK.
 *
 * Mobilde üçü de YOKTU. Numarası olmayan kullanıcı şifre kurtarmayı hiç
 * kullanamıyordu ve hesabını uygulamadan silemiyordu; ikincisi Apple ve
 * Google incelemesinde doğrudan red sebebi.
 */
export default function GuvenlikEkrani() {
  const router = useRouter();
  const { sms: smsAktif } = useSunucuOzellikleri();
  const guvenliAlan = useSafeAreaInsets();
  const oturumDurumu = useOturum((s) => s.durum);
  const cikisYap = useOturum((s) => s.cikisYap);

  const geri = () =>
    router.canGoBack() ? router.back() : router.replace("/profil");

  if (oturumDurumu === "cikisli") {
    return (
      <View style={[stiller.kap, { paddingTop: guvenliAlan.top + bosluk.s }]}>
        <EkranBasligi
          baslik={iki("Hesap güvenliği", "Account security")}
          onGeri={geri}
        />
        <View style={{ padding: bosluk.xl, gap: bosluk.m }}>
          <Text style={yazi.govde}>
            {iki(
              "Bu sayfa için giriş yapmalısın.",
              "Sign in to view this page.",
            )}
          </Text>
          <AnaDugme
            metin={iki("Giriş yap", "Sign in")}
            onPress={() => router.replace("/giris")}
          />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={stiller.kap}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={{ paddingTop: guvenliAlan.top + bosluk.s }}>
        <EkranBasligi
          baslik={iki("Hesap güvenliği", "Account security")}
          onGeri={geri}
        />
      </View>
      <ScrollView
        contentContainerStyle={{
          padding: bosluk.xl,
          paddingBottom: guvenliAlan.bottom + bosluk.xxxl,
          gap: bosluk.xxl,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <SifreDegistir
          onDegisti={async () => {
            // Şifre değişince bu jeton da geçersiz; sessizce 401'e düşmek
            // yerine temiz bir çıkış.
            await cikisYap();
            Alert.alert(
              iki("Şifren değişti", "Password changed"),
              iki(
                "Güvenlik için yeniden giriş yap.",
                "Please sign in again for security.",
              ),
            );
            router.replace("/giris");
          }}
        />
        <KurtarmaEpostasi />
        {smsAktif ? <KurtarmaNumarasi /> : null}
        <HesabiSil
          onSilindi={async () => {
            await cikisYap();
            router.replace("/kesfet");
          }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Bolum({
  baslik,
  children,
}: {
  baslik: string;
  children: React.ReactNode;
}) {
  return (
    <View style={{ gap: bosluk.m }}>
      <Text style={yazi.bolumBasligi}>{baslik}</Text>
      {children}
    </View>
  );
}

function SifreDegistir({ onDegisti }: { onDegisti: () => void }) {
  /**
   * Sosyal girişle açılan hesapta kullanıcı bir şifre BİLMİYOR: "mevcut
   * şifren" alanı ona dolduramayacağı bir kapı olurdu. Onun yerine
   * sağlayıcıyla doğrulanıyor ve bu ekran "şifre belirle"ye dönüşüyor
   * (bkz. src/kimlik/kanit.ts).
   */
  const kullanici = useOturum((st) => st.kullanici);
  const sifreli = sifreIleMi(kullanici);

  const [mevcut, setMevcut] = useState("");
  const [yeni, setYeni] = useState("");
  const [tekrar, setTekrar] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  const uyusmazlik = tekrar.length > 0 && yeni !== tekrar;

  async function gonder() {
    setHata(null);
    if (yeni !== tekrar)
      return setHata(
        iki("Şifreler birbiriyle uyuşmuyor.", "Passwords don't match."),
      );
    setBekliyor(true);

    const kanit = await kanitHazirla(kullanici, mevcut);
    if (!kanit.ok) {
      setBekliyor(false);
      // İptal bir hata değil: kullanıcı doğrulamadan vazgeçtiyse ekranda
      // kırmızı bir satır bırakmıyoruz.
      return kanit.iptal ? undefined : setHata(kanit.hata);
    }

    const sonuc = await api.post("/api/app/sifre-degistir", {
      ...kanit.govde,
      yeniSifre: yeni,
      yeniSifreTekrar: tekrar,
    });
    setBekliyor(false);
    if (!sonuc.ok) return setHata(sonuc.hata);
    onDegisti();
  }

  return (
    <Bolum
      baslik={
        sifreli
          ? iki("Şifre değiştir", "Change password")
          : iki("Şifre belirle", "Set a password")
      }
    >
      {sifreli ? (
        <FormAlani
          etiket={iki("Mevcut şifren", "Current password")}
          value={mevcut}
          onChangeText={setMevcut}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          maxLength={128}
          editable={!bekliyor}
        />
      ) : (
        <Text style={yazi.kucuk}>
          {iki(
            "Hesabını Apple ile açtığın için şifren yok. Şifre belirlerken kimliğini Apple ile bir kez daha doğrulayacağız.",
            "You signed up with Apple, so you don't have a password. We'll confirm it's you with Apple once more when you set one.",
          )}
        </Text>
      )}
      <FormAlani
        etiket={iki("Yeni şifre", "New password")}
        value={yeni}
        onChangeText={setYeni}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        maxLength={128}
        ipucu={iki("En az 8 karakter.", "At least 8 characters.")}
        editable={!bekliyor}
      />
      <FormAlani
        etiket={iki("Yeni şifre (tekrar)", "New password (again)")}
        value={tekrar}
        onChangeText={setTekrar}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        maxLength={128}
        hataVar={uyusmazlik}
        ipucu={
          uyusmazlik
            ? iki(
                "İki şifre birbiriyle uyuşmuyor.",
                "The two passwords don't match.",
              )
            : undefined
        }
        editable={!bekliyor}
      />
      <HataMetni mesaj={hata} />
      <AnaDugme
        metin={
          sifreli
            ? iki("Şifreyi değiştir", "Change password")
            : iki("Şifreyi belirle", "Set password")
        }
        bekleyenMetin={
          sifreli
            ? iki("Değiştiriliyor…", "Changing…")
            : iki("Belirleniyor…", "Saving…")
        }
        bekliyor={bekliyor}
        devreDisi={uyusmazlik || (sifreli && !mevcut) || !yeni}
        onPress={gonder}
      />
    </Bolum>
  );
}

/**
 * Kurtarma e-postası — adres + kimlik kanıtı → e-postayla kod → doğrulanmış
 * kayıt. SMS'siz yayında "şifremi unuttum"un çalışan tek kanalı.
 *
 * Sunucuda posta sağlayıcısı yoksa (`kullanilabilir: false`) bölüm hiç
 * çizilmiyor: gelmeyecek bir kodu beklemek, bölümün olmamasından kötü.
 */
function KurtarmaEpostasi() {
  const kullanici = useOturum((st) => st.kullanici);
  const sifreli = sifreIleMi(kullanici);

  const [durum, setDurum] = useState<
    { kullanilabilir: boolean; maskeli: string | null } | undefined
  >(undefined);
  const [adim, setAdim] = useState<"adres" | "kod">("adres");
  const [duzenle, setDuzenle] = useState(false);
  const [eposta, setEposta] = useState("");
  const [mevcut, setMevcut] = useState("");
  const [kod, setKod] = useState("");
  const [maskeli, setMaskeli] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);

  useEffect(() => {
    let iptal = false;
    void api
      .get<{ maskeli: string | null; kullanilabilir: boolean }>("/api/app/eposta")
      .then((s) => {
        if (!iptal) setDurum(s.ok ? s.veri : { kullanilabilir: false, maskeli: null });
      });
    return () => {
      iptal = true;
    };
  }, []);

  async function kodIste() {
    setHata(null);
    setBekliyor(true);
    const kanit = await kanitHazirla(kullanici, mevcut);
    if (!kanit.ok) {
      setBekliyor(false);
      return kanit.iptal ? undefined : setHata(kanit.hata);
    }
    const sonuc = await api.post<{ maskeli: string }>("/api/app/eposta", {
      eposta,
      ...kanit.govde,
    });
    setBekliyor(false);
    if (!sonuc.ok) return setHata(sonuc.hata);
    setMaskeli(sonuc.veri.maskeli);
    setAdim("kod");
  }

  async function dogrula() {
    setHata(null);
    setBekliyor(true);
    const sonuc = await api.put<{ maskeli: string }>("/api/app/eposta", { eposta, kod });
    setBekliyor(false);
    if (!sonuc.ok) return setHata(sonuc.hata);
    setDurum({ kullanilabilir: true, maskeli: sonuc.veri.maskeli });
    setAdim("adres");
    setDuzenle(false);
    setEposta("");
    setMevcut("");
    setKod("");
  }

  if (!durum?.kullanilabilir) return null;
  const kayitli = durum.maskeli;
  const formGoster = !kayitli || duzenle;

  return (
    <Bolum baslik={iki("Kurtarma e-postası", "Recovery email")}>
      {!formGoster ? (
        <>
          <Text style={yazi.govde}>
            {iki(
              "Şifreni unutursan sıfırlama kodu ",
              "If you forget your password, we'll send a reset code to ",
            )}
            <Text style={{ color: renkler.metin.ana }}>{kayitli}</Text>
            {iki(" adresine gelir.", ".")}
          </Text>
          <Basilabilir
            onPress={() => setDuzenle(true)}
            style={stiller.metinBaglanti}
            accessibilityRole="button"
          >
            <Text style={stiller.baglantiMetni}>{iki("Adresi değiştir", "Change email")}</Text>
          </Basilabilir>
        </>
      ) : adim === "kod" ? (
        <>
          <Text style={yazi.govde}>
            {iki(
              `${maskeli} adresine 6 haneli kod gönderdik. 3 dakika geçerli; gelen kutunda yoksa spam klasörüne bak.`,
              `We sent a 6-digit code to ${maskeli}. It's valid for 3 minutes; check your spam folder if you can't find it.`,
            )}
          </Text>
          <FormAlani
            etiket={iki("E-posta kodu", "Email code")}
            value={kod}
            onChangeText={(d) => setKod(d.replace(/\D/g, "").slice(0, 6))}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            maxLength={6}
            editable={!bekliyor}
          />
          <HataMetni mesaj={hata} />
          <AnaDugme
            metin={iki("Adresimi doğrula", "Verify my email")}
            bekleyenMetin={iki("Doğrulanıyor…", "Verifying…")}
            bekliyor={bekliyor}
            devreDisi={kod.length !== 6}
            onPress={dogrula}
          />
        </>
      ) : (
        <>
          {!kayitli ? (
            <Text style={yazi.govde}>
              {iki(
                "Şifreni unutursan hesabını geri alabilmen için bir e-posta adresi ekle.",
                "Add an email address so you can recover your account if you forget your password.",
              )}
            </Text>
          ) : null}
          <FormAlani
            etiket={iki("E-posta adresin", "Your email")}
            value={eposta}
            onChangeText={setEposta}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            maxLength={80}
            ipucu={iki(
              "Yalnızca hesap kurtarma için kullanılır; reklam göndermiyoruz.",
              "Used only for account recovery; we don't send marketing.",
            )}
            editable={!bekliyor}
          />
          {sifreli ? (
            <FormAlani
              etiket={iki("Mevcut şifren", "Current password")}
              value={mevcut}
              onChangeText={setMevcut}
              secureTextEntry
              autoComplete="current-password"
              maxLength={128}
              editable={!bekliyor}
            />
          ) : (
            <Text style={yazi.kucuk}>
              {iki(
                "Adresi kaydetmeden önce kimliğini Apple ile doğrulayacağız.",
                "We'll confirm it's you with Apple before saving the email.",
              )}
            </Text>
          )}
          <HataMetni mesaj={hata} />
          <AnaDugme
            metin={iki("Kod gönder", "Send code")}
            bekleyenMetin={iki("Gönderiliyor…", "Sending…")}
            bekliyor={bekliyor}
            devreDisi={!eposta.includes("@") || (sifreli && !mevcut)}
            onPress={kodIste}
          />
        </>
      )}
    </Bolum>
  );
}

/**
 * Kurtarma numarası — numara + mevcut şifre → SMS kodu → doğrulanmış kayıt.
 *
 * Mevcut şifre isteniyor: numarayı değiştirebilmek, şifreyi
 * değiştirebilmekle aynı güçte bir yetki (çalınmış oturum → numarayı değiştir
 * → "şifremi unuttum" → hesap gider).
 */
function KurtarmaNumarasi() {
  const kullanici = useOturum((st) => st.kullanici);
  const sifreli = sifreIleMi(kullanici);

  const [kayitli, setKayitli] = useState<string | null | undefined>(undefined);
  const [adim, setAdim] = useState<"numara" | "kod">("numara");
  const [duzenle, setDuzenle] = useState(false);
  const [telefon, setTelefon] = useState("");
  const [mevcut, setMevcut] = useState("");
  const [kod, setKod] = useState("");
  const [maskeli, setMaskeli] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);

  useEffect(() => {
    let iptal = false;
    void api.get<{ maskeli: string | null }>("/api/app/telefon").then((s) => {
      if (!iptal) setKayitli(s.ok ? s.veri.maskeli : null);
    });
    return () => {
      iptal = true;
    };
  }, []);

  async function kodIste() {
    setHata(null);
    setBekliyor(true);

    const kanit = await kanitHazirla(kullanici, mevcut);
    if (!kanit.ok) {
      setBekliyor(false);
      return kanit.iptal ? undefined : setHata(kanit.hata);
    }

    const sonuc = await api.post<{ maskeli: string }>("/api/app/telefon", {
      telefon,
      ...kanit.govde,
    });
    setBekliyor(false);
    if (!sonuc.ok) return setHata(sonuc.hata);
    setMaskeli(sonuc.veri.maskeli);
    setAdim("kod");
  }

  async function dogrula() {
    setHata(null);
    setBekliyor(true);
    const sonuc = await api.put<{ telefon: string }>("/api/app/telefon", {
      telefon,
      kod,
    });
    setBekliyor(false);
    if (!sonuc.ok) return setHata(sonuc.hata);
    setKayitli(sonuc.veri.telefon);
    setAdim("numara");
    setDuzenle(false);
    setTelefon("");
    setMevcut("");
    setKod("");
  }

  if (kayitli === undefined) return null;

  const formGoster = !kayitli || duzenle;

  return (
    <Bolum baslik={iki("Kurtarma numarası", "Recovery number")}>
      {!formGoster ? (
        <>
          <Text style={yazi.govde}>
            {iki(
              "Şifreni unutursan hesabını ",
              "If you forget your password, you can recover your account with ",
            )}
            <Text style={{ color: renkler.metin.ana }}>{kayitli}</Text>
            {iki(" numarasıyla geri alabilirsin.", ".")}
          </Text>
          <Basilabilir
            onPress={() => setDuzenle(true)}
            style={stiller.metinBaglanti}
            accessibilityRole="button"
          >
            <Text style={stiller.baglantiMetni}>
              {iki("Numarayı değiştir", "Change number")}
            </Text>
          </Basilabilir>
        </>
      ) : adim === "kod" ? (
        <>
          <Text style={yazi.govde}>
            {iki(
              `${maskeli} numarasına 6 haneli kod gönderdik. 3 dakika geçerli.`,
              `We sent a 6-digit code to ${maskeli}. It's valid for 3 minutes.`,
            )}
          </Text>
          <FormAlani
            etiket={iki("SMS kodu", "SMS code")}
            value={kod}
            onChangeText={(d) => setKod(d.replace(/\D/g, "").slice(0, 6))}
            keyboardType="number-pad"
            autoComplete="sms-otp"
            textContentType="oneTimeCode"
            maxLength={6}
            editable={!bekliyor}
          />
          <HataMetni mesaj={hata} />
          <AnaDugme
            metin={iki("Numaramı doğrula", "Verify my number")}
            bekleyenMetin={iki("Doğrulanıyor…", "Verifying…")}
            bekliyor={bekliyor}
            devreDisi={kod.length !== 6}
            onPress={dogrula}
          />
        </>
      ) : (
        <>
          {!kayitli ? (
            <Text style={yazi.govde}>
              {iki(
                "Hesabında kurtarma numarası yok. Şifreni unutursan hesabını geri almanın başka yolu olmayacak.",
                "Your account has no recovery number. If you forget your password, there's no other way to recover it.",
              )}
            </Text>
          ) : null}
          <FormAlani
            etiket={iki("Cep telefonun", "Mobile number")}
            value={telefon}
            onChangeText={setTelefon}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            placeholder="0532 123 45 67"
            maxLength={20}
            ipucu={iki(
              "Yalnızca hesap kurtarma için kullanılır.",
              "Used only for account recovery.",
            )}
            editable={!bekliyor}
          />
          {sifreli ? (
            <FormAlani
              etiket={iki("Mevcut şifren", "Current password")}
              value={mevcut}
              onChangeText={setMevcut}
              secureTextEntry
              autoComplete="current-password"
              maxLength={128}
              editable={!bekliyor}
            />
          ) : (
            <Text style={yazi.kucuk}>
              {iki(
                "Numarayı kaydetmeden önce kimliğini Apple ile doğrulayacağız.",
                "We'll confirm it's you with Apple before saving the number.",
              )}
            </Text>
          )}
          <HataMetni mesaj={hata} />
          <AnaDugme
            metin={iki("Kod gönder", "Send code")}
            bekleyenMetin={iki("Gönderiliyor…", "Sending…")}
            bekliyor={bekliyor}
            devreDisi={!telefon || (sifreli && !mevcut)}
            onPress={kodIste}
          />
        </>
      )}
    </Bolum>
  );
}

function HesabiSil({ onSilindi }: { onSilindi: () => void }) {
  const kullanici = useOturum((st) => st.kullanici);
  const sifreli = sifreIleMi(kullanici);

  const [acik, setAcik] = useState(false);
  const [sifre, setSifre] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);

  async function onayla() {
    // Şifre alanına ek olarak sistem onayı: geri alınamayan tek işlem bu ve
    // mobilde yanlışlıkla dokunmak masaüstüne göre çok daha kolay.
    const onay = await onayIste(
      iki(
        "Hesabın kalıcı olarak silinsin mi?",
        "Permanently delete your account?",
      ),
      iki(
        "Puanların, rozetlerin, ziyaret geçmişin ve favorilerin geri gelmez.",
        "Your points, badges, visit history and favourites can't be restored.",
      ),
      iki("Kalıcı olarak sil", "Delete permanently"),
    );
    if (onay) await sil();
  }

  async function sil() {
    setHata(null);
    setBekliyor(true);

    /**
     * Sosyal hesapta kanıt sağlayıcıdan geliyor. Bu olmadan Apple ile
     * açılan hesap uygulamadan SİLİNEMİYORDU — mağaza kuralı (Apple
     * 5.1.1.v) bunu şart koşuyor.
     */
    const kanit = await kanitHazirla(kullanici, sifre);
    if (!kanit.ok) {
      setBekliyor(false);
      return kanit.iptal ? undefined : setHata(kanit.hata);
    }

    const sonuc = await api.delete("/api/app/hesap", kanit.govde);
    setBekliyor(false);
    if (!sonuc.ok) return setHata(sonuc.hata);
    onSilindi();
  }

  return (
    <Bolum baslik={iki("Hesabı sil", "Delete account")}>
      <Text style={yazi.govde}>
        {iki(
          "Puanların, rozetlerin, ziyaret geçmişin, favorilerin ve açtığın buluşmalar kalıcı olarak silinir. Bu işlem geri alınamaz.",
          "Your points, badges, visit history, favourites and meetups are permanently deleted. This can't be undone.",
        )}
      </Text>
      {!acik ? (
        <Basilabilir
          onPress={() => setAcik(true)}
          style={stiller.tehlikeCerceve}
          accessibilityRole="button"
        >
          <Text style={stiller.tehlikeMetni}>
            {iki("Hesabımı silmek istiyorum", "I want to delete my account")}
          </Text>
        </Basilabilir>
      ) : (
        <>
          {sifreli ? (
            <FormAlani
              etiket={iki(
                "Onaylamak için şifreni yaz",
                "Enter your password to confirm",
              )}
              value={sifre}
              onChangeText={setSifre}
              secureTextEntry
              autoComplete="current-password"
              maxLength={128}
              editable={!bekliyor}
            />
          ) : (
            <Text style={yazi.kucuk}>
              {iki(
                "Silmeden önce kimliğini Apple ile doğrulayacağız.",
                "We'll confirm it's you with Apple before deleting.",
              )}
            </Text>
          )}
          <HataMetni mesaj={hata} />
          <AnaDugme
            metin={iki("Kalıcı olarak sil", "Delete permanently")}
            bekleyenMetin={iki("Siliniyor…", "Deleting…")}
            bekliyor={bekliyor}
            devreDisi={sifreli && !sifre}
            tehlikeli
            onPress={() => void onayla()}
          />
        </>
      )}
    </Bolum>
  );
}

const stiller = StyleSheet.create({
  kap: { flex: 1, backgroundColor: renkler.zemin },
  metinBaglanti: {
    minHeight: 36,
    alignSelf: "flex-start",
    justifyContent: "center",
  },
  baglantiMetni: {
    ...yazi.govde,
    color: renkler.vurguParlak,
    fontFamily: fontlar.yariKalin,
  },
  tehlikeCerceve: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: renkler.uyari,
  },
  tehlikeMetni: {
    ...yazi.govde,
    color: renkler.uyari,
    fontFamily: fontlar.yariKalin,
  },
});
