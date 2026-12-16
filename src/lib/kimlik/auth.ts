import "server-only";
import { jetonIptalEt, jetonIptalMi } from "./jeton-iptal";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { prisma } from "../cekirdek/db";
import { etkinModuller, type ModulAnahtari } from "./moduller";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  createSessionToken,
  isletmeAyariDegistirebilirMi,
  sessionRevokedReason,
  verifySessionToken,
  yazabilirMi,
  type Role,
  type SessionUser,
} from "./session-token";
import {
  allowedBusinessIdsFor,
  canAccessBusinessFor,
  userScopeFor,
} from "./tenancy";
import {
  ACTIVE_ACCOUNT_COOKIE as AKTIF_HESAP_CEREZI,
  effectiveAccountId,
  getActiveAccountId,
} from "./impersonation";
import { hesapAktifMi } from "../isletme/abonelik";

export { SESSION_COOKIE, type Role, type SessionUser };

export async function setSessionCookie(user: SessionUser) {
  const token = await createSessionToken(user);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

/**
 * Çıkış: çerezi siler VE jetonu sunucuda iptal eder.
 *
 * Yalnızca çerezi silmek, o çerezin başka bir yerde duran kopyasını (açık
 * kalmış başka bir sekme, ele geçirilmiş bir kopya) 12 saat daha geçerli
 * bırakıyordu.
 */
export async function oturumuKapat() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    const jeton = await verifySessionToken(token);
    if (jeton) await jetonIptalEt(jeton.jti, jeton.expiresAt);
  }
  await clearSessionCookie();
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/**
 * Geçerli oturum — jeton imzası VE kullanıcının güncel hâli doğrulanır.
 *
 * Jeton 12 saat geçerli; imzaya bakmakla yetinseydik bu süre boyunca
 * yapılan yönetim işlemleri hiçbir işe yaramazdı:
 *
 * - Pasifleştirilen kullanıcı panelde çalışmaya devam ederdi,
 * - askıya alınan hesabın kullanıcıları içeride kalırdı (README bunun
 *   aksini söylüyordu),
 * - rolü sorumluluğa düşürülen kişi patron yetkisini korurdu,
 * - şifresi çalınan kullanıcı şifresini değiştirse bile saldırganın açık
 *   oturumu kapanmazdı.
 *
 * Bu yüzden her istekte kullanıcı tazeleniyor ve rol/kapsam jetondan değil
 * veritabanından okunuyor. Panel trafiği düşük; sayfa başına bir sorgunun
 * bedeli, yukarıdaki dördünün yanında önemsiz.
 *
 * `cache()` ile sarılı: tek bir istek içinde layout + sayfa + eylemler
 * ayrı ayrı requireUser/requireTenant/requireOwner çağırıyor (ör. layout
 * bir kez, her sayfa kendi require*'ı için bir kez daha) — sarmalama
 * olmadan bu, TEK sayfa yüklemesinde aynı kullanıcı satırını iki kez
 * sorgulamak demekti. React bu fonksiyonu istek başına bir kez çalıştırıp
 * sonucu tüm çağıranlara aynı referansla döndürür; bir sonraki istekte
 * (yeni render) önbellek sıfırlanır, yani "şifre değişti" gibi kontroller
 * hâlâ her istekte tazeden çalışır.
 */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const jeton = await verifySessionToken(token);
  if (!jeton) return null;

  const [user, jetonIptal] = await Promise.all([
    prisma.user.findUnique({
    where: { id: jeton.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      accountId: true,
      businessId: true,
      active: true,
      passwordChangedAt: true,
      moduller: true,
      account: { select: { active: true, expiresAt: true } },
    },
    }),
    // Çıkış yapılmış oturumun çerez kopyası (başka sekmede kalmış, çalınmış)
    // artık geçmiyor.
    jetonIptalMi(jeton.jti),
  ]);
  if (jetonIptal) return null;

  const iptal = sessionRevokedReason(
    user && {
      active: user.active,
      role: user.role,
      accountId: user.accountId,
      // Yalnızca elle askıya alma (active:false) oturumu iptal eder. Süre
      // dolması artık girişi engellemiyor: hesap sahibi salt okunur girip
      // verisini görebilsin, dışa aktarabilsin ve yenileyebilsin. Yazma
      // engeli requireYazma'da; QR müşteri sayfaları ise hesapAktifMi ile
      // süre dolunca zaten kapanıyor.
      accountActive: user.account ? user.account.active : null,
      passwordChangedAt: user.passwordChangedAt,
    },
    jeton.issuedAt,
  );
  if (iptal || !user) return null;

  const role = user.role as Role;

  // Platform yöneticisi bir hesabı "görüntülerken" panel o hesabın
  // gördüğüyle birebir aynı olmalı. Önceden etkinModuller() superadmin'e
  // her zaman 8 modülün hepsini veriyordu; görüntülenen hesapta kapalı olan
  // modül (ör. mesai) menüde görünüyor ve sayfası açılıyordu (QA #1). Hesabın
  // modülleri sahiplerinde duruyor (bkz. hesaplar/actions.ts).
  if (role === "superadmin") {
    const gorunen = store.get(AKTIF_HESAP_CEREZI)?.value;
    if (gorunen) {
      const sahipler = await prisma.user.findMany({
        where: { accountId: gorunen, role: "owner" },
        select: { moduller: true },
      });
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role,
        accountId: user.accountId,
        businessId: user.businessId,
        moduller: [...etkinModuller("owner", sahipler.flatMap((s) => s.moduller))],
      };
    }
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role,
    accountId: user.accountId,
    businessId: user.businessId,
    // Platform yöneticisi listeye bakılmaksızın hepsine erişir; kural
    // etkinModuller() içinde (bkz. lib/moduller.ts), burada değil.
    moduller: [...etkinModuller(role, user.moduller)],
  };
});

/**
 * Yetkisiz sayfa yönlendirmesi. Önceden sessizce Özet'e atıyordu ve
 * kullanıcı neden orada olduğunu anlamıyordu (QA #23); panel kabuğu bu
 * parametreyi görünce "erişiminiz yok" bildirimi gösteriyor (ErisimUyarisi).
 */
const YETKISIZ = "/admin?erisim=yok";

/** Admin sayfaları için: oturum yoksa giriş ekranına atar. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) redirect("/admin/giris");
  return user;
}

/** Hesap sahibi veya platform yöneticisi gerektiren sayfalar için. */
export async function requireOwner(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "owner" && user.role !== "superadmin") redirect(YETKISIZ);
  return user;
}

/**
 * Yazma işlemi yapan her sunucu eyleminin ilk satırı.
 *
 * Salt okunur kullanıcının arayüzünde düğmeler gizli ama form doğrudan da
 * gönderilebilir; yetki kontrolü görünürlüğe değil bu kapıya dayanmalı.
 */
export async function requireYazma(): Promise<SessionUser> {
  const user = await requireUser();
  const engel = await yazmaEngeli(user);
  if (engel) throw new Error(engel);
  return user;
}

/**
 * İŞLETME AYARLARI KAPISI — garsonu dışarıda bırakır.
 *
 * `requireYazma` + `canAccessBusiness` ikilisi yetmiyordu: ikisi de
 * garson için geçiyor ve menüde gizlenen ayar sayfası adres çubuğundan
 * açılıp kaydedilebiliyordu (bkz. isletmeAyariDegistirebilirMi).
 */
export async function requireIsletmeYonetimi(): Promise<SessionUser> {
  const user = await requireYazma();
  if (!isletmeAyariDegistirebilirMi(user.role)) {
    throw new Error("İşletme ayarlarını değiştirme yetkiniz yok.");
  }
  return user;
}

/** Sayfa tarafı: yetkisiz rol ayar ekranlarını hiç görmesin. */
export async function requireIsletmeSayfasi(): Promise<SessionUser> {
  const user = await requireUser();
  if (!isletmeAyariDegistirebilirMi(user.role)) redirect(YETKISIZ);
  return user;
}

/**
 * Yazma engelinin SEBEBİ — engel yoksa null.
 *
 * requireYazma'dan ayrıldı çünkü o, oturum yoksa `redirect()` atıyor ve bu
 * bir API rotasında (Server Action değil) yanıt yerine yönlendirme hatası
 * üretir. Kupon yakma ucu (/api/kupon-dogrula) bu yüzden yazma kontrolünü
 * hiç yapmıyordu: aboneliği bitmiş bir hesabın personeli kupon
 * yakabiliyordu. Kural artık tek yerde, iki farklı sarmalayıcı ile.
 */
export async function yazmaEngeli(user: SessionUser): Promise<string | null> {
  if (!yazabilirMi(user.role)) {
    return "Bu hesap salt okunur; değişiklik yapamaz.";
  }
  // Süresi dolmuş hesap salt okunur: sahibi girip verisini görebilir ve dışa
  // aktarabilir ama menü/anket/kullanıcı üzerinde değişiklik yapamaz. Platform
  // yöneticisi bu kısıttan muaf (ödemeyi görüp süreyi o uzatıyor).
  if (user.role !== "superadmin" && user.accountId) {
    const hesap = await prisma.account.findUnique({
      where: { id: user.accountId },
      select: { active: true, expiresAt: true },
    });
    // active:false olan zaten giremez; buradaki tek durum "aktif ama süresi
    // dolmuş" hesap.
    if (hesap?.active && !hesapAktifMi(hesap)) {
      return "Aboneliğinizin süresi doldu; yenilenene kadar değişiklik yapılamaz.";
    }
  }
  return null;
}

/**
 * Kullanıcının "işlem yaptığı" hesap.
 *
 * Superadmin bir hesaba geçtiyse yeni kayıtlar (işletme, kullanıcı) o hesaba
 * açılır; geçmediyse null döner ve çağıran taraf hata verir.
 */
export async function actingAccountId(user: SessionUser): Promise<string | null> {
  return effectiveAccountId(user);
}

/** Yalnızca platformu işleten tarafın erişebileceği sayfalar için. */
export async function requireSuperadmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "superadmin") redirect(YETKISIZ);
  return user;
}

/**
 * Platform SAYFALARI (Hesaplar, Abonelikler, Sistem...) — eylemler değil.
 *
 * Bir hesap görüntülenirken panel "müşterinin gördüğü" olmalı; platform
 * ekranları açık kalınca bu vaat bozuluyordu (QA #19). Eylemler bilerek
 * requireSuperadmin'de kalıyor: görüntülemeden çıkış (exitAccount) da bir
 * platform eylemi ve görüntüleme sırasında çalışabilmeli.
 */
export async function requirePlatformSayfasi(): Promise<SessionUser> {
  const user = await requireSuperadmin();
  if (await getActiveAccountId(user)) redirect("/admin?erisim=goruntuleme");
  return user;
}

/**
 * Bir kiracının verisini gösteren sayfaların kapısı.
 *
 * Platform yöneticisi hiçbir işletmenin sahibi değil; hesap seçmeden bu
 * ekranlara girerse tüm kiracıların verisi tek potada karışır ve "kimin
 * ortalaması bu?" sorusunun cevabı olmaz. Önce Hesaplar'dan bir hesaba
 * girmesi gerekiyor.
 */
export async function requireTenant(): Promise<SessionUser> {
  const user = await requireUser();
  // Saha personeli (garson) rapor/ayar ekranlarına hiç girmez — kendi
  // vardiya/görev ekranına düşer. Bu kapı olmasaydı requireTenant'a bağlı
  // her sayfa (Özet, Geri bildirimler, QR Menü...) garsona da açık kalırdı.
  if (user.role === "garson") redirect("/admin/vardiyalarim");
  if (user.role === "superadmin" && !(await effectiveAccountId(user))) {
    redirect("/admin/hesaplar");
  }
  return user;
}

/** Hem hesap sahibi yetkisi hem de seçili bir kiracı isteyen ekranlar. */
export async function requireTenantOwner(): Promise<SessionUser> {
  const user = await requireOwner();
  if (user.role === "superadmin" && !(await effectiveAccountId(user))) {
    redirect("/admin/hesaplar");
  }
  return user;
}

/**
 * Bir modülün kapısı. İzni olmayan sayfaya hiç giremez — menüde bağlantısı
 * da görünmez (bkz. panelMenusu), yani bu yalnızca adresi elle yazan için
 * son kapı.
 */
export async function requireModul(modul: ModulAnahtari): Promise<SessionUser> {
  const user = await requireTenant();
  if (!user.moduller.includes(modul)) redirect(YETKISIZ);
  return user;
}

/** QR Menü modülüne erişim izni olmayan personel bu sayfalara giremez. */
export async function requireMenuErisim(): Promise<SessionUser> {
  return requireModul("menu");
}

/** Geri bildirim/anket sonuçlarına erişim izni olmayan personel bu sayfalara giremez. */
export async function requireAnketErisim(): Promise<SessionUser> {
  return requireModul("anket");
}

/** Vardiya çizelgesi ve görev şablonu — planlayan taraf. */
export async function requirePersonelYonetimi(): Promise<SessionUser> {
  return requireModul("personel");
}

/**
 * Mesai takibi — personelin QR ile giriş/çıkış yaptığı modül.
 *
 * `personel` modülünden AYRI satılıyor: vardiya planlamak isteyen her
 * işletme mesai takibi istemiyor (ve tersi). Modülü olmayan hesapta
 * QR hiç üretilmiyor, okutma adresi de 404.
 */
export async function requireMesaiErisim(): Promise<SessionUser> {
  return requireModul("mesai");
}

/** Biyerlere (B2C keşfet) ayar sayfası — bkz. app/admin/(panel)/biyerlere. */
export async function requireKesfetErisim(): Promise<SessionUser> {
  return requireModul("kesfet");
}

/** Kat planı ve masa rezervasyonu — bkz. app/admin/(panel)/rezervasyon. */
export async function requireRezervasyonErisim(): Promise<SessionUser> {
  return requireModul("rezervasyon");
}

/**
 * Kullanıcı ekranları (listele/ekle/düzenle).
 *
 * Bilerek hiçbir modüle bağlı DEĞİL: modüller ticari bir paket, ekibini
 * yönetmek ise her hesabın temel işi. Personel operasyonu modülü kapalı bir
 * hesabın sahibi de kullanıcı açabilmeli — aksi halde modülü kapatmak
 * müşteriyi kendi hesabından kilitlerdi.
 *
 * requireTenant DEĞİL: o kapı, hesap seçmemiş platform yöneticisini
 * /admin/hesaplar'a atıyor. Oysa platform menüsünde "Kullanıcılar" var ve
 * oradaki liste tam olarak "bütün hesapların kullanıcıları" demek —
 * bağlantı kendi sayfasına gitmek yerine sessizce başka yere sekiyordu.
 * Kapsamı userScope belirliyor: hesap seçmemiş superadmin için {} (hepsi),
 * seçmişse o hesap.
 */
export async function requireKullaniciYonetimi(): Promise<SessionUser> {
  const user = await requireUser();
  // Saha personeli kendi vardiya ekranına düşer.
  if (user.role === "garson") redirect("/admin/vardiyalarim");
  return user;
}

/** Oturuma dönüştürülecek kullanıcı kaydı. */
export type AuthenticatedUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  accountId: string | null;
  businessId: string | null;
  phone: string | null;
};

/**
 * Kullanıcı adı + şifre doğrulaması.
 *
 * Giriş kimliği e-posta değil kullanıcı adıdır: personel değişiminde e-posta
 * değişse bile giriş bilgisi sabit kalsın diye.
 */
export async function authenticate(
  username: string,
  password: string,
): Promise<AuthenticatedUser | null> {
  const user = await prisma.user.findUnique({
    where: { username: username.trim().toLowerCase() },
    include: { account: true },
  });
  if (!user || !user.active) return null;

  // Yalnızca elle askıya alınan hesabın (active:false) kullanıcıları giremez.
  // Süresi dolmuş hesabın sahibi salt okunur girebilir: verisini görür, dışa
  // aktarır, yeniler. Yazma engeli requireYazma'da, QR kapanışı hesapAktifMi'de.
  if (user.role !== "superadmin" && user.account && !user.account.active) {
    return null;
  }

  if (!(await bcrypt.compare(password, user.passwordHash))) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as Role,
    accountId: user.accountId,
    businessId: user.businessId,
    phone: user.phone,
  };
}

/** Doğrulanmış kullanıcıdan oturum nesnesi (2FA sonrası). */
export function toSessionUser(user: AuthenticatedUser): SessionUser {
  return {
    // Modüller bilerek boş: bu nesne yalnızca jeton üretmek için kullanılıyor,
    // etkin küme her istekte getSession'da DB'den okunuyor.
    moduller: [],
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    accountId: user.accountId,
    businessId: user.businessId,
  };
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

/**
 * Aşağıdakiler tenancy.ts'teki kuralları oturumla sarmalar. Kuralların kendisi
 * orada, testlerle birlikte duruyor.
 */

/**
 * Kullanıcının görebileceği işletmelerin kimlikleri.
 *
 * Superadmin bir hesabı görüntülemeyi seçtiyse kapsam o hesaba daralır;
 * seçmediyse tüm hesapları kapsar.
 */
export const allowedBusinessIds = cache(async (user: SessionUser): Promise<string[]> => {
  const aktif = await effectiveAccountId(user);
  if (user.role === "superadmin" && aktif) {
    return allowedBusinessIdsFor(prisma, {
      role: "owner",
      accountId: aktif,
      businessId: null,
    });
  }
  return allowedBusinessIdsFor(prisma, { ...user, userId: user.id });
});

/**
 * Kullanıcının panelde seçebileceği işletmeler.
 *
 * `cache()` ile sarılı: layout kendi menüsü için bir kez, açılan sayfa
 * (menü, duyurular, vardiya çizelgesi, işletme ayarları…) kendi
 * `IsletmeSecici`'si için bir kez daha çağırıyordu — tek sayfa
 * yüklemesinde aynı sorgu iki kez atılıyordu. `user` referansı
 * `getSession()`'ın önbelleklediği aynı nesne olduğu için burası da aynı
 * istek içinde tek sorguya iniyor.
 */
export const visibleBusinesses = cache(async (user: SessionUser) => {
  const ids = await allowedBusinessIds(user);
  return prisma.business.findMany({
    where: { id: { in: ids } },
    orderBy: { createdAt: "asc" },
  });
});

/** Bir işletmeye erişim izni var mı — hesap sınırını da doğrular. */
export async function canAccessBusiness(
  user: SessionUser,
  businessId: string,
): Promise<boolean> {
  const aktif = await effectiveAccountId(user);
  if (user.role === "superadmin" && aktif) {
    return canAccessBusinessFor(
      prisma,
      { role: "owner", accountId: aktif, businessId: null },
      businessId,
    );
  }
  return canAccessBusinessFor(prisma, { ...user, userId: user.id }, businessId);
}

/**
 * Kullanıcının yönetebileceği kullanıcılar için Prisma filtresi.
 *
 * Bölge müdürünün kapsamı ATANMIŞ işletmelerine daraldığı için (bkz.
 * tenancy.ts, userScopeFor) o roldeyken atama listesi burada okunuyor —
 * kural saf dosyada, veri erişimi burada.
 */
export async function userScope(user: SessionUser) {
  const aktif = await effectiveAccountId(user);
  if (user.role === "superadmin" && aktif) return { accountId: aktif };
  const atanan = user.role === "bolge" ? await allowedBusinessIds(user) : [];
  return userScopeFor(user, atanan);
}
