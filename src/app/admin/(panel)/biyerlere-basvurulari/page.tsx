import { requirePlatformSayfasi } from "@/lib/kimlik/auth";
import { prisma } from "@/lib/cekirdek/db";
import { Badge, EmptyState, PageHeader, SectionCard, buttonClass, formatDateTime } from "@/components/ui";
import type { BadgeTone } from "@/components/ui/Badge";
import {
  BASVURU_DURUMLARI,
  EN_UZUN_KARAR_NOTU,
  type BasvuruDurumu,
  basvuruDurumuMu,
} from "@/lib/biyerlere/basvuru";
import { basvuruyuOnayla, basvuruyuReddet } from "./actions";

export const dynamic = "force-dynamic";

export const metadata = { title: "Biyerlere başvuruları" };

const TON: Record<BasvuruDurumu, BadgeTone> = {
  bekliyor: "uyari",
  onaylandi: "basari",
  reddedildi: "notr",
};

/**
 * İşletmelerin Biyerlere'de listelenme başvuruları (yalnızca platform).
 *
 * Onay hesabın sahiplerine Keşfet modülünü açıyor; mekan, konumu ve
 * bilgileri girildiği anda uygulamada görünmeye başlıyor. Reddederken
 * yazılan gerekçe sahibin ekranında görünüyor — "neden" bilmeden yeniden
 * başvuran aynı eksikle gelirdi.
 */
export default async function BiyerlereBasvurulariPage() {
  await requirePlatformSayfasi();

  const basvurular = await prisma.biyerlereBasvurusu.findMany({
    orderBy: [{ durum: "asc" }, { createdAt: "desc" }],
    take: 200,
    select: {
      id: true,
      durum: true,
      not: true,
      kararNotu: true,
      createdAt: true,
      kararAt: true,
      account: {
        select: {
          name: true,
          active: true,
          plan: true,
          businesses: { select: { id: true, name: true, address: true }, orderBy: { name: "asc" } },
          users: { where: { role: "owner" }, select: { name: true, email: true }, take: 2 },
        },
      },
    },
  });

  // "bekliyor" alfabede ortada; elle öne alınıyor.
  const sirali = [
    ...basvurular.filter((b) => b.durum === "bekliyor"),
    ...basvurular.filter((b) => b.durum !== "bekliyor"),
  ];
  const bekleyen = basvurular.filter((b) => b.durum === "bekliyor").length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Biyerlere başvuruları"
        description="Panel kullanan işletmelerin Biyerlere'de listelenme başvuruları. Onay, hesabın Keşfet modülünü açar."
      />

      <SectionCard
        title={bekleyen > 0 ? `${bekleyen} başvuru bekliyor` : "Bekleyen başvuru yok"}
        description="Son 200 başvuru; bekleyenler üstte."
        padded={false}
      >
        {sirali.length === 0 ? (
          <div className="p-5">
            <EmptyState baslik="Henüz başvuru yok">
              İşletme sahipleri panelde &quot;Biyerlere&apos;de yer al&quot; sayfasından başvurduğunda burada görünür.
            </EmptyState>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {sirali.map((b) => {
              const durum: BasvuruDurumu = basvuruDurumuMu(b.durum) ? b.durum : "bekliyor";
              const sahip = b.account.users[0];
              return (
                <li key={b.id} className="flex flex-col gap-3 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink">{b.account.name}</span>
                    <Badge tone={TON[durum]}>{BASVURU_DURUMLARI[durum]}</Badge>
                    {!b.account.active ? <Badge tone="hata">Hesap askıda</Badge> : null}
                    {b.account.plan === "deneme" ? <Badge tone="bilgi">Deneme</Badge> : null}
                    <span className="text-caption text-ink-faint">{formatDateTime(b.createdAt)}</span>
                  </div>
                  {sahip ? (
                    <p className="text-small text-ink-muted">
                      Sahip: {sahip.name}
                      {sahip.email ? ` · ${sahip.email}` : ""}
                    </p>
                  ) : null}
                  <p className="text-small text-ink-soft">
                    {b.account.businesses.length === 0
                      ? "İşletme yok"
                      : b.account.businesses
                          .map((i) => (i.address ? `${i.name} (${i.address})` : i.name))
                          .join(" · ")}
                  </p>
                  {b.not ? <p className="text-body text-ink">&ldquo;{b.not}&rdquo;</p> : null}
                  {durum === "reddedildi" && b.kararNotu ? (
                    <p className="text-small text-ink-muted">Gerekçe: {b.kararNotu}</p>
                  ) : null}

                  {durum === "bekliyor" ? (
                    <div className="flex flex-col gap-2 lg:flex-row lg:items-start">
                      <form action={basvuruyuOnayla}>
                        <input type="hidden" name="id" value={b.id} />
                        <button type="submit" className={buttonClass({ size: "sm" })}>
                          Onayla ve modülü aç
                        </button>
                      </form>
                      <form action={basvuruyuReddet} className="flex flex-1 flex-col gap-2 sm:flex-row">
                        <input type="hidden" name="id" value={b.id} />
                        <label className="sr-only" htmlFor={`ret-${b.id}`}>
                          Ret gerekçesi
                        </label>
                        <input
                          id={`ret-${b.id}`}
                          name="kararNotu"
                          required
                          maxLength={EN_UZUN_KARAR_NOTU}
                          placeholder="Ret gerekçesi (işletme görecek)"
                          className="h-8 min-w-0 flex-1 rounded-md border border-line bg-surface px-2 text-body"
                        />
                        <button type="submit" className={buttonClass({ variant: "secondary", size: "sm" })}>
                          Reddet
                        </button>
                      </form>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
