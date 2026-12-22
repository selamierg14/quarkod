import { NextResponse } from "next/server";
import { prisma } from "@/lib/cekirdek/db";
import {
  apiHata,
  appKullaniciGerekli,
  govdeOku,
  kimlikKanitiDogrula,
  metin,
} from "@/lib/kimlik/app-api";
import { alanDogrula } from "@/lib/cekirdek/desenler";
import { SINIRLAR, hizSiniriMesaji, hizSiniriUygula } from "@/lib/kimlik/hiz-siniri";
import { appEpostaKoduGonder, appKodDogrula, epostaMaskele } from "@/lib/biyerlere/app-otp";
import { postaAktifMi } from "@/lib/altyapi/mailer";

export const dynamic = "force-dynamic";

/**
 * Kurtarma e-postası — SMS'siz şifre sıfırlamanın tek yolu.
 *
 * Telefon ucuyla (`/api/app/telefon`) aynı adımlar: GET maskeli adres,
 * POST kod gönder, PUT kodu doğrula ve kaydet, DELETE kaldır.
 *
 * Adres ancak koda ulaşıldığı kanıtlanınca kaydediliyor ve PUT'taki adres
 * kodun GÖNDERİLDİĞİ adresle eşleşmek zorunda (bkz. `verifyOtpFor`'un
 * `hedef` parametresi). Aksi hâlde kişi kodu kendine alıp başkasının
 * adresini "doğrulanmış" diye hesabına bağlayabilirdi.
 *
 * Ekleme ve kaldırma kimlik kanıtı (şifre ya da Apple/Google) istiyor:
 * oturumu açık kalmış bir telefonu eline geçiren biri kurtarma adresini
 * kendi adresiyle değiştirip hesabı kalıcı olarak alamasın.
 */

function adresCoz(ham: string): string | null {
  const sonuc = alanDogrula(ham, "eposta", "E-posta");
  return sonuc.ok && sonuc.deger ? sonuc.deger.trim().toLowerCase() : null;
}

export async function GET(request: Request) {
  const oturum = await appKullaniciGerekli(request);
  if ("yanit" in oturum) return oturum.yanit;

  const kullanici = await prisma.appUser.findUnique({
    where: { id: oturum.kullanici.id },
    select: { eposta: true, epostaDogrulandi: true },
  });
  const adres = kullanici?.eposta && kullanici.epostaDogrulandi ? kullanici.eposta : null;

  return NextResponse.json({
    maskeli: adres ? epostaMaskele(adres) : null,
    // Posta sağlayıcısı yoksa uygulama bu bölümü hiç göstermiyor.
    kullanilabilir: postaAktifMi(),
  });
}

export async function POST(request: Request) {
  const oturum = await appKullaniciGerekli(request);
  if ("yanit" in oturum) return oturum.yanit;

  const govde = await govdeOku(request);
  if (!govde) return apiHata("İstek gövdesi okunamadı.", 400);

  const adres = adresCoz(metin(govde, "eposta"));
  if (!adres) return apiHata("Geçerli bir e-posta adresi girin.", 400);

  const kanit = await kimlikKanitiDogrula(oturum.kullanici.id, govde);
  if (!kanit.ok) return kanit.yanit;

  const sahipli = await prisma.appUser.findUnique({
    where: { eposta: adres },
    select: { id: true },
  });
  if (sahipli && sahipli.id !== oturum.kullanici.id) {
    return apiHata("Bu e-posta başka bir hesapta kayıtlı.", 409);
  }

  const sinir = await hizSiniriUygula(SINIRLAR.otpDeneme, oturum.kullanici.id);
  if (!sinir.izin) return apiHata(hizSiniriMesaji(sinir), 429);

  const sonuc = await appEpostaKoduGonder(oturum.kullanici.id, "eposta", adres);
  if (!sonuc.ok) return apiHata(sonuc.error, 429);

  return NextResponse.json({ maskeli: epostaMaskele(adres) });
}

export async function PUT(request: Request) {
  const oturum = await appKullaniciGerekli(request);
  if ("yanit" in oturum) return oturum.yanit;

  const govde = await govdeOku(request);
  if (!govde) return apiHata("İstek gövdesi okunamadı.", 400);

  const kod = alanDogrula(metin(govde, "kod"), "dogrulamaKodu", "Kod");
  if (!kod.ok) return apiHata(kod.hata, 400);
  const adres = adresCoz(metin(govde, "eposta"));
  if (!adres) return apiHata("Geçerli bir e-posta adresi girin.", 400);

  const sinir = await hizSiniriUygula(SINIRLAR.otpDeneme, oturum.kullanici.id);
  if (!sinir.izin) return apiHata(hizSiniriMesaji(sinir), 429);

  const dogrulama = await appKodDogrula(oturum.kullanici.id, "eposta", kod.deger, adres);
  if (!dogrulama.ok) return apiHata(dogrulama.error, 400);

  try {
    await prisma.appUser.update({
      where: { id: oturum.kullanici.id },
      data: { eposta: adres, epostaDogrulandi: new Date() },
    });
  } catch {
    // Kod gönderimiyle kayıt arasında başka bir hesap aynı adresi aldı.
    return apiHata("Bu e-posta başka bir hesapta kayıtlı.", 409);
  }

  return NextResponse.json({ maskeli: epostaMaskele(adres), dogrulandi: true });
}

export async function DELETE(request: Request) {
  const oturum = await appKullaniciGerekli(request);
  if ("yanit" in oturum) return oturum.yanit;

  const govde = await govdeOku(request);
  if (!govde) return apiHata("İstek gövdesi okunamadı.", 400);

  const kanit = await kimlikKanitiDogrula(oturum.kullanici.id, govde);
  if (!kanit.ok) return kanit.yanit;

  await prisma.appUser.update({
    where: { id: oturum.kullanici.id },
    data: { eposta: null, epostaDogrulandi: null },
  });
  return NextResponse.json({ silindi: true });
}
