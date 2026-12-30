import { expect, it } from "vitest";
import { unParRestaurant } from "@/domain/equite";

it("un restaurant très commenté ne chasse pas les autres", () => {
  const l = ["a", "a", "a", "b"].map((slug, id) => ({ id, restaurant: { slug } }));
  expect(unParRestaurant(l, 3).map((x) => x.id)).toEqual([0, 3, 1]);
});
