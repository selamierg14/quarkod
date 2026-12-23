import Link from "next/link";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/kimlik/auth";
import { effectiveAccountId } from "@/lib/kimlik/impersonation";
import { prisma } from "@/lib/cekirdek/db";
import { Alert, PageHeader, SectionCard, buttonClass, formatDateTime } from "@/components/ui";
import { EN_UZUN_BASVURU_NOTU, basvuruGorunumu } from "@/lib/biyerlere/basvuru";
import { BasvuruFormu } from "./BasvuruFormu";

export const dynamic = "force-dynamic";

export const metadata = { title: "Biyerlere'de yer al" };

/** Listelenince işletmenin eline geçenler — sahibin "neden başvurayım" sorusu. */
const KAZANCLAR: { baslik: string; metin: string }[] = [
  {
    baslik: "Haritada ve Keşfet'te görün",
    metin: "Çevrendeki Biyerlere kullanıcıları mekanını konumuna göre bulur, menünü ve fotoğraflarını görür.",
  },
  {
    baslik: "Duyuru ve flaş indirim",
    metin: "Etkinliklerin uygulamanın \"Bugün\" bölümünde çıkar; flaş indirimle yakındaki kullanıcılara bildirim gönderebilirsin.",
  },
  {
    baslik: "Yorumlara herkesin önünde yanıt ver",
    metin: "Müşteri yorumlarına mekan olarak cevap yazarsın; okuyan herkes yanıtını da görür.",
  },
  {
    baslik: "Ne getirdiğini ölç",
    metin: "Görüntülenme, yol tarifi, ziyaret ve favori sayılarını panelden takip edersin.",
  },
];

/**
 * İşletme sahibinin Biyerlere'de listelenme başvurusu.
 *
 * Panel Biyerlere'de görünmeden de tam bir ürün (anket, menü, rezervasyon,
 * personel). Görünmek isteyen sahip buradan başvuruyor; platform onaylayınca
 * hesabın "kesfet" modülü açılıyor ve menüde Biyerlere sayfası beliriyor.
 */
export default async function BiyerlereBasvuruPage() {
  const user = await requireOwner();
  const accountId = await effectiveAccountId(user);
  if (!accountId) redirect("/admin/hesaplar");

  const [basvuru, isletmeler] = await Promise.all([
    prisma.biyerlereBasvurusu.findUnique({
      where: { accountId },
      select: { durum: true, not: true, kararNotu: true, createdAt: true, kararAt: true },
    }),
    prisma.business.findMany({
      where: { accountId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, address: true, latitude: true },
    }),
  ]);

  const gorunum = basvuruGorunumu(user.moduller.includes("kesfet"), basvuru);
  if (gorunum === "listede") redirect("/admin/biyerlere");

  // Platform yöneticisi hesabı görüntülerken formu görüyor ama gönderemiyor
  // (eylem sahibi şart koşuyor); karar ekranı ona ayrı.
  const sahipMi = user.role === "owner";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Biyerlere'de yer al"
        description="Biyerlere, şehrindeki mekanları keşfeden kullanıcıların uygulaması. Listelenmek isteğe bağlı: panelin geri kalanı listelensen de listelenmesen de aynı çalışır."
      />

      {gorunum === "bekliyor" && basvuru ? (
        <Alert tone="bilgi" baslik="Başvurun inceleniyor">
          {formatDateTime(basvuru.createdAt)} tarihinde başvurdun. Onaylanınca menünde
          &quot;Biyerlere&quot; sayfası açılacak; oradan konumunu, fotoğraflarını ve özelliklerini girersin.
        </Alert>
      ) : null}

      {gorunum === "reddedildi" && basvuru ? (
        <Alert tone="uyari" baslik="Başvurun şu an için onaylanmadı">
          {basvuru.kararNotu ?? "Gerekçe belirtilmedi."} Eksikleri tamamlayıp yeniden başvurabilirsin.
        </Alert>
      ) : null}

      <SectionCard title="Listelenince neler kazanırsın">
        <ul className="grid gap-4 sm:grid-cols-2">
          {KAZANCLAR.map((k) => (
            <li key={k.baslik} className="flex flex-col gap-1">
              <span className="font-semibold text-ink">{k.baslik}</span>
              <span className="text-body text-ink-soft">{k.metin}</span>
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard
        title="Hangi işletmeler görünecek"
        description="Listelenme hesap genelinde açılıyor: konumu girilmiş her işletmen uygulamada görünür. Konumu onaydan sonra Biyerlere sayfasından girebilirsin."
      >
        {isletmeler.length === 0 ? (
          <p className="text-body text-ink-soft">
            Henüz işletme eklemedin.{" "}
            <Link href="/admin/isletmeler" className="font-medium text-brand underline">
              İşletme ekle
            </Link>
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {isletmeler.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="min-w-0">
                  <span className="font-medium text-ink">{i.name}</span>
                  {i.address ? <span className="block text-caption text-ink-faint">{i.address}</span> : null}
                </span>
                <span className="text-caption text-ink-muted">
                  {i.latitude !== null ? "Konum hazır" : "Konum onaydan sonra girilecek"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      {gorunum !== "bekliyor" ? (
        <SectionCard title={gorunum === "reddedildi" ? "Yeniden başvur" : "Başvur"}>
          {sahipMi ? (
            <BasvuruFormu enUzun={EN_UZUN_BASVURU_NOTU} yeniden={gorunum === "reddedildi"} />
          ) : (
            <p className="text-body text-ink-soft">
              Başvuruyu hesap sahibi yapar. Platform yöneticisi olarak modülü{" "}
              <Link href="/admin/biyerlere-basvurulari" className="font-medium text-brand underline">
                başvurular
              </Link>{" "}
              ya da hesap ayarlarından doğrudan açabilirsin.
            </p>
          )}
        </SectionCard>
      ) : (
        <div>
          <Link href="/admin" className={buttonClass({ variant: "secondary" })}>
            Özete dön
          </Link>
        </div>
      )}
    </div>
  );
}
