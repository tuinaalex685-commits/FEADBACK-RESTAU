import type { DataSource } from "./source";
import { sourceDemo } from "./demo/adaptateur";

/**
 * Source de données utilisée par l'application. Aujourd'hui : la démo en mémoire.
 * Demain : un adaptateur Supabase qui respecte la même interface, sans toucher aux écrans (D-P2).
 */
export const donnees: DataSource = sourceDemo;
export type { DataSource } from "./source";
