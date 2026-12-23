/**
 * Türkçe metni aramaya hazır hale getirir: küçük harf + aksanları sadeleştirme.
 *
 * SQLite'ın yerleşik LIKE'ı yalnızca ASCII harflerde büyük-küçük eşleştirir;
 * "Şikayet" ile "şikayet" onun için farklı kelimelerdir. Bu yüzden yorumun
 * katlanmış bir kopyasını saklayıp aramayı onun üzerinde yapıyoruz.
 *
 * Aksanları da düşürüyoruz — müşteri ve personel çoğu zaman Türkçe karakter
 * kullanmadan yazıyor; "sikayet" araması "şikâyet"i de bulmalı.
 */
const FOLD_MAP: Record<string, string> = {
  ç: "c", Ç: "c",
  ğ: "g", Ğ: "g",
  ı: "i", I: "i", İ: "i", i: "i",
  ö: "o", Ö: "o",
  ş: "s", Ş: "s",
  ü: "u", Ü: "u",
  â: "a", Â: "a",
  î: "i", Î: "i",
  û: "u", Û: "u",
};

export function foldTr(value: string): string {
  return value
    .split("")
    .map((char) => FOLD_MAP[char] ?? char)
    .join("")
    .toLowerCase();
}

/**
 * İki ad "aynı şey" mi — kategori, görev gibi kullanıcının adlandırdığı
 * listelerde tekrarı yakalamak için.
 *
 * Büyük-küçük harf Türkçe kuralıyla katlanıyor ("İ"→"i", "I"→"ı") ve
 * boşluklar sadeleşiyor; aksanlar KORUNUYOR. foldTr burada fazla agresif
 * olurdu: "Kır" ile "Kir" farklı şeyler. Postgres'in `mode: insensitive`
 * (ILIKE) seçeneği de kullanılmıyor — sonucu sunucunun yerel ayarına bağlı
 * ve "İ"yi her zaman "i"ye indirmiyor.
 */
export function adAnahtari(ad: string): string {
  return ad.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr");
}

const TR_SIRALAYICI = new Intl.Collator("tr", { sensitivity: "base" });

/**
 * Ada göre Türkçe sıralama — yeni dizi döner.
 *
 * Veritabanının `ORDER BY name` sonucu sunucunun harmanlamasına bağlı:
 * "İbrahim" listenin sonuna, küçük harfle yazılmış adlar büyüklerin
 * arkasına düşüyordu (QA, personel seçim listeleri). Sayfalanmayan seçim
 * listeleri bellekte, Türkçe kurallarla sıralanıyor.
 */
export function trSirala<T>(liste: readonly T[], ad: (oge: T) => string): T[] {
  return [...liste].sort((a, b) => TR_SIRALAYICI.compare(ad(a), ad(b)));
}

/**
 * LIKE/ILIKE joker karakterlerini kaçırır.
 *
 * Prisma `contains` değeri `%…%` içine koyuyor ama içindeki `%`, `_` ve
 * `\`'i kaçırmıyor: `?q=%` bütün kayıtları getiriyordu (QA #8). Postgres'in
 * varsayılan LIKE kaçış karakteri ters bölü.
 */
export function likeKacir(deger: string): string {
  return deger.replace(/[\\%_]/g, (k) => `\\${k}`);
}

/**
 * Türkçe büyük/küçük harfe dayanıklı `contains` koşulları (OR'a yayılır).
 *
 * ILIKE harfleri veritabanının yerel ayarıyla küçültüyor ve `I`'yı `i`
 * yapıyor, `ı` yapmıyor: "FIRINDAN" "Fırından"ı bulmuyordu (QA #7). Aramayı
 * Türkçe kurallarıyla küçültülmüş ve büyütülmüş biçimleriyle de denemek bunu
 * şemaya dokunmadan çözüyor.
 */
export function trIcerir(alan: string, deger: string) {
  const bicimler = new Set([
    deger,
    deger.toLocaleLowerCase("tr"),
    deger.toLocaleUpperCase("tr"),
  ]);
  return [...bicimler].map((b) => ({
    [alan]: { contains: likeKacir(b), mode: "insensitive" as const },
  }));
}

/**
 * Liste ekranında iletişim bilgisini kısmen gizler; tam değer yalnızca
 * dışa aktarımda ve kayıt kanıtında. Omuz üstünden okunan bir ekranda yüzlerce
 * müşterinin telefonu tam açık duruyordu (QA — pazarlama izinleri).
 *
 *   +905364901001  → +90 536 *** **01
 *   ayse@ornek.com → a***@ornek.com
 */
export function aliciMaskele(deger: string): string {
  const v = deger.trim();
  const at = v.indexOf("@");
  if (at > 0) return `${v[0]}***${v.slice(at)}`;
  const rakam = v.replace(/\D/g, "");
  if (rakam.length < 7) return "***";
  const yerel = rakam.startsWith("90") ? rakam.slice(2) : rakam.replace(/^0/, "");
  return `+90 ${yerel.slice(0, 3)} *** **${yerel.slice(-2)}`;
}
