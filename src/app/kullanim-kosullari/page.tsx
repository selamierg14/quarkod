import type { Metadata } from "next";
import Link from "next/link";
import { markaStili } from "@/lib/isletme/marka";
import { ILETISIM_EPOSTA } from "@/lib/cekirdek/site";
import { Breadcrumb } from "../_landing/Breadcrumb";
import { Footer } from "../_landing/Footer";
import { Header } from "../_landing/Header";

export const metadata: Metadata = {
  title: "Kullanım Koşulları",
  description:
    "Biyerlere uygulamasının kullanım koşulları: hesap, yorumlar, uygunsuz içerik, şikayet ve engelleme.",
  alternates: { canonical: "/kullanim-kosullari" },
};

const MARKA_RENGI = "#4f46e5";

/**
 * Biyerlere kullanım koşulları.
 *
 * NEDEN VAR: App Store kullanıcı içeriği kuralı (1.2), başkalarının
 * yazdığı içeriği gösteren uygulamalarda kullanıcının "uygunsuz içeriğe ve
 * kötüye kullanıma tahammül yok" diyen koşulları kabul etmesini istiyor.
 * Uygulamanın kayıt ve giriş ekranları buraya bağlanıyor.
 *
 * TASLAK: Hukuki metin; yayından önce bir hukukçunun gözden geçirmesi
 * gerekiyor.
 */
const BOLUMLER = [
  {
    baslik: "Hizmet",
    maddeler: [
      "Biyerlere; mekanları keşfetmenizi, masadaki karekodu okutarak ziyaretinizi doğrulamanızı, yorum bırakmanızı, rozet kazanmanızı ve masa rezervasyonu yapmanızı sağlayan ücretsiz bir uygulamadır.",
      "Uygulamayı kullanarak ya da hesap açarak bu koşulları ve Gizlilik Politikası'nı kabul etmiş olursunuz.",
    ],
  },
  {
    baslik: "Hesabınız",
    maddeler: [
      "Kayıt olurken doğru bilgi vermeli ve şifrenizi kimseyle paylaşmamalısınız. Hesabınızdan yapılan işlemlerden siz sorumlusunuz.",
      "Hesabınızı uygulamadaki **Hesap güvenliği → Hesabı sil** adımıyla istediğiniz an kalıcı olarak silebilirsiniz.",
    ],
  },
  {
    baslik: "Uygunsuz içeriğe ve kötüye kullanıma sıfır tolerans",
    maddeler: [
      "Yorumlarda ve uygulamaya girdiğiniz her metinde hakaret, nefret söylemi, taciz, tehdit, müstehcenlik, ayrımcılık, başkasına ait kişisel bilgi, spam, reklam ya da yanıltıcı/sahte içerik **yasaktır**.",
      "Yalnızca gerçekten bulunduğunuz mekan hakkında, kendi deneyiminizi anlatan yorum bırakabilirsiniz. Para ya da çıkar karşılığı yorum yazmak yasaktır.",
      "Bu kurallara aykırı içerik bildirim almadan kaldırılabilir; kuralları ihlal eden kullanıcıların hesabı askıya alınabilir ya da kalıcı olarak kapatılabilir.",
    ],
  },
  {
    baslik: "Şikayet ve engelleme",
    maddeler: [
      "Her yorumun yanındaki **⋯** menüsünden yorumu şikayet edebilir ya da yazan kişiyi engelleyebilirsiniz. Engellediğiniz kişinin yorumlarını artık görmezsiniz.",
      "Şikayetler ekibimiz tarafından **24 saat içinde** incelenir; kurallara aykırı içerik kaldırılır ve gerekirse içeriği yazan kullanıcının hesabı kapatılır.",
      "Birden fazla kişinin şikayet ettiği yorumlar, inceleme tamamlanana kadar herkesten gizlenir.",
    ],
  },
  {
    baslik: "İşletmeler ve rezervasyonlar",
    maddeler: [
      "Mekan bilgileri, menüler, fiyatlar ve kampanyalar ilgili işletmeye aittir; doğruluklarından işletme sorumludur.",
      "Rezervasyon talebiniz işletmeye iletilir; onay, iptal ve masa düzeni işletmenin kararıdır.",
    ],
  },
  {
    baslik: "Biyerlere'de listelenen işletmeler",
    maddeler: [
      "Biyerlere'de listelenmek isteğe bağlıdır. İşletme, Biyerlere İşletme panelinden başvurur; listeleme platform onayıyla açılır.",
      "İşletme; girdiği bilgi, fotoğraf, menü ve kampanyaların doğruluğundan sorumludur ve bunları yayınlama hakkına sahip olduğunu kabul eder.",
      "Müşteri yorumları ve puanları herkese açık gösterilir. İşletme yorumlara açık yanıt verebilir; yorumları silemez, kurallara aykırı olanları şikayet edebilir.",
      "Yanıltıcı ya da uygunsuz içerik veya bu koşulların ihlali hâlinde listeleme durdurulabilir. Listelemeden çıkmak isteyen işletme bizimle iletişime geçebilir.",
    ],
  },
  {
    baslik: "Sorumluluğun sınırı ve değişiklikler",
    maddeler: [
      "Uygulama \"olduğu gibi\" sunulur; kesintisiz ya da hatasız çalışacağı garanti edilmez.",
      "Bu koşulları güncelleyebiliriz; önemli değişiklikleri uygulama içinde duyururuz. Değişiklikten sonra kullanmaya devam etmeniz yeni koşulları kabul ettiğiniz anlamına gelir.",
      "Bu koşullar Türkiye Cumhuriyeti hukukuna tabidir.",
    ],
  },
];

/** **kalın** işaretlerini <strong>'a çevirir; metinler burada tanımlı, güvenli. */
function Vurgulu({ metin }: { metin: string }) {
  const parcalar = metin.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {parcalar.map((parca, i) =>
        i % 2 === 1 ? (
          <strong key={i} className="font-semibold text-ink">
            {parca}
          </strong>
        ) : (
          <span key={i}>{parca}</span>
        ),
      )}
    </>
  );
}

export default function KullanimKosullariPage() {
  return (
    <main data-marka style={markaStili(MARKA_RENGI)} className="min-h-dvh bg-canvas">
      <Header />
      <Breadcrumb adimlar={[{ ad: "Ana sayfa", href: "/" }, { ad: "Kullanım Koşulları" }]} />

      <article className="mx-auto max-w-3xl px-5 py-10">
        <h1 className="text-display font-semibold tracking-tight text-ink">
          Kullanım Koşulları
        </h1>
        <p className="mt-3 text-body text-ink-soft">
          Bu koşullar Biyerlere uygulamasının ve biyerlere sayfalarının
          kullanımını düzenler. Kişisel verilerinizin nasıl işlendiği{" "}
          <Link href="/gizlilik" className="font-medium text-brand underline underline-offset-2">
            Gizlilik Politikası
          </Link>
          {"'nda anlatılır."}
        </p>

        <div className="mt-10 flex flex-col gap-8">
          {BOLUMLER.map((bolum) => (
            <section key={bolum.baslik}>
              <h2 className="text-title font-semibold text-ink">{bolum.baslik}</h2>
              <ul className="mt-3 flex flex-col gap-2.5">
                {bolum.maddeler.map((madde) => (
                  <li key={madde} className="flex gap-2.5 text-body leading-relaxed text-ink-soft">
                    <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                    <span>
                      <Vurgulu metin={madde} />
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <section>
            <h2 className="text-title font-semibold text-ink">İletişim</h2>
            <p className="mt-3 text-body leading-relaxed text-ink-soft">
              Soru, şikayet ve itirazlarınız için{" "}
              {ILETISIM_EPOSTA ? (
                <a
                  href={`mailto:${ILETISIM_EPOSTA}`}
                  className="font-medium text-brand underline underline-offset-2"
                >
                  {ILETISIM_EPOSTA}
                </a>
              ) : (
                "uygulamadaki şikayet menüsünü"
              )}{" "}
              kullanabilirsiniz.
            </p>
          </section>
        </div>
      </article>

      <Footer />
    </main>
  );
}
