import { NextResponse, type NextRequest } from "next/server";
import { nommerRestaurants } from "@/donnees/lire";

/** Quelques restaurants dont le nom, le quartier ou la ville correspond : pour choisir sans charger toute la liste. */
export async function GET(req: NextRequest) {
  try {
    const trouves = await nommerRestaurants((req.nextUrl.searchParams.get("q") ?? "").slice(0, 60), 8);
    return NextResponse.json(trouves, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ erreur: "Lecture impossible" }, { status: 503 });
  }
}
