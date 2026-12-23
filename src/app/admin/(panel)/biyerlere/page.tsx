import {
  BarChart3,
  Gift,
  Images,
  MapPin,
  Ticket,
  Users,
  Zap,
} from "lucide-react";
import { requireKesfetErisim, visibleBusinesses } from "@/lib/kimlik/auth";
import { prisma } from "@/lib/cekirdek/db";
import {
  EmptyState,
  PageHeader,
  Pagination,
  SectionCard,
} from "@/components/ui";
import {
  aralikMetni,
  cubukGosterilsinMi,
  sayfaDurumu,
  toplamSayfa,
} from "@/lib/cekirdek/sayfalama";
import { sponsorMu } from "@/lib/biyerlere/sponsorluk";
import { IsletmeSecici } from "../menu/MenuUst";
import { BiyerlereForm } from "./BiyerlereForm";
import { FlasIndirim } from "./FlasIndirim";
import { KullaniciEtkinlikleri } from "./KullaniciEtkinlikleri";
import { listeAltSiniri } from "@/lib/biyerlere/etkinlik";
import { EN_FAZLA_FOTOGRAF, galeriAdresi } from "@/lib/biyerlere/galeri";
import { Galeri, KuponDogrula, SadakatAyari } from "./SadakatVeGaleri";
import { DonemOzeti } from "./DonemOzeti";
import { biyerlereDonemOzeti } from "@/lib/biyerlere/biyerlere-istatistik";
import { SADAKAT_AKTIF } from "@/lib/biyerlere/sadakat-ayar";
import { KUPON_AKTIF } from "@/lib/biyerlere/kupon";

export const dynamic = "force-dynamic";

export const metadata = { title: "Biyerlere" };

/**
 * Biyerlere (B2C keşfet uygulaması) ayarlarının kendi modülü.
 *
 * İşletme Ayarları'nın altına gömülü DEĞİL — bilerek ayrı bir sayfa:
 * konum/özellikler, Plus ortaklığı ve flaş indirim tek yerde, kesfet
 * modülü kapalıysa (requireKesfetErisim) sayfaya hiç girilemiyor.
 */
export default async function BiyerlerePage({
  searchParams,
}: {
  searchParams: Promise<{ isletme?: string; sayfa?: string; boyut?: string }>;
}) {
  const user = await requireKesfetErisim();
  const businesses = await visibleBusinesses(user);
  const query = await searchParams;

  if (businesses.length === 0) {
    return <EmptyState>Önce bir işletme ekleyin.</EmptyState>;
  }

  const secili =
    businesses.find((b) => b.id === query.isletme) ?? businesses[0];

  const business = await prisma.business.findUniqueOrThrow({
    where: { id: secili.id },
    select: {
      id: true,
      latitude: true,
      longitude: true,
      priceSegment: true,
      mekanOzellikleri: true,
      phone: true,
      biyerlerePlusOrtagi: true,
      pushKredisi: true,
      sponsorHaftasi: true,
      sadakatAktif: true,
      sadakatEsik: true,
      sadakatOdul: true,
      sadakatBaslangic: true,
      fotograflar: {
        orderBy: [{ sira: "asc" }, { createdAt: "asc" }],
        select: { id: true },
      },
    },
  });

  /**
   * Mekanda açılmış müşteri buluşmaları — moderasyon listesi.
   *
   * Kaldırılmış olanlar gelmiyor; iptal edilenler de. İşletmenin
   * ilgilendiği soru "şu an adımın yanında ne duruyor".
   */
  const etkinlikKosulu = {
    businessId: business.id,
    baslangic: { gte: listeAltSiniri(new Date()) },
    iptalEdildi: null,
    kaldirildi: null,
  };
  const [toplam, donemOzeti] = await Promise.all([
    prisma.appEtkinlik.count({ where: etkinlikKosulu }),
    biyerlereDonemOzeti(business.id),
  ]);
  const durum = sayfaDurumu(query, toplam);

  const kullaniciEtkinlikleri = await prisma.appEtkinlik.findMany({
    where: etkinlikKosulu,
    orderBy: { baslangic: "asc" },
    skip: durum.skip,
    take: durum.take,
    select: {
      id: true,
      baslik: true,
      aciklama: true,
      baslangic: true,
      appUser: { select: { name: true } },
      _count: { select: { ilgiler: true } },
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        ikon={<MapPin className="h-4 w-4" aria-hidden="true" />}
        renk="indigo"
        title="Biyerlere"
        description="Tüketici uygulamasında bu işletmenin göründüğü, katıldığı ve yönettiği her şey."
      />

      <IsletmeSecici
        businesses={businesses}
        seciliId={secili.id}
        taban="/admin/biyerlere"
      />

      <SectionCard
        ikon={<BarChart3 className="h-4 w-4" aria-hidden="true" />}
        renk="indigo"
        title="Biyerlere size ne getirdi"
        description={`Son ${donemOzeti.gun} gün, önceki ${donemOzeti.gun} günle karşılaştırmalı.`}
      >
        <DonemOzeti ozet={donemOzeti} />
      </SectionCard>

      {sponsorMu(business.sponsorHaftasi) ? (
        <div className="rounded-control border border-amber-300 bg-amber-50 px-4 py-2.5 text-small text-amber-900">
          ✨ Bu hafta Keşfet&apos;in hero bannerında sponsor olarak öne
          çıkıyorsunuz.
        </div>
      ) : null}

      <SectionCard
        ikon={<MapPin className="h-4 w-4" aria-hidden="true" />}
        renk="violet"
        title="Konum, özellikler ve Plus"
        description="Haritadaki pin, filtre çipleri ve Plus ortaklığı."
      >
        <BiyerlereForm business={business} />
      </SectionCard>

      <SectionCard
        ikon={<Images className="h-4 w-4" aria-hidden="true" />}
        renk="sky"
        title="Fotoğraf galerisi"
        description={`Uygulamadaki mekan sayfasında kaydırmalı galeri — en fazla ${EN_FAZLA_FOTOGRAF} fotoğraf.`}
      >
        <Galeri
          businessId={business.id}
          enFazla={EN_FAZLA_FOTOGRAF}
          fotograflar={business.fotograflar.map((f) => ({
            id: f.id,
            adres: galeriAdresi(f.id),
          }))}
        />
      </SectionCard>

      {SADAKAT_AKTIF ? (
        <SectionCard
          ikon={<Gift className="h-4 w-4" aria-hidden="true" />}
          renk="amber"
          title="Sadakat kartı"
          description="İsterseniz açın: belirlediğiniz sayıda ziyarette bir ödül."
        >
          <SadakatAyari
            business={{
              id: business.id,
              sadakatAktif: business.sadakatAktif,
              sadakatEsik: business.sadakatEsik,
              sadakatOdul: business.sadakatOdul,
              sadakatBaslangic:
                business.sadakatBaslangic?.toISOString() ?? null,
            }}
          />
        </SectionCard>
      ) : null}

      {KUPON_AKTIF || SADAKAT_AKTIF ? (
        <SectionCard
          ikon={<Ticket className="h-4 w-4" aria-hidden="true" />}
          renk="emerald"
          title="Kupon doğrula"
          description="Kasada müşterinin uygulamada gösterdiği kuponu kullanın."
        >
          <KuponDogrula businessId={business.id} />
        </SectionCard>
      ) : null}

      <SectionCard
        ikon={<Zap className="h-4 w-4" aria-hidden="true" />}
        renk="amber"
        title="Flaş indirim başlat"
        description="Kısa süreli, öne çıkan bir kampanya duyurusu — bkz. aşağıdaki not."
      >
        <FlasIndirim
          businessId={business.id}
          pushKredisi={business.pushKredisi}
        />
      </SectionCard>

      <SectionCard
        ikon={<Users className="h-4 w-4" aria-hidden="true" />}
        renk="sky"
        title="Müşteri buluşmaları"
        description="Müşterilerin mekanınız için açtığı buluşma çağrıları. İşletme adına söz vermiyorlar ama adınızın yanında duruyorlar — uygun bulmadığınızı kaldırabilirsiniz."
      >
        <KullaniciEtkinlikleri
          etkinlikler={kullaniciEtkinlikleri.map((e) => ({
            id: e.id,
            baslik: e.baslik,
            aciklama: e.aciklama,
            baslangic: e.baslangic.toISOString(),
            acan: e.appUser.name,
            ilgiSayisi: e._count.ilgiler,
          }))}
        />

        {cubukGosterilsinMi(toplam, durum.boyut) ? (
          <Pagination
            sayfa={durum.sayfa}
            toplamSayfa={toplamSayfa(toplam, durum.boyut)}
            toplamKayit={toplam}
            boyut={durum.boyut}
            aralik={aralikMetni(durum, toplam)}
            href={(s) =>
              `/admin/biyerlere?${new URLSearchParams({
                ...(query.isletme ? { isletme: query.isletme } : {}),
                ...(durum.boyut !== 10 ? { boyut: String(durum.boyut) } : {}),
                sayfa: String(s),
              }).toString()}`
            }
          />
        ) : null}
      </SectionCard>
    </div>
  );
}
