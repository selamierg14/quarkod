import { NextResponse } from "next/server";
import { prisma } from "@/lib/cekirdek/db";
import { appKullaniciGerekli } from "@/lib/kimlik/app-api";
import { KUPON_AKTIF } from "@/lib/biyerlere/kupon";
import {
  SADAKAT_AKTIF,
  gorunurKuponFiltresi,
} from "@/lib/biyerlere/sadakat-ayar";

export const dynamic = "force-dynamic";

/**
 * Oturumdaki tüketicinin kendi bilgisi.
 *
 * Mobil uygulama açılışta bunu çağırıp jetonunun hâlâ geçerli olup
 * olmadığını anlıyor: 401 dönerse kullanıcıyı giriş ekranına atıyor.
 * Jetonun süresi dolmamış olsa bile hesap askıya alınmış ya da şifre
 * değişmiş olabilir — bu uç ikisini de yakalar.
 *
 * `cuzdandakiKupon` bilerek buraya da eklendi: Header'daki zil rozeti bu
 * sayıyı gösteriyor ve her sayfada (bu uç açılışta zaten çağrılıyor)
 * güncel kalması gerekiyor — ayrıca /api/app/cuzdan'ı tam listesiyle
 * çağırmak bu tek sayı için gereksiz ağırdı.
 */
export async function GET(request: Request) {
  const sonuc = await appKullaniciGerekli(request);
  if ("yanit" in sonuc) return sonuc.yanit;

  const id = sonuc.kullanici.id;

  // Uygulamadaki Cüzdan sekmesi `cuzdanVar`a bakıyor. Global kupon
  // kapalıyken (bkz. lib/biyerlere/kupon.ts) sekme yalnızca kullanıcının
  // elinde gösterilecek bir şey varsa açılıyor: sadakati açık bir mekana
  // gitmiş ya da sadakat kuponu kazanmış (bkz. sadakat-ayar.ts).
  const kuponTuru = gorunurKuponFiltresi(KUPON_AKTIF);
  const [cuzdandakiKupon, sadakatliZiyaret, sadakatKuponu] = await Promise.all([
    prisma.coupon.count({
      where: {
        appUserId: id,
        used: false,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        ...kuponTuru,
      },
    }),
    KUPON_AKTIF || !SADAKAT_AKTIF
      ? Promise.resolve(null)
      : prisma.appVisit.findFirst({
          where: { appUserId: id, business: { sadakatAktif: true } },
          select: { id: true },
        }),
    KUPON_AKTIF || !SADAKAT_AKTIF
      ? Promise.resolve(null)
      : prisma.coupon.findFirst({
          where: { appUserId: id, ...kuponTuru },
          select: { id: true },
        }),
  ]);
  const cuzdanVar =
    KUPON_AKTIF || sadakatliZiyaret !== null || sadakatKuponu !== null;

  return NextResponse.json({
    // Cüzdan yokken sayaç HİÇ gönderilmiyor: 0 göndermek, uygulamada
    // "kupon kazanabilirsin ama hiç kazanmadın" diyen bir sayaç çizdirirdi.
    kullanici: {
      ...sonuc.kullanici,
      cuzdanVar,
      ...(cuzdanVar ? { cuzdandakiKupon } : {}),
    },
  });
}
