import { describe, expect, it } from "vitest";
import { degerlendirmeDurumu, gecerliPuanMi, kategoriPuanlariniSuz } from "./degerlendirme";

const saat = (h: number) => new Date(Date.UTC(2026, 11, 15, h));

describe("degerlendirmeDurumu", () => {
  it("süre içinde ve ilk kez ise izin verir", () => {
    expect(degerlendirmeDurumu(saat(10), saat(12), false)).toEqual({ izin: true });
  });
  it("aynı ziyaret ikinci kez değerlendirilemez", () => {
    expect(degerlendirmeDurumu(saat(10), saat(11), true)).toEqual({ izin: false, neden: "zaten-degerlendirildi" });
  });
  it("24 saat geçince süre dolar", () => {
    const ziyaret = new Date(Date.UTC(2026, 11, 14, 9));
    expect(degerlendirmeDurumu(ziyaret, saat(10), false)).toEqual({ izin: false, neden: "sure-doldu" });
  });
});

describe("gecerliPuanMi", () => {
  it("yalnızca 1-5 arası tam sayıları kabul eder", () => {
    expect(gecerliPuanMi(1)).toBe(true);
    expect(gecerliPuanMi(5)).toBe(true);
    expect(gecerliPuanMi(0)).toBe(false);
    expect(gecerliPuanMi(4.5)).toBe(false);
    expect(gecerliPuanMi("5")).toBe(false);
  });
});

describe("kategoriPuanlariniSuz", () => {
  it("tanımsız kategorileri ve geçersiz puanları atar", () => {
    expect(
      kategoriPuanlariniSuz({ Lezzet: 4, Temizlik: 9, Uydurma: 5, Servis: "3" }, ["Lezzet", "Temizlik", "Servis"]),
    ).toEqual({ Lezzet: 4 });
  });
  it("nesne olmayan girdide boş döner", () => {
    expect(kategoriPuanlariniSuz([1, 2], ["Lezzet"])).toEqual({});
    expect(kategoriPuanlariniSuz(null, ["Lezzet"])).toEqual({});
  });
});
