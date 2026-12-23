import {
  Eye,
  Heart,
  MapPin,
  MessageSquare,
  Navigation,
  Star,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { DonemOzeti as Ozet } from "@/lib/biyerlere/biyerlere-istatistik";
import { degisimHesapla, degisimMetni } from "@/lib/biyerlere/degisim";

type Satir = {
  Ikon: LucideIcon;
  etiket: string;
  simdi: number;
  onceki: number;
  ipucu: string;
};

/**
 * Biyerlere'nin bu işletmeye son 30 günde ne getirdiği, önceki 30 günle
 * yan yana.
 *
 * Panonun "Biyerlere bu hafta" kartı hızlı bir bakış; bu ekran işletmenin
 * "uygulamada olmak bana ne kazandırıyor" sorusunun cevabı. Değişimin
 * rengi yalnızca yönü söylüyor, iyi/kötü yargısı vermiyor: görüntülenme
 * düşüşü mevsimsel de olabilir.
 */
export function DonemOzeti({ ozet }: { ozet: Ozet }) {
  const { simdi, onceki } = ozet;
  const satirlar: Satir[] = [
    {
      Ikon: Eye,
      etiket: "Sayfa görüntülenme",
      simdi: simdi.goruntuleme,
      onceki: onceki.goruntuleme,
      ipucu: "Mekan sayfanızın uygulamada ve sitede açılma sayısı",
    },
    {
      Ikon: Navigation,
      etiket: "Yol tarifi",
      simdi: simdi.yolTarifi,
      onceki: onceki.yolTarifi,
      ipucu: "Size gelmek için yol tarifine basanlar",
    },
    {
      Ikon: MapPin,
      etiket: "Doğrulanmış ziyaret",
      simdi: simdi.ziyaret,
      onceki: onceki.ziyaret,
      ipucu: "Masadaki karekodu uygulamadan okutanlar",
    },
    {
      Ikon: Users,
      etiket: "Farklı ziyaretçi",
      simdi: simdi.ziyaretci,
      onceki: onceki.ziyaretci,
      ipucu: "Bu ziyaretleri yapan farklı kişi sayısı",
    },
    {
      Ikon: Heart,
      etiket: "Yeni favori",
      simdi: simdi.yeniFavori,
      onceki: onceki.yeniFavori,
      ipucu: "Sizi favorilerine ekleyenler",
    },
    {
      Ikon: MessageSquare,
      etiket: "Uygulama yorumu",
      simdi: simdi.yeniYorum,
      onceki: onceki.yeniYorum,
      ipucu: "Biyerlere'den gelen yorum ve puanlar",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {satirlar.map((s) => {
          const d = degisimHesapla(s.simdi, s.onceki);
          const yon =
            d.tur === "ayni"
              ? "text-ink-faint"
              : (d.tur === "yuzde" && d.yuzde < 0) ||
                  (d.tur === "adet" && d.fark < 0)
                ? "text-warning-ink"
                : "text-success-ink";
          return (
            <li
              key={s.etiket}
              className="rounded-control border border-line bg-surface p-3"
              title={s.ipucu}
            >
              <div className="flex items-center gap-2 text-small text-ink-muted">
                <s.Ikon className="h-4 w-4 text-ink-faint" aria-hidden="true" />
                {s.etiket}
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-[22px] font-semibold tabular text-ink">
                  {s.simdi.toLocaleString("tr-TR")}
                </span>
                <span className={`text-caption font-medium tabular ${yon}`}>
                  {degisimMetni(d)}
                </span>
              </div>
              <p className="mt-0.5 text-caption text-ink-faint tabular">
                önceki {ozet.gun} gün: {s.onceki.toLocaleString("tr-TR")}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-ink-muted">
        <span className="flex items-center gap-1.5">
          <Star className="h-4 w-4 text-ink-faint" aria-hidden="true" />
          Ortalama puan (son {ozet.gun} gün):{" "}
          <span className="font-semibold tabular text-ink">
            {simdi.ortalamaPuan !== null ? simdi.ortalamaPuan.toFixed(1) : "—"}
          </span>
        </span>
        <span className="flex items-center gap-1.5">
          <Heart className="h-4 w-4 text-ink-faint" aria-hidden="true" />
          Toplam favori:{" "}
          <span className="font-semibold tabular text-ink">
            {ozet.toplamFavori.toLocaleString("tr-TR")}
          </span>
        </span>
      </p>
    </div>
  );
}
