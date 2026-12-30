import { describe, expect, it } from "vitest";
import { enLots, parPages } from "@/domain/lots";

const base = Array.from({ length: 25 }, (_, i) => i);
const page = async (debut: number, taille: number) => base.slice(debut, debut + taille);

describe("lecture par lots", () => {
  it("découpe sans rien perdre", () => {
    expect(enLots(base, 10).map((l) => l.length)).toEqual([10, 10, 5]);
    expect(enLots(base, 10).flat()).toEqual(base);
    expect(enLots([], 10)).toEqual([]);
  });
  it("lit toutes les pages, même quand la dernière est pleine", async () => {
    expect(await parPages(page, 10)).toEqual(base);
    expect(await parPages(page, 5)).toEqual(base);
  });
  it("s'arrête à la borne", async () => {
    expect(await parPages(page, 5, 2)).toHaveLength(10);
  });
});
