import { Pencil, User } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/cekirdek/db";
import { requireKullaniciYonetimi, userScope, visibleBusinesses } from "@/lib/kimlik/auth";
import { verilebilirModuller } from "@/lib/kimlik/moduller";
import { EditUserForm } from "../../UserForms";
import { acilabilirRoller } from "@/lib/kimlik/panel";
import { PageHeader, SectionCard, buttonClass } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata = { title: "Kullanıcı düzenle" };

export default async function EditUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const owner = await requireKullaniciYonetimi();
  const { id } = await params;

  const [target, businesses] = await Promise.all([
    prisma.user.findFirst({
      where: { id, ...await userScope(owner) },
      include: {
        businesses: { select: { businessId: true } },
        telefonlar: { orderBy: { sira: "asc" }, select: { phone: true } },
      },
    }),
    visibleBusinesses(owner),
  ]);

  if (!target) notFound();

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/admin/kullanicilar"
        className={buttonClass({ variant: "secondary", size: "sm", className: "self-start" })}
      >
        <span aria-hidden="true">←</span>
        Kullanıcı listesine dön
      </Link>

      <PageHeader
        ikon={<Pencil className="h-4 w-4" aria-hidden="true" />}
        renk="indigo"
        title={`${target.name} — düzenle`}
        description="Rolü, bağlı işletmesi ve modül izinleri. Değişiklik bir sonraki girişinde geçerli olur."
      />

      <SectionCard
        className="max-w-2xl"
        ikon={<User className="h-4 w-4" aria-hidden="true" />}
        renk="indigo"
        title="Kullanıcı bilgileri"
        description="Şifre buradan değişmez; kullanıcı kendi profilinden değiştirir."
      >
        {target.id === owner.id ? (
          <p className="rounded-chip bg-warning-soft px-3 py-2 text-small text-warning-ink">
            Kendi kaydınızı buradan düzenleyemezsiniz. Bilgilerinizi Profil
            sayfasından değiştirin.
          </p>
        ) : (
          <EditUserForm
            user={{
              id: target.id,
              name: target.name,
              email: target.email,
              username: target.username,
              phone: target.phone,
              ekTelefonlar: target.telefonlar.map((t) => t.phone),
              role: target.role,
              businessId: target.businessId,
              bolgeIsletmeleri: target.businesses.map((b) => b.businessId),
              moduller: target.moduller,
            }}
            // Yalnızca kullanıcının kendi hesabının işletmeleri (QA #11).
            businesses={businesses
              .filter((b) => b.accountId === target.accountId)
              .map((b) => ({ id: b.id, name: b.name }))}
            roller={acilabilirRoller(owner.role)}
            verilebilirModuller={verilebilirModuller(owner.role, owner.moduller)}
          />
        )}
      </SectionCard>
    </div>
  );
}
