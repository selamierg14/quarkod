/**
 * Sunucu hata mesajlarının İngilizce karşılıkları.
 *
 * Sunucu (`apiHata`) mesajları Türkçe üretiyor ve ~60 farklı noktadan
 * geliyor; her uca dil desteği eklemek yerine çeviri tek yerde, istemcide
 * yapılıyor. İngilizce arayüzde Türkçe bir hata kutusu, kullanıcının
 * neyi düzeltmesi gerektiğini hiç anlatmıyordu.
 *
 * Bilinmeyen bir mesaj OLDUĞU GİBİ gösteriliyor: genel bir "bir şeyler
 * ters gitti" demek, Türkçe ama doğru bilgiyi silmek olurdu. Sunucuya
 * yeni bir mesaj eklenince buraya da eklenmeli (bkz. test dosyası).
 */

const TAM: Record<string, string> = {
  "1 ile 5 arasında bir puan ver.": "Pick a rating from 1 to 5.",
  "Ad gerekli.": "Name is required.",
  "Bir şikayet sebebi seç.": "Choose a reason for the report.",
  "Biyerlere Plus üyeliğin yok ya da süresi doldu.": "You don't have Biyerlere Plus, or it has expired.",
  "Bu giriş yöntemi şu anda kullanılamıyor.": "This sign-in method isn't available right now.",
  "Bu hesap başka bir kullanıcıya bağlı.": "This account is linked to another user.",
  "Bu hesap kullanıma kapalı.": "This account has been disabled.",
  "Bu kupon az önce kullanıldı.": "This coupon was just used.",
  "Bu kupon daha önce kullanılmış.": "This coupon has already been used.",
  "Bu kupona yetkiniz yok.": "You can't use this coupon.",
  "Bu masa az önce ayrıldı. Lütfen başka bir saat seçin.": "That table was just booked. Please pick another time.",
  "Bu mekan Biyerlere Plus'a ortak değil.": "This venue isn't a Biyerlere Plus partner.",
  "Bu mekan uygulamadan rezervasyon almıyor.": "This venue doesn't take bookings in the app.",
  "Bu mekan şu an değerlendirme almıyor.": "This venue isn't accepting reviews right now.",
  "Bu numara başka bir hesapta kayıtlı.": "This number is registered to another account.",
  "Bu e-posta başka bir hesapta kayıtlı.": "This email is registered to another account.",
  "Geçerli bir e-posta adresi girin.": "Enter a valid email address.",
  "E-posta adresi geçersiz.": "Email address is invalid.",
  "Mekanın adını yaz.": "Enter the place's name.",
  "Öneri çok uzun.": "The suggestion is too long.",
  "Bu özellik şu an kullanımda değil.": "This feature isn't available right now.",
  "Bugün bu mekandan Plus hakkını zaten aldın. Yarın tekrar gel!":
    "You've already used your Plus perk here today. Come back tomorrow!",
  "Etkinlik bilgisi eksik.": "Event details are missing.",
  "Etkinlik bulunamadı.": "Event not found.",
  "Etkinlik saati anlaşılamadı.": "Couldn't read the event time.",
  "Etkinlik saatini seç.": "Pick a time for the event.",
  "Fotoğraf seçin.": "Choose a photo.",
  "Fotoğraf çok büyük. Daha küçük bir dosya deneyin.": "The photo is too large. Try a smaller file.",
  "Geçerli bir cep telefonu girin (5XX...).": "Enter a valid Turkish mobile number (5XX...).",
  "Geçerli bir cep telefonu girin.": "Enter a valid mobile number.",
  "Geçersiz bildirim jetonu.": "Invalid notification token.",
  "Geçersiz istek gövdesi.": "Invalid request.",
  "Geçersiz istek.": "Invalid request.",
  "Geçersiz koordinat.": "Invalid location.",
  "Giriş doğrulanamadı.": "Couldn't verify the sign-in.",
  "Giriş yöntemi tanınmadı.": "Unknown sign-in method.",
  "Hesap açılamadı, lütfen tekrar deneyin.": "Couldn't create the account, please try again.",
  "Hesap bulunamadı.": "Account not found.",
  "Kayıt oluşturulamadı, lütfen tekrar deneyin.": "Couldn't save, please try again.",
  "Kaç kişi olduğunuzu seçin.": "Choose how many people.",
  "Kod geçersiz ya da süresi dolmuş.": "The code is invalid or has expired.",
  "Kullanıcı adı veya şifre hatalı.": "Wrong username or password.",
  "Kupon bulunamadı.": "Coupon not found.",
  "Kuponun süresi dolmuş.": "This coupon has expired.",
  "Liste çok uzun.": "The list is too long.",
  "Mekan bilgisi eksik.": "Venue details are missing.",
  "Mekan bulunamadı.": "Venue not found.",
  "Mekan seç.": "Choose a venue.",
  "Oturum gerekli.": "Please sign in.",
  "Oturum geçersiz.": "Your session has expired. Please sign in again.",
  "Rezervasyon bilgisi eksik.": "Booking details are missing.",
  "Rezervasyon bulunamadı.": "Booking not found.",
  "Saat okunamadı.": "Couldn't read the time.",
  "Saat seçin.": "Pick a time.",
  "Tarih okunamadı.": "Couldn't read the date.",
  "Yalnızca JPEG, PNG ya da WebP yüklenebilir.": "Only JPEG, PNG or WebP images can be uploaded.",
  "Yeni şifre eskisiyle aynı olamaz.": "The new password can't be the same as the old one.",
  "Yorum bilgisi eksik.": "Review details are missing.",
  "Yorum bulunamadı.": "Review not found.",
  "Ziyaret bulunamadı.": "Visit not found.",
  "İstek gövdesi okunamadı.": "Couldn't read the request.",
  "Bu doğrulama zaten kullanıldı. Kurtarmayı baştan başlatıp yeni bir kod isteyin.":
    "This verification was already used. Start recovery again and request a new code.",
  "Doğrulama süresi doldu. Kurtarmayı baştan başlatıp yeni bir kod isteyin.":
    "The verification expired. Start recovery again and request a new code.",
  "Bu saat için uygun masa kalmamış. Başka bir saat seçebilir ya da mekanı arayabilirsiniz.":
    "No tables left at that time. Pick another time or call the venue.",
  "Bu rezervasyon uygulamadan iptal edilemiyor.": "This booking can't be cancelled in the app.",
  "Bu rezervasyon zaten iptal edilmiş.": "This booking is already cancelled.",
  "Rezervasyon saati geldi; iptal için mekanı arayın.": "The booking time has arrived; call the venue to cancel.",
  // İstemcinin kendi mesajları (bkz. api/istemci.ts).
  "Bir şeyler ters gitti.": "Something went wrong.",
  "Sunucudan geçersiz yanıt geldi.": "The server sent an invalid response.",
  "Bağlantı kurulamadı. İnternetini kontrol et.": "Couldn't connect. Check your internet connection.",
  // Doğrulayıcı ipuçları (sunucu: lib/cekirdek/desenler.ts).
  "Cep telefonunu 5XX ile başlayacak şekilde girin (ör. 0532 123 45 67).":
    "Enter the mobile number starting with 5XX (e.g. 0532 123 45 67).",
  "Kod 6 rakamdan oluşur.": "The code is 6 digits.",
  "Şifre en az 8, en fazla 128 karakter olmalı.": "Password must be 8–128 characters.",
  "Şifre en fazla 128 karakter olabilir.": "Password can be at most 128 characters.",
  "Kullanıcı adı en fazla 64 karakter olabilir.": "Username can be at most 64 characters.",
  "Yalnızca küçük harf, rakam, nokta, tire ve alt çizgi kullanın.":
    "Use only lowercase letters, digits, dots, hyphens and underscores.",
  "Başlık 4-80 karakter olmalı.": "Title must be 4–80 characters.",
  "Açıklama en fazla 400 karakter olabilir.": "Description can be at most 400 characters.",
};

/** Doğrulayıcının `${ad}` olarak eklediği alan adları. */
const ALANLAR: Record<string, string> = {
  "Kullanıcı adı": "Username",
  Şifre: "Password",
  Kod: "Code",
  Telefon: "Phone",
  Başlık: "Title",
  Açıklama: "Description",
  Ad: "Name",
};

const alan = (ad: string) => ALANLAR[ad] ?? ad;

/** Değişken içeren mesajlar — sıra önemli: özel olan önce. */
const DESENLER: [RegExp, (...p: string[]) => string][] = [
  [/^Çok fazla hatalı deneme\. (\d+) dakika sonra tekrar deneyin\.$/, (d) => `Too many failed attempts. Try again in ${d} minutes.`],
  [/^En az (\d+) dakika sonrası için rezervasyon yapılabilir\.$/, (d) => `Bookings must be at least ${d} minutes ahead.`],
  [/^En fazla (\d+) gün sonrası için yer ayırtabilirsiniz\.$/, (d) => `You can book at most ${d} days ahead.`],
  [/^Etkinlik en az (\d+) dakika sonrası için açılabilir\.$/, (d) => `Events must start at least ${d} minutes from now.`],
  [/^Etkinlik en fazla (\d+) gün sonrası için açılabilir\.$/, (d) => `Events can be at most ${d} days ahead.`],
  [/^Uygulamadan en fazla (\d+) kişilik rezervasyon yapılabilir\..*$/, (d) => `The app takes bookings for up to ${d} people. For a larger group, call the venue.`],
  [/^Aynı anda en fazla (\d+) açık rezervasyonun olabilir\..*$/, (d) => `You can have at most ${d} open bookings. Cancel one and try again.`],
  [/^Aynı anda en fazla (\d+) etkinliğin açık olabilir\..*$/, (d) => `You can have at most ${d} open events. Cancel one and try again.`],
  [/^Bu (?:numaraya|adrese) az önce bir kod gönderildi\. Yeni kod istemek için (\d+) saniye bekleyin\.$/, (d) => `A code was just sent. Wait ${d} seconds before requesting a new one.`],
  [/^En fazla (\d+) yedek numara eklenebilir\.$/, (d) => `You can add at most ${d} backup numbers.`],
  [/^(.+) en az (\d+) karakter olmalı\.$/, (a, n) => `${alan(a)} must be at least ${n} characters.`],
  [/^(.+) en fazla (\d+) karakter olabilir\.$/, (a, n) => `${alan(a)} can be at most ${n} characters.`],
  [/^(.+) (\d+)-(\d+) arasında olmalı\.$/, (a, x, y) => `${alan(a)} must be between ${x} and ${y}.`],
  [/^(.+) gerekli\.$/, (a) => `${alan(a)} is required.`],
  [/^(.+) geçersiz\.$/, (a) => `${alan(a)} is invalid.`],
  [/^(.+) sayı olmalı\.$/, (a) => `${alan(a)} must be a number.`],
  [/^(.+) tam sayı olmalı\.$/, (a) => `${alan(a)} must be a whole number.`],
  [/^(.+?): (.+)$/, (a, ipucu) => `${alan(a)}: ${TAM[ipucu] ?? ipucu}`],
];

export function sunucuHatasiCevir(mesaj: string): string {
  const tam = TAM[mesaj];
  if (tam) return tam;
  for (const [desen, uret] of DESENLER) {
    const eslesme = desen.exec(mesaj);
    if (eslesme) return uret(...eslesme.slice(1));
  }
  return mesaj;
}
