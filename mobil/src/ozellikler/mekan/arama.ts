/**
 * Türkçe büyük/küçük harf ve aksan farkını yok sayan arama anahtarı.
 *
 * "LATTE", "Latte" ve "latté" aynı ürünü bulmalı; Türkçede "I/ı" ile
 * "İ/i" ayrı harfler olduğu için önce Türkçe kurallarıyla küçültülüp
 * sonra noktasız ı da i'ye indiriliyor — "ıhlamur" araması "Ihlamur"u,
 * "cay" araması "Çay"ı bulsun.
 */
export function aramaAnahtari(metin: string): string {
  return metin
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i");
}
