/**
 * İki dönem arasındaki değişimin gösterimi — saf, test edilebilir.
 *
 * Önceki dönem 0 iken yüzde tanımsız; "+∞%" yerine "yeni" deniyor. Küçük
 * sayılarda yüzde yanıltıcı (1 → 3 "%200 artış") olduğu için önceki değer
 * küçükken fark adet olarak veriliyor.
 */
export type Degisim =
  | { tur: "ayni" }
  | { tur: "yeni" }
  | { tur: "adet"; fark: number }
  | { tur: "yuzde"; yuzde: number };

const YUZDE_ESIGI = 10;

export function degisimHesapla(simdi: number, onceki: number): Degisim {
  if (simdi === onceki) return { tur: "ayni" };
  if (onceki === 0) return { tur: "yeni" };
  if (onceki < YUZDE_ESIGI) return { tur: "adet", fark: simdi - onceki };
  return { tur: "yuzde", yuzde: Math.round(((simdi - onceki) / onceki) * 100) };
}

export function degisimMetni(d: Degisim): string {
  switch (d.tur) {
    case "ayni":
      return "değişmedi";
    case "yeni":
      return "yeni";
    case "adet":
      return d.fark > 0 ? `+${d.fark}` : `−${Math.abs(d.fark)}`;
    case "yuzde":
      return d.yuzde > 0 ? `+%${d.yuzde}` : `−%${Math.abs(d.yuzde)}`;
  }
}
