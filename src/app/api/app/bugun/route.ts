import { NextResponse, type NextRequest } from "next/server";
import { bugunGetir } from "@/lib/biyerlere/bugun";
import { koordinatCoz } from "@/lib/biyerlere/mekan";

export const dynamic = "force-dynamic";

/**
 * Keşfet'in "Bugün" bölümü — çevrede şu an geçerli indirimler ve yaklaşan
 * etkinlikler (bkz. lib/biyerlere/bugun.ts).
 *
 * Açık uç: girişsiz kullanıcı da görüyor, kişisel veri dönmüyor. Konum
 * isteğe bağlı; verilirse mesafe hesaplanıyor ve 20 km dışı eleniyor.
 * Konum yalnızca bu hesap için kullanılıyor, saklanmıyor.
 */
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const konum = koordinatCoz(p.get("enlem") ?? "", p.get("boylam") ?? "") ?? null;

  const bugun = await bugunGetir(konum);
  return NextResponse.json(bugun, {
    // İndirimler saat bazında bitiyor; kısa önbellek yeterli.
    headers: { "Cache-Control": "private, max-age=60" },
  });
}
