-- CreateTable
CREATE TABLE "biyerlere_basvurulari" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "durum" TEXT NOT NULL DEFAULT 'bekliyor',
    "not" TEXT,
    "kararNotu" TEXT,
    "basvuranUserId" TEXT,
    "kosulKabulAt" TIMESTAMP(3) NOT NULL,
    "kararAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "biyerlere_basvurulari_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "biyerlere_basvurulari_accountId_key" ON "biyerlere_basvurulari"("accountId");

-- CreateIndex
CREATE INDEX "biyerlere_basvurulari_durum_createdAt_idx" ON "biyerlere_basvurulari"("durum", "createdAt");

-- AddForeignKey
ALTER TABLE "biyerlere_basvurulari" ADD CONSTRAINT "biyerlere_basvurulari_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
