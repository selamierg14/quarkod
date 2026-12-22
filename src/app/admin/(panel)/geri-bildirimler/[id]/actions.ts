"use server";

import { revalidatePath } from "next/cache";
import { canAccessBusiness, requireYazma } from "@/lib/kimlik/auth";
import { denetimYaz } from "@/lib/rapor/denetim";
import { prisma } from "@/lib/cekirdek/db";
import { FEEDBACK_STATUSES } from "@/lib/cekirdek/constants";
import { sendSms } from "@/lib/altyapi/sms";
import { sendMail } from "@/lib/altyapi/mailer";
import { yanitEngeli } from "@/lib/cekirdek/yanit";
import { EN_UZUN_ACIK_YANIT } from "./acik-yanit";

export type UpdateState = { error?: string; saved?: boolean };

export type RespondState = { error?: string; sent?: boolean };

/** Müşteriye gönderilebilecek yanıtın en fazla uzunluğu (tek SMS'e sığsın). */
const MAX_RESPONSE = 480;

/**
 * Şikayet döngüsünü kapatır: müşteriye panelden SMS ya da e-posta gönderir.
 *
 * KVKK sınırı katı: müşteri "yalnızca bu geri bildirim hakkında bana dönülsün"
 * diye açık rıza verdiyse iletişim kurulabilir. Rıza yoksa, iletişim bilgisi
 * yoksa ya da saklama süresi dolup bilgi silindiyse yanıt açılmaz — bu kontrol
 * arayüzde de yapılıyor ama asıl kapı burası.
 */
export async function respondToCustomer(
  _prev: RespondState,
  formData: FormData,
): Promise<RespondState> {
  const user = await requireYazma();
  const id = String(formData.get("id") ?? "");
  const mesaj = String(formData.get("mesaj") ?? "").trim();

  if (!mesaj) return { error: "Boş mesaj gönderilemez." };
  if (mesaj.length > MAX_RESPONSE) {
    return { error: `Mesaj çok uzun (en fazla ${MAX_RESPONSE} karakter).` };
  }

  const feedback = await prisma.feedback.findUnique({ where: { id } });
  if (!feedback) return { error: "Kayıt bulunamadı." };
  if (!(await canAccessBusiness(user, feedback.businessId))) {
    return { error: "Bu kayda erişim yetkiniz yok." };
  }

  // KVKK kapısı: rıza + iletişim bilgisi + bilgi hâlâ duruyor olmalı.
  // Kural src/lib/yanit.ts'te; arayüz de aynı kaynağı kullanıyor.
  const engel = yanitEngeli(feedback);
  if (engel) return { error: engel };
  // yanitEngeli null döndüyse contactInfo garanti dolu; TS'e yerel değişkenle
  // bunu bildiriyoruz.
  const hedef = feedback.contactInfo as string;
  const kanal = feedback.contactType === "eposta" ? "eposta" : "telefon";

  const sonuc =
    kanal === "eposta"
      ? await sendMail(hedef, "Geri bildiriminiz hakkında", mesaj)
      : await sendSms(hedef, mesaj);

  if (!sonuc.sent) {
    return {
      error:
        sonuc.error ??
        (kanal === "eposta" ? "E-posta gönderilemedi." : "SMS gönderilemedi."),
    };
  }

  const now = new Date();
  await prisma.feedback.update({
    where: { id },
    data: {
      respondedAt: now,
      responseText: mesaj,
      responseChannel: kanal,
      // Müşteriye dönüş yapıldıysa döngü kapanmış demektir; ilk çözülüş anını
      // damgalayıp durumu "çözüldü"ye çekiyoruz. Zaten çözülmüşse dokunmuyoruz.
      ...(feedback.status !== "cozuldu"
        ? { status: "cozuldu", statusChangedAt: now }
        : {}),
      ...(!feedback.resolvedAt ? { resolvedAt: now } : {}),
    },
  });

  await denetimYaz(user, "feedback.respond", {
    entity: "feedback",
    entityId: id,
    detail: `${kanal === "eposta" ? "E-posta" : "SMS"} ile yanıtlandı`,
  });

  revalidatePath(`/admin/geri-bildirimler/${id}`);
  revalidatePath("/admin/geri-bildirimler");
  revalidatePath("/admin");

  return { sent: true };
}

export async function updateFeedback(
  _prev: UpdateState,
  formData: FormData,
): Promise<UpdateState> {
  const user = await requireYazma();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const internalNote = String(formData.get("internalNote") ?? "").slice(0, 2000);

  const feedback = await prisma.feedback.findUnique({ where: { id } });
  if (!feedback) return { error: "Kayıt bulunamadı." };
  if (!await canAccessBusiness(user, feedback.businessId)) {
    return { error: "Bu kayda erişim yetkiniz yok." };
  }
  if (!(status in FEEDBACK_STATUSES)) {
    return { error: "Geçersiz durum." };
  }

  const statusChanged = status !== feedback.status;
  // "Değişti" (eski/yeni metin trim edilmiş halde farklı) ayrı bir sorudan
  // ayrı: kullanıcı formu hiçbir şeye dokunmadan tekrar kaydettiğinde
  // "kim yazdı" bilgisini bozmamalı — yalnızca gerçek bir değişiklik yeni
  // yazar/tarih damgası almalı.
  const eskiNot = (feedback.internalNote ?? "").trim();
  const yeniNot = internalNote.trim();
  const notDegisti = yeniNot !== eskiNot;
  const now = new Date();

  await prisma.feedback.update({
    where: { id },
    data: {
      status,
      internalNote: internalNote || null,
      ...(notDegisti
        ? { internalNoteBy: yeniNot ? user.name : null, internalNoteAt: yeniNot ? now : null }
        : {}),
      ...(statusChanged ? { statusChangedAt: now } : {}),
      // resolvedAt yalnızca ilk çözülüşte yazılır: kayıt tekrar açılıp
      // kapatılırsa yanıt süresi metriği bozulmasın.
      ...(status === "cozuldu" && !feedback.resolvedAt ? { resolvedAt: now } : {}),
    },
  });

  // Durum ve not ayrı olaylar: biri notu yazıp gitti, saatler sonra bir
  // başkası durumu değiştirdiyse ikisi de KENDİ satırında görünmeli — tek
  // bir "son işlem" alanına sığdırılınca ikincisi birinciyi silerdi.
  // Gerçek bir değişiklik yoksa (form dokunulmadan tekrar kaydedildiyse)
  // hiç yazmıyoruz; aksi halde bu kaydın geçmişi anlamsız satırlarla dolardı.
  if (statusChanged) {
    await denetimYaz(user, "feedback.status", {
      entity: "feedback",
      entityId: id,
      detail: `${FEEDBACK_STATUSES[feedback.status as keyof typeof FEEDBACK_STATUSES] ?? feedback.status} → ${FEEDBACK_STATUSES[status as keyof typeof FEEDBACK_STATUSES]}`,
    });
  }
  if (notDegisti) {
    await denetimYaz(user, "feedback.note", {
      entity: "feedback",
      entityId: id,
      detail: yeniNot ? "Dahili not güncellendi" : "Dahili not silindi",
    });
  }

  revalidatePath(`/admin/geri-bildirimler/${id}`);
  revalidatePath("/admin/geri-bildirimler");
  revalidatePath("/admin");

  return { saved: true };
}

export type AcikYanitState = { error?: string; saved?: string };

/**
 * Yoruma İŞLETMENİN HERKESE AÇIK YANITI — Biyerlere mekan sayfasında
 * yorumun altında görünür.
 *
 * `respondToCustomer`dan bilerek ayrı: o müşteriye özel ve rıza
 * gerektiren bir ileti, bu ise herkesin okuyacağı bir metin. Yalnızca
 * uygulamada yazılmış ve herkese açık gösterilen yorumlara yazılabiliyor;
 * anonim anket cevaplarının herkese açık bir yüzü yok. Boş gönderim
 * yanıtı kaldırır.
 */
export async function acikYanitYaz(
  _prev: AcikYanitState,
  formData: FormData,
): Promise<AcikYanitState> {
  const user = await requireYazma();
  const id = String(formData.get("id") ?? "");
  const metin = String(formData.get("acikYanit") ?? "").trim();
  if (metin.length > EN_UZUN_ACIK_YANIT) {
    return { error: `Yanıt çok uzun (en fazla ${EN_UZUN_ACIK_YANIT} karakter).` };
  }

  const feedback = await prisma.feedback.findUnique({
    where: { id },
    select: { id: true, businessId: true, appUserId: true, comment: true },
  });
  if (!feedback) return { error: "Kayıt bulunamadı." };
  if (!(await canAccessBusiness(user, feedback.businessId))) {
    return { error: "Bu kayda erişim yetkiniz yok." };
  }
  if (!feedback.appUserId || !feedback.comment) {
    return { error: "Yalnızca Biyerlere'de yazılmış yorumlara açık yanıt verilebilir." };
  }

  await prisma.feedback.update({
    where: { id },
    data: metin ? { acikYanit: metin, acikYanitAt: new Date() } : { acikYanit: null, acikYanitAt: null },
  });

  await denetimYaz(user, "feedback.acikYanit", {
    entity: "feedback",
    entityId: id,
    detail: metin ? "Yoruma açık yanıt yazıldı" : "Yoruma açık yanıt kaldırıldı",
  });

  revalidatePath(`/admin/geri-bildirimler/${id}`);
  return { saved: metin ? "Yanıt Biyerlere'de yayında." : "Yanıt kaldırıldı." };
}
