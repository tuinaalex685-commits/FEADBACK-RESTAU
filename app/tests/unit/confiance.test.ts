import { expect, it } from "vitest";
import { horairesSurs, photoSure } from "@/domain/confiance";

it("garde les horaires valables et écarte le reste, sans jamais échouer", () => {
  const bon = { jour: 1, ouverture: "11:00", fermeture: "23:30" };
  const ferme = { jour: 2, ferme: true };
  expect(horairesSurs([bon, ferme])).toEqual([bon, ferme]);
  expect(horairesSurs([null, 3, "x", {}, { jour: 9, ferme: true }, { jour: 3 }, { jour: 4, ouverture: 5, fermeture: null }, { jour: 5, ouverture: "25:00", fermeture: "26:00" }, { jour: 6, ferme: "oui" }, bon, bon])).toEqual([bon]);
  for (const x of [null, undefined, {}, "11:00", 5]) expect(horairesSurs(x)).toEqual([]);
});
it("n'accepte que nos propres photos", () => {
  expect(photoSure("/demo/plats/alloco.jpg")).toBe("/demo/plats/alloco.jpg");
  for (const x of ["https://pirate.test/a.jpg", "//pirate.test/a.jpg", "/a/../b.jpg", "javascript:alert(1)", "", null, 4]) expect(photoSure(x)).toBeNull();
});
