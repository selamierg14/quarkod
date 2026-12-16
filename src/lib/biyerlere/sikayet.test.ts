import { describe, expect, it } from "vitest";
import {
  gizlenecekYorumlar,
  sikayetDosyalari,
  sikayetSebebiMi,
  yazarKimligi,
  type ModerasyonSatiri,
} from "./sikayet";

const an = (dk: number) => new Date(Date.UTC(2026, 11, 15, 12, dk));
const sikayet = (entityId: string, kimlik: string, dk = 0): ModerasyonSatiri => ({
  action: "biyerlere.sikayet",
  entityId,
  kimlik,
  createdAt: an(dk),
});

describe("gizlenecekYorumlar", () => {
  it("eşiğe ulaşan farklı kişi sayısında gizler", () => {
    const sonuc = gizlenecekYorumlar(
      [sikayet("y1", "a"), sikayet("y1", "b"), sikayet("y1", "c"), sikayet("y2", "a")],
      3,
    );
    expect([...sonuc]).toEqual(["y1"]);
  });

  it("aynı kişinin tekrar şikayetini saymaz", () => {
    const sonuc = gizlenecekYorumlar([sikayet("y1", "a"), sikayet("y1", "a"), sikayet("y1", "a")], 3);
    expect(sonuc.size).toBe(0);
  });

  it("kaldırılan yorumu şikayet sayısından bağımsız gizler", () => {
    const sonuc = gizlenecekYorumlar(
      [{ action: "biyerlere.yorum.kaldir", entityId: "y1", kimlik: null, createdAt: an(0) }],
      3,
    );
    expect(sonuc.has("y1")).toBe(true);
  });

  it("reddetmeden önceki şikayetleri saymaz, sonrakileri sayar", () => {
    const ret: ModerasyonSatiri = {
      action: "biyerlere.sikayet.reddet",
      entityId: "y1",
      kimlik: null,
      createdAt: an(10),
    };
    const eski = [sikayet("y1", "a", 1), sikayet("y1", "b", 2), sikayet("y1", "c", 3)];
    expect(gizlenecekYorumlar([...eski, ret], 3).size).toBe(0);

    const yeni = [sikayet("y1", "d", 11), sikayet("y1", "e", 12), sikayet("y1", "f", 13)];
    expect(gizlenecekYorumlar([...eski, ret, ...yeni], 3).has("y1")).toBe(true);
  });

  it("eksik satırları atlar", () => {
    expect(gizlenecekYorumlar([{ ...sikayet("y1", "a"), entityId: null }], 1).size).toBe(0);
  });
});

describe("sikayetSebebiMi", () => {
  it("yalnızca tanımlı sebepleri kabul eder", () => {
    expect(sikayetSebebiMi("spam")).toBe(true);
    expect(sikayetSebebiMi("toString")).toBe(false);
    expect(sikayetSebebiMi(3)).toBe(false);
  });
});

describe("yazarKimligi", () => {
  it("kararlı ve kullanıcı kimliğini açık etmeyen bir özet üretir", () => {
    expect(yazarKimligi("u1")).toBe(yazarKimligi("u1"));
    expect(yazarKimligi("u1")).not.toBe(yazarKimligi("u2"));
    expect(yazarKimligi("u1")).not.toContain("u1");
    expect(yazarKimligi("u1")).toHaveLength(20);
  });
});

describe("sikayetDosyalari", () => {
  const satir = (action: string, entityId: string, dk: number, detail: string | null = null) => ({
    action,
    entityId,
    kimlik: "k",
    createdAt: an(dk),
    detail,
  });

  it("bekleyenleri öne alır ve durumları ayırır", () => {
    const dosyalar = sikayetDosyalari([
      satir("biyerlere.sikayet", "kaldirilan", 1),
      satir("biyerlere.yorum.kaldir", "kaldirilan", 2),
      satir("biyerlere.sikayet", "reddedilen", 1),
      satir("biyerlere.sikayet.reddet", "reddedilen", 2),
      satir("biyerlere.sikayet", "bekleyen", 1, 'Mekan · Spam ya da reklam · "..."'),
    ]);
    expect(dosyalar.map((d) => [d.entityId, d.durum])).toEqual([
      ["bekleyen", "bekliyor"],
      ["reddedilen", "reddedildi"],
      ["kaldirilan", "kaldirildi"],
    ]);
    expect(dosyalar[0].sebepler).toEqual(["Spam ya da reklam"]);
  });

  it("reddedildikten sonra gelen şikayetle yeniden bekliyor olur", () => {
    const [dosya] = sikayetDosyalari([
      satir("biyerlere.sikayet", "y", 1),
      satir("biyerlere.sikayet.reddet", "y", 2),
      satir("biyerlere.sikayet", "y", 3),
    ]);
    expect(dosya.durum).toBe("bekliyor");
    expect(dosya.yeniSikayet).toBe(1);
    expect(dosya.toplamSikayet).toBe(2);
  });
});
