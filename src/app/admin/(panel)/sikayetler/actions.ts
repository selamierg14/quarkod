"use server";

import { revalidatePath } from "next/cache";
import { requireSuperadmin } from "@/lib/kimlik/auth";
import { prisma } from "@/lib/cekirdek/db";
import { denetimYaz } from "@/lib/rapor/denetim";

const YOL = "/admin/sikayetler";

/**
 * Şikayet moderasyonu (App Store 1.2: şikayete zamanında müdahale).
 *
 * Kararlar da şikayetler gibi denetim kaydına yazılıyor; mekan sayfası
 * hangi yorumun gizleneceğini oradan okuyor (bkz. lib/biyerlere/sikayet.ts).
 * Yorumun kendisi SİLİNMİYOR: işletmenin geri bildirim kaydı olarak
 * panelde kalıyor, yalnızca Biyerlere'de herkese açık gösterilmiyor.
 */

async function yorumuBul(feedbackId: string) {
  if (!feedbackId) return null;
  return prisma.feedback.findFirst({
    where: { id: feedbackId, appUserId: { not: null } },
    select: {
      id: true,
      appUserId: true,
      business: { select: { name: true, accountId: true } },
      appUser: { select: { username: true } },
    },
  });
}

/** Yorumu Biyerlere'de yayından kaldırır; istenirse yazanın hesabını da kapatır. */
export async function yorumuKaldir(formData: FormData): Promise<void> {
  const actor = await requireSuperadmin();
  const yorum = await yorumuBul(String(formData.get("feedbackId") ?? ""));
  if (!yorum) return;

  await denetimYaz(actor, "biyerlere.yorum.kaldir", {
    detail: `${yorum.business.name} · @${yorum.appUser?.username ?? "?"} yorumu yayından kaldırıldı`,
    entity: "feedback",
    entityId: yorum.id,
    accountId: null,
  });

  if (formData.get("kullaniciyiKapat") === "1" && yorum.appUserId) {
    await kapat(actor, yorum.appUserId);
  }
  revalidatePath(YOL);
}

/** Şikayeti yersiz bulur: yorum yayında kalır, eski şikayetler artık sayılmaz. */
export async function sikayetiReddet(formData: FormData): Promise<void> {
  const actor = await requireSuperadmin();
  const yorum = await yorumuBul(String(formData.get("feedbackId") ?? ""));
  if (!yorum) return;

  await denetimYaz(actor, "biyerlere.sikayet.reddet", {
    detail: `${yorum.business.name} · @${yorum.appUser?.username ?? "?"} yorumu için şikayet reddedildi`,
    entity: "feedback",
    entityId: yorum.id,
    accountId: null,
  });
  revalidatePath(YOL);
}

/**
 * Hesabı kapatmak (`active: false`) oturumunu da düşürüyor
 * (bkz. lib/kimlik/app-oturum.ts) ve bütün yorumlarını yayından
 * çekiyor (bkz. lib/biyerlere/kesfet-veri.ts). Veri silinmiyor: itiraz
 * hâlinde geri açılabilmeli.
 */
async function kapat(actor: Awaited<ReturnType<typeof requireSuperadmin>>, appUserId: string) {
  const kullanici = await prisma.appUser.update({
    where: { id: appUserId },
    data: { active: false },
    select: { username: true },
  });
  await denetimYaz(actor, "biyerlere.kullanici.kapat", {
    detail: `@${kullanici.username} hesabı kurallara aykırı içerik nedeniyle kapatıldı`,
    entity: "AppUser",
    entityId: appUserId,
    accountId: null,
  });
}
