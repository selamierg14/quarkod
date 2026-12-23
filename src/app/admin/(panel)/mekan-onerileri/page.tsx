import { Lightbulb } from "lucide-react";
import { requirePlatformSayfasi } from "@/lib/kimlik/auth";
import { prisma } from "@/lib/cekirdek/db";
import { Badge, EmptyState, PageHeader, SectionCard, buttonClass, formatDateTime } from "@/components/ui";
import type { BadgeTone } from "@/components/ui/Badge";
import { oneriDurumuDegistir } from "./actions";
import { ONERI_DURUMLARI, type OneriDurumu, oneriDurumuMu } from "./durumlar";

export const dynamic = "force-dynamic";

export const metadata = { title: "Mekan önerileri" };

const TON: Record<OneriDurumu, BadgeTone> = {
  yeni: "uyari",
  iletisimde: "bilgi",
  eklendi: "basari",
  uygun_degil: "notr",
};

/**
 * Biyerlere kullanıcılarının "bu mekan uygulamada yok" önerileri.
 *
 * Aynı mekan farklı yazımlarla birden çok kez önerilebiliyor; liste ada
 * göre gruplanmıyor ama en çok önerilen adlar üstte özetleniyor — hangi
 * kafeyle önce konuşulacağının cevabı orası.
 */
export default async function MekanOnerileriPage() {
  await requirePlatformSayfasi();

  const [oneriler, enCok] = await Promise.all([
    prisma.mekanOnerisi.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, ad: true, semt: true, not: true, durum: true, createdAt: true },
    }),
    prisma.mekanOnerisi.groupBy({
      by: ["ad"],
      where: { durum: { in: ["yeni", "iletisimde"] } },
      _count: { _all: true },
      orderBy: { _count: { ad: "desc" } },
      take: 10,
    }),
  ]);

  const bekleyen = oneriler.filter((o) => o.durum === "yeni").length;
  const tekrarlanan = enCok.filter((g) => g._count._all > 1);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        ikon={<Lightbulb className="h-4 w-4" aria-hidden="true" />}
        title="Mekan önerileri"
        description="Kullanıcılar aramada sonuç bulamayınca uygulamadan önerdiği mekanlar. Hangi kafelerle konuşacağını buradan seç."
      />

      {tekrarlanan.length > 0 ? (
        <SectionCard title="En çok önerilenler" description="Açık önerilerde aynı adla gelenler.">
          <ul className="flex flex-wrap gap-2">
            {tekrarlanan.map((g) => (
              <li key={g.ad}>
                <Badge tone="vurgu">
                  {g.ad} · <span className="tabular">{g._count._all}</span>
                </Badge>
              </li>
            ))}
          </ul>
        </SectionCard>
      ) : null}

      <SectionCard
        title={bekleyen > 0 ? `${bekleyen} yeni öneri` : "Yeni öneri yok"}
        description="Son 200 öneri, en yeni üstte."
        padded={false}
      >
        {oneriler.length === 0 ? (
          <div className="p-5">
            <EmptyState baslik="Henüz öneri yok">
              Kullanıcı Keşfet&apos;te aradığı mekanı bulamayınca &quot;Öner&quot; dediğinde burada görünür.
            </EmptyState>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {oneriler.map((o) => {
              const durum: OneriDurumu = oneriDurumuMu(o.durum) ? o.durum : "yeni";
              return (
                <li key={o.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink">{o.ad}</span>
                      {o.semt ? <span className="text-ink-muted">· {o.semt}</span> : null}
                      <Badge tone={TON[durum]}>{ONERI_DURUMLARI[durum]}</Badge>
                    </div>
                    {o.not ? <p className="mt-1 text-body text-ink-soft">{o.not}</p> : null}
                    <p className="mt-1 text-caption text-ink-faint">{formatDateTime(o.createdAt)}</p>
                  </div>
                  <form action={oneriDurumuDegistir} className="flex shrink-0 items-center gap-2">
                    <input type="hidden" name="id" value={o.id} />
                    <label className="sr-only" htmlFor={`durum-${o.id}`}>
                      Durum
                    </label>
                    <select
                      id={`durum-${o.id}`}
                      name="durum"
                      defaultValue={durum}
                      className="h-8 rounded-md border border-line bg-surface px-2 text-body"
                    >
                      {Object.entries(ONERI_DURUMLARI).map(([deger, ad]) => (
                        <option key={deger} value={deger}>
                          {ad}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className={buttonClass({ variant: "secondary", size: "sm" })}>
                      Kaydet
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
