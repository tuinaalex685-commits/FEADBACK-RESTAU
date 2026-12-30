import { NextResponse, type NextRequest } from "next/server";
import { repasDuMoment } from "@/donnees/lire";

const PLACES = 6;

/** Les plats proposés par « Je mange où ? » : quelques lignes, jamais tout le menu. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, ville = q.get("ville") ?? "", max = Number(q.get("max"));
  if (!/^[a-z0-9-]{0,60}$/.test(ville) || !Number.isInteger(max) || max < 0 || max > 1_000_000) return NextResponse.json({ erreur: "Demande invalide" }, { status: 400 });
  try {
    const repas = await repasDuMoment(new Date().toISOString(), { ville, budget: max || undefined, places: PLACES });
    return NextResponse.json(repas, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ erreur: "Lecture impossible" }, { status: 503 });
  }
}
