"use server";

import { revalidatePath } from "next/cache";
import { requireYazma } from "@/lib/kimlik/auth";
import { prisma } from "@/lib/cekirdek/db";
import { denetimYaz } from "@/lib/rapor/denetim";
import { EN_UZUN_BASVURU_NOTU, notuDogrula } from "@/lib/biyerlere/basvuru";

export type BasvuruState = { error?: string; saved?: string };

/**
 * Hesap sahibinin Biyerlere'de listelenme başvurusu.
 *
 * Yalnızca sahip başvurabilir: listelenmek hesabın tamamını (bütün
 * işletmeleri) etkileyen ticari bir karar. Platform yöneticisi hesabı
 * görüntülerken başvuru yapmıyor — o zaten doğrudan onay ekranından
 * modülü açabiliyor.
 */
export async function biyerlereyeBasvur(
  _onceki: BasvuruState,
  formData: FormData,
): Promise<BasvuruState> {
  const user = await requireYazma();
  if (user.role !== "owner" || !user.accountId) {
    return { error: "Başvuruyu hesap sahibi yapabilir." };
  }
  if (user.moduller.includes("kesfet")) {
    return { error: "İşletmen zaten Biyerlere'de." };
  }
  if (formData.get("kosul") !== "on") {
    return { error: "Devam etmek için listelenme koşullarını kabul et." };
  }
  const not = notuDogrula(formData.get("not"), EN_UZUN_BASVURU_NOTU);
  if (!not.ok) return { error: not.hata };

  const mevcut = await prisma.biyerlereBasvurusu.findUnique({
    where: { accountId: user.accountId },
    select: { durum: true },
  });
  if (mevcut?.durum === "bekliyor") {
    return { error: "Başvurun zaten inceleniyor." };
  }

  const simdi = new Date();
  await prisma.biyerlereBasvurusu.upsert({
    where: { accountId: user.accountId },
    create: {
      accountId: user.accountId,
      not: not.deger,
      basvuranUserId: user.id,
      kosulKabulAt: simdi,
    },
    // Reddedilen ya da modülü sonradan kapatılan hesap yeniden başvuruyor:
    // eski kararın izi temizleniyor, denetim kaydında zaten duruyor.
    update: {
      durum: "bekliyor",
      not: not.deger,
      kararNotu: null,
      kararAt: null,
      basvuranUserId: user.id,
      kosulKabulAt: simdi,
    },
  });

  await denetimYaz(user, "biyerlere.basvuru", {
    accountId: user.accountId,
    entity: "account",
    entityId: user.accountId,
    detail: "Biyerlere'de listelenmek için başvuruldu",
  });

  revalidatePath("/admin/biyerlere-basvuru");
  revalidatePath("/admin/biyerlere-basvurulari");
  return { saved: "Başvurun alındı. İnceleyip en kısa sürede dönüş yapacağız." };
}
