import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sunucuHatasiCevir } from "./sunucuHatalari";

/** Sunucunun mobil uygulamaya açılan uçları. */
const API_KOKU = join(__dirname, "../../../src/app/api/app");

function dosyalar(dizin: string): string[] {
  return readdirSync(dizin).flatMap((ad) => {
    const yol = join(dizin, ad);
    return statSync(yol).isDirectory() ? dosyalar(yol) : yol.endsWith(".ts") ? [yol] : [];
  });
}

/** `apiHata("...")` ve `hata: "..."` içindeki sabit Türkçe mesajlar. */
function sabitMesajlar(): string[] {
  const bulunan = new Set<string>();
  for (const dosya of dosyalar(API_KOKU)) {
    if (dosya.endsWith(".test.ts")) continue;
    const kaynak = readFileSync(dosya, "utf8");
    for (const m of kaynak.matchAll(/apiHata\(\s*"([^"]+)"/g)) bulunan.add(m[1]);
    for (const m of kaynak.matchAll(/(?:hata|mesaj): "([^"]+)"/g)) bulunan.add(m[1]);
  }
  return [...bulunan];
}

describe("sunucuHatasiCevir", () => {
  it("sunucunun ürettiği her sabit hata mesajının İngilizcesi var", () => {
    const mesajlar = sabitMesajlar();
    // Tarama gerçekten bir şey bulmalı; yol değişirse test boşa geçmesin.
    expect(mesajlar.length).toBeGreaterThan(20);
    const eksik = mesajlar.filter((m) => sunucuHatasiCevir(m) === m);
    expect(eksik).toEqual([]);
  });

  it("değişkenli mesajları çevirir", () => {
    expect(sunucuHatasiCevir("Çok fazla hatalı deneme. 7 dakika sonra tekrar deneyin.")).toBe(
      "Too many failed attempts. Try again in 7 minutes.",
    );
    expect(sunucuHatasiCevir("Şifre en az 8 karakter olmalı.")).toBe(
      "Password must be at least 8 characters.",
    );
    expect(sunucuHatasiCevir("Kullanıcı adı gerekli.")).toBe("Username is required.");
  });

  it("bilinmeyen mesajı olduğu gibi bırakır", () => {
    expect(sunucuHatasiCevir("Hiç görülmemiş bir hata")).toBe("Hiç görülmemiş bir hata");
  });
});
