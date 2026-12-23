import "server-only";
import { prisma } from "../cekirdek/db";
import type { SessionUser } from "../kimlik/session-token";

/**
 * Kim ne yaptı kaydı.
 *
 * Çok kiracılı bir üründe "şikayeti kim çözüldü yaptı", "menüyü kim
 * değiştirdi" sorularının cevabı olmalı; bir uyuşmazlıkta dayanağımız bu.
 *
 * Kayıt yazımı asla işlemi bozmaz: denetim kaydı tutulamadı diye
 * kullanıcının menü güncellemesi geri alınmaz — hata log'a düşer.
 */

export type DenetimEylemi =
  | "feedback.status"
  | "feedback.note"
  | "feedback.respond"
  | "feedback.acikYanit"
  | "menu.category"
  | "menu.item"
  | "business.create"
  | "business.update"
  | "business.category"
  | "business.table"
  | "business.duyuru"
  | "business.flasIndirim"
  /** Kullanıcının açtığı buluşma çağrısı moderasyonla kaldırıldı. */
  | "biyerlere.etkinlik.kaldir"
  /** Biyerlere kullanıcısının bir yorumu şikayet etmesi (bkz. lib/biyerlere/sikayet.ts). */
  | "biyerlere.sikayet"
  /** İşletme sahibi Biyerlere'de listelenmek için başvurdu. */
  | "biyerlere.basvuru"
  /** Platform başvuruyu onayladı (Keşfet modülü açıldı) ya da reddetti. */
  | "biyerlere.basvuru.onay"
  | "biyerlere.basvuru.ret"
  /** Platform şikayet edilen yorumu yayından kaldırdı. */
  | "biyerlere.yorum.kaldir"
  /** Platform şikayeti yersiz buldu; yorum yayında kalıyor. */
  | "biyerlere.sikayet.reddet"
  /** Platform bir Biyerlere kullanıcısının hesabını kapattı. */
  | "biyerlere.kullanici.kapat"
  /** İşletme sadakat damga kartını açtı/kapattı ya da ayarını değiştirdi. */
  | "biyerlere.sadakat"
  /** Kasada bir Biyerlere kuponu kullanıldı (yakıldı). */
  | "biyerlere.kupon.kullan"
  /** Mekan galerisine fotoğraf eklendi, silindi ya da sırası değişti. */
  | "biyerlere.galeri"
  | "rezervasyon.bolgeEkle"
  | "rezervasyon.bolgeSil"
  | "rezervasyon.planKaydet"
  | "rezervasyon.olustur"
  | "rezervasyon.guncelle"
  | "rezervasyon.durum"
  | "rezervasyon.uygulamaAyari"
  | "mesai.qr"
  | "mesai.ip"
  | "mesai.duzelt"
  | "business.vardiya"
  | "business.izin"
  | "user.create"
  | "user.update"
  | "user.toggle"
  | "user.password"
  | "account.create"
  | "account.toggle"
  | "account.askiya"
  | "account.aktif"
  | "account.subscription"
  | "account.payment"
  | "account.enter"
  | "account.exit"
  | "consent.reported"
  | "platform.rota"
  | "platform.sponsor"
  | "platform.pushKredisi"
  | "platform.biyerlerePlus";

export const EYLEM_METNI: Record<DenetimEylemi, string> = {
  "feedback.status": "Geri bildirim durumu",
  "feedback.note": "Dahili not",
  "feedback.respond": "Müşteriye yanıt",
  "feedback.acikYanit": "Yoruma açık yanıt",
  "biyerlere.basvuru": "Biyerlere başvurusu",
  "biyerlere.basvuru.onay": "Biyerlere başvurusu onaylandı",
  "biyerlere.basvuru.ret": "Biyerlere başvurusu reddedildi",
  "menu.category": "Menü bölümü",
  "menu.item": "Menü ürünü",
  "business.create": "İşletme açıldı",
  "business.update": "İşletme ayarları",
  "business.category": "Anket kategorisi",
  "business.table": "Masa",
  "business.duyuru": "Duyuru",
  "rezervasyon.bolgeEkle": "Rezervasyon bölgesi eklendi",
  "rezervasyon.bolgeSil": "Rezervasyon bölgesi silindi",
  "rezervasyon.planKaydet": "Kat planı güncellendi",
  "rezervasyon.olustur": "Rezervasyon oluşturuldu",
  "rezervasyon.guncelle": "Rezervasyon güncellendi",
  "rezervasyon.durum": "Rezervasyon durumu",
  "rezervasyon.uygulamaAyari": "Uygulamadan rezervasyon ayarı",
  "mesai.qr": "Mesai QR kodu",
  "mesai.ip": "Mesai IP ayarı",
  "mesai.duzelt": "Mesai kaydı düzeltildi",
  "business.flasIndirim": "Flaş indirim",
  "biyerlere.etkinlik.kaldir": "Buluşma kaldırıldı",
  "biyerlere.sikayet": "Yorum şikayeti",
  "biyerlere.yorum.kaldir": "Yorum yayından kaldırıldı",
  "biyerlere.sikayet.reddet": "Şikayet reddedildi",
  "biyerlere.kullanici.kapat": "Biyerlere kullanıcısı kapatıldı",
  "biyerlere.sadakat": "Sadakat ayarı",
  "biyerlere.kupon.kullan": "Kupon kullanıldı",
  "biyerlere.galeri": "Mekan galerisi",
  "business.vardiya": "Vardiya çizelgesi",
  "business.izin": "Personel izni",
  "user.create": "Kullanıcı açıldı",
  "user.update": "Kullanıcı güncellendi",
  "user.toggle": "Kullanıcı aktifliği",
  "user.password": "Şifre değişimi",
  "account.create": "Hesap açıldı",
  // Eski kayıtlar: hem askıya alma hem geri açma bu tek eylemle yazılıyordu.
  "account.toggle": "Hesap durumu",
  "account.askiya": "Hesap askıya alındı",
  "account.aktif": "Hesap aktifleştirildi",
  "account.subscription": "Abonelik/geçerlilik",
  "account.payment": "Ödeme kaydı",
  "account.enter": "Hesaba giriş (platform)",
  "account.exit": "Hesaptan çıkış (platform)",
  "consent.reported": "İYS bildirimi",
  "platform.rota": "Biyerlere rotası",
  "platform.sponsor": "Biyerlere sponsor bannerı",
  "platform.pushKredisi": "Biyerlere push kredisi",
  "platform.biyerlerePlus": "Biyerlere Plus üyeliği",
};

/**
 * Denetim kaydının hangi satırlarının görüleceği.
 *
 * Kiracı yalnızca kendi hesabındaki ve kendi ekibinin yaptığı işleri görür:
 * hesabı askıya alma, abonelik değiştirme, hesaba girip çıkma gibi kayıtlar
 * üst katmanın iç denetimidir, alt katmana açılmaz. Kural burada saf bir
 * fonksiyonda duruyor ki test edilebilsin — sayfada elle kurulan bir filtre
 * gözden kaçtığında sızıntı sessiz olur.
 */
export function denetimKapsami(
  role: string,
  aktifHesapId: string | null,
  kullaniciHesapId: string | null,
) {
  if (role === "superadmin" && !aktifHesapId) return {};
  return {
    accountId: aktifHesapId ?? kullaniciHesapId ?? "__yok__",
    NOT: { actorRole: "superadmin" },
  };
}

export async function denetimYaz(
  user: Pick<SessionUser, "id" | "name" | "role" | "accountId">,
  action: DenetimEylemi,
  bilgi: {
    detail?: string;
    entity?: string;
    entityId?: string;
    /** Etkilenen kiracı; platform işlemlerinde kullanıcının hesabından farklı olur. */
    accountId?: string | null;
  } = {},
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        accountId: bilgi.accountId ?? user.accountId ?? null,
        actorId: user.id,
        // Ad ve rol o anki haliyle kopyalanıyor: kullanıcı silinse ya da
        // rolü değişse bile kaydın anlamı bozulmasın.
        actorName: user.name,
        actorRole: user.role,
        action,
        detail: bilgi.detail?.slice(0, 500),
        entity: bilgi.entity,
        entityId: bilgi.entityId,
      },
    });
  } catch (error) {
    console.error("[denetim] kayıt yazılamadı:", error);
  }
}
