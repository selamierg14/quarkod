import { describe, expect, it } from "vitest";
import {
  SADAKAT_AKTIF,
  gecerliEsikMi,
  gorunurKuponFiltresi,
  kuponGorunurMu,
  odulAdi,
  sadakatAyari,
  yeniBaslangic,
} from "./sadakat-ayar";

const simdi = new Date("2026-12-15T10:00:00Z");
const once = new Date("2026-11-01T10:00:00Z");

describe("yeniBaslangic", () => {
  it("kapalıdan açığa geçince şimdiden başlar", () => {
    expect(yeniBaslangic(false, null, true, simdi)).toEqual(simdi);
  });
  it("açık kalırsa biriken damgalar korunur", () => {
    expect(yeniBaslangic(true, once, true, simdi)).toEqual(once);
  });
  it("kapatılınca sıfırlanır", () => {
    expect(yeniBaslangic(true, once, false, simdi)).toBeNull();
  });
});

describe("gecerliEsikMi", () => {
  it("3-30 arası tam sayıyı kabul eder", () => {
    expect(gecerliEsikMi(3)).toBe(true);
    expect(gecerliEsikMi(30)).toBe(true);
    expect(gecerliEsikMi(2)).toBe(false);
    expect(gecerliEsikMi(31)).toBe(false);
    expect(gecerliEsikMi(7.5)).toBe(false);
  });
});

describe("kuponGorunurMu", () => {
  // Sadakat bayrağı sabit; testler o anki değerine göre ikisini de sınıyor.
  it("sadakat kuponu yalnızca sadakat açıkken global bayraktan bağımsız görünür", () => {
    expect(kuponGorunurMu("SADAKAT-abc", false)).toBe(SADAKAT_AKTIF);
    expect(kuponGorunurMu("ANKET-abc", false)).toBe(false);
    expect(kuponGorunurMu("ANKET-abc", true)).toBe(true);
  });
});

describe("sadakatAyari", () => {
  it("kapalıysa ya da başlangıcı yoksa null döner", () => {
    expect(
      sadakatAyari({ sadakatAktif: false, sadakatEsik: 10, sadakatOdul: null, sadakatBaslangic: once }),
    ).toBeNull();
    expect(
      sadakatAyari({ sadakatAktif: true, sadakatEsik: 10, sadakatOdul: null, sadakatBaslangic: null }),
    ).toBeNull();
  });
  it("boş ödül adına varsayılanı koyar, bozuk eşiği düzeltir; özellik kapalıyken hep null", () => {
    expect(
      sadakatAyari({ sadakatAktif: true, sadakatEsik: 99, sadakatOdul: "  ", sadakatBaslangic: once }),
    ).toEqual(SADAKAT_AKTIF ? { esik: 10, odul: odulAdi(null), baslangic: once } : null);
  });
});

describe("gorunurKuponFiltresi", () => {
  it("kuponGorunurMu ile aynı kuralı sorguya çevirir", () => {
    expect(gorunurKuponFiltresi(true)).toEqual({});
    expect(gorunurKuponFiltresi(false)).toEqual(
      SADAKAT_AKTIF ? { code: { startsWith: "SADAKAT-" } } : { id: { in: [] } },
    );
  });
});
