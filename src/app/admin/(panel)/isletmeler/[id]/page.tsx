import { Settings } from "lucide-react";
import { visibleBusinesses } from "@/lib/kimlik/auth";
import { SectionCard } from "@/components/ui";
import { AyarlariKopyala } from "./AyarlariKopyala";
import { SettingsForm } from "./SettingsForm";
import { IsletmeUst } from "./IsletmeUst";
import { isletmeyiYukle } from "./_veri";

export const dynamic = "force-dynamic";

export const metadata = { title: "İşletme ayarları" };

export default async function BusinessSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, business } = await isletmeyiYukle(id);
  // Yalnızca AYNI hesabın şubeleri: platform yöneticisi bütün işletmeleri
  // görüyor ve liste 56 başka müşterinin işletmesini içeriyordu — bir
  // müşterinin logosu/Wi-Fi şifresi başka bir müşteriye kopyalanabilirdi
  // (QA #11). Sunucu tarafı da aynı kuralı uyguluyor (ayarlariKopyala).
  const kardesler = (await visibleBusinesses(user))
    .filter((b) => b.id !== business.id && b.accountId === business.accountId)
    .map((b) => ({ id: b.id, name: b.name }));

  return (
    <div className="flex flex-col gap-6">
      <IsletmeUst business={business} aktif="ayarlar" />

      <SectionCard
        ikon={<Settings className="h-4 w-4" aria-hidden="true" />}
        renk="indigo"
        title="İşletme ayarları"
        description="Müşterinin QR'ı okuttuğunda gördüğü isim, görseller, marka rengi ve yönlendirmeler."
        // Formun altındaki kaydet çubuğu ekrana yapışık (sticky); kartın
        // `overflow-hidden`'ı bunu engelliyordu.
        className="overflow-visible!"
      >
        <SettingsForm
          business={{
            id: business.id,
            name: business.name,
            type: business.type,
            address: business.address,
            googleReviewUrl: business.googleReviewUrl,
            brandColor: business.brandColor,
            calismaSaatleri: business.calismaSaatleri,
            notifyThreshold: business.notifyThreshold,
            googleRedirect: business.googleRedirect,
            qrCardText: business.qrCardText,
            iysBrandCode: business.iysBrandCode,
            logoUrl: business.logoUrl,
            coverUrl: business.coverUrl,
            instagramUrl: business.instagramUrl,
            wifiSsid: business.wifiSsid,
            wifiPassword: business.wifiPassword,
            announcement: business.announcement,
            announcementActive: business.announcementActive,
            yemeksepetiUrl: business.yemeksepetiUrl,
            getirUrl: business.getirUrl,
            trendyolUrl: business.trendyolUrl,
            migrosUrl: business.migrosUrl,
          }}
          isOwner={user.role === "owner"}
          iysAcik={user.moduller.includes("iys")}
        />
      </SectionCard>

      <AyarlariKopyala businessId={business.id} hedefler={kardesler} />
    </div>
  );
}
