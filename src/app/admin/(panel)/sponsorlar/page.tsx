import { Sparkles } from "lucide-react";
import { requirePlatformSayfasi } from "@/lib/kimlik/auth";
import { prisma } from "@/lib/cekirdek/db";
import { PageHeader, Pagination, SectionCard, buttonClass } from "@/components/ui";
import { aralikMetni, cubukGosterilsinMi, sayfaDurumu, toplamSayfa } from "@/lib/cekirdek/sayfalama";
import { gunGirdisi, haftaBaslangici } from "@/lib/cekirdek/gun";
import { sponsorMu } from "@/lib/biyerlere/sponsorluk";
import { sponsorKaldir, sponsorYap } from "./actions";
import { KrediFormu } from "./KrediFormu";
import { trIcerir } from "@/lib/cekirdek/text";

export const dynamic = "force-dynamic";

export const metadata = { title: "Sponsorlar" };

/**
 * Biyerlere'nin gelir getiren iki platform kontrolü tek sayfada:
 * haftalık sponsor bannerı ve bölgesel push bildirim kredisi.
 *
 * İkisi de superadmin'e özel: sponsorluk PARA KARŞILIĞI satılan, kıt bir
 * yer (tek mekan olmalı); push kredisi de manuel ödeme karşılığı verilen
 * bir hak (bkz. hesaplar/actions.ts'teki ödeme kaydı ile aynı ilke — gerçek
 * bir ödeme sağlayıcısı entegre edilmedi, kredi burada elle tanımlanıyor).
 */
export default async function SponsorlarPage({
  searchParams,
}: {
  searchParams: Promise<{ sayfa?: string; boyut?: string; ara?: string }>;
}) {
  await requirePlatformSayfasi();
  const sorgu = await searchParams;
  const simdi = new Date();

  // Platformdaki TÜM işletmeler listeleniyordu; elli mekanda tek ekranda
  // elli satır ve elli form demekti.
  const ara = (sorgu.ara ?? "").trim().slice(0, 80);
  const kosul = ara ? { OR: trIcerir("name", ara) } : {};
  const toplam = await prisma.business.count({ where: kosul });
  const durum = sayfaDurumu(sorgu, toplam);

  // Bu haftanın sponsoru listenin hangi sayfasında olursa olsun en üstte
  // (QA tasarım: "sponsor en üstte sabit kart").
  const sponsorAdaylari = await prisma.business.findMany({
    where: { sponsorHaftasi: { not: null } },
    select: { id: true, name: true, sponsorHaftasi: true },
  });
  const buHaftaninSponsoru = sponsorAdaylari.find((b) => sponsorMu(b.sponsorHaftasi, simdi)) ?? null;

  const isletmeler = await prisma.business.findMany({
    where: kosul,
    orderBy: { name: "asc" },
    skip: durum.skip,
    take: durum.take,
    select: { id: true, name: true, sponsorHaftasi: true, pushKredisi: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        ikon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
        renk="amber"
        title="Sponsorlar ve push kredisi"
        description={`Bu haftanın pazartesisi: ${gunGirdisi(haftaBaslangici(simdi))} — hero banner'da yalnızca bu haftanın sponsoru görünür.`}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-surface px-4 py-3 shadow-card ring-1 ring-line">
        <div className="min-w-0">
          <p className="text-caption font-medium uppercase tracking-wide text-ink-faint">Bu haftanın sponsoru</p>
          <p className="truncate text-body font-semibold text-ink">
            {buHaftaninSponsoru ? buHaftaninSponsoru.name : "Bu hafta sponsor yok"}
          </p>
        </div>
        {buHaftaninSponsoru ? (
          <form action={sponsorKaldir}>
            <input type="hidden" name="businessId" value={buHaftaninSponsoru.id} />
            <button type="submit" className={buttonClass({ variant: "secondary", size: "sm" })}>
              Sponsorluğu kaldır
            </button>
          </form>
        ) : (
          <span className="text-small text-ink-muted">Listeden bir işletmeyi sponsor yapın.</span>
        )}
      </div>

      <SectionCard
        ikon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
        renk="violet"
        title="İşletmeler"
        description="Sponsor bannerı ve push kredisi tek listede."
        action={
          <form className="flex items-center gap-2" role="search">
            <input
              type="search"
              name="ara"
              defaultValue={ara}
              placeholder="İşletme ara"
              aria-label="İşletme ara"
              className="w-48 rounded-control border border-line bg-surface px-3 py-1.5 text-small outline-none focus:border-accent-500 focus:ring-2 focus:ring-accent-100"
            />
          </form>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-small">
            <thead>
              <tr className="border-b border-line text-small text-ink-faint font-semibold">
                <th className="py-2 text-left font-medium">İşletme</th>
                <th className="py-2 text-left font-medium">Sponsor (bu hafta)</th>
                <th className="py-2 text-left font-medium">Push kredisi</th>
              </tr>
            </thead>
            <tbody>
              {isletmeler.map((b) => {
                const buHaftaSponsor = sponsorMu(b.sponsorHaftasi, simdi);
                return (
                  <tr key={b.id} className="border-b border-line last:border-b-0">
                    <td className="py-2.5 pr-3 font-medium text-ink">{b.name}</td>
                    <td className="py-2.5 pr-3">
                      <form action={buHaftaSponsor ? sponsorKaldir : sponsorYap}>
                        <input type="hidden" name="businessId" value={b.id} />
                        <button
                          type="submit"
                          className={`rounded-chip px-2.5 py-1 text-caption font-medium ${
                            buHaftaSponsor
                              ? "bg-success-soft text-success-ink"
                              : "border border-line text-ink-soft hover:bg-canvas"
                          }`}
                        >
                          {buHaftaSponsor ? "✓ Bu haftanın sponsoru" : "Sponsor yap"}
                        </button>
                      </form>
                    </td>
                    <td className="py-2.5">
                      <KrediFormu businessId={b.id} bakiye={b.pushKredisi} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

      {cubukGosterilsinMi(toplam, durum.boyut) ? (
        <Pagination
          sayfa={durum.sayfa}
          toplamSayfa={toplamSayfa(toplam, durum.boyut)}
          toplamKayit={toplam}
          boyut={durum.boyut}
          aralik={aralikMetni(durum, toplam)}
          href={(s) =>
            `/admin/sponsorlar?${new URLSearchParams({
              ...(durum.boyut !== 10 ? { boyut: String(durum.boyut) } : {}),
              ...(ara ? { ara } : {}),
              sayfa: String(s),
            }).toString()}`
          }
        />
      ) : null}
      </SectionCard>
    </div>
  );
}
