import { describe, expect, it } from "vitest";
import { degisimHesapla, degisimMetni } from "./degisim";

describe("degisimHesapla", () => {
  it("eşitse değişmedi der", () => {
    expect(degisimHesapla(5, 5)).toEqual({ tur: "ayni" });
  });
  it("önceki sıfırsa yüzde yerine yeni der", () => {
    expect(degisimHesapla(3, 0)).toEqual({ tur: "yeni" });
  });
  it("küçük sayılarda farkı adet verir", () => {
    expect(degisimHesapla(3, 1)).toEqual({ tur: "adet", fark: 2 });
    expect(degisimHesapla(0, 4)).toEqual({ tur: "adet", fark: -4 });
  });
  it("büyük sayılarda yuvarlanmış yüzde verir", () => {
    expect(degisimHesapla(150, 100)).toEqual({ tur: "yuzde", yuzde: 50 });
    expect(degisimHesapla(66, 100)).toEqual({ tur: "yuzde", yuzde: -34 });
  });
});

describe("degisimMetni", () => {
  it("işaretli ve okunur yazar", () => {
    expect(degisimMetni({ tur: "yuzde", yuzde: 50 })).toBe("+%50");
    expect(degisimMetni({ tur: "yuzde", yuzde: -34 })).toBe("−%34");
    expect(degisimMetni({ tur: "adet", fark: -4 })).toBe("−4");
    expect(degisimMetni({ tur: "ayni" })).toBe("değişmedi");
  });
});
