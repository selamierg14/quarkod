import { getLocales } from "expo-localization";
import { en, tr, type MetinAnahtari } from "./metinler";

export type Dil = "tr" | "en";

/**
 * Cihaz dili — açılışta bir kez okunuyor.
 *
 * Türkçe dışındaki her dil İngilizceye düşüyor: Almanca telefonlu bir
 * turiste Türkçe arayüz göstermektense İngilizce göstermek daha doğru.
 * Tema gibi dil de çalışma anında değişmiyor (bkz. tasarim/renkler.ts);
 * iOS, uygulama dili değişince uygulamayı zaten yeniden başlatıyor.
 */
export function dilSec(dilKodu: string | null | undefined): Dil {
  return dilKodu?.toLowerCase().startsWith("tr") ? "tr" : "en";
}

function cihazDili(): Dil {
  try {
    return dilSec(getLocales()[0]?.languageCode);
  } catch {
    return "tr";
  }
}

export const dil: Dil = cihazDili();

/** Tarih/sayı biçimlemede kullanılacak yerel ayar. */
export const yerelAyar = dil === "tr" ? "tr-TR" : "en-GB";

const sozluk: Record<MetinAnahtari, string> = dil === "tr" ? tr : en;

/** Metni çevirir ve `{ad}` yer tutucularını doldurur. */
export function t(anahtar: MetinAnahtari, degiskenler?: Record<string, string | number>): string {
  const metin = sozluk[anahtar] ?? tr[anahtar];
  if (!degiskenler) return metin;
  return metin.replace(/\{(\w+)\}/g, (_, ad: string) =>
    ad in degiskenler ? String(degiskenler[ad]) : `{${ad}}`,
  );
}

/**
 * Satır içi iki dilli metin — `iki("Giriş yap", "Sign in")`.
 *
 * `t()` anahtarları ekranlar arasında paylaşılan metinler için; yalnızca
 * tek ekranda geçen metinlerde (form etiketleri, açıklamalar) anahtar
 * üretmek iki dosya arasında gidip gelmeyi gerektiriyordu ve çevirisi
 * unutulan metinler bu yüzden birikmişti. Burada çeviri, metnin hemen
 * yanında duruyor; eksik çeviri kod incelemesinde gözden kaçmıyor.
 */
export function iki(turkce: string, ingilizce: string): string {
  return dil === "tr" ? turkce : ingilizce;
}
