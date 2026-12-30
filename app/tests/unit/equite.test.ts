import { expect, it } from "vitest";
import { tourDeRole, unParRestaurant } from "@/domain/equite";

it("chaque restaurant passe en tête à son tour", () => {
  const tetes = ["2026-12-28", "2026-12-29", "2026-12-30"].map((j) => tourDeRole(["a", "b", "c"], j, 2)[0]);
  expect(new Set(tetes).size).toBe(3);
  expect(tourDeRole(["a", "b", "c"], "2026-12-30", 6)).toHaveLength(3);
  expect(tourDeRole([], "2026-12-30", 6)).toEqual([]);
});
it("un restaurant très commenté ne chasse pas les autres", () => {
  const l = ["a", "a", "a", "b"].map((slug, id) => ({ id, restaurant: { slug } }));
  expect(unParRestaurant(l, 3).map((x) => x.id)).toEqual([0, 3, 1]);
});
