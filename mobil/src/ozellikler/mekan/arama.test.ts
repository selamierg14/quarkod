import { describe, expect, it } from "vitest";
import { aramaAnahtari } from "./arama";

describe("aramaAnahtari", () => {
  it("Türkçe büyük harfleri ve aksanları eşitler", () => {
    expect(aramaAnahtari("ÇAY")).toBe(aramaAnahtari("cay"));
    expect(aramaAnahtari("Ihlamur")).toBe(aramaAnahtari("ıhlamur"));
    expect(aramaAnahtari("İSKENDER")).toBe("iskender");
    expect(aramaAnahtari("Şöbiyet")).toBe("sobiyet");
  });
});
