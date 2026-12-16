import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/cekirdek/db";
import { gecerliKoordinatMi } from "@/lib/biyerlere/mekan";
import {
  ZIYARET_BEKLEME_SAATI,
  ZIYARET_PUANI,
  redMesaji,
  ziyaretKarari,
} from "@/lib/biyerlere/ziyaret";
import { rozetleriDegerlendir } from "@/lib/biyerlere/rozet-verme";
import { seviye } from "@/lib/biyerlere/rozet";
import { acilmasiGerekenKuponVarMi, sadakatDurumuHesapla } from "@/lib/biyerlere/sadakat";
import {
  SADAKAT_KUPON_ONEKI,
  SADAKAT_SECIMI,
  sadakatAyari,
} from "@/lib/biyerlere/sadakat-ayar";
import { ROTA_TAMAMLAMA_PUANI, rotalariDegerlendir } from "@/lib/biyerlere/rota-tamamlama";
import { apiHata, appKullaniciGerekli, govdeOku, metin } from "@/lib/kimlik/app-api";
import { SINIRLAR, hizSiniriMesaji, hizSiniriUygula } from "@/lib/kimlik/hiz-siniri";
/** Sadakat hediyesi kuponunun geçerlilik süresi. */
const SADAKAT_KUPON_GECERLILIK_GUN = 30;

/** İşlemi geri almak için kullanılan iç sinyal — dışarı sızmıyor. */
class BeklemeSuresiHatasi extends Error {}

export const dynamic = "force-dynamic";

/**
 * Masadaki QR'ı okutan tüketicinin ziyaretini doğrular.
 *
 * QR AKIŞI: masadaki basılı karekod zaten bir adres taşıyor
 * (`/f/{slug}/{masa}`). Mobil uygulama o adresi okuyup içinden slug ve
 * masa numarasını çıkarıyor ve buraya gönderiyor. Yani AYNI karekod hem
 * tarayıcıda (anonim anket) hem uygulamada (doğrulanmış ziyaret)
 * çalışıyor — basılı kodları yenilemek gerekmiyor.
 *
 * Doğrulama iki ayaklı: fiziksel karekod (uzaktan tahmin edilemez) +
 * GPS mesafesi. İkisi birlikte "gerçekten oradaydı" iddiasını taşıyor.
 */
export async function POST(request: Request) {
  const oturum = await appKullaniciGerekli(request);
  if ("yanit" in oturum) return oturum.yanit;

  // Başarılı ziyaret zaten mekan başına 4 saat kilitli; buradaki sınır
  // BAŞARISIZ denemeler için: farklı slug'lar deneyerek koordinat/mekan
  // eşleşmesi aramak ya da sunucuyu mesafe hesabıyla meşgul etmek
  // ücretsiz olmasın.
  const kota = await hizSiniriUygula(SINIRLAR.ziyaret, oturum.kullanici.id);
  if (!kota.izin) return apiHata(hizSiniriMesaji(kota), 429);

  const govde = await govdeOku(request);
  if (!govde) return apiHata("Geçersiz istek gövdesi.", 400);

  const slug = metin(govde, "slug");
  const masa = metin(govde, "masa");
  if (!slug) return apiHata("Mekan bilgisi eksik.", 400);

  const enlem = Number(govde.enlem);
  const boylam = Number(govde.boylam);
  const kullaniciKonumu = gecerliKoordinatMi(enlem, boylam)
    ? { enlem, boylam }
    : null;

  const simdi = new Date();
  const mekan = await prisma.business.findFirst({
    where: {
      slug,
      account: {
        active: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: simdi } }],
      },
    },
    select: { id: true, name: true, latitude: true, longitude: true, ...SADAKAT_SECIMI },
  });
  if (!mekan) return apiHata("Mekan bulunamadı.", 404);

  const sonZiyaret = await prisma.appVisit.findFirst({
    where: { appUserId: oturum.kullanici.id, businessId: mekan.id },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });

  const karar = ziyaretKarari({
    kullaniciKonumu,
    mekanKonumu:
      mekan.latitude !== null && mekan.longitude !== null
        ? { enlem: mekan.latitude, boylam: mekan.longitude }
        : null,
    sonZiyaret: sonZiyaret?.createdAt ?? null,
    simdi,
  });

  if (!karar.kabul) {
    // 409: istek biçimsel olarak doğru ama şu anki duruma uymuyor.
    // Mobil taraf bu ayrımı kullanıcıya farklı mesajlarla gösteriyor.
    return NextResponse.json(
      {
        hata: redMesaji(karar.neden),
        neden: karar.neden,
        mesafeMetre: karar.mesafeMetre,
        beklemeSaati: ZIYARET_BEKLEME_SAATI,
      },
      { status: 409 },
    );
  }

  // Masa bulunamazsa ziyaret yine sayılıyor: karekod doğru mekana ait ve
  // GPS doğrulandı. Masa numarası ikincil bir ayrıntı — giriş karekodu
  // ya da silinmiş bir masa yüzünden gerçek bir ziyareti reddetmek
  // kullanıcıyı haksız yere cezalandırırdı.
  const table = masa
    ? await prisma.table.findUnique({
        where: {
          businessId_tableNumber: { businessId: mekan.id, tableNumber: masa },
        },
        select: { id: true },
      })
    : null;

  /**
   * Ziyaret yazımı SERIALIZABLE — ve bu bir yarış durumunu kapatıyor.
   *
   * Önceki hâlde bekleme kontrolü ile yazım arasında hiçbir atomiklik
   * yoktu: son ziyaret okunuyor, karar veriliyor, sonra yazılıyordu.
   * Eşzamanlı istekler AYNI "son ziyaret"i okuyup hepsi kabul alıyordu.
   * Ölçüldü — 8 eşzamanlı istek 8 ziyaret ve 10 yerine 80 puan üretti;
   * yani 4 saatlik bekleme kuralı tek bir çift tıkla ya da elle kurulmuş
   * paralel isteklerle tamamen atlanabiliyordu.
   *
   * Çözüm: bekleme kontrolü ile yazımı AYNI serializable işleme almak.
   * Postgres'in SSI'ı tam bu deseni (predicate üzerine write skew)
   * yakalıyor ve ikinci işlemi 40001 ile düşürüyor. Prisma bunu P2034
   * olarak yüzeye çıkarıyor; biz onu "biri bizden önce yazdı" diye okuyup
   * kullanıcıya normal bekleme mesajını gösteriyoruz.
   *
   * Tekillik kısıtı NEDEN kullanılmadı: bekleme penceresi KAYAN (son
   * ziyaretten 4 saat), sabit değil. Sabit pencereye dayalı bir unique
   * kısıt, 03:59 ve 04:01'deki iki ziyareti ayrı pencerelere düşürüp
   * kuralı değiştirirdi.
   */
  let ziyaret: { id: string; createdAt: Date };
  try {
    ziyaret = await prisma.$transaction(
      async (tx) => {
        // Kontrol İŞLEMİN İÇİNDE tekrarlanıyor — dışarıdaki okuma artık
        // yalnızca hızlı elemek için; bağlayıcı olan bu.
        const sonKayit = await tx.appVisit.findFirst({
          where: { appUserId: oturum.kullanici.id, businessId: mekan.id },
          orderBy: { createdAt: "desc" },
          select: { createdAt: true },
        });
        if (
          sonKayit &&
          (Date.now() - sonKayit.createdAt.getTime()) / (1000 * 60 * 60) <
            ZIYARET_BEKLEME_SAATI
        ) {
          throw new BeklemeSuresiHatasi();
        }

        const yeni = await tx.appVisit.create({
          data: {
            appUserId: oturum.kullanici.id,
            businessId: mekan.id,
            tableId: table?.id ?? null,
            mesafeMetre: karar.mesafeMetre,
          },
          select: { id: true, createdAt: true },
        });
        await tx.appUser.update({
          where: { id: oturum.kullanici.id },
          data: { puan: { increment: ZIYARET_PUANI } },
        });
        return yeni;
      },
      { isolationLevel: "Serializable" },
    );
  } catch (hata) {
    // Bekleme kuralı ya da eşzamanlı bir istek: ikisinin de kullanıcıya
    // söyleyeceği şey aynı, çünkü sonuç aynı — bu ziyaret sayılmadı.
    const cakisma =
      hata instanceof BeklemeSuresiHatasi ||
      (hata as { code?: string }).code === "P2034";
    if (!cakisma) throw hata;

    return NextResponse.json(
      {
        hata: redMesaji("cok-erken"),
        neden: "cok-erken",
        mesafeMetre: karar.mesafeMetre,
        beklemeSaati: ZIYARET_BEKLEME_SAATI,
      },
      { status: 409 },
    );
  }

  // Rota tamamlama ÖNCE değerlendiriliyor: puanı doğrudan DB'ye yazıyor,
  // rozet değerlendirmesi (aşağıda) `toplamPuan`'ı DB'den okuyor — sıra
  // ters olsaydı yanıttaki toplam puan rota bonusunu içermezdi.
  const tamamlananRotalar = await rotalariDegerlendir(oturum.kullanici.id, mekan.id);

  // Rozet değerlendirmesi ziyaret YAZILDIKTAN sonra: kazanma koşulları
  // yeni kaydı da sayıyor (ör. ilk ziyarette "İlk Adım").
  const rozetSonucu = await rozetleriDegerlendir(oturum.kullanici.id);

  // Sadakat damga kartı — YALNIZCA işletme açtıysa (bkz.
  // lib/biyerlere/sadakat-ayar.ts). Sayılan ziyaretler sadakatin açıldığı
  // andan sonrakiler; kupon sayımı da aynı pencerede, böylece kapatıp
  // yeniden açmak kartı temiz bir sayfadan başlatıyor.
  const ayar = sadakatAyari(mekan);
  let sadakatYaniti: {
    damgaSayisi: number;
    esik: number;
    kalanZiyaret: number;
    odul: string;
    kazanilanKupon: { id: string; indirim: string } | null;
  } | null = null;

  if (ayar) {
    const pencere = { gte: ayar.baslangic };
    const [ziyaretSayisi, acilmisKupon] = await Promise.all([
      prisma.appVisit.count({
        where: { appUserId: oturum.kullanici.id, businessId: mekan.id, createdAt: pencere },
      }),
      prisma.coupon.count({
        where: {
          appUserId: oturum.kullanici.id,
          businessId: mekan.id,
          code: { startsWith: SADAKAT_KUPON_ONEKI },
          createdAt: pencere,
        },
      }),
    ]);
    const durum = sadakatDurumuHesapla(ziyaretSayisi, ayar.esik);

    /**
     * Kupon "eşiği tam bu ziyarette geçti mi" koşuluyla DEĞİL, "hak
     * edilen kadar kupon açılmış mı" koşuluyla üretiliyor: yazma bir
     * sebeple düşerse kaçan kupon bir sonraki ziyarette açılıyor
     * (idempotent ve kendini onaran).
     */
    let kazanilanKupon: { id: string; indirim: string } | null = null;
    if (acilmasiGerekenKuponVarMi(ziyaretSayisi, acilmisKupon, ayar.esik)) {
      const kupon = await prisma.coupon.create({
        data: {
          businessId: mekan.id,
          appUserId: oturum.kullanici.id,
          code: `${SADAKAT_KUPON_ONEKI}${randomBytes(6).toString("hex")}`,
          discount: `${ayar.odul} (sadakat ödülü)`,
          expiresAt: new Date(Date.now() + SADAKAT_KUPON_GECERLILIK_GUN * 24 * 60 * 60 * 1000),
        },
        select: { id: true, discount: true },
      });
      kazanilanKupon = { id: kupon.id, indirim: kupon.discount };
    }

    sadakatYaniti = {
      damgaSayisi: durum.damgaSayisi,
      esik: durum.esik,
      kalanZiyaret: durum.kalanZiyaret,
      odul: ayar.odul,
      kazanilanKupon,
    };
  }

  return NextResponse.json(
    {
      ziyaret: {
        id: ziyaret.id,
        mekanAdi: mekan.name,
        mesafeMetre: karar.mesafeMetre,
        tarih: ziyaret.createdAt,
      },
      kazanilanPuan: ZIYARET_PUANI,
      // Uygulama "tebrikler, X rozetini açtın" ekranını yalnızca bu liste
      // doluyken gösteriyor; her ziyarette aynı rozeti kutlamak
      // kutlamayı anlamsızlaştırırdı.
      yeniRozetler: rozetSonucu.yeniRozetler,
      toplamPuan: rozetSonucu.toplamPuan,
      seviye: seviye(rozetSonucu.toplamPuan),
      // Sadakat kapalıysa alan HİÇ GÖNDERİLMİYOR: sıfırlarla dolu bir
      // nesne uygulamada "0/10 damga" diye boş bir çubuk çizdirirdi.
      ...(sadakatYaniti ? { sadakat: sadakatYaniti } : {}),
      // Bu ziyaretle tamamlanan rota(lar) — genelde 0 ya da 1 eleman, iki
      // ayrı rotanın son durağı aynı ziyaret olması nadir ama imkansız
      // değil, o yüzden liste.
      tamamlananRotalar,
      rotaTamamlamaPuani: ROTA_TAMAMLAMA_PUANI,
    },
    { status: 201 },
  );
}
