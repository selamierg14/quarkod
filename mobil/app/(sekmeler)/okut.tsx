import { Redirect } from "expo-router";

/**
 * Sekme çubuğunun orta yuvası için yer tutucu.
 *
 * Yuvadaki düğme (TaraDugmesi) basınca doğrudan `/tara`yı açıyor; bu
 * ekrana normalde hiç gelinmiyor. Bir derin bağlantı ya da geri tuşu
 * buraya düşürürse kullanıcı boş sayfa görmesin, okutucuya gitsin.
 */
export default function OkutYerTutucu() {
  return <Redirect href="/tara" />;
}
