import { MapPinned } from "lucide-react";
import { requirePlatformSayfasi } from "@/lib/kimlik/auth";
import { prisma } from "@/lib/cekirdek/db";
import { EmptyState, PageHeader, Pagination, SectionCard } from "@/components/ui";
import { aralikMetni, cubukGosterilsinMi, sayfaDurumu, toplamSayfa } from "@/lib/cekirdek/sayfalama";
import { AktifButonu, DurakEkleForm, DurakSilButonu, NewRotaForm, RotaSilButonu } from "./RotaForms";

export const dynamic = "force-dynamic";

export const metadata = { title: "Rotalar" };

/**
 * Biyerlere "kahve pasaportu" rotalarının platform yönetimi.
 *
 * Superadmin'e özel: bir rota farklı hesaplardaki işletmeleri bir araya
 * getirebiliyor (bkz. Rota modeli yorumu, schema.prisma), bu yüzden tek
 * bir hesap sahibinin yetki alanına girmiyor.
 */
export default async function RotalarPage({
  searchParams,
}: {
  searchParams: Promise<{ sayfa?: string; boyut?: string }>;
}) {
  await requirePlatformSayfasi();
  const sorgu = await searchParams;

  const toplam = await prisma.rota.count();
  const durum = sayfaDurumu(sorgu, toplam);

  const [rotalar, mekanlar] = await Promise.all([
    prisma.rota.findMany({
      orderBy: { createdAt: "desc" },
      skip: durum.skip,
      take: durum.take,
      include: {
        duraklar: {
          orderBy: { sira: "asc" },
          include: { business: { select: { id: true, name: true } } },
        },
        _count: { select: { tamamlamalar: true } },
      },
    }),
    prisma.business.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        ikon={<MapPinned className="h-4 w-4" aria-hidden="true" />}
        renk="violet"
        title="Rotalar"
        description="Biyerlere'deki 'kahve pasaportu' — birkaç mekanı tek bir rotada toplar, hepsini gezen kullanıcı bonus puan ve rozet kazanır."
      />

      <SectionCard
        ikon={<MapPinned className="h-4 w-4" aria-hidden="true" />}
        renk="amber"
        title="Yeni rota"
        description="Önce rotayı açın, sonra durakları (mekanları) ekleyin."
      >
        <NewRotaForm />
      </SectionCard>

      {rotalar.length === 0 ? (
        <EmptyState>Henüz bir rota yok.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {rotalar.map((rota) => (
            <li key={rota.id} className="rounded-control bg-surface p-4 ring-1 ring-line">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-ink">{rota.ad}</p>
                  {rota.aciklama ? (
                    <p className="mt-0.5 text-small text-ink-muted">{rota.aciklama}</p>
                  ) : null}
                  <p className="mt-1 text-caption text-ink-faint">
                    {rota.duraklar.length} durak · {rota._count.tamamlamalar} kişi tamamladı
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <AktifButonu id={rota.id} aktif={rota.aktif} durakSayisi={rota.duraklar.length} />
                  <RotaSilButonu id={rota.id} />
                </div>
              </div>

              {rota.duraklar.length > 0 ? (
                <ol className="mt-3 flex flex-col gap-1.5">
                  {rota.duraklar.map((durak, i) => (
                    <li
                      key={durak.id}
                      className="flex items-center justify-between gap-2 rounded-chip bg-canvas px-3 py-1.5 text-small"
                    >
                      <span className="text-ink-soft">
                        {i + 1}. {durak.business.name}
                      </span>
                      <DurakSilButonu id={durak.id} />
                    </li>
                  ))}
                </ol>
              ) : null}

              <div className="mt-3">
                {/* Zaten durak olan mekanlar seçicide gösterilmiyor (QA). */}
                <DurakEkleForm
                  rotaId={rota.id}
                  mekanlar={mekanlar.filter(
                    (m) => !rota.duraklar.some((d) => d.businessId === m.id),
                  )}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      {cubukGosterilsinMi(toplam, durum.boyut) ? (
        <Pagination
          sayfa={durum.sayfa}
          toplamSayfa={toplamSayfa(toplam, durum.boyut)}
          toplamKayit={toplam}
          boyut={durum.boyut}
          aralik={aralikMetni(durum, toplam)}
          href={(s) =>
            `/admin/rotalar?${new URLSearchParams({
              ...(durum.boyut !== 10 ? { boyut: String(durum.boyut) } : {}),
              sayfa: String(s),
            }).toString()}`
          }
        />
      ) : null}
    </div>
  );
}
