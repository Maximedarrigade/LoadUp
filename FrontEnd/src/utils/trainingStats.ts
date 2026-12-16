import type { StatsExercise, TrainingStats } from "@/api/stats";

/** Chiffres clés d'une période, calculés à partir de /me/stats. */
export type PeriodSummary = {
  sessionCount: number;
  totalVolume: number;
  totalDurationMs: number;
  /** Exercices dont le meilleur poids de la période dépasse le meilleur poids d'avant. */
  records: StatsExercise[];
  /** Plus gros gain en kg par rapport au meilleur poids d'avant la période (null si aucun). */
  biggestProgression: (StatsExercise & { gain: number }) | null;
};

export function summarizePeriod(stats: TrainingStats): PeriodSummary {
  // Un record suppose un historique avant la période : un exercice tout nouveau ne compte pas.
  const records = stats.exercises.filter(
    (exercise) => exercise.previousBest !== null && exercise.bestWeight > exercise.previousBest
  );
  let biggestProgression: PeriodSummary["biggestProgression"] = null;
  for (const exercise of records) {
    const gain = exercise.bestWeight - (exercise.previousBest ?? 0);
    if (!biggestProgression || gain > biggestProgression.gain) biggestProgression = { ...exercise, gain };
  }

  return {
    sessionCount: stats.sessions.length,
    totalVolume: stats.sessions.reduce((sum, session) => sum + session.volume, 0),
    totalDurationMs: stats.sessions.reduce((sum, session) => sum + session.durationMs, 0),
    records,
    biggestProgression,
  };
}

/** Nombre total de séries de la période (somme sur les séances). */
export function totalSets(stats: TrainingStats) {
  return stats.sessions.reduce((sum, session) => sum + session.setCount, 0);
}
