import { describe, expect, it } from "vitest";
import { bugunSirala, zamanDilimi, type HamOge } from "./bugun-kurallari";

const simdi = new Date(2026, 11, 23, 14, 0); // 23 Aralık 14:00 (yerel)
const gun = (g: number, saat = 0) => new Date(2026, 11, g, saat, 0);
const KADIKOY = { enlem: 40.99, boylam: 29.03 };

function oge(o: Partial<HamOge> & { id: string }): HamOge {
  return { tur: "etkinlik", aktif: true, baslangic: null, bitis: null, mekanKonumu: KADIKOY, ...o };
}

describe("zamanDilimi", () => {
  it("tarihsiz duyuru sürekli", () => {
    expect(zamanDilimi({ baslangic: null, bitis: null }, simdi)).toBe("surekli");
  });
  it("bugün başlayan ya da süren etkinlik bugün", () => {
    expect(zamanDilimi({ baslangic: gun(23), bitis: gun(23) }, simdi)).toBe("bugun");
    expect(zamanDilimi({ baslangic: gun(20), bitis: gun(26) }, simdi)).toBe("bugun");
  });
  it("yarın ve daha ilerisi ayrılır", () => {
    expect(zamanDilimi({ baslangic: gun(24), bitis: null }, simdi)).toBe("yarin");
    expect(zamanDilimi({ baslangic: gun(27), bitis: null }, simdi)).toBe("hafta");
  });
});

describe("bugunSirala", () => {
  it("indirim saatinde biter, gün sonuna uzamaz", () => {
    const { indirimler } = bugunSirala(
      [
        oge({ id: "bitti", tur: "indirim", baslangic: gun(23, 10), bitis: gun(23, 12) }),
        oge({ id: "suruyor", tur: "indirim", baslangic: gun(23, 13), bitis: gun(23, 16) }),
      ],
      null,
      simdi,
    );
    expect(indirimler.map((i) => i.id)).toEqual(["suruyor"]);
  });

  it("indirimler yakından uzağa, uzaktakiler (20 km+) dışarıda", () => {
    const { indirimler } = bugunSirala(
      [
        oge({ id: "uzak", tur: "indirim", bitis: gun(23, 18), mekanKonumu: { enlem: 41.05, boylam: 29.0 } }),
        oge({ id: "yakin", tur: "indirim", bitis: gun(23, 18), mekanKonumu: KADIKOY }),
        oge({ id: "sehirDisi", tur: "indirim", bitis: gun(23, 18), mekanKonumu: { enlem: 40.2, boylam: 29.0 } }),
      ],
      KADIKOY,
      simdi,
    );
    expect(indirimler.map((i) => i.id)).toEqual(["yakin", "uzak"]);
    expect(indirimler[0].mesafeMetre).toBe(0);
  });

  it("etkinlikler önce bugün, sonra yarın, hafta, en son sürekli; 7 günden ötesi yok", () => {
    const { etkinlikler } = bugunSirala(
      [
        oge({ id: "surekli" }),
        oge({ id: "hafta", baslangic: gun(27) }),
        oge({ id: "cokIleri", baslangic: gun(31) }),
        oge({ id: "yarin", baslangic: gun(24) }),
        oge({ id: "bugun", baslangic: gun(23), bitis: gun(23) }),
        oge({ id: "gecmis", baslangic: gun(10), bitis: gun(12) }),
        oge({ id: "pasif", aktif: false, baslangic: gun(23), bitis: gun(23) }),
      ],
      null,
      simdi,
    );
    expect(etkinlikler.map((e) => [e.id, e.dilim])).toEqual([
      ["bugun", "bugun"],
      ["yarin", "yarin"],
      ["hafta", "hafta"],
      ["surekli", "surekli"],
    ]);
  });
});
