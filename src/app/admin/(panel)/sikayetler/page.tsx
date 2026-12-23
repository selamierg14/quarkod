import { Flag } from "lucide-react";
import { requirePlatformSayfasi } from "@/lib/kimlik/auth";
import { prisma } from "@/lib/cekirdek/db";
import { GIZLEME_ESIGI, MODERASYON_EYLEMLERI, sikayetDosyalari } from "@/lib/biyerlere/sikayet";
import { Badge, EmptyState, PageHeader, SectionCard, SilDugmesi, buttonClass, formatDateTime } from "@/components/ui";
import { sikayetiReddet, yorumuKaldir } from "./actions";

export const dynamic = "force-dynamic";

export const metadata = { title: "Şikayetler" };

/** Listeye alınan geçmiş — daha eskisi Denetim kaydında. */
const GUN = 90;

/**
 * Biyerlere yorum şikayetleri — platform moderasyonu.
 *
 * App Store kullanıcı içeriği kuralı (1.2) şikayetlerin zamanında
 * incelenmesini istiyor; kullanım koşullarında 24 saat sözü verildi
 * (bkz. app/kullanim-kosullari). Bekleyenler en üstte.
 */
export default async function SikayetlerPage() {
  await requirePlatformSayfasi();
  const simdi = new Date();

  const satirlar = await prisma.auditLog.findMany({
    where: {
      action: { in: [...MODERASYON_EYLEMLERI] },
      createdAt: { gte: new Date(simdi.getTime() - GUN * 24 * 60 * 60 * 1000) },
    },
    orderBy: { createdAt: "desc" },
    take: 2000,
    select: { action: true, entityId: true, actorId: true, createdAt: true, detail: true },
  });

  const dosyalar = sikayetDosyalari(
    satirlar.map((s) => ({ ...s, kimlik: s.actorId })),
  );

  const yorumlar = dosyalar.length
    ? await prisma.feedback.findMany({
        where: { id: { in: dosyalar.map((d) => d.entityId) } },
        select: {
          id: true,
          comment: true,
          overallRating: true,
          createdAt: true,
          business: { select: { name: true, slug: true } },
          appUser: { select: { name: true, username: true, active: true } },
        },
      })
    : [];
  const yorumHaritasi = new Map(yorumlar.map((y) => [y.id, y]));
  const bekleyen = dosyalar.filter((d) => d.durum === "bekliyor").length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        ikon={<Flag className="h-4 w-4" aria-hidden="true" />}
        title="Şikayetler"
        description={`Biyerlere kullanıcılarının şikayet ettiği yorumlar. Kullanım koşullarında 24 saat içinde inceleme sözü verildi; ${GIZLEME_ESIGI} farklı kişinin şikayet ettiği yorum karar verilene kadar otomatik gizlenir.`}
      />

      <SectionCard
        title={bekleyen > 0 ? `${bekleyen} şikayet inceleme bekliyor` : "Bekleyen şikayet yok"}
        description={`Son ${GUN} gün. Yorumu kaldırmak yalnızca Biyerlere'deki herkese açık gösterimi kapatır; işletmenin geri bildirim kaydı silinmez.`}
        padded={false}
      >
        {dosyalar.length === 0 ? (
          <div className="p-5">
            <EmptyState baslik="Şikayet yok">
              Kullanıcılar uygulamada bir yorumun ⋯ menüsünden şikayet ettiğinde burada görünür.
            </EmptyState>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {dosyalar.map((d) => {
              const y = yorumHaritasi.get(d.entityId);
              return (
                <li key={d.entityId} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-ink">{y?.business.name ?? "Silinmiş yorum"}</span>
                      {d.durum === "bekliyor" ? (
                        <Badge tone="uyari">İnceleme bekliyor</Badge>
                      ) : d.durum === "kaldirildi" ? (
                        <Badge tone="hata">Kaldırıldı</Badge>
                      ) : (
                        <Badge tone="notr">Reddedildi</Badge>
                      )}
                      {y?.appUser && !y.appUser.active ? <Badge tone="hata">Hesap kapalı</Badge> : null}
                    </div>
                    {y ? (
                      <>
                        <blockquote className="mt-2 border-l-2 border-line-strong pl-3 text-body text-ink-soft">
                          {y.comment}
                        </blockquote>
                        <p className="mt-2 text-caption text-ink-faint">
                          {y.appUser ? `${y.appUser.name} (@${y.appUser.username})` : "Silinmiş hesap"} ·{" "}
                          {y.overallRating ? `${y.overallRating}/5 · ` : ""}
                          {formatDateTime(y.createdAt)}
                        </p>
                      </>
                    ) : null}
                    <p className="mt-1 text-caption text-ink-muted">
                      <span className="font-medium tabular">{d.toplamSikayet}</span> şikayet
                      {d.durum === "bekliyor" && d.yeniSikayet !== d.toplamSikayet
                        ? ` (${d.yeniSikayet} yeni)`
                        : ""}
                      {d.sebepler.length ? ` · ${d.sebepler.join(", ")}` : ""} · son{" "}
                      {formatDateTime(d.sonSikayet)}
                    </p>
                  </div>

                  {y && d.durum !== "kaldirildi" ? (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {d.durum === "bekliyor" ? (
                        <form action={sikayetiReddet}>
                          <input type="hidden" name="feedbackId" value={d.entityId} />
                          <button type="submit" className={buttonClass({ variant: "secondary", size: "sm" })}>
                            Şikayeti reddet
                          </button>
                        </form>
                      ) : null}
                      <form action={yorumuKaldir}>
                        <input type="hidden" name="feedbackId" value={d.entityId} />
                        <SilDugmesi
                          className={buttonClass({ variant: "secondary", size: "sm" })}
                          onayMetni="Kaldırmayı onayla"
                        >
                          Yorumu kaldır
                        </SilDugmesi>
                      </form>
                      {y.appUser?.active ? (
                        <form action={yorumuKaldir}>
                          <input type="hidden" name="feedbackId" value={d.entityId} />
                          <input type="hidden" name="kullaniciyiKapat" value="1" />
                          <SilDugmesi
                            className={buttonClass({ variant: "destructive", size: "sm" })}
                            onayMetni="Hesabı kapatmayı onayla"
                          >
                            Kaldır ve hesabı kapat
                          </SilDugmesi>
                        </form>
                      ) : null}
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
