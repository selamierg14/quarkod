import { NextResponse } from "next/server";
import { smsAyarliMi } from "@/lib/altyapi/sms";
import { postaAktifMi } from "@/lib/altyapi/mailer";

export const dynamic = "force-dynamic";

/**
 * Sunucu tarafında açık/kapalı olan özellikler — mobil uygulama açılışta
 * okuyor.
 *
 * Kimlik istemiyor; yalnızca "bu özellik kullanılabilir mi" bilgisini
 * veriyor, hangi sağlayıcının ya da hangi ayarın eksik olduğunu söylemiyor.
 */
export async function GET() {
  return NextResponse.json(
    {
      sms: smsAyarliMi(),
      eposta: postaAktifMi(),
      // "Şifremi unuttum" iki kanaldan biri varsa anlamlı.
      sifreKurtarma: smsAyarliMi() || postaAktifMi(),
    },
    // Ayar değişince uygulamalar en geç birkaç dakikada görsün.
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
