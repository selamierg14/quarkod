import { describe, expect, it } from "vitest";
import { EN_BUYUK_VERI, galeriAdresi, galeriVerisiDogrula } from "./galeri";

describe("galeriVerisiDogrula", () => {
  it("JPEG/PNG/WebP data URI'yi kabul eder", () => {
    expect(galeriVerisiDogrula("data:image/jpeg;base64,/9j/4AAQ").ok).toBe(true);
    expect(galeriVerisiDogrula("data:image/webp;base64,UklGRg==").ok).toBe(true);
  });
  it("SVG'yi ve data URI olmayanı reddeder", () => {
    expect(galeriVerisiDogrula("data:image/svg+xml;base64,PHN2Zz4=").ok).toBe(false);
    expect(galeriVerisiDogrula("https://ornek.com/a.jpg").ok).toBe(false);
    expect(galeriVerisiDogrula("").ok).toBe(false);
  });
  it("üst sınırı aşanı reddeder", () => {
    const buyuk = "data:image/jpeg;base64," + "A".repeat(EN_BUYUK_VERI);
    expect(galeriVerisiDogrula(buyuk).ok).toBe(false);
  });
});

describe("galeriAdresi", () => {
  it("kimlikle kalıcı adres üretir", () => {
    expect(galeriAdresi("abc")).toBe("/g/foto/abc");
  });
});
