-- AlterTable
ALTER TABLE "businesses" ADD COLUMN     "sadakatAktif" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "sadakatBaslangic" TIMESTAMP(3),
ADD COLUMN     "sadakatEsik" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN     "sadakatOdul" TEXT;

-- CreateTable
CREATE TABLE "mekan_fotograflari" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "veri" TEXT NOT NULL,
    "sira" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mekan_fotograflari_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "mekan_fotograflari_businessId_sira_idx" ON "mekan_fotograflari"("businessId", "sira");

-- AddForeignKey
ALTER TABLE "mekan_fotograflari" ADD CONSTRAINT "mekan_fotograflari_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "businesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

