import type { ComponentType } from "react";
import * as Sentry from "@sentry/react-native";

/**
 * Çökme ve hata takibi (Sentry).
 *
 * Yayındaki bir telefonda uygulama çökerse bunu öğrenmenin başka yolu yok:
 * kullanıcı sessizce siler. DSN boşken hiçbir şey başlatılmıyor ve hiçbir
 * veri gönderilmiyor; anahtar `EXPO_PUBLIC_SENTRY_DSN` olarak derleme
 * ortamına girildiğinde açılıyor. DSN gizli bir anahtar değil (yalnızca
 * gönderim adresi), uygulamanın içinde durması normal.
 *
 * GİZLİLİK: `sendDefaultPii` kapalı — IP adresi, çerez ve kullanıcı
 * bilgisi gönderilmiyor. Oturum tekrarı (session replay) yok: ekran
 * görüntüsü konum ve ad içerebilir. App Store gizlilik etiketinde
 * "Tanılama → Çökme verileri / Performans verileri, kimliğe bağlı değil"
 * olarak beyan edilmeli.
 */
const DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;

export const hataIzlemeAcik = Boolean(DSN);

if (DSN) {
  Sentry.init({
    dsn: DSN,
    sendDefaultPii: false,
    // Geliştirmedeki hatalar paneli doldurmasın.
    enabled: !__DEV__,
    // Performans izleme az örnekleniyor: ücretsiz kotayı çökmelere bırakmak için.
    tracesSampleRate: 0.1,
    beforeBreadcrumb(kirinti) {
      // Ağ istek adresleri sorgu dizesinde arama kelimesi taşıyabiliyor.
      if (kirinti.category === "fetch" || kirinti.category === "xhr") {
        const url = typeof kirinti.data?.url === "string" ? kirinti.data.url : "";
        if (url) kirinti.data = { ...kirinti.data, url: url.split("?")[0] };
      }
      return kirinti;
    },
  });
}

/** Kök bileşeni sarar; DSN yokken bileşeni olduğu gibi döndürür. */
export function hataIzlemeyleSar(Bilesen: ComponentType<Record<string, unknown>>) {
  return DSN ? Sentry.wrap(Bilesen) : Bilesen;
}
