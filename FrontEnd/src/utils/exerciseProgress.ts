import type { ExerciseHistoryEntry } from "@/api/workouts";
import { addDays, startOfWeek } from "@/utils/dates";

/** Les 3 courbes de l'écran de progression. */
export type ProgressMetric = "maxWeight" | "volume" | "reps";

export type WeekPoint = {
  /** Lundi de la semaine. */
  weekStart: Date;
  /** Valeur de la semaine, null si aucune séance cette semaine-là. */
  value: number | null;
};

// Nombre de semaines affichées sur la courbe (semaine en cours comprise).
export const WEEKS_SHOWN = 12;

/**
 * Valeurs d'une entrée d'historique. Les anciens enregistrements (avant les séances série par
 * série) n'ont qu'un poids × reps × nombre de séries : on les compte comme autant de séries identiques.
 */
function entryValues(entry: ExerciseHistoryEntry) {
  if (entry.source === "session" && entry.sets.length > 0) {
    return {
      maxWeight: Math.max(...entry.sets.map((set) => set.weightUsed)),
      volume: entry.sets.reduce((sum, set) => sum + set.weightUsed * set.repsDone, 0),
      reps: entry.sets.reduce((sum, set) => sum + set.repsDone, 0),
    };
  }
  return {
    maxWeight: entry.weightUsed,
    volume: entry.weightUsed * entry.repsDone * entry.setsDone,
    reps: entry.repsDone * entry.setsDone,
  };
}

/**
 * Points hebdomadaires des 12 dernières semaines pour une courbe :
 * - Poids max : la charge la plus lourde de la semaine ;
 * - Volume : somme des kg × reps de la semaine ;
 * - Reps : total des répétitions de la semaine.
 */
export function weeklyPoints(history: ExerciseHistoryEntry[], metric: ProgressMetric, now = new Date()): WeekPoint[] {
  const firstWeek = addDays(startOfWeek(now), -7 * (WEEKS_SHOWN - 1));
  const points: WeekPoint[] = Array.from({ length: WEEKS_SHOWN }, (_, i) => ({
    weekStart: addDays(firstWeek, 7 * i),
    value: null,
  }));

  for (const entry of history) {
    const index = Math.floor((startOfWeek(new Date(entry.date)).getTime() - firstWeek.getTime()) / (7 * 86400000) + 0.5);
    if (index < 0 || index >= WEEKS_SHOWN) continue;
    const value = entryValues(entry)[metric];
    const point = points[index];
    point.value = point.value === null ? value : metric === "maxWeight" ? Math.max(point.value, value) : point.value + value;
  }
  return points;
}

/** Meilleure série de tout l'historique : la plus lourde, puis la plus de répétitions. */
export function bestSet(history: ExerciseHistoryEntry[]) {
  let best: { weight: number; reps: number; date: string } | null = null;
  for (const entry of history) {
    const sets =
      entry.source === "session" && entry.sets.length > 0
        ? entry.sets.map((set) => ({ weight: set.weightUsed, reps: set.repsDone }))
        : [{ weight: entry.weightUsed, reps: entry.repsDone }];
    for (const set of sets) {
      if (!best || set.weight > best.weight || (set.weight === best.weight && set.reps > best.reps)) {
        best = { ...set, date: entry.date };
      }
    }
  }
  return best;
}
