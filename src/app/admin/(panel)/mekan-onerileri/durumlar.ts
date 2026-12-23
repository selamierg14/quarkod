/** Öneri durumları ve paneldeki adları. */
export const ONERI_DURUMLARI = {
  yeni: "Yeni",
  iletisimde: "İletişimde",
  eklendi: "Eklendi",
  uygun_degil: "Uygun değil",
} as const;

export type OneriDurumu = keyof typeof ONERI_DURUMLARI;

export function oneriDurumuMu(deger: string): deger is OneriDurumu {
  return Object.hasOwn(ONERI_DURUMLARI, deger);
}
