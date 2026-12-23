import { Mail } from "lucide-react";
import { aliciMaskele } from "@/lib/cekirdek/text";
import { allowedBusinessIds, requireModul, requireTenantOwner } from "@/lib/kimlik/auth";
import { prisma } from "@/lib/cekirdek/db";
import { EmptyState, PageHeader, Pagination, formatDateTime, buttonClass } from "@/components/ui";
import { aralikMetni, cubukGosterilsinMi, sayfaDurumu, toplamSayfa } from "@/lib/cekirdek/sayfalama";
import { IYS_CHANNELS, type IysChannel } from "@/lib/isletme/iys";
import { MarkReportedForm } from "./MarkReportedForm";

export const dynamic = "force-dynamic";

export const metadata = { title: "Pazarlama izinleri" };

export default async function ConsentsPage({
  searchParams,
}: {
  searchParams: Promise<{ sayfa?: string; boyut?: string }>;
}) {
  const user = await requireTenantOwner();
  const sorgu = await searchParams;
  // Menüde gizlemek yetmez: modülü kapalı bir hesabın sahibi adresi elle
  // yazarak buraya girebiliyordu.
  await requireModul("pazarlama");
  const ids = await allowedBusinessIds(user);

  const kosul = { businessId: { in: ids } };

  /**
   * Eskiden tek seferde 500 satır çekiliyor ve tamamı ekrana basılıyordu;
   * 500'üncüden sonrası ise hiç görünmüyordu — yani hem ağır hem eksikti.
   */
  const [toplam, bekleyen] = await Promise.all([
    prisma.marketingConsent.count({ where: kosul }),
    prisma.marketingConsent.count({ where: { ...kosul, reportedAt: null } }),
  ]);
  const durum = sayfaDurumu(sorgu, toplam);

  const consents = await prisma.marketingConsent.findMany({
    where: kosul,
    orderBy: [{ reportedAt: "asc" }, { consentAt: "desc" }],
    include: { business: { select: { name: true, brandColor: true } } },
    skip: durum.skip,
    take: durum.take,
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        ikon={<Mail className="h-4 w-4" aria-hidden="true" />}
        renk="emerald"
        title="Pazarlama izinleri"
        description={
          <>
            Ankette ticari elektronik ileti kutusunu işaretleyen müşteriler. Bu
            liste, geri bildirim için alınan KVKK rızasından ayrıdır — buradaki
            kayıtlar İYS&apos;ye bildirilmek üzere tutulur.
          </>
        }
      />

      {bekleyen > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control bg-warning-soft px-4 py-3">
          <p className="text-small text-warning-ink">
            <span className="font-medium">{bekleyen} izin</span> henüz
            İYS&apos;ye bildirilmedi. Mevzuat izinlerin kısa sürede
            bildirilmesini istiyor — dosyayı indirip İYS panelinize yükleyin.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/admin/izinler/disa-aktar"
              className={buttonClass({ size: "sm" })}
            >
              Bekleyenleri indir
            </a>
            <MarkReportedForm bekleyen={bekleyen} />
          </div>
        </div>
      ) : consents.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control bg-success-soft px-4 py-3">
          <p className="text-small text-emerald-800">
            Tüm izinler İYS&apos;ye bildirildi olarak işaretli.
          </p>
          <a
            href="/admin/izinler/disa-aktar?kapsam=hepsi"
            className="rounded-chip border border-emerald-200 bg-surface px-3 py-1.5 text-small text-ink-soft"
          >
            Tümünü indir
          </a>
        </div>
      ) : null}

      {consents.length === 0 ? (
        <EmptyState>
          Henüz ticari ileti izni veren olmadı. Müşteri ankette telefon veya
          e-posta bıraktığında, altındaki ayrı kutuyu işaretlerse burada
          görünür.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-card bg-surface ring-1 ring-line">
          <table className="w-full min-w-[720px] text-small">
            <thead className="border-b border-line text-left text-small font-semibold text-ink">
              <tr>
                <th className="px-4 py-2 font-medium">Alıcı</th>
                <th className="px-4 py-2 font-medium">Kanal</th>
                <th className="px-4 py-2 font-medium">Durum</th>
                <th className="px-4 py-2 font-medium">İşletme</th>
                <th className="px-4 py-2 font-medium">İzin tarihi</th>
                <th className="px-4 py-2 font-medium">İYS</th>
                <th className="px-4 py-2 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {consents.map((consent) => (
                <tr key={consent.id}>
                  <td className="px-4 py-2.5 font-medium tabular" title="Tam değer dışa aktarımda">
                    {aliciMaskele(consent.recipient)}
                  </td>
                  <td className="px-4 py-2.5 text-ink-soft">
                    {IYS_CHANNELS[consent.channel as IysChannel] ?? consent.channel}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-caption font-medium ring-1 ${
                        consent.status === "ONAY"
                          ? "bg-success-soft text-success-ink ring-success/20"
                          : "bg-sunken text-ink-soft ring-line"
                      }`}
                    >
                      {consent.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-ink-soft">
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: consent.business.brandColor }}
                      />
                      {consent.business.name}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap text-ink-muted">
                    {formatDateTime(consent.consentAt)}
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    {consent.reportedAt ? (
                      <span
                        className="text-caption text-success"
                        title={consent.iysTransactionId ?? undefined}
                      >
                        bildirildi · {formatDateTime(consent.reportedAt)}
                      </span>
                    ) : (
                      <span className="text-caption font-medium text-warning-ink">bekliyor</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <a
                      href={`/admin/izinler/${consent.id}/kanit`}
                      className="text-caption text-ink-muted underline underline-offset-2 hover:text-ink"
                    >
                      Kanıt indir
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {cubukGosterilsinMi(toplam, durum.boyut) ? (
        <Pagination
          sayfa={durum.sayfa}
          toplamSayfa={toplamSayfa(toplam, durum.boyut)}
          toplamKayit={toplam}
          boyut={durum.boyut}
          aralik={aralikMetni(durum, toplam)}
          href={(s) =>
            `/admin/izinler?${new URLSearchParams({
              ...(durum.boyut !== 10 ? { boyut: String(durum.boyut) } : {}),
              sayfa: String(s),
            }).toString()}`
          }
        />
      ) : null}

      <p className="text-caption text-ink-faint">
        Dosyanın sütun adları İYS alan adlarıyla birebir aynıdır: recipient,
        type, recipientType, status, consentDate, source.
      </p>
    </div>
  );
}
