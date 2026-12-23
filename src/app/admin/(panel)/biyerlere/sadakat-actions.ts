"use server";

import { revalidatePath } from "next/cache";
import { canAccessBusiness, requireYazma } from "@/lib/kimlik/auth";
import { prisma } from "@/lib/cekirdek/db";
import { denetimYaz } from "@/lib/rapor/denetim";
import { KUPON_AKTIF } from "@/lib/biyerlere/kupon";
import { kuponKoduGecerliMi } from "@/lib/biyerlere/kupon-kod";
import {
  EN_AZ_ESIK,
  EN_COK_ESIK,
  EN_UZUN_ODUL,
  SADAKAT_KUPON_ONEKI,
  SADAKAT_AKTIF,
  gecerliEsikMi,
  yeniBaslangic,
} from "@/lib/biyerlere/sadakat-ayar";
import { EN_FAZLA_FOTOGRAF, galeriVerisiDogrula } from "@/lib/biyerlere/galeri";
import {
  SINIRLAR,
  hizSiniriIsaretle,
  hizSiniriKontrol,
  hizSiniriMesaji,
} from "@/lib/kimlik/hiz-siniri";

const YOL = "/admin/biyerlere";

export type SadakatFormState = { error?: string; saved?: string };
export type KuponFormState = {
  error?: string;
  kabul?: { indirim: string; musteri: string | null };
};
export type GaleriFormState = { error?: string; saved?: string };

/**
 * Sadakat damga kartı ayarı — açık/kapalı, eşik, ödül adı.
 *
 * Başlangıç anı kurala göre (bkz. lib/biyerlere/sadakat-ayar.ts →
 * yeniBaslangic): açınca ŞİMDİ, açık kalırken korunuyor, kapatınca
 * siliniyor. Böylece işletme sadakati açtığı gün geçmiş ziyaretlerden
 * kupon yağmuruna tutulmuyor, eşiği değiştirince de müşterinin damgaları
 * kaybolmuyor.
 */
export async function sadakatAyarla(
  _prev: SadakatFormState,
  formData: FormData,
): Promise<SadakatFormState> {
  const user = await requireYazma();
  // Özellik kapalıyken eski bir sekmeden ya da elle gönderilen form da
  // ayarı değiştiremesin (bkz. SADAKAT_AKTIF).
  if (!SADAKAT_AKTIF) return { error: "Sadakat kartı şu an kullanılamıyor." };
  const id = String(formData.get("id") ?? "");
  if (!(await canAccessBusiness(user, id))) return { error: "Yetkiniz yok." };

  const aktif = formData.get("sadakatAktif") === "on";
  const esik = Number(String(formData.get("sadakatEsik") ?? "").trim());
  const odul = String(formData.get("sadakatOdul") ?? "").trim();

  if (!gecerliEsikMi(esik)) {
    return {
      error: `Eşik ${EN_AZ_ESIK} ile ${EN_COK_ESIK} arasında bir tam sayı olmalı.`,
    };
  }
  if (odul.length > EN_UZUN_ODUL) {
    return { error: `Ödül adı en fazla ${EN_UZUN_ODUL} karakter olabilir.` };
  }
  if (aktif && !odul) {
    return {
      error: "Müşteriye ne vereceğinizi yazın (ör. Ücretsiz filtre kahve).",
    };
  }

  const onceki = await prisma.business.findUnique({
    where: { id },
    select: { name: true, sadakatAktif: true, sadakatBaslangic: true },
  });
  if (!onceki) return { error: "İşletme bulunamadı." };

  await prisma.business.update({
    where: { id },
    data: {
      sadakatAktif: aktif,
      sadakatEsik: esik,
      sadakatOdul: odul || null,
      sadakatBaslangic: yeniBaslangic(
        onceki.sadakatAktif,
        onceki.sadakatBaslangic,
        aktif,
        new Date(),
      ),
    },
  });

  await denetimYaz(user, "biyerlere.sadakat", {
    entity: "business",
    entityId: id,
    detail: aktif
      ? `${onceki.name}: sadakat açık — ${esik} ziyarette bir "${odul}"`
      : `${onceki.name}: sadakat kapalı`,
  });

  revalidatePath(YOL);
  if (aktif && !onceki.sadakatAktif) {
    return {
      saved:
        "Sadakat kartı açıldı. Bugünden itibaren yapılan ziyaretler damga sayılacak.",
    };
  }
  return {
    saved: aktif ? "Sadakat ayarı kaydedildi." : "Sadakat kartı kapatıldı.",
  };
}

/**
 * Kasada müşterinin gösterdiği 8 haneli kodu doğrular ve kuponu yakar.
 *
 * Kod kuponun kimliğinden ve 15 dakikalık zaman penceresinden türetildiği
 * için (bkz. lib/biyerlere/kupon-kod.ts) personelin elinde yalnızca kod
 * var; kupon, işletmenin kullanılmamış kuponları arasında kodu tutan
 * olarak bulunuyor. Tarama işletmeyle sınırlı ve sabit sürede yapılan
 * karşılaştırmayla.
 *
 * Yalnızca HATALI denemeler sayılıyor: yoğun bir kafede her başarılı
 * okutmayı saymak personeli kendi kotasıyla kilitlerdi.
 */
export async function kuponKullan(
  _prev: KuponFormState,
  formData: FormData,
): Promise<KuponFormState> {
  const user = await requireYazma();
  const businessId = String(formData.get("businessId") ?? "");
  if (!(await canAccessBusiness(user, businessId)))
    return { error: "Yetkiniz yok." };

  const kod = String(formData.get("kod") ?? "")
    .replace(/[\s-]/g, "")
    .toUpperCase();
  if (kod.length !== 8) return { error: "Kod 8 karakter olmalı." };

  const kota = await hizSiniriKontrol(SINIRLAR.kuponKodu, user.id);
  if (!kota.izin) return { error: hizSiniriMesaji(kota) };

  const simdi = new Date();
  const adaylar = await prisma.coupon.findMany({
    where: {
      businessId,
      used: false,
      appUserId: { not: null },
      OR: [{ expiresAt: null }, { expiresAt: { gt: simdi } }],
      ...(KUPON_AKTIF ? {} : { code: { startsWith: SADAKAT_KUPON_ONEKI } }),
    },
    orderBy: { createdAt: "desc" },
    take: 2000,
    select: { id: true, discount: true, appUser: { select: { name: true } } },
  });

  const kupon = adaylar.find((k) => kuponKoduGecerliMi(k.id, kod, simdi));
  if (!kupon) {
    await hizSiniriIsaretle(SINIRLAR.kuponKodu, user.id);
    return {
      error:
        "Kod geçersiz ya da süresi dolmuş. Müşteriden cüzdanındaki kodu yenilemesini isteyin.",
    };
  }

  // used:false koşulu: iki kasa aynı anda okutursa yalnızca biri geçer.
  const sonuc = await prisma.coupon.updateMany({
    where: { id: kupon.id, used: false },
    data: { used: true, usedAt: simdi, usedByUserId: user.id },
  });
  if (sonuc.count === 0) return { error: "Bu kupon az önce kullanıldı." };

  await denetimYaz(user, "biyerlere.kupon.kullan", {
    entity: "coupon",
    entityId: kupon.id,
    detail: `${kupon.discount}${kupon.appUser ? ` · ${kupon.appUser.name}` : ""}`,
  });

  return {
    kabul: { indirim: kupon.discount, musteri: kupon.appUser?.name ?? null },
  };
}

async function galeriYetkisi(formData: FormData) {
  const user = await requireYazma();
  const businessId = String(formData.get("businessId") ?? "");
  if (!(await canAccessBusiness(user, businessId))) return null;
  return { user, businessId };
}

/** Galeriye fotoğraf ekler (en fazla EN_FAZLA_FOTOGRAF). */
export async function fotografEkle(
  _prev: GaleriFormState,
  formData: FormData,
): Promise<GaleriFormState> {
  const yetki = await galeriYetkisi(formData);
  if (!yetki) return { error: "Yetkiniz yok." };

  const veri = String(formData.get("veri") ?? "");
  const dogrulama = galeriVerisiDogrula(veri);
  if (!dogrulama.ok) return { error: dogrulama.hata };

  const mevcut = await prisma.mekanFotografi.aggregate({
    where: { businessId: yetki.businessId },
    _count: { _all: true },
    _max: { sira: true },
  });
  if (mevcut._count._all >= EN_FAZLA_FOTOGRAF) {
    return {
      error: `En fazla ${EN_FAZLA_FOTOGRAF} fotoğraf eklenebilir. Önce birini silin.`,
    };
  }

  await prisma.mekanFotografi.create({
    data: {
      businessId: yetki.businessId,
      veri,
      sira: (mevcut._max.sira ?? -1) + 1,
    },
  });
  await denetimYaz(yetki.user, "biyerlere.galeri", {
    entity: "business",
    entityId: yetki.businessId,
    detail: "Galeriye fotoğraf eklendi",
  });

  revalidatePath(YOL);
  return { saved: "Fotoğraf eklendi." };
}

/** Galeriden fotoğraf siler. */
export async function fotografSil(formData: FormData): Promise<void> {
  const yetki = await galeriYetkisi(formData);
  if (!yetki) return;
  const id = String(formData.get("fotoId") ?? "");
  // businessId koşulu kiracı sınırı: başka işletmenin fotoğrafı silinemez.
  const sonuc = await prisma.mekanFotografi.deleteMany({
    where: { id, businessId: yetki.businessId },
  });
  if (sonuc.count > 0) {
    await denetimYaz(yetki.user, "biyerlere.galeri", {
      entity: "business",
      entityId: yetki.businessId,
      detail: "Galeriden fotoğraf silindi",
    });
  }
  revalidatePath(YOL);
}

/** Fotoğrafı bir öne/arkaya taşır — komşusuyla sırasını değiştirir. */
export async function fotografTasi(formData: FormData): Promise<void> {
  const yetki = await galeriYetkisi(formData);
  if (!yetki) return;
  const id = String(formData.get("fotoId") ?? "");
  const yon = formData.get("yon") === "ileri" ? 1 : -1;

  const liste = await prisma.mekanFotografi.findMany({
    where: { businessId: yetki.businessId },
    orderBy: [{ sira: "asc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  const i = liste.findIndex((f) => f.id === id);
  const j = i + yon;
  if (i < 0 || j < 0 || j >= liste.length) return;

  [liste[i], liste[j]] = [liste[j], liste[i]];
  // Sıralar 0..n-1 olarak yeniden yazılıyor: eşit `sira` değerleri
  // (eski kayıtlar) bir kez düzelince taşıma her zaman tutarlı.
  await prisma.$transaction(
    liste.map((f, sira) =>
      prisma.mekanFotografi.update({ where: { id: f.id }, data: { sira } }),
    ),
  );
  revalidatePath(YOL);
}
