"use server";

import { revalidatePath } from "next/cache";
import { requireSuperadmin } from "@/lib/kimlik/auth";
import { prisma } from "@/lib/cekirdek/db";
import { denetimYaz } from "@/lib/rapor/denetim";
import { haftaBaslangici, gunGirdisi } from "@/lib/cekirdek/gun";
import { sponsorMu } from "@/lib/biyerlere/sponsorluk";
import { sayiAlani } from "@/lib/cekirdek/girdi";

const YOL = "/admin/sponsorlar";

/** Tek seferde tanımlanabilecek en fazla push kredisi. */
const EN_COK_PUSH_KREDISI = 100_000;

/**
 * Bir işletmeyi bu haftanın sponsoru yapar.
 *
 * Tek seferde en fazla BİR mekan sponsor olabilir — hero banner tek bir
 * yer, iki sponsor aynı anda göstermek "hangisi asıl sponsor" sorusu
 * doğururdu. Bu yüzden yeni sponsoru yazmadan önce aynı haftanın ESKİ
 * sponsorunu (varsa) temizliyoruz. "Aynı hafta" DB'de tek sorguyla
 * ifade edilemiyor (Prisma'da "aynı ISO hafta" filtresi yok), bu yüzden
 * adayları çekip lib/sponsorluk.ts'teki aynı kuralla JS'te süzüyoruz —
 * ölçek küçük (işletme sayısı), maliyeti yok.
 */
export async function sponsorYap(formData: FormData): Promise<void> {
  const actor = await requireSuperadmin();
  const businessId = String(formData.get("businessId") ?? "");
  const business = await prisma.business.findUnique({ where: { id: businessId }, select: { name: true } });
  if (!business) return;

  const simdi = new Date();
  const buHaftaninPazartesi = haftaBaslangici(simdi);

  const eskiSponsorlar = await prisma.business.findMany({
    where: { sponsorHaftasi: { not: null }, id: { not: businessId } },
    select: { id: true, sponsorHaftasi: true },
  });
  const temizlenecekler = eskiSponsorlar
    .filter((b) => sponsorMu(b.sponsorHaftasi, simdi))
    .map((b) => b.id);

  await prisma.$transaction([
    ...(temizlenecekler.length
      ? [prisma.business.updateMany({ where: { id: { in: temizlenecekler } }, data: { sponsorHaftasi: null } })]
      : []),
    prisma.business.update({ where: { id: businessId }, data: { sponsorHaftasi: buHaftaninPazartesi } }),
  ]);

  await denetimYaz(actor, "platform.sponsor", {
    detail: `${business.name} bu haftanın (${gunGirdisi(buHaftaninPazartesi)}) sponsoru yapıldı`,
    entity: "Business",
    entityId: businessId,
    accountId: null,
  });
  revalidatePath(YOL);
}

export async function sponsorKaldir(formData: FormData): Promise<void> {
  const actor = await requireSuperadmin();
  const businessId = String(formData.get("businessId") ?? "");
  const business = await prisma.business.findUnique({ where: { id: businessId }, select: { name: true } });
  if (!business) return;

  await prisma.business.update({ where: { id: businessId }, data: { sponsorHaftasi: null } });
  await denetimYaz(actor, "platform.sponsor", {
    detail: `${business.name}: sponsorluk kaldırıldı`,
    entity: "Business",
    entityId: businessId,
    accountId: null,
  });
  revalidatePath(YOL);
}

/** Superadmin bir işletmeye push kredisi tanımlar (satın alma karşılığı — manuel, bkz. hesaplar/actions.ts'teki ödeme kaydı ile aynı ilke). */
export type KrediDurumu = { error?: string; saved?: string };

/**
 * Önceden geçersiz adet (ör. -5) SESSİZCE reddediliyordu: alan temizleniyor,
 * kredi değişmiyor, mesaj yok (QA #12). Artık sonuç forma dönüyor.
 */
export async function krediEkle(_prev: KrediDurumu, formData: FormData): Promise<KrediDurumu> {
  const actor = await requireSuperadmin();
  const businessId = String(formData.get("businessId") ?? "");
  // ÜST SINIR yoktu: `adet: 1e15` kabul edilip bakiyeye ekleniyordu.
  // Alt sınırı yazıp üstünü atlamak, bu projede tekrar eden hata sınıfı.
  const adetSonuc = sayiAlani(formData.get("adet"), "Kredi adedi", {
    enAz: 1,
    enCok: EN_COK_PUSH_KREDISI,
  });
  if (!adetSonuc.ok) return { error: adetSonuc.hata };
  const adet = adetSonuc.deger;

  const mevcut = await prisma.business.findUnique({ where: { id: businessId }, select: { id: true } });
  if (!mevcut) return { error: "İşletme bulunamadı." };

  const business = await prisma.business.update({
    where: { id: businessId },
    data: { pushKredisi: { increment: adet } },
    select: { name: true, pushKredisi: true },
  });

  await denetimYaz(actor, "platform.pushKredisi", {
    detail: `${business.name}: +${adet} push kredisi (yeni bakiye: ${business.pushKredisi})`,
    entity: "Business",
    entityId: businessId,
    accountId: null,
  });
  revalidatePath(YOL);
  return { saved: `+${adet} kredi eklendi. Yeni bakiye: ${business.pushKredisi}` };
}
