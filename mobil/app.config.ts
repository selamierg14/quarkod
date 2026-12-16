import type { ConfigContext, ExpoConfig } from "expo/config";

/**
 * `app.json`'un üstüne binen dinamik yapılandırma.
 *
 * NEDEN VAR: evrensel bağlantılar (universal links / App Links) bir ALAN
 * ADI bilmek zorunda ve o alan adı yapılandırmaya gömülü olamaz —
 * geliştirme, hazırlık ve yayın ortamları farklı adlarda çalışıyor.
 * `app.json` düz JSON olduğu için değişken okuyamıyor; bu dosya okuyor.
 *
 * `app.json` SİLİNMEDİ: statik alanların tamamı orada duruyor ve buradaki
 * fonksiyon onu `config` olarak alıp yalnızca dinamik kısmı ekliyor.
 * Böylece iki dosya birbirinin kopyası olmuyor.
 *
 * Alan adı verilmezse bağlantı yapılandırması HİÇ EKLENMİYOR. Yanlış bir
 * alan adıyla derlemek, iOS'un doğrulama isteğini var olmayan bir sunucuya
 * göndermesi ve bağlantıların sessizce çalışmaması demek; hiç eklememek
 * en azından "kurulmamış" olduğunu açıkça bırakıyor.
 */

/** Sitenin alan adı — "biyerlere.com" gibi, şema ve eğik çizgi olmadan. */
const ALAN_ADI = process.env.EXPO_PUBLIC_SITE_DOMAIN?.trim().replace(/^https?:\/\//, "").replace(/\/$/, "");

/**
 * YAYIN DERLEMESİNDE API ADRESİ HTTPS OLMAK ZORUNDA — derleme burada duruyor.
 *
 * İki sebep: (1) iOS, yayın derlemesinde düz `http` isteklerini App
 * Transport Security ile engelliyor; uygulama mağazadan indirilir ve ilk
 * açılışta hiçbir veri gelmez. (2) Jeton ve şifre ağda şifresiz
 * dolaşmamalı. Adres verilmezse istemci geliştirme varsayılanına
 * (`http://<LAN IP>:3000`) düşüyor — yayında bu, sessizce bozuk bir
 * uygulama demek. Bunu mağaza incelemesinde ya da kullanıcı şikayetinde
 * değil, derleme anında öğrenmek gerekiyor.
 */
function yayinAdresiniDogrula() {
  if (process.env.APP_ORTAMI !== "yayin") return;
  const adres = process.env.EXPO_PUBLIC_API_URL?.trim() ?? "";
  if (!adres.startsWith("https://")) {
    throw new Error(
      `Yayın derlemesi için EXPO_PUBLIC_API_URL "https://" ile başlamalı (şu an: "${adres || "tanımsız"}"). ` +
        "SSL sertifikası kurulduktan sonra EAS ortam değişkenlerine ekleyin.",
    );
  }
}

/**
 * YAYIN DERLEMESİNDE ANAHTARLI HARİTA KAROSU ZORUNLU.
 *
 * Geliştirmede harita OpenStreetMap'in kendi sunucusundan geliyor; OSM'nin
 * kullanım politikası uygulamalardan gelen yoğun kullanımı yasaklıyor ve
 * kimliksiz istekleri engelliyor. Yayında bu, mağazadan indirilen
 * uygulamada boş bir harita demek (bkz. src/ozellikler/harita/haritaHtml.ts).
 */
function haritaKatmaniniDogrula() {
  if (process.env.APP_ORTAMI !== "yayin") return;
  const katman = process.env.EXPO_PUBLIC_HARITA_KATMANI?.trim() ?? "";
  if (!katman.startsWith("https://") || katman.includes("tile.openstreetmap.org")) {
    throw new Error(
      "Yayın derlemesi için EXPO_PUBLIC_HARITA_KATMANI anahtarlı bir karo adresi olmalı " +
        '(ör. "https://api.maptiler.com/maps/dataviz-dark/{z}/{x}/{y}.png?key=..."). ' +
        "OpenStreetMap'in kendi sunucusu uygulamalarda kullanılamaz.",
    );
  }
}

export default ({ config }: ConfigContext): ExpoConfig => {
  yayinAdresiniDogrula();
  haritaKatmaniniDogrula();
  const temel = config as ExpoConfig;
  if (!ALAN_ADI) return temel;

  return {
    ...temel,
    ios: {
      ...temel.ios,
      /**
       * `applinks:` iOS'a "bu alan adının bağlantılarını ben açabilirim"
       * dedirtiyor. Karşılığında Apple, o adresteki
       * /.well-known/apple-app-site-association dosyasını okuyup
       * uygulamanın gerçekten o siteye ait olduğunu doğruluyor —
       * dosya yoksa bağlantılar tarayıcıda açılmaya devam ediyor.
       */
      associatedDomains: [`applinks:${ALAN_ADI}`],
    },
    android: {
      ...temel.android,
      intentFilters: [
        {
          action: "VIEW",
          // `autoVerify`, Android'in /.well-known/assetlinks.json dosyasını
          // okuyup bağlantıyı doğrudan uygulamaya yönlendirmesini sağlıyor.
          // Olmadan kullanıcıya her seferinde "hangi uygulamayla açayım"
          // diye soruluyor.
          autoVerify: true,
          data: [{ scheme: "https", host: ALAN_ADI, pathPrefix: "/mekan" }],
          category: ["BROWSABLE", "DEFAULT"],
        },
      ],
    },
  };
};
