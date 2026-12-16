"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { BUSINESS_TYPE_LIST, qrCardText } from "@/lib/cekirdek/constants";
import { ImageUpload } from "@/components/ImageUpload";
import { useToast, buttonClass, KorunanForm } from "@/components/ui";
import { updateBusiness, type FormState } from "../actions";
import { alanOzellikleri } from "@/lib/cekirdek/desenler";
import { CalismaSaatleri } from "./CalismaSaatleri";

const INPUT =
  "rounded-control border border-line bg-surface px-3 py-2 text-small text-ink outline-none placeholder:text-ink-faint transition focus:border-accent-500 focus:ring-2 focus:ring-accent-100";

// Önceden etiketler `text-caption text-ink-muted` idi: küçük punto +
// orta-açık gri, ekran görüntüsünde "silik" ve "anlaşılmıyor" diye
// şikayet edildi. Alan adları formun asıl bilgisi — açıklama metninden
// (aşağıdaki YARDIM) daha belirgin durmalı, ondan daha soluk değil.
const ETIKET = "text-small font-medium text-ink-soft";
const YARDIM = "text-caption text-ink-faint";

type Business = {
  id: string;
  name: string;
  type: string;
  address: string | null;
  googleReviewUrl: string | null;
  brandColor: string;
  notifyThreshold: number;
  googleRedirect: boolean;
  qrCardText: string | null;
  iysBrandCode: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  instagramUrl: string | null;
  wifiSsid: string | null;
  calismaSaatleri: string | null;
  wifiPassword: string | null;
  announcement: string | null;
  announcementActive: boolean;
  yemeksepetiUrl: string | null;
  getirUrl: string | null;
  trendyolUrl: string | null;
  migrosUrl: string | null;
};

/**
 * Katlanır ayar bölümü.
 *
 * Form 20'den fazla alan taşıyor ve hepsi aynı anda açık dururken hangi
 * bilginin nerede olduğu kayboluyordu — "çırılçıplak ortada duran bir
 * bilgi yığını". Yalnızca kimlik bilgileri (ad/tür/adres) her zaman açık;
 * gerisi konu başlığına göre gruplanıp katlanıyor. `ozet` başlığın
 * yanında kısa bir ipucu veriyor ki açmadan da "burada ne var" belli olsun.
 */
function Bolum({
  baslik,
  ozet,
  varsayilanAcik = false,
  children,
}: {
  baslik: string;
  ozet?: string;
  varsayilanAcik?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details
      open={varsayilanAcik}
      className="group rounded-control border border-line bg-surface"
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-small font-medium text-ink">
        <span className="flex-1">{baslik}</span>
        {ozet ? (
          <span className="hidden text-caption font-normal text-ink-faint sm:inline">
            {ozet}
          </span>
        ) : null}
        <ChevronDown
          className="h-4 w-4 shrink-0 text-ink-faint transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="flex flex-col gap-3 border-t border-line p-4">{children}</div>
    </details>
  );
}

export function SettingsForm({
  business,
  isOwner,
  iysAcik,
}: {
  business: Business;
  isOwner: boolean;
  /** İYS hizmeti modülü kapalıysa marka kodu alanı hiç gösterilmiyor. */
  iysAcik: boolean;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    updateBusiness,
    {},
  );
  const defaultCardText = qrCardText(business.type);

  /**
   * Form ekrana sığmayacak kadar uzun. Sonuç kısa bildirimle (toast)
   * gösteriliyor ki kaydet çubuğu nerede olursa olsun görünsün.
   */
  const { bildir } = useToast();
  const sonDurum = useRef(state);
  useEffect(() => {
    if (sonDurum.current === state) return;
    sonDurum.current = state;
    if (state.error) bildir(state.error, "hata");
    else if (state.saved) bildir("İşletme ayarları kaydedildi.");
  }, [state, bildir]);

  // Kaydedilmemiş değişiklik uyarısı (QA). Herhangi bir alan değişince
  // "kirli" sayılıyor; başarılı kayıt temizliyor. Sayfadan çıkarken
  // tarayıcının kendi onay penceresi çıkıyor.
  const [kirli, setKirli] = useState(false);
  const [sonKayit, setSonKayit] = useState(state);
  if (state !== sonKayit) {
    setSonKayit(state);
    if (state.saved) setKirli(false);
  }
  useEffect(() => {
    if (!kirli) return;
    const uyar = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", uyar);
    return () => window.removeEventListener("beforeunload", uyar);
  }, [kirli]);

  const sosyalOzet = [
    business.instagramUrl ? "Instagram" : null,
    business.wifiSsid ? "Wi-Fi" : null,
    [business.yemeksepetiUrl, business.getirUrl, business.trendyolUrl, business.migrosUrl].some(
      Boolean,
    )
      ? "sipariş linki"
      : null,
  ].filter(Boolean);

  return (
    <KorunanForm
      action={formAction}
      sonuc={state}
      onChange={() => setKirli(true)}
      className="flex flex-col gap-3"
    >
      <input type="hidden" name="id" value={business.id} />

      {/* Kimlik: her zaman açık. Formun geri kalanı katlanabilir ama bu üçü
          (özellikle ad) neredeyse her ziyarette dokunulan alanlar. */}
      <div className="grid gap-3 rounded-control border border-line bg-surface p-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className={ETIKET}>İşletme adı</span>
          <input
            name="name"
            {...alanOzellikleri("isletmeAdi")}
            defaultValue={business.name}
            className={INPUT}
          />
        </label>

        {isOwner ? (
          <label className="flex flex-col gap-1">
            <span className={ETIKET}>Tür</span>
            <select name="type" defaultValue={business.type} className={INPUT}>
              {BUSINESS_TYPE_LIST.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className={ETIKET}>Adres</span>
          <input
            name="address"
            {...alanOzellikleri("adres", { zorunlu: false })}
            defaultValue={business.address ?? ""}
            className={INPUT}
          />
        </label>
      </div>

      <Bolum baslik="Görseller ve marka rengi" ozet={business.logoUrl ? "Logo yüklü" : "Logo yok"}>
        {/* Anket ekranında görünen görseller. Marka rengiyle birlikte müşterinin
            doğru yere geldiğini anlamasını sağlar. */}
        <div className="grid gap-4 sm:grid-cols-2">
          <ImageUpload
            name="logoUrl"
            kind="logo"
            label="Logo"
            hint="Kare görünür. PNG/JPEG/WebP, kendiliğinden küçültülür."
            initial={business.logoUrl}
            brandColor={business.brandColor}
          />
          <ImageUpload
            name="coverUrl"
            kind="cover"
            label="Kapak fotoğrafı (isteğe bağlı)"
            hint="Anket ekranının tepesinde geniş görünür. Kafenin bir fotoğrafı olabilir."
            initial={business.coverUrl}
            brandColor={business.brandColor}
          />
        </div>

        <label className="flex flex-col gap-1">
          <span className={ETIKET}>Marka rengi</span>
          <input
            name="brandColor"
            {...alanOzellikleri("renk", { zorunlu: false })}
            type="color"
            defaultValue={business.brandColor}
            className="h-9 w-20 rounded-chip border border-line bg-surface p-1"
          />
        </label>

      </Bolum>

      <Bolum
        baslik="Bildirim ve Google"
        ozet={`${business.notifyThreshold} ve altı · ${business.googleRedirect ? "Google açık" : "Google kapalı"}`}
      >
        <label className="flex flex-col gap-1">
          <span className={ETIKET}>Bildirim eşiği (bu puan ve altında haber ver)</span>
          <select
            name="notifyThreshold"
            defaultValue={String(business.notifyThreshold)}
            className={`${INPUT} w-40`}
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <option key={value} value={value}>
                {value} ve altı
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className={ETIKET}>Google yorum linki</span>
          <input
            name="googleReviewUrl"
            {...alanOzellikleri("webAdresi", { zorunlu: false })}
            placeholder="https://search.google.com/local/writereview?placeid=..."
            defaultValue={business.googleReviewUrl ?? ""}
            className={INPUT}
          />
        </label>

        <label className="flex items-start gap-3 rounded-chip bg-canvas p-3">
          <input
            type="checkbox"
            name="googleRedirect"
            defaultChecked={business.googleRedirect}
            className="mt-0.5 h-4 w-4"
          />
          <span className="text-small">
            <span className="font-medium text-ink">
              5 yıldızda Google&apos;a yönlendir
            </span>
            <span className={`mt-0.5 block ${YARDIM}`}>
              Kapatırsanız herkes aynı nötr teşekkür ekranını görür; Google linki
              gösterilmez. Yorum filtreleme (review-gating) politikası nedeniyle
              ileride bu varyanta geçmek isterseniz kod değişikliği gerekmez.
            </span>
          </span>
        </label>
      </Bolum>

      <Bolum
        baslik="Çalışma saatleri"
        ozet={business.calismaSaatleri ? "tanımlı" : "girilmedi"}
      >
        <p className={YARDIM}>
          Biyerlere uygulamasında “şu an açık mı” bilgisi buradan geliyor.
          Girilmezse mekan “kapalı” değil “saati bilinmiyor” olarak görünür.
        </p>
        <CalismaSaatleri baslangic={business.calismaSaatleri} />
      </Bolum>

      <Bolum baslik="QR kartındaki çağrı metni">
        <label className="flex flex-col gap-1">
          <span className={ETIKET}>
            Masadaki kartta karekodun üstünde yazan cümle
          </span>
          <input
            name="qrCardText"
            defaultValue={business.qrCardText ?? ""}
            placeholder={defaultCardText}
            maxLength={80}
            className={INPUT}
          />
          <span className={YARDIM}>
            Boş bırakırsanız varsayılan kullanılır. Kısa, karşılığı belli ve süre
            veren cümleler daha çok okutulur.
          </span>
        </label>
      </Bolum>

      {/* Menüde gizlemek yetmez ama burada zaten hiç göstermiyoruz —
          modül kapalıyken alan formda yok, sunucu da (updateBusiness)
          gönderilse bile bu değeri yok sayıyor. */}
      {iysAcik ? (
        <Bolum baslik="İYS" ozet={business.iysBrandCode ?? "kod girilmedi"}>
          <label className="flex flex-col gap-1">
            <span className={ETIKET}>İYS marka kodu</span>
            <input
              name="iysBrandCode"
              {...alanOzellikleri("iysKodu", { zorunlu: false })}
              defaultValue={business.iysBrandCode ?? ""}
              placeholder="ör. 654321"
              className={`${INPUT} w-40`}
            />
            <span className={YARDIM}>
              İYS&apos;de bu işletmenin bağlı olduğu marka kodu.
            </span>
          </label>
        </Bolum>
      ) : null}

      <Bolum
        baslik="Sosyal ve sipariş linkleri"
        ozet={sosyalOzet.length > 0 ? sosyalOzet.join(", ") : "hiçbiri dolu değil"}
      >
        <label className="flex flex-col gap-1">
          <span className={ETIKET}>Instagram linki</span>
          <input
            name="instagramUrl"
            {...alanOzellikleri("webAdresi", { zorunlu: false })}
            placeholder="https://instagram.com/kafeniz"
            defaultValue={business.instagramUrl ?? ""}
            className={INPUT}
          />
          <span className={YARDIM}>
            Doldurulursa QR karşılama ekranında Instagram simgesi görünür.
          </span>
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className={ETIKET}>Wi-Fi ağ adı (SSID)</span>
            <input
              name="wifiSsid"
              {...alanOzellikleri("wifiAdi", { zorunlu: false })}
              defaultValue={business.wifiSsid ?? ""}
              className={INPUT}
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className={ETIKET}>Wi-Fi şifresi</span>
            <input
              name="wifiPassword"
              {...alanOzellikleri("wifiSifresi", { zorunlu: false })}
              defaultValue={business.wifiPassword ?? ""}
              className={INPUT}
            />
          </label>
        </div>
        <span className={YARDIM}>
          İkisi de doluysa QR ekranında müşteri kopyalayabileceği bir Wi-Fi
          butonu görünür.
        </span>

        <div className="flex flex-col gap-1 border-t border-line pt-3">
          <span className={ETIKET}>Online sipariş linkleri</span>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              name="yemeksepetiUrl"
              {...alanOzellikleri("webAdresi", { zorunlu: false })}
              placeholder="Yemeksepeti sayfa linki"
              defaultValue={business.yemeksepetiUrl ?? ""}
              className={INPUT}
            />
            <input
              name="getirUrl"
              {...alanOzellikleri("webAdresi", { zorunlu: false })}
              placeholder="Getir sayfa linki"
              defaultValue={business.getirUrl ?? ""}
              className={INPUT}
            />
            <input
              name="trendyolUrl"
              {...alanOzellikleri("webAdresi", { zorunlu: false })}
              placeholder="Trendyol Yemek linki"
              defaultValue={business.trendyolUrl ?? ""}
              className={INPUT}
            />
            <input
              name="migrosUrl"
              {...alanOzellikleri("webAdresi", { zorunlu: false })}
              placeholder="Migros Yemek linki"
              defaultValue={business.migrosUrl ?? ""}
              className={INPUT}
            />
          </div>
          <span className={YARDIM}>
            Doldurduğunuz platformlar QR karşılama ekranında sipariş butonu
            olarak görünür. Boş bıraktıklarınız gösterilmez.
          </span>
        </div>
      </Bolum>

      {/* Bu, menünün tepesindeki TEK SATIRLIK şerit. Görselli, tarihli
          duyuru kartları ayrı bir modül (Duyurular). QA iki sistemin
          karıştığını söyledi; ad ve açıklama artık farkı söylüyor. */}
      <Bolum
        baslik="Menü şeridi"
        ozet={business.announcementActive ? "yayında" : "kapalı"}
      >
        <p className={YARDIM}>
          QR menünün en üstünde tek satırlık kısa bir not. Görselli ve tarih
          aralığına bağlı duyurular için{" "}
          <Link href="/admin/duyurular" className="font-medium text-accent-700 hover:underline">
            Duyurular sayfasını
          </Link>{" "}
          kullanın.
        </p>
        <label className="flex flex-col gap-1">
          <span className={ETIKET}>Şerit metni</span>
          <input
            name="announcement"
            defaultValue={business.announcement ?? ""}
            placeholder="Hafta sonu canlı müzik var!"
            maxLength={120}
            className={INPUT}
          />
          <span className={YARDIM}>
            Kampanya bitince metni silmenize gerek yok; aşağıdaki kutuyu
            kapatıp sonra geri açabilirsiniz.
          </span>
        </label>

        <label className="flex items-start gap-3 rounded-chip bg-canvas p-3">
          <input
            type="checkbox"
            name="announcementActive"
            defaultChecked={business.announcementActive}
            className="mt-0.5 h-4 w-4"
          />
          <span className="text-small">
            <span className="font-medium text-ink">Şeridi menüde göster</span>
            <span className={`mt-0.5 block ${YARDIM}`}>
              Kapalıyken müşteri şeridi görmez.
            </span>
          </span>
        </label>
      </Bolum>

      {/* TEK kaydet, ekranın altına yapışık: form uzun olduğu için ortada
          ikinci bir "Görselleri kaydet" düğmesi vardı (QA: iki ayrı düğme
          kafa karıştırıyordu). Çubuk her kaydırma konumunda görünür. */}
      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur">
        <button type="submit" disabled={pending} className={buttonClass({ size: "md" })}>
          {pending ? "Kaydediliyor…" : "Kaydet"}
        </button>
        {state.error ? (
          <span className="text-small font-medium text-danger-ink" role="alert">
            {state.error}
          </span>
        ) : kirli ? (
          <span className="text-small text-warning-ink">Kaydedilmemiş değişiklik var.</span>
        ) : state.saved ? (
          <span className="text-small text-success-ink" role="status">
            Kaydedildi.
          </span>
        ) : null}
      </div>
    </KorunanForm>
  );
}
