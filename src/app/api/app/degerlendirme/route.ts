import { NextResponse, after } from "next/server";
import { prisma } from "@/lib/cekirdek/db";
import { apiHata, appKullaniciGerekli, govdeOku, metin } from "@/lib/kimlik/app-api";
import { SINIRLAR, hizSiniriMesaji, hizSiniriUygula } from "@/lib/kimlik/hiz-siniri";
import { hesapAktifMi } from "@/lib/isletme/abonelik";
import { vardiyaHesapla } from "@/lib/personel/vardiya";
import { foldTr } from "@/lib/cekirdek/text";
import { notifyLowRating } from "@/lib/altyapi/mail";
import { ANKET_KATILIM_PUANI } from "@/lib/biyerlere/ziyaret";
import {
  EN_UZUN_YORUM,
  degerlendirmeDurumu,
  degerlendirmeRedMesaji,
  gecerliPuanMi,
  kategoriPuanlariniSuz,
} from "@/lib/biyerlere/degerlendirme";

export const dynamic = "force-dynamic";

/**
 * Doğrulanmış ziyaretin değerlendirmesi — uygulama içi puan ve yorum.
 *
 * Kurallar lib/biyerlere/degerlendirme.ts'te. Kayıt, web anketinin
 * yazdığı `Feedback` satırının aynısı: işletme panelde iki kaynağı ayırt
 * etmeden görüyor, düşük puan bildirimi ve vardiya kırılımı aynı şekilde
 * çalışıyor. Fark yalnızca kimlik: burada kişi her zaman belli ve ziyareti
 * GPS + QR ile doğrulanmış.
 */

/** Ziyareti, sahibini ve mekanın aktif kategorilerini birlikte getirir. */
async function ziyaretiGetir(ziyaretId: string, appUserId: string) {
  if (!ziyaretId || ziyaretId.length > 64) return null;
  const ziyaret = await prisma.appVisit.findFirst({
    where: { id: ziyaretId, appUserId },
    select: {
      id: true,
      createdAt: true,
      tableId: true,
      business: {
        select: {
          id: true,
          name: true,
          account: true,
          categories: {
            where: { active: true },
            orderBy: { sortOrder: "asc" },
            select: { name: true },
          },
          vardiyaSabahAktif: true,
          vardiyaSabahSaat: true,
          vardiyaOgleAktif: true,
          vardiyaOgleSaat: true,
          vardiyaAksamAktif: true,
          vardiyaAksamSaat: true,
          vardiyaGeceAktif: true,
          vardiyaGeceSaat: true,
        },
      },
    },
  });
  if (!ziyaret) return null;

  // "Bu ziyaret değerlendirildi mi": ziyaretten sonra aynı kişinin aynı
  // mekana yazdığı bir geri bildirim var mı. Ayrı bir bağ sütunu açmadan
  // (paylaşılan veritabanına göç gerekmeden) aynı soruyu cevaplıyor.
  const onceki = await prisma.feedback.findFirst({
    where: { appUserId, businessId: ziyaret.business.id, createdAt: { gte: ziyaret.createdAt } },
    select: { id: true },
  });
  return { ziyaret, zatenDegerlendirildi: Boolean(onceki) };
}

/** Değerlendirme formunun içeriği: mekan adı, kategoriler, izin durumu. */
export async function GET(request: Request) {
  const oturum = await appKullaniciGerekli(request);
  if ("yanit" in oturum) return oturum.yanit;

  const ziyaretId = new URL(request.url).searchParams.get("ziyaretId") ?? "";
  const bulunan = await ziyaretiGetir(ziyaretId, oturum.kullanici.id);
  if (!bulunan) return apiHata("Ziyaret bulunamadı.", 404);

  const { ziyaret, zatenDegerlendirildi } = bulunan;
  const durum = degerlendirmeDurumu(ziyaret.createdAt, new Date(), zatenDegerlendirildi);

  return NextResponse.json({
    mekanAdi: ziyaret.business.name,
    kategoriler: ziyaret.business.categories.map((k) => k.name),
    izin: durum.izin,
    mesaj: durum.izin ? null : degerlendirmeRedMesaji(durum.neden),
  });
}

/** Değerlendirmeyi kaydeder. */
export async function POST(request: Request) {
  const oturum = await appKullaniciGerekli(request);
  if ("yanit" in oturum) return oturum.yanit;
  const appUserId = oturum.kullanici.id;

  const sinir = await hizSiniriUygula(SINIRLAR.yazma, appUserId);
  if (!sinir.izin) return apiHata(hizSiniriMesaji(sinir), 429);

  const govde = await govdeOku(request);
  if (!govde) return apiHata("İstek gövdesi okunamadı.", 400);

  const puan = govde.puan;
  if (!gecerliPuanMi(puan)) return apiHata("1 ile 5 arasında bir puan ver.", 400);

  const bulunan = await ziyaretiGetir(metin(govde, "ziyaretId"), appUserId);
  if (!bulunan) return apiHata("Ziyaret bulunamadı.", 404);
  const { ziyaret, zatenDegerlendirildi } = bulunan;
  const mekan = ziyaret.business;

  if (!hesapAktifMi(mekan.account)) return apiHata("Bu mekan şu an değerlendirme almıyor.", 409);

  const simdi = new Date();
  const durum = degerlendirmeDurumu(ziyaret.createdAt, simdi, zatenDegerlendirildi);
  if (!durum.izin) return apiHata(degerlendirmeRedMesaji(durum.neden), 409);

  const kategoriPuanlari = kategoriPuanlariniSuz(
    govde.kategoriPuanlari,
    mekan.categories.map((k) => k.name),
  );
  const yorum = metin(govde, "yorum").trim().slice(0, EN_UZUN_YORUM);

  const geriBildirim = await prisma.feedback.create({
    data: {
      businessId: mekan.id,
      tableId: ziyaret.tableId,
      appUserId,
      overallRating: puan,
      categoryRatings: Object.keys(kategoriPuanlari).length ? JSON.stringify(kategoriPuanlari) : null,
      comment: yorum || null,
      commentSearch: yorum ? foldTr(yorum) : null,
      shift: vardiyaHesapla(simdi, mekan),
    },
    select: { id: true },
  });

  // Web anketiyle aynı: bildirim ve puan yanıtı bekletmiyor.
  after(async () => {
    await notifyLowRating(geriBildirim.id).catch((error) => {
      console.error("[bildirim] beklenmeyen hata:", error);
    });
    await prisma.appUser
      .update({ where: { id: appUserId }, data: { puan: { increment: ANKET_KATILIM_PUANI } } })
      .catch((error) => {
        console.error("[biyerlere] değerlendirme puanı yazılamadı:", error);
      });
  });

  return NextResponse.json({ ok: true, kazanilanPuan: ANKET_KATILIM_PUANI });
}
