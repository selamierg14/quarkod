import { NextResponse } from "next/server";
import { prisma } from "@/lib/cekirdek/db";
import { apiHata, appKullaniciGerekli, govdeOku, metin } from "@/lib/kimlik/app-api";
import { SINIRLAR, hizSiniriMesaji, hizSiniriUygula } from "@/lib/kimlik/hiz-siniri";

export const dynamic = "force-dynamic";

/**
 * "Bu mekan Biyerlere'de yok" önerisi.
 *
 * Aramada sonuç çıkmadığında kullanıcıya boş ekran yerine bir eylem
 * veriyor; platform da hangi kafelerle konuşacağını buradan görüyor
 * (panel → Mekan önerileri).
 *
 * Giriş istiyor ve günlük sınırlı: girişsiz ve sınırsız olsaydı tabloyu
 * çöple doldurmak bir döngü kadar kolay olurdu. Metinler kısa tutuluyor ve
 * yalnızca platform yöneticisine gösteriliyor, herkese açık değil.
 */

const EN_UZUN_AD = 80;
const EN_UZUN_SEMT = 60;
const EN_UZUN_NOT = 300;

export async function POST(request: Request) {
  const oturum = await appKullaniciGerekli(request);
  if ("yanit" in oturum) return oturum.yanit;

  const govde = await govdeOku(request);
  if (!govde) return apiHata("İstek gövdesi okunamadı.", 400);

  const ad = metin(govde, "ad").trim();
  const semt = metin(govde, "semt").trim();
  const not = metin(govde, "not").trim();
  if (ad.length < 2) return apiHata("Mekanın adını yaz.", 400);
  if (ad.length > EN_UZUN_AD || semt.length > EN_UZUN_SEMT || not.length > EN_UZUN_NOT) {
    return apiHata("Öneri çok uzun.", 400);
  }

  const sinir = await hizSiniriUygula(SINIRLAR.mekanOneri, oturum.kullanici.id);
  if (!sinir.izin) return apiHata(hizSiniriMesaji(sinir), 429);

  await prisma.mekanOnerisi.create({
    data: {
      ad,
      semt: semt || null,
      not: not || null,
      appUserId: oturum.kullanici.id,
    },
  });

  return NextResponse.json({ alindi: true }, { status: 201 });
}
