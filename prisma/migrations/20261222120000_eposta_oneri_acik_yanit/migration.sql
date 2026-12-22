-- AlterTable
ALTER TABLE "app_users" ADD COLUMN     "eposta" TEXT,
ADD COLUMN     "epostaDogrulandi" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "feedbacks" ADD COLUMN     "acikYanit" TEXT,
ADD COLUMN     "acikYanitAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "mekan_onerileri" (
    "id" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "semt" TEXT,
    "not" TEXT,
    "durum" TEXT NOT NULL DEFAULT 'yeni',
    "appUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mekan_onerileri_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "mekan_onerileri_durum_createdAt_idx" ON "mekan_onerileri"("durum", "createdAt");

-- CreateIndex
CREATE INDEX "mekan_onerileri_appUserId_createdAt_idx" ON "mekan_onerileri"("appUserId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "app_users_eposta_key" ON "app_users"("eposta");

-- AddForeignKey
ALTER TABLE "mekan_onerileri" ADD CONSTRAINT "mekan_onerileri_appUserId_fkey" FOREIGN KEY ("appUserId") REFERENCES "app_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

