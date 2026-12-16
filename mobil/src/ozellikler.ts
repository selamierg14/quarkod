import { useEffect, useState } from "react";
import { api } from "./api/istemci";

/**
 * Uygulamada açık/kapalı özellikler.
 *
 * `KUPON_AKTIF`, sunucudaki `src/lib/biyerlere/kupon.ts` ile AYNI değeri
 * taşımak zorunda. İki yerde durmasının sebebi teknik: sekme çubuğu
 * derleme zamanında kuruluyor, yani "Cüzdan sekmesi olsun mu" sorusu
 * sunucudan veri gelmeden önce cevaplanmak zorunda.
 *
 * Ekranların İÇİ bu sabite bakmıyor; sunucudan gelen verinin varlığına
 * bakıyor (ör. `sadakat` alanı yoksa damga kartı çizilmiyor). Böylece
 * özellik sunucudan geri açıldığında yayındaki sürümler de içerik
 * göstermeye başlıyor — yalnızca sekme yeni bir sürüm gerektiriyor.
 */
export const KUPON_AKTIF = false;

/**
 * Kullanıcı buluşmaları ("Cumartesi 20:00'de Galata Cafe'de buluşuyoruz").
 *
 * İLK MAĞAZA SÜRÜMÜNDE KAPALI. Kullanıcıların yazdığı başlık/açıklama
 * herkese açık yayınlanıyor; Apple'ın kullanıcı içeriği kuralı (App Review
 * 1.2) bunun için uygulama İÇİNDE "şikayet et", "kullanıcıyı engelle" ve
 * kabul edilmiş kullanım koşulları istiyor. Panelden kaldırma var ama bu
 * üçü henüz yok; eksik hâliyle göndermek ret sebebi.
 *
 * Kapalıyken: keşfetteki "Buluşmalar" satırı ve mekan sayfasındaki
 * "Buluşma aç" düğmesi çizilmiyor, buluşma ekranlarına doğrudan bağlantıyla
 * gelinirse keşfete dönülüyor. Sunucu ucu (web sitesi de kullanıyor)
 * olduğu gibi duruyor.
 */
export const BULUSMA_AKTIF = false;

/**
 * SMS'e bağlı özellikler (şifre sıfırlama, kurtarma numarası) — sunucudan
 * okunuyor, sabit değil.
 *
 * İlk sürüm SMS sağlayıcısı olmadan çıkıyor: kod hiç gelmeyeceği için bu
 * ekranları göstermek kullanıcıyı boş yere bekletirdi. Sağlayıcı sunucuya
 * eklendiği an yayındaki sürümlerde de görünür hâle gelsin diye bayrak
 * `/api/app/ozellikler`'den geliyor. Cevap gelene kadar ve hata olursa
 * kapalı sayılıyor.
 */
let smsOnbellek: boolean | null = null;
let smsIstegi: Promise<boolean> | null = null;

function smsSor(): Promise<boolean> {
  smsIstegi ??= api
    .acikGet<{ sms: boolean }>("/api/app/ozellikler")
    .then((s) => (smsOnbellek = s.ok && s.veri.sms === true))
    .catch(() => false)
    .finally(() => {
      // Başarısız istek kalıcı olarak "kapalı" kilitlenmesin.
      if (smsOnbellek === null) smsIstegi = null;
    });
  return smsIstegi;
}

export function useSmsAktif(): boolean {
  const [aktif, setAktif] = useState(smsOnbellek ?? false);
  useEffect(() => {
    let iptal = false;
    void smsSor().then((v) => {
      if (!iptal) setAktif(v);
    });
    return () => {
      iptal = true;
    };
  }, []);
  return aktif;
}
