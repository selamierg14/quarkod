import { NextResponse } from "next/server";
import { prisma } from "@/lib/cekirdek/db";
import { apiHata, appKullaniciOku, govdeOku, metin } from "@/lib/kimlik/app-api";
import { SINIRLAR, hizSiniriMesaji, hizSiniriUygula, istekKimligi } from "@/lib/kimlik/hiz-siniri";
import { SIKAYET_SEBEPLERI, sikayetSebebiMi } from "@/lib/biyerlere/sikayet";

export const dynamic = "force-dynamic";

/**
 * Doğrulanmış yorum şikayeti (App Store 1.2).
 *
 * GİRİŞSİZ DE AÇIK: yorumu gören herkes şikayet edebilmeli. Şikayet eden
 * giriş yapmışsa kimliği kullanıcı, değilse IP özeti; ikisi de yalnızca
 * "aynı kişi iki kez saymasın" ve hız sınırı için.
 *
 * Kayıt denetim kaydına, `accountId` BOŞ olarak yazılıyor: şikayeti
 * yalnızca platform yöneticisi görüyor. İşletmenin, kendisi hakkındaki
 * yorumu kimin şikayet ettiğini ya da hangi yorumların şikayet edildiğini
 * görmesi, moderasyonu baskı aracına çevirirdi.
 *
 * Şikayet edenin adı kayda yazılmıyor ("Biyerlere kullanıcısı"): kayıt
 * moderasyon için, kişileri izlemek için değil.
 */
export async function POST(request: Request) {
  const kullanici = await appKullaniciOku(request);

  const sinir = await hizSiniriUygula(SINIRLAR.sikayet, kullanici?.id ?? null);
  if (!sinir.izin) return apiHata(hizSiniriMesaji(sinir), 429);

  const govde = await govdeOku(request);
  if (!govde) return apiHata("İstek gövdesi okunamadı.", 400);

  const yorumId = metin(govde, "yorumId");
  if (!yorumId || yorumId.length > 64) return apiHata("Yorum bilgisi eksik.", 400);
  if (!sikayetSebebiMi(govde.sebep)) return apiHata("Bir şikayet sebebi seç.", 400);
  const sebep = govde.sebep;

  // Yalnızca herkese açık gösterilen yorumlar şikayet edilebiliyor; aksi
  // halde uç, var olan geri bildirim kimliklerini yoklamak için
  // kullanılabilirdi.
  const yorum = await prisma.feedback.findFirst({
    where: { id: yorumId, appUserId: { not: null }, comment: { not: null } },
    select: { id: true, comment: true, business: { select: { name: true } } },
  });
  if (!yorum) return apiHata("Yorum bulunamadı.", 404);

  const kimlik = await istekKimligi(kullanici?.id ?? null);

  await prisma.auditLog.create({
    data: {
      accountId: null,
      actorId: kimlik || null,
      actorName: "Biyerlere kullanıcısı",
      actorRole: "biyerlere",
      action: "biyerlere.sikayet",
      entity: "feedback",
      entityId: yorum.id,
      detail: `${yorum.business.name} · ${SIKAYET_SEBEPLERI[sebep]} · "${(yorum.comment ?? "").slice(0, 200)}"`.slice(0, 500),
    },
  });

  return NextResponse.json({ ok: true });
}
