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
  return kuponAktif || sadakatKuponuMu(kod);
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
  if (!isletme.sadakatAktif || !isletme.sadakatBaslangic) return null;
  return {
    esik: gecerliEsikMi(isletme.sadakatEsik) ? isletme.sadakatEsik : VARSAYILAN_ESIK,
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
