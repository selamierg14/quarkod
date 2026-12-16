import { describe, expect, it, vi } from "vitest";
import { dilSec, t } from "./index";
import { en, tr } from "./metinler";

// vi.mock dosyanın başına taşınıyor; import'lardan önce çalışır.
vi.mock("expo-localization", () => ({ getLocales: () => [{ languageCode: "en" }] }));

describe("dilSec", () => {
  it("Türkçe dışındaki dilleri İngilizceye düşürür", () => {
    expect(dilSec("tr")).toBe("tr");
    expect(dilSec("TR")).toBe("tr");
    expect(dilSec("de")).toBe("en");
    expect(dilSec(null)).toBe("en");
  });
});

describe("t", () => {
  it("yer tutucuları doldurur", () => {
    expect(t("kesfet.sonuclar", { sayi: 4 })).toBe("Results · 4");
  });
  it("her Türkçe metnin boş olmayan bir İngilizcesi var", () => {
    for (const anahtar of Object.keys(tr) as (keyof typeof tr)[]) {
      expect(en[anahtar]?.trim().length, anahtar).toBeGreaterThan(0);
    }
  });
});
