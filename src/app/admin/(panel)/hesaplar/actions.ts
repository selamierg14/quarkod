"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hashPassword, requireSuperadmin } from "@/lib/kimlik/auth";
import { denetimYaz } from "@/lib/rapor/denetim";
import { prisma } from "@/lib/cekirdek/db";
import { MODUL_ANAHTARLARI, istenenModulleriSuz } from "@/lib/kimlik/moduller";
import { clearActiveAccount, setActiveAccount } from "@/lib/kimlik/impersonation";
import { normalizePhone, toUsername, usernameProblem } from "@/lib/kimlik/username";
import { uniqueConstraintMessage } from "@/lib/cekirdek/unique-error";
import { tarihGirdisi } from "@/lib/isletme/abonelik";
import { sifreSorunu } from "@/lib/kimlik/sifre";
import { parsePrice, formatPrice } from "@/lib/isletme/menu";
import { alanDogrula } from "@/lib/cekirdek/desenler";
import { ilkHata } from "@/lib/cekirdek/girdi";

export type AccountFormState = {
  error?: string;
  saved?: string;
  /** Geçmiş bitiş tarihi onay kutusunu göster (bkz. updateSubscription). */
  gecmisOnayGerek?: boolean;
};

/** Aboneliği uzatmak için izin verilen ay seçenekleri. 0 = sadece kaydet. */
const UZATMA_AYLARI = [0, 1, 3, 6, 12];

/**
 * Bir aboneliğe ödeme işler ve isteğe bağlı olarak süreyi uzatır.
 *
 * Ödeme ve uzatma tek transaction: uzatma yazılıp ödeme kaydı düşmezse (ya da
 * tersi) hesabın gelir geçmişi tutarsız kalırdı. Uzatma, hesabın kalan
 * süresine eklenir — süresi henüz dolmadıysa müşteri hakkını kaybetmesin;
 * dolduysa bugünden başlar.
 */
export async function recordPayment(
  _prev: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const actor = await requireSuperadmin();

  const accountId = String(formData.get("accountId") ?? "");
  const account = await prisma.account.findUnique({ where: { id: accountId } });
  if (!account) return { error: "Hesap bulunamadı." };

  const amountKurus = parsePrice(String(formData.get("amount") ?? ""));
  if (amountKurus === undefined) {
    return { error: "Tutar anlaşılmadı. Örnek: 1290 ya da 1290,00" };
  }
  if (amountKurus === null || amountKurus <= 0) {
    return { error: "Sıfırdan büyük bir tutar girin." };
  }

  const ay = Number(formData.get("uzatmaAy") ?? "0");
  if (!UZATMA_AYLARI.includes(ay)) {
    return { error: "Geçersiz uzatma süresi." };
  }

  const note = String(formData.get("note") ?? "").trim().slice(0, 200) || null;

  // Uzatma tabanı: kalan süre varsa onun üstüne, yoksa bugünden.
  let extendedTo: Date | null = null;
  if (ay > 0) {
    const simdi = new Date();
    const taban =
      account.expiresAt && account.expiresAt > simdi ? account.expiresAt : simdi;
    extendedTo = new Date(taban);
    extendedTo.setMonth(extendedTo.getMonth() + ay);
    // Ay sonu taşması ("31 Ocak + 1 ay") gün kaydırmasın diye gün sonuna sabitle.
    extendedTo.setHours(23, 59, 59, 999);
  }

  await prisma.$transaction([
    prisma.payment.create({
      data: {
        accountId,
        amountKurus,
        note,
        extendedTo,
        recordedBy: actor.name,
      },
    }),
    ...(extendedTo
      ? [
          prisma.account.update({
            where: { id: accountId },
            data: { expiresAt: extendedTo },
          }),
        ]
      : []),
  ]);

  await denetimYaz(actor, "account.payment", {
    accountId,
    entity: "account",
    entityId: accountId,
    detail: extendedTo
      ? `${formatPrice(amountKurus)} · ${ay} ay uzatıldı (→ ${extendedTo.toLocaleDateString("tr-TR")})`
      : `${formatPrice(amountKurus)} · uzatma yok`,
  });

  revalidatePath("/admin/abonelikler");
  revalidatePath("/admin/hesaplar");
  return { saved: `${formatPrice(amountKurus)} ödeme kaydedildi.` };
}

/**
 * Yeni kiracı açar ve ilk sahibini oluşturur.
 *
 * İkisi tek işlemde yapılır: sahibi olmayan bir hesap kimsenin giremediği ölü
 * bir kayıttır, o yüzden yarım bırakılmasına izin vermiyoruz.
 */
export async function createAccount(
  _prev: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const actor = await requireSuperadmin();

  const name = String(formData.get("name") ?? "").trim();
  const ownerName = String(formData.get("ownerName") ?? "").trim();
  const ownerEmail = String(formData.get("ownerEmail") ?? "").trim().toLowerCase();
  const ownerUsername = String(formData.get("ownerUsername") ?? "").trim().toLowerCase();
  const ownerPhone = String(formData.get("ownerPhone") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  // Beş alanın hiçbirinde sınır yoktu; hepsi doğrudan veritabanına
  // gidiyordu. Biçim kuralları desenler.ts'ten, tek yerden.
  const alanHatasi = ilkHata(
    alanDogrula(name, "isletmeAdi", "Hesap adı"),
    alanDogrula(ownerName, "kisiAdi", "Sahip adı"),
    alanDogrula(ownerEmail, "eposta", "Sahip e-postası"),
    alanDogrula(ownerPhone, "telefon", "Sahip telefonu"),
    alanDogrula(password, "sifre", "Şifre"),
  );
  if (alanHatasi) return { error: alanHatasi };
  // Hesabın geçerlilik tarihi açılışta veriliyor: "önce açalım sonra süre
  // koyarız" unutuluyor ve süresiz hesap kalıyordu.
  const expiresAt = tarihGirdisi(String(formData.get("expiresAt") ?? ""));

  // Ad, e-posta ve telefon kontrolleri yukarıdaki `alanHatasi` bloğunda
  // toplandı; burada elle tekrarlanan üç kontrol kaldırıldı (ve o
  // kontroldeki e-posta deseni bu dosyaya özgüydü — üç dosyada üç ayrı
  // desen vardı).
  const username = ownerUsername || toUsername(ownerEmail.split("@")[0]);
  const usernameSorun = usernameProblem(username);
  if (usernameSorun) return { error: usernameSorun };

  // 2FA kodu buraya gideceği için telefon zorunlu.
  const phone = normalizePhone(ownerPhone);
  if (!phone) {
    return { error: "Hesap sahibi için geçerli bir cep telefonu girin (5XX...)." };
  }

  const sifreHatasi = sifreSorunu(password);
  if (sifreHatasi) return { error: sifreHatasi };
  if (expiresAt === undefined) {
    return { error: "Geçerlilik tarihi hatalı. Takvimden seçin ya da boş bırakın." };
  }
  if (await prisma.user.findUnique({ where: { email: ownerEmail } })) {
    return { error: "Bu e-posta zaten kayıtlı." };
  }
  if (await prisma.user.findUnique({ where: { username } })) {
    return { error: `"${username}" kullanıcı adı zaten alınmış.` };
  }

  const passwordHash = await hashPassword(password);
  // Yeni hesapta yalnızca "QR menü" seçilebiliyordu; diğer modüller hesabı
  // açtıktan sonra detay sayfasından ayrıca açılmak zorundaydı (QA).
  const moduller = istenenModulleriSuz(
    actor.role,
    actor.moduller,
    formData.getAll("moduller").map((v) => String(v)),
  );

  let yeniHesapId: string | null = null;
  try {
    const olusan = await prisma.account.create({
    data: {
      name,
      email: ownerEmail,
      expiresAt,
      menuEnabled: moduller.includes("menu"),
      users: {
        create: {
          name: ownerName,
          username,
          email: ownerEmail,
          phone,
          role: "owner",
          passwordHash,
          moduller,
        },
      },
    },
    });
    yeniHesapId = olusan.id;
  } catch (error) {
    const mesaj = uniqueConstraintMessage(error);
    if (mesaj) return { error: mesaj };
    throw error;
  }

  await denetimYaz(actor, "account.create", {
    accountId: yeniHesapId,
    entity: "account",
    entityId: yeniHesapId ?? undefined,
    detail: `${name} hesabı açıldı (sahip: ${ownerName})`,
  });

  revalidatePath("/admin/hesaplar");
  return {
    saved: expiresAt
      ? `${name} hesabı açıldı (${expiresAt.toLocaleDateString("tr-TR")} tarihine kadar geçerli). Giriş kullanıcı adı: ${username}`
      : `${name} hesabı açıldı — süresiz. Giriş kullanıcı adı: ${username}`,
  };
}

/**
 * Hesabı askıya alır veya geri açar.
 *
 * Askıya alınan hesabın kullanıcıları panele giremez ve QR'ları çalışmaz —
 * ama verisi silinmez, ödeme yapılınca kaldığı yerden devam eder.
 */
/** Platform yöneticisi bir hesabın paneline geçer. */
export async function enterAccount(formData: FormData) {
  const actor = await requireSuperadmin();
  const id = String(formData.get("accountId") ?? "");
  const account = await prisma.account.findUnique({ where: { id } });
  if (!account) return;

  // Bu kaydın önemi diğerlerinden fazla: müşterinin verisine platform
  // ekibinden birinin girdiği an burada iz bırakır.
  await denetimYaz(actor, "account.enter", {
    accountId: account.id,
    entity: "account",
    entityId: account.id,
    detail: `${account.name} hesabına giriş yapıldı`,
  });

  await setActiveAccount(account.id);
  redirect("/admin");
}

/** Görüntülemeden çıkar; superadmin yeniden tüm hesapları görür. */
export async function exitAccount() {
  const actor = await requireSuperadmin();
  await denetimYaz(actor, "account.exit", { detail: "Hesap görüntülemeden çıkıldı" });
  await clearActiveAccount();
  redirect("/admin/hesaplar");
}

/**
 * Hesabı askıya alır ya da yeniden açar.
 *
 * Önceden tek tıkla "tersine çeviriyordu": çift tık hesabı askıya alıp hemen
 * geri açabiliyordu ve sebep hiçbir yere yazılmıyordu (QA #10). Artık hedef
 * durum açıkça gönderiliyor, askıya almak hesap adını yazıp bir sebep girmeyi
 * gerektiriyor; sebep denetim kaydına düşüyor.
 */
export async function toggleAccount(
  _prev: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const actor = await requireSuperadmin();

  const id = String(formData.get("accountId") ?? "");
  const hedef = String(formData.get("hedef") ?? "");
  if (hedef !== "askiya" && hedef !== "aktif") return { error: "Geçersiz istek." };

  const account = await prisma.account.findUnique({ where: { id } });
  if (!account) return { error: "Hesap bulunamadı." };

  const yeniAktif = hedef === "aktif";
  if (account.active === yeniAktif) {
    return { saved: yeniAktif ? "Hesap zaten aktif." : "Hesap zaten askıda." };
  }

  let sebep = "";
  if (!yeniAktif) {
    const yazilanAd = String(formData.get("onayAdi") ?? "").trim();
    if (yazilanAd.toLocaleLowerCase("tr") !== account.name.trim().toLocaleLowerCase("tr")) {
      return { error: "Onay için hesap adını birebir yazın." };
    }
    sebep = String(formData.get("sebep") ?? "").trim().slice(0, 300);
    if (sebep.length < 3) return { error: "Askıya alma sebebini yazın." };
  }

  await prisma.account.update({ where: { id }, data: { active: yeniAktif } });

  await denetimYaz(actor, yeniAktif ? "account.aktif" : "account.askiya", {
    accountId: id,
    entity: "account",
    entityId: id,
    detail: yeniAktif
      ? `${account.name} yeniden aktifleştirildi`
      : `${account.name} askıya alındı — sebep: ${sebep}`,
  });

  revalidatePath("/admin/hesaplar");
  revalidatePath(`/admin/hesaplar/${id}`);
  return { saved: yeniAktif ? "Hesap yeniden aktif." : "Hesap askıya alındı." };
}

/**
 * Aboneliğin bitiş tarihi ve satılan modüller.
 *
 * Tarih girilmezse hesap süresizdir. Süre dolduğunda hesap `active` alanına
 * bakılmadan kapanır — elle askıya almayı beklemeye gerek kalmasın diye.
 */
export async function updateSubscription(
  _prev: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const actor = await requireSuperadmin();

  const id = String(formData.get("accountId") ?? "");
  const account = await prisma.account.findUnique({ where: { id } });
  if (!account) return { error: "Hesap bulunamadı." };

  const expiresAt = tarihGirdisi(String(formData.get("expiresAt") ?? ""));
  if (expiresAt === undefined) {
    return { error: "Tarih geçersiz. Takvimden seçin ya da boş bırakın." };
  }
  // Geçmiş tarih hesabı ANINDA "süresi doldu" yapıyor ve QR'lar duruyor.
  // Önceden onaysız kaydediliyordu (QA #9); yanlış yıl seçmek bir müşteriyi
  // sessizce kapatıyordu. Bugünden önceki tarih ayrıca onay istiyor.
  const oncekiGecmisMi = account.expiresAt !== null && account.expiresAt <= new Date();
  if (
    expiresAt &&
    expiresAt <= new Date() &&
    !oncekiGecmisMi &&
    formData.get("gecmisOnay") !== "1"
  ) {
    return {
      error:
        "Seçtiğiniz tarih geçmişte: kaydederseniz hesabın süresi hemen dolar ve QR kodları durur. Eminseniz onay kutusunu işaretleyip yeniden kaydedin.",
      gecmisOnayGerek: true,
    };
  }

  const iysSonuc = alanDogrula(formData.get("iysCode"), "iysKodu", "İYS hizmet sağlayıcı kodu", {
    zorunlu: false,
  });
  if (!iysSonuc.ok) return { error: iysSonuc.hata };
  const iysCode = iysSonuc.deger;

  // Platform yöneticisi kısıtsız dağıtabilir; süzgeç yine de geçiyor ki
  // tanınmayan bir anahtar veritabanına yazılmasın.
  const moduller = istenenModulleriSuz(
    actor.role,
    actor.moduller,
    formData.getAll("moduller").map((v) => String(v)),
  );

  await prisma.$transaction([
    prisma.account.update({
      where: { id },
      data: {
        expiresAt,
        // Müşteri karşılama ekranı bu bayrağa bakıyor (bkz. menu/_secim.ts);
        // "menu" modülüyle birlikte yürüsün diye senkron tutuluyor, yoksa
        // panelde açık görünen menü müşteri tarafında kapalı kalırdı.
        menuEnabled: moduller.includes("menu"),
        iysCode: iysCode || null,
      },
    }),
    // Modüller hesabın SAHİPLERİNE veriliyor; patron bunları kendi ekibine
    // dağıtıyor. Ekip üyelerine dokunulmuyor: patronun daha önce kısıtladığı
    // bir sorumlunun izinleri, hesap ayarı kaydedilince sıfırlanmamalı.
    prisma.user.updateMany({
      where: { accountId: id, role: "owner" },
      data: { moduller },
    }),
  ]);

  await denetimYaz(actor, "account.subscription", {
    accountId: id,
    entity: "account",
    entityId: id,
    // Hesap adı detayda: denetim listesinde abonelik satırları hangi
    // müşteriye ait olduğunu söylemiyordu (QA #13).
    detail: `${account.name} — geçerlilik: ${
      expiresAt
        ? expiresAt.toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" })
        : "süresiz"
    }; modüller: ${moduller.length}/${MODUL_ANAHTARLARI.length}`,
  });

  revalidatePath("/admin/hesaplar");
  return {
    saved: expiresAt
      ? `${account.name}: abonelik ${expiresAt.toLocaleDateString("tr-TR")} tarihine kadar.`
      : `${account.name}: süresiz abonelik.`,
  };
}
