import type { ExerciseHistoryEntry, WorkoutSet } from "@/api/workouts";
import type { QueueExercise } from "@/store/activeWorkout";
import { bodyPartLabels } from "@/utils/bodyParts";

/**
 * Calculs de la séance, tous faits dans l'appli à partir de données déjà fournies par l'API :
 * - l'historique de chaque exercice (/exercises/:id/history, détail série par série),
 * - les séries de la séance en cours.
 * Rien n'est stocké en plus côté serveur.
 */

/** Historique par exercice de la séance (clé : id de l'exercice du programme). */
export type HistoryByExercise = Record<string, ExerciseHistoryEntry[]>;

/** Poids avec une virgule française (82.5 → "82,5"). */
export function formatWeight(weight: number) {
  return Number.isInteger(weight) ? String(weight) : String(weight).replace(".", ",");
}

/** Volume arrondi au kilo, avec espace fine comme séparateur de milliers (12450 → "12 450"). */
export function formatVolume(volume: number) {
  return Math.round(volume)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/** Durée lisible : "48 min", "1 h 05". */
export function formatDuration(ms: number) {
  const totalMinutes = Math.max(1, Math.round(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours} h ${String(minutes).padStart(2, "0")}` : `${minutes} min`;
}

/**
 * Dernière séance passée sur cet exercice. L'historique est trié du plus récent au plus ancien
 * et contient aussi la séance en cours dès qu'une série y est validée : on l'exclut.
 */
export function lastPastEntry(history: ExerciseHistoryEntry[] | undefined, currentSessionId: string) {
  return history?.find((entry) => entry.id !== currentSessionId) ?? null;
}

/**
 * Texte de la colonne "Précédent" pour une série (ex. "80 kg × 8"), null s'il n'y a rien.
 * Les anciens enregistrements (avant les séances série par série) n'ont qu'un poids et un nombre
 * de répétitions pour tout l'exercice : on les affiche sur chacune des séries faites ce jour-là.
 */
export function previousSetText(entry: ExerciseHistoryEntry | null, setIndex: number) {
  if (!entry) return null;
  if (entry.source === "session") {
    const set = entry.sets.find((s) => s.setIndex === setIndex);
    return set ? `${formatWeight(set.weightUsed)} kg × ${set.repsDone}` : null;
  }
  return setIndex <= entry.setsDone ? `${formatWeight(entry.weightUsed)} kg × ${entry.repsDone}` : null;
}

export type PersonalRecord = {
  exerciseName: string;
  weight: number;
  reps: number;
  /** Meilleur poids avant cette séance. */
  previousWeight: number;
};

export type SessionSummaryData = {
  /** Durée de la séance, null si l'heure de début est inconnue. */
  durationMs: number | null;
  totalVolume: number;
  setCount: number;
  /** Nouveaux meilleurs poids (uniquement sur les exercices qui avaient déjà un historique). */
  records: PersonalRecord[];
  /** Dernière fois que ce jour de programme a été fait (volume total et date), null si jamais. */
  lastTime: { volume: number; date: string } | null;
  /** Groupes musculaires travaillés, en français. */
  muscleGroups: string[];
};

/** Calcule le bilan de fin de séance. */
export function computeSessionSummary(params: {
  queue: QueueExercise[];
  sets: WorkoutSet[];
  history: HistoryByExercise;
  sessionId: string;
  startedAt?: string | null;
  finishedAt: Date;
}): SessionSummaryData {
  const { queue, sets, history, sessionId, startedAt, finishedAt } = params;

  const totalVolume = sets.reduce((sum, set) => sum + set.weightUsed * set.repsDone, 0);
  const started = startedAt ? new Date(startedAt).getTime() : NaN;
  const durationMs = Number.isFinite(started) ? Math.max(0, finishedAt.getTime() - started) : null;

  // Nouveaux meilleurs poids : meilleure série de la séance (poids le plus lourd, puis le plus de
  // répétitions) comparée au meilleur poids des séances précédentes du même exercice.
  const records: PersonalRecord[] = [];
  for (const exercise of queue) {
    const exerciseSets = sets.filter((set) => set.programExerciseId === exercise.id);
    if (exerciseSets.length === 0) continue;
    const best = exerciseSets.reduce((a, b) =>
      b.weightUsed > a.weightUsed || (b.weightUsed === a.weightUsed && b.repsDone > a.repsDone) ? b : a
    );
    const past = (history[exercise.id] ?? []).filter((entry) => entry.id !== sessionId);
    if (past.length === 0) continue; // première fois : pas de "record" à célébrer
    const previousWeight = Math.max(...past.map((entry) => entry.weightUsed));
    if (best.weightUsed > previousWeight) {
      records.push({ exerciseName: exercise.name, weight: best.weightUsed, reps: best.repsDone, previousWeight });
    }
  }

  // Dernière fois sur ce jour de programme : les exercices appartiennent tous à ce jour, donc les
  // séances passées qui les contiennent sont les séances précédentes de ce jour. On additionne
  // le volume de chaque séance passée, puis on garde la plus récente.
  const pastSessions = new Map<string, { volume: number; date: string }>();
  for (const exercise of queue) {
    for (const entry of history[exercise.id] ?? []) {
      if (entry.source !== "session" || entry.id === sessionId) continue;
      const volume = entry.sets.reduce((sum, set) => sum + set.weightUsed * set.repsDone, 0);
      const known = pastSessions.get(entry.id);
      pastSessions.set(entry.id, { volume: (known?.volume ?? 0) + volume, date: entry.date });
    }
  }
  let lastTime: SessionSummaryData["lastTime"] = null;
  for (const session of pastSessions.values()) {
    if (!lastTime || new Date(session.date) > new Date(lastTime.date)) lastTime = session;
  }

  // Groupes musculaires des exercices réellement travaillés (au moins une série validée).
  const workedParts = queue
    .filter((exercise) => sets.some((set) => set.programExerciseId === exercise.id))
    .flatMap((exercise) => exercise.bodyParts ?? []);

  return {
    durationMs,
    totalVolume,
    setCount: sets.length,
    records,
    lastTime,
    muscleGroups: bodyPartLabels(workedParts),
  };
}
