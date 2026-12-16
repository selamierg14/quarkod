import { Store } from "lucide-react";
import Link from "next/link";
import { actingAccountId, requireIsletmeSayfasi, visibleBusinesses } from "@/lib/kimlik/auth";
import { prisma } from "@/lib/cekirdek/db";
import { BUSINESS_TYPES, type BusinessType } from "@/lib/cekirdek/constants";
import { EmptyState, PageHeader, Pagination } from "@/components/ui";
import { aralikMetni, cubukGosterilsinMi, sayfaDurumu, toplamSayfa } from "@/lib/cekirdek/sayfalama";
import { googleYorumLinkiSorunu } from "@/lib/isletme/google-yorum";
import { NewBusinessForm } from "./NewBusinessForm";

export const dynamic = "force-dynamic";

export const metadata = { title: "İşletmeler" };

export default async function BusinessListPage({
  searchParams,
}: {
  searchParams: Promise<{ sayfa?: string; boyut?: string }>;
}) {
  const user = await requireIsletmeSayfasi();
  const sorgu = await searchParams;
  const tumIsletmeler = await visibleBusinesses(user);

  /**
   * Kapsam sorgusu (`visibleBusinesses`) hepsini getiriyor; sayfalama
   * BELLEKTE yapılıyor. Sebebi kapsamın rol başına değişen bir kural
   * olması (bkz. lib/kimlik/tenancy.ts) — onu sayfalı bir sorguya çevirmek
   * kuralı ikinci kez yazmak demekti. Kazanç yine de gerçek: aşağıdaki üç
   * toplu sayım artık yalnızca GÖRÜNEN sayfanın işletmelerini sayıyor.
   */
  const toplam = tumIsletmeler.length;
  const durum = sayfaDurumu(sorgu, toplam);
  const businesses = tumIsletmeler.slice(durum.skip, durum.skip + durum.take);

  // Sahip her zaman ekleyebilir; platform yöneticisi yalnızca bir hesaba
  // "geçtiğinde" ekleyebilir — createBusiness action'ı zaten bunu böyle
  // kabul ediyor, form da aynı kurala uymalı. Aksi hâlde Hesaplar sayfasının
  // verdiği "panel tam olarak o müşterinin gördüğü hale gelir" sözü
  // burada tutmuyordu: sysadmin bir hesabı görüntülerken işletme ekleme
  // formu hiç görünmüyordu.
  const aktifHesapId = await actingAccountId(user);
  const isletmeEklenebilir = user.role === "owner" || aktifHesapId !== null;

  // İşletme başına üç ayrı sorgu yerine üç toplu sorgu: 10 işletmede
  // 31 sorgudan 4'e iner.
  const ids = businesses.map((b) => b.id);
  const [tableCounts, categoryCounts, feedbackCounts] = await Promise.all([
    prisma.table.groupBy({
      by: ["businessId"],
      where: { businessId: { in: ids }, active: true },
      _count: { _all: true },
    }),
    prisma.categoryTemplate.groupBy({
      by: ["businessId"],
      where: { businessId: { in: ids }, active: true },
      _count: { _all: true },
    }),
    prisma.feedback.groupBy({
      by: ["businessId"],
      where: { businessId: { in: ids } },
      _count: { _all: true },
    }),
  ]);

  const toMap = (rows: { businessId: string; _count: { _all: number } }[]) =>
    new Map(rows.map((row) => [row.businessId, row._count._all]));

  const tables = toMap(tableCounts);
  const categories = toMap(categoryCounts);
  const feedbacks = toMap(feedbackCounts);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        ikon={<Store className="h-4 w-4" aria-hidden="true" />}
        renk="rose"
        title="İşletmeler"
        description={
          user.role === "superadmin" && !aktifHesapId
            ? "Platformdaki bütün işletmeler; QR kodları, kategoriler ve marka ayarları her birinin kendi sayfasında."
            : "Hesabınıza bağlı şubeler; QR kodları, kategoriler ve marka ayarları her birinin kendi sayfasında."
        }
      />

      {businesses.length === 0 ? (
        <EmptyState baslik="Henüz işletme yok" ikon={<Store className="h-4 w-4" aria-hidden="true" />}>
          Aşağıdan ilk işletmenizi açın; anket kategorileri ve QR kodları
          otomatik hazırlanır.
        </EmptyState>
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {businesses.map((business) => {
          return (
            <li key={business.id}>
              <Link
                href={`/admin/isletmeler/${business.id}`}
                className="group flex h-full flex-col overflow-hidden rounded-card bg-surface shadow-card ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-raised"
              >
                {/* Marka rengi şeridi: onlarca şubesi olan zincirde kartlar
                    birbirinden ancak böyle ayrılıyor. */}
                <span
                  aria-hidden="true"
                  className="h-1.5 w-full"
                  style={{ backgroundColor: business.brandColor }}
                />
                <span className="flex flex-1 flex-col p-5">
                  <span className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-chip text-base text-white shadow-sm"
                      style={{ backgroundColor: business.brandColor }}
                    >
                      <Store className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-ink">
                        {business.name}
                      </span>
                      <span className="block text-small text-ink-muted">
                        {BUSINESS_TYPES[business.type as BusinessType] ?? business.type}
                        {business.address ? ` · ${business.address}` : ""}
                      </span>
                    </span>
                  </span>

                  <span className="mt-4 flex flex-wrap gap-1.5">
                    <span className="rounded-chip bg-indigo-50 px-2 py-1 text-caption font-semibold text-indigo-700">
                      {tables.get(business.id) ?? 0} açık QR noktası
                    </span>
                    <span className="rounded-chip bg-amber-50 px-2 py-1 text-caption font-semibold text-amber-700">
                      {categories.get(business.id) ?? 0} kategori
                    </span>
                    <span className="rounded-chip bg-sky-50 px-2 py-1 text-caption font-semibold text-sky-700">
                      {feedbacks.get(business.id) ?? 0} geri bildirim
                    </span>
                  </span>

                  {googleYorumLinkiSorunu(business.googleReviewUrl) ? (
                    <span className="mt-3 flex items-start gap-1.5 rounded-chip bg-warning-soft px-2.5 py-1.5 text-caption text-warning-ink">
                      <span aria-hidden="true">⚠</span>
                      {googleYorumLinkiSorunu(business.googleReviewUrl)}
                    </span>
                  ) : null}

                  <span className="mt-4 flex items-center gap-1 text-caption font-medium text-accent-700">
                    Ayarları aç
                    <span
                      aria-hidden="true"
                      className="transition group-hover:translate-x-0.5"
                    >
                      →
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      {cubukGosterilsinMi(toplam, durum.boyut) ? (
        <Pagination
          sayfa={durum.sayfa}
          toplamSayfa={toplamSayfa(toplam, durum.boyut)}
          toplamKayit={toplam}
          boyut={durum.boyut}
          aralik={aralikMetni(durum, toplam)}
          href={(s) =>
            `/admin/isletmeler?${new URLSearchParams({
              ...(durum.boyut !== 10 ? { boyut: String(durum.boyut) } : {}),
              sayfa: String(s),
            }).toString()}`
          }
        />
      ) : null}

      {isletmeEklenebilir ? <NewBusinessForm /> : null}
    </div>
  );
}
