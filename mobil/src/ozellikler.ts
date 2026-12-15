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
