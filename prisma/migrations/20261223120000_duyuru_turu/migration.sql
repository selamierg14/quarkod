-- Duyuru türü: etkinlik | indirim (bkz. schema.prisma → Duyuru.tur)
ALTER TABLE "duyurular" ADD COLUMN "tur" TEXT NOT NULL DEFAULT 'etkinlik';

-- Flaş indirimler şimdiye kadar başlığın önündeki "⚡ " ile ayırt ediliyordu
-- (admin/(panel)/biyerlere/actions.ts → flasIndirimBaslat). Türleri işaretleniyor
-- ve işaret başlıktan alınıyor; arayüz artık türe göre rozet gösteriyor.
UPDATE "duyurular"
SET "tur" = 'indirim', "baslik" = btrim(substr("baslik", 2))
WHERE "baslik" LIKE '⚡%';
