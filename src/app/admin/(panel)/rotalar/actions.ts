"use server";

import { revalidatePath } from "next/cache";
import { requireSuperadmin } from "@/lib/kimlik/auth";
import { prisma } from "@/lib/cekirdek/db";
import { denetimYaz } from "@/lib/rapor/denetim";
import { slugIleOlustur } from "@/lib/cekirdek/slug";
import { alanDogrula } from "@/lib/cekirdek/desenler";
import { ilkHata } from "@/lib/cekirdek/girdi";

export type RotaFormState = { error?: string; saved?: string };

/** Bir rotanın yayında olabilmesi için gereken en az durak. */
const EN_AZ_YAYIN_DURAGI = 2;

const YOL = "/admin/rotalar";

/**
 * Yeni bir Biyerlere rotası ("kahve pasaportu") açar.
 *
 * Rotalar tek bir hesaba değil PLATFORMA ait — superadmin'in eklediği
 * durak listesi farklı hesaplardaki işletmeleri bir araya getirebiliyor
 * (bkz. schema.prisma'daki Rota modeli yorumu). Bu yüzden panelin normal
 * "kendi işletmene yaz" yetkilendirmesi değil, doğrudan requireSuperadmin
 * kullanılıyor.
 */
export async function rotaEkle(
  _prev: RotaFormState,
  formData: FormData,
): Promise<RotaFormState> {
  const actor = await requireSuperadmin();

  const adSonuc = alanDogrula(formData.get("ad"), "isletmeAdi", "Rota adı");
  const aciklamaSonuc = alanDogrula(formData.get("aciklama"), "aciklama", "Açıklama", {
    zorunlu: false,
  });
  const hata = ilkHata(adSonuc, aciklamaSonuc);
  if (hata) return { error: hata };

  const ad = adSonuc.ok ? adSonuc.deger : "";
  const aciklama = aciklamaSonuc.ok ? aciklamaSonuc.deger : "";

  const rota = await slugIleOlustur(ad, (slug) =>
    prisma.rota.create({
      // Taslak olarak açılıyor: önceden 0 durakla doğrudan yayına çıkıyordu
      // ve uygulamada boş bir rota görünüyordu (QA #26).
      data: { ad, slug, aciklama: aciklama || null, aktif: false },
    }),
  );

  await denetimYaz(actor, "platform.rota", {
    detail: `Rota açıldı: ${ad}`,
    entity: "Rota",
    entityId: rota.id,
    accountId: null,
  });

  revalidatePath(YOL);
  return { saved: "Rota oluşturuldu." };
}

export async function rotaAktifDegistir(formData: FormData): Promise<void> {
  const actor = await requireSuperadmin();
  const id = String(formData.get("id") ?? "");
  const rota = await prisma.rota.findUnique({
    where: { id },
    include: { _count: { select: { duraklar: true } } },
  });
  if (!rota) return;
  // Yayına almak için en az iki durak: tek duraklı "rota" bir mekan sayfası.
  if (!rota.aktif && rota._count.duraklar < EN_AZ_YAYIN_DURAGI) return;

  await prisma.rota.update({ where: { id }, data: { aktif: !rota.aktif } });
  await denetimYaz(actor, "platform.rota", {
    detail: `${rota.ad}: ${rota.aktif ? "pasife alındı" : "yayına alındı"}`,
    entity: "Rota",
    entityId: id,
    accountId: null,
  });
  revalidatePath(YOL);
}

export async function rotaSil(formData: FormData): Promise<void> {
  const actor = await requireSuperadmin();
  const id = String(formData.get("id") ?? "");
  const rota = await prisma.rota.findUnique({ where: { id } });
  if (!rota) return;

  // Duraklar ve tamamlama kayıtları cascade ile birlikte gider (bkz.
  // schema.prisma) — bir rota kaldırılınca kullanıcıların "tamamladım"
  // geçmişi de anlamsızlaşır, ayrı ayrı temizlemeye gerek yok.
  await prisma.rota.delete({ where: { id } });
  await denetimYaz(actor, "platform.rota", {
    detail: `Rota silindi: ${rota.ad}`,
    entity: "Rota",
    entityId: id,
    accountId: null,
  });
  revalidatePath(YOL);
}

export async function durakEkle(
  _prev: RotaFormState,
  formData: FormData,
): Promise<RotaFormState> {
  const actor = await requireSuperadmin();
  const rotaId = String(formData.get("rotaId") ?? "");
  const businessId = String(formData.get("businessId") ?? "");
  if (!businessId) return { error: "Bir mekan seçin." };

  const [rota, business] = await Promise.all([
    prisma.rota.findUnique({ where: { id: rotaId } }),
    prisma.business.findUnique({ where: { id: businessId }, select: { id: true, name: true } }),
  ]);
  if (!rota) return { error: "Rota bulunamadı." };
  if (!business) return { error: "Mekan bulunamadı." };

  const mevcut = await prisma.rotaDurak.findUnique({
    where: { rotaId_businessId: { rotaId, businessId } },
  });
  if (mevcut) return { error: "Bu mekan zaten bu rotada." };

  const sonSira = await prisma.rotaDurak.findFirst({
    where: { rotaId },
    orderBy: { sira: "desc" },
    select: { sira: true },
  });

  await prisma.rotaDurak.create({
    data: { rotaId, businessId, sira: (sonSira?.sira ?? -1) + 1 },
  });
  await denetimYaz(actor, "platform.rota", {
    detail: `${rota.ad} rotasına durak eklendi: ${business.name}`,
    entity: "Rota",
    entityId: rotaId,
    accountId: null,
  });
  revalidatePath(YOL);
  return { saved: "Durak eklendi." };
}

export async function durakSil(formData: FormData): Promise<void> {
  const actor = await requireSuperadmin();
  const id = String(formData.get("id") ?? "");
  const durak = await prisma.rotaDurak.findUnique({
    where: { id },
    include: { rota: true, business: { select: { name: true } } },
  });
  if (!durak) return;

  await prisma.rotaDurak.delete({ where: { id } });
  // Durak sayısı yayın sınırının altına düştüyse rota taslağa dönüyor.
  const kalan = await prisma.rotaDurak.count({ where: { rotaId: durak.rotaId } });
  const taslagaDondu = durak.rota.aktif && kalan < EN_AZ_YAYIN_DURAGI;
  if (taslagaDondu) {
    await prisma.rota.update({ where: { id: durak.rotaId }, data: { aktif: false } });
  }
  await denetimYaz(actor, "platform.rota", {
    detail: `${durak.rota.ad} rotasından durak çıkarıldı: ${durak.business.name}${taslagaDondu ? " (rota taslağa alındı)" : ""}`,
    entity: "Rota",
    entityId: durak.rotaId,
    accountId: null,
  });
  revalidatePath(YOL);
}
