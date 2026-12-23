/**
 * İşletme bazlı sadakat ayarları — saf kurallar.
 *
 * Eskiden sadakat tek bir global bayrağa bağlıydı (KUPON_AKTIF) ve
 * kapalıydı: ya bütün mekanlar damga verirdi ya hiçbiri. Kupon kasada
 * personelin karşılaması gereken bir iş olduğu için bu kararı işletmenin
 * kendisi vermeli. Artık her işletme panelden açıyor, eşiğini ve ödülünü
 * seçiyor.
 *
 * KUPON_AKTIF HÂLÂ VAR ve sadakat dışındaki kuponları (ör. anket
 * kuponları) yönetiyor. Sadakat kuponları kod önekiyle ayırt ediliyor ve
 * global bayraktan BAĞIMSIZ görünüyor/kullanılıyor.
 */

export const SADAKAT_KUPON_ONEKI = "SADAKAT-";

/**
 * SADAKAT KARTININ AÇMA/KAPAMA ANAHTARI — şu an KAPALI.
 *
 * Masadaki karekod sabit ve doğrulama yalnızca GPS'e (100 m) dayanıyor.
 * Puan ve rozet için bu yeterli; ama karşılığında ücretsiz ürün verilen bir
 * damga kartında, kafenin önünden geçenin hiçbir şey almadan damga
 * toplaması, sahte konum ve çoklu hesap doğrudan kafeye maliyet olarak
 * dönüyor. Kasada değişen bir karekod gibi bir koruma gelene kadar
 * uygulama yalnızca başarım (puan, rozet, seviye) yapısıyla çıkıyor.
 *
 * Kapalıyken: panelde ayar kartı çizilmiyor ve kaydetme reddediliyor,
 * ziyaret damga/kupon üretmiyor, cüzdanda kart ve sadakat kuponu
 * görünmüyor, kasada sadakat kuponu kabul edilmiyor. İşletmelerin kayıtlı
 * ayarları silinmiyor; bayrak açılınca kaldığı yerden döner.
 */
export const SADAKAT_AKTIF = false;

export const EN_AZ_ESIK = 3;
export const EN_COK_ESIK = 30;
export const VARSAYILAN_ESIK = 10;
export const EN_UZUN_ODUL = 60;
export const VARSAYILAN_ODUL = "Ücretsiz kahve";

export function gecerliEsikMi(deger: unknown): deger is number {
  return (
    typeof deger === "number" &&
    Number.isInteger(deger) &&
    deger >= EN_AZ_ESIK &&
    deger <= EN_COK_ESIK
  );
}

/** Kuponun üstüne yazılacak ödül adı. */
export function odulAdi(odul: string | null | undefined): string {
  return odul?.trim() || VARSAYILAN_ODUL;
}

/** Sadakat kuponu mu — global kupon bayrağından bağımsız görünür. */
export function sadakatKuponuMu(kod: string): boolean {
  return kod.startsWith(SADAKAT_KUPON_ONEKI);
}

/** Kupon kullanıcıya gösterilebilir/kasada kullanılabilir mi. */
export function kuponGorunurMu(kod: string, kuponAktif: boolean): boolean {
  return kuponAktif || (SADAKAT_AKTIF && sadakatKuponuMu(kod));
}

/**
 * Kullanıcıya gösterilecek kuponların Prisma filtresi — `kuponGorunurMu`
 * ile aynı kural, sorgu tarafında. İkisi de kapalıyken hiçbir kupon
 * eşleşmiyor (`in: []`).
 */
export function gorunurKuponFiltresi(kuponAktif: boolean) {
  if (kuponAktif) return {};
  if (SADAKAT_AKTIF) return { code: { startsWith: SADAKAT_KUPON_ONEKI } };
  return { id: { in: [] as string[] } };
}

/**
 * Ayar kaydedilirken başlangıç anı.
 *
 * - Kapalıdan açığa: ŞİMDİ. Önceki ziyaretler geriye dönük sayılmıyor.
 * - Açık kalıyorsa: değişmiyor (eşik ya da ödül adı değişse de
 *   müşterinin biriktirdiği damgalar kaybolmuyor).
 * - Kapatılıyorsa: siliniyor; yeniden açmak kartları sıfırdan başlatıyor.
 */
export function yeniBaslangic(
  oncekiAktif: boolean,
  oncekiBaslangic: Date | null,
  yeniAktif: boolean,
  simdi: Date,
): Date | null {
  if (!yeniAktif) return null;
  if (oncekiAktif && oncekiBaslangic) return oncekiBaslangic;
  return simdi;
}

/** İşletmenin sadakat ayarı; kapalıysa null. */
export type SadakatAyari = { esik: number; odul: string; baslangic: Date };

export function sadakatAyari(isletme: {
  sadakatAktif: boolean;
  sadakatEsik: number;
  sadakatOdul: string | null;
  sadakatBaslangic: Date | null;
}): SadakatAyari | null {
  if (!SADAKAT_AKTIF || !isletme.sadakatAktif || !isletme.sadakatBaslangic)
    return null;
  return {
    esik: gecerliEsikMi(isletme.sadakatEsik)
      ? isletme.sadakatEsik
      : VARSAYILAN_ESIK,
    odul: odulAdi(isletme.sadakatOdul),
    baslangic: isletme.sadakatBaslangic,
  };
}

/** Prisma select'i — yukarıdaki fonksiyonun ihtiyaç duyduğu alanlar. */
export const SADAKAT_SECIMI = {
  sadakatAktif: true,
  sadakatEsik: true,
  sadakatOdul: true,
  sadakatBaslangic: true,
} as const;
