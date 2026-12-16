import { prisma } from "@/lib/cekirdek/db";
import { dataUrlCoz } from "@/lib/isletme/gorsel-adres";
import { GALERI_TIPLERI } from "@/lib/biyerlere/galeri";

/**
 * Mekan galerisi fotoğrafı.
 *
 * Logo/afiş rotalarıyla aynı desen, tek farkla: fotoğraflar DEĞİŞMİYOR
 * (düzenleme = sil + yeniden yükle), yani adres kimliğin kendisi ve
 * sonsuza kadar önbelleklenebilir. Sürüm özeti için 8 fotoğrafın
 * tamamını (megabaytlarca data URI) detay sorgusunda çekmek gerekmiyor.
 *
 * Yalnızca JPEG/PNG/WebP sunuluyor: SVG kendi alan adımızdan
 * `image/svg+xml` olarak sunulursa betik çalıştırabilir.
 *
 * Kimlik doğrulaması yok — galeri herkese açık mekan sayfasında.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id || id.length > 64) return new Response("Bulunamadı", { status: 404 });

  const foto = await prisma.mekanFotografi.findUnique({ where: { id }, select: { veri: true } });
  const cozum = foto ? dataUrlCoz(foto.veri) : null;
  if (!cozum || !(GALERI_TIPLERI as readonly string[]).includes(cozum.tip)) {
    return new Response("Bulunamadı", { status: 404 });
  }

  return new Response(new Uint8Array(cozum.baytlar), {
    headers: {
      "Content-Type": cozum.tip,
      "Content-Length": String(cozum.baytlar.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
