import { expect, it } from "vitest";
import { ilYa } from "@/features/site/format";

it("écrit les dates correctement", () => {
  expect(ilYa("2026-12-20T18:00:00Z", "2026-12-28T18:00:00Z")).toBe("il y a 1\u00a0semaine");
  expect(ilYa("2026-12-13T18:00:00Z", "2026-12-28T18:00:00Z")).toBe("il y a 2\u00a0semaines");
});
