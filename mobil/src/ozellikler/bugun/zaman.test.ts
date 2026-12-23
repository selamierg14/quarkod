import { describe, expect, it } from "vitest";
import { azKaldiMi, kalanSure } from "./zaman";

const simdi = new Date("2026-12-23T11:00:00Z").getTime();

describe("kalanSure", () => {
  it("saat ve dakikaya böler, yukarı yuvarlar", () => {
    expect(kalanSure("2026-12-23T13:15:00Z", simdi)).toEqual({ saat: 2, dakika: 15 });
    expect(kalanSure("2026-12-23T11:00:20Z", simdi)).toEqual({ saat: 0, dakika: 1 });
  });
  it("bitmiş ya da bitişsiz indirimde null", () => {
    expect(kalanSure("2026-12-23T10:59:00Z", simdi)).toBeNull();
    expect(kalanSure(null, simdi)).toBeNull();
  });
  it("bir saatten azı acil sayar", () => {
    expect(azKaldiMi("2026-12-23T11:40:00Z", simdi)).toBe(true);
    expect(azKaldiMi("2026-12-23T12:40:00Z", simdi)).toBe(false);
  });
});
