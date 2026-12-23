"use server";

import { revalidatePath } from "next/cache";
import { requireSuperadmin } from "@/lib/kimlik/auth";
import { prisma } from "@/lib/cekirdek/db";
import { denetimYaz } from "@/lib/rapor/denetim";
import { EN_UZUN_KARAR_NOTU, notuDogrula } from "@/lib/biyerlere/basvuru";

function yenile() {
  revalidatePath("/admin/biyerlere-basvurulari");
  revalidatePath("/admin/biyerlere-basvuru");
}

/**
 * Başvuruyu onaylar: hesabın SAHİPLERİNE "kesfet" modülü eklenir (modüller
 * sahipte duruyor, bkz. hesaplar/actions.ts). Diğer modüllere dokunulmuyor.
 *
 * Durum geçişi koşullu güncellemeyle: iki sekmeden aynı anda basılırsa
 * ikinci tıklama hiçbir şey yapmıyor.
 */
export async function basvuruyuOnayla(formData: FormData): Promise<void> {
  const actor = await requireSuperadmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const basvuru = await prisma.biyerlereBasvurusu.findUnique({
    where: { id },
    select: { accountId: true, account: { select: { name: true } } },
  });
  if (!basvuru) return;

  const gecti = await prisma.$transaction(async (tx) => {
    const { count } = await tx.biyerlereBasvurusu.updateMany({
      where: { id, durum: "bekliyor" },
      data: { durum: "onaylandi", kararAt: new Date(), kararNotu: null },
    });
    if (count === 0) return false;
    const sahipler = await tx.user.findMany({
      where: { accountId: basvuru.accountId, role: "owner" },
      select: { id: true, moduller: true },
    });
    for (const s of sahipler) {
      if (s.moduller.includes("kesfet")) continue;
      await tx.user.update({ where: { id: s.id }, data: { moduller: [...s.moduller, "kesfet"] } });
    }
    return true;
  });
  if (!gecti) return;

  await denetimYaz(actor, "biyerlere.basvuru.onay", {
    accountId: basvuru.accountId,
    entity: "account",
    entityId: basvuru.accountId,
    detail: `${basvuru.account.name} — Biyerlere keşfet modülü açıldı`,
  });
  yenile();
}

/** Başvuruyu gerekçeyle reddeder; gerekçe sahibin başvuru sayfasında görünür. */
export async function basvuruyuReddet(formData: FormData): Promise<void> {
  const actor = await requireSuperadmin();
  const id = String(formData.get("id") ?? "");
  const not = notuDogrula(formData.get("kararNotu"), EN_UZUN_KARAR_NOTU);
  if (!id || !not.ok || !not.deger) return;

  const basvuru = await prisma.biyerlereBasvurusu.findUnique({
    where: { id },
    select: { accountId: true, account: { select: { name: true } } },
  });
  if (!basvuru) return;

  const { count } = await prisma.biyerlereBasvurusu.updateMany({
    where: { id, durum: "bekliyor" },
    data: { durum: "reddedildi", kararAt: new Date(), kararNotu: not.deger },
  });
  if (count === 0) return;

  await denetimYaz(actor, "biyerlere.basvuru.ret", {
    accountId: basvuru.accountId,
    entity: "account",
    entityId: basvuru.accountId,
    detail: `${basvuru.account.name} — ${not.deger}`,
  });
  yenile();
}
