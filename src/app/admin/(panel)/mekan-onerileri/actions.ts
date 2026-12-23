"use server";

import { revalidatePath } from "next/cache";
import { requireSuperadmin } from "@/lib/kimlik/auth";
import { prisma } from "@/lib/cekirdek/db";
import { oneriDurumuMu } from "./durumlar";

/** Önerinin takip durumunu değiştirir (yalnızca platform yöneticisi). */
export async function oneriDurumuDegistir(formData: FormData): Promise<void> {
  await requireSuperadmin();
  const id = String(formData.get("id") ?? "");
  const durum = String(formData.get("durum") ?? "");
  if (!id || !oneriDurumuMu(durum)) return;

  await prisma.mekanOnerisi.updateMany({ where: { id }, data: { durum } });
  revalidatePath("/admin/mekan-onerileri");
}

