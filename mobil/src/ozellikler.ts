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
 * Sunucuda açık/kapalı olan kanallar — sabit değil, `/api/app/ozellikler`
 * okunuyor.
 *
 * İlk sürüm SMS sağlayıcısı olmadan çıkıyor: kod hiç gelmeyeceği için SMS'e
 * bağlı ekranları (kurtarma numarası) göstermek kullanıcıyı boş yere
 * bekletirdi. "Şifremi unuttum" ise e-posta ya da SMS'ten biri varsa
 * çalışıyor. Sağlayıcı sunucuya eklendiği an yayındaki sürümlerde de
 * görünür hâle gelsin diye bayraklar sunucudan geliyor. Cevap gelene kadar
 * ve hata olursa hepsi kapalı sayılıyor.
 */
export type SunucuOzellikleri = { sms: boolean; eposta: boolean; sifreKurtarma: boolean };

const KAPALI: SunucuOzellikleri = { sms: false, eposta: false, sifreKurtarma: false };
let onbellek: SunucuOzellikleri | null = null;
let istek: Promise<SunucuOzellikleri> | null = null;

function sor(): Promise<SunucuOzellikleri> {
  istek ??= api
    .acikGet<Partial<SunucuOzellikleri>>("/api/app/ozellikler")
    .then((s) => {
      if (!s.ok) return KAPALI;
      onbellek = {
        sms: s.veri.sms === true,
        eposta: s.veri.eposta === true,
        sifreKurtarma: s.veri.sifreKurtarma === true,
      };
      return onbellek;
    })
    .catch(() => KAPALI)
    .finally(() => {
      // Başarısız istek kalıcı olarak "kapalı" kilitlenmesin.
      if (onbellek === null) istek = null;
    });
  return istek;
}

export function useSunucuOzellikleri(): SunucuOzellikleri {
  const [deger, setDeger] = useState(onbellek ?? KAPALI);
  useEffect(() => {
    let iptal = false;
    void sor().then((v) => {
      if (!iptal) setDeger(v);
    });
    return () => {
      iptal = true;
    };
  }, []);
  return deger;
}
