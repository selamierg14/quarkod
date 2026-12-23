/**
 * "Bugün" kartlarının zaman hesapları — saf, dil dosyasına bağlı değil
 * (metne çevirme bileşende, `iki()` ile).
 */

/** İndirimin bitişine kalan süre; bitmişse ya da bitişi yoksa null. */
export function kalanSure(bitis: string | null, simdi: number): { saat: number; dakika: number } | null {
  if (!bitis) return null;
  const kalanMs = new Date(bitis).getTime() - simdi;
  if (!(kalanMs > 0)) return null;
  // Yukarı yuvarlanıyor: "0 dk kaldı" yazan ama hâlâ geçerli bir indirim olmasın.
  const toplamDakika = Math.ceil(kalanMs / 60_000);
  return { saat: Math.floor(toplamDakika / 60), dakika: toplamDakika % 60 };
}

/** Bitişe bir saatten az kaldı mı — kart rengi buna göre aciliyet gösteriyor. */
export function azKaldiMi(bitis: string | null, simdi: number): boolean {
  const k = kalanSure(bitis, simdi);
  return k !== null && k.saat === 0;
}
