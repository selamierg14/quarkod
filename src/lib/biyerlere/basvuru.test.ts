import { describe, expect, it } from "vitest";
import { basvuruGorunumu, notuDogrula } from "./basvuru";

describe("basvuruGorunumu", () => {
  it("modül açıksa başvuru kaydına bakmadan listede", () => {
    expect(basvuruGorunumu(true, null)).toBe("listede");
    expect(basvuruGorunumu(true, { durum: "reddedildi" })).toBe("listede");
  });
  it("modül kapalıyken başvuru durumunu gösterir", () => {
    expect(basvuruGorunumu(false, null)).toBe("basvurabilir");
    expect(basvuruGorunumu(false, { durum: "bekliyor" })).toBe("bekliyor");
    expect(basvuruGorunumu(false, { durum: "reddedildi" })).toBe("reddedildi");
  });
  it("onaylanmış ama modülü sonradan kapatılmış hesap yeniden başvurabilir", () => {
    expect(basvuruGorunumu(false, { durum: "onaylandi" })).toBe("basvurabilir");
  });
});

describe("notuDogrula", () => {
  it("boşluğu kırpar, boşsa null", () => {
    expect(notuDogrula("  Moda  ", 10)).toEqual({ ok: true, deger: "Moda" });
    expect(notuDogrula("   ", 10)).toEqual({ ok: true, deger: null });
    expect(notuDogrula(null, 10)).toEqual({ ok: true, deger: null });
  });
  it("sınırı aşanı reddeder", () => {
    expect(notuDogrula("x".repeat(11), 10).ok).toBe(false);
  });
});
