import api from "./client";

/**
 * Statistiques d'entraînement (Iron Log 2.0, étape 3). Routes en lecture seule : le serveur
 * ne renvoie que les données du compte connecté.
 */

export type StatsSession = {
  id: string;
  startedAt: string;
  /** Durée comptée jusqu'à la dernière série (+3 min), pour ignorer une séance oubliée ouverte. */
  durationMs: number;
  volume: number;
  setCount: number;
};

export type StatsExercise = {
  /** "lib:<id catalogue>" (regroupé entre programmes) ou "pe:<id exercice du programme>". */
  key: string;
  name: string;
  /** Exercice du programme à utiliser pour ouvrir l'écran de progression. */
  programExerciseId: string;
  bestWeight: number;
  bestReps: number;
  /** Meilleur poids AVANT la période (null si l'exercice n'avait jamais été fait). */
  previousBest: number | null;
};

export type TrainingStats = {
  sessions: StatsSession[];
  /** Nombre de séries par groupe musculaire (valeurs du catalogue, en anglais ; "unknown" = hors catalogue). */
  bodyPartSets: Record<string, number>;
  exercises: StatsExercise[];
};

export type TrainedExercise = {
  key: string;
  name: string;
  programExerciseId: string;
  bodyParts: string[];
  lastDate: string;
  sessionCount: number;
  bestWeight: number;
};

/** Statistiques entre deux dates (1 an maximum), bornes calculées dans le fuseau du téléphone. */
export async function getTrainingStats(from: Date, to: Date): Promise<TrainingStats> {
  const response = await api.get("/me/stats", { params: { from: from.toISOString(), to: to.toISOString() } });
  return response.data;
}

/** Exercices déjà travaillés, du plus récent au plus ancien. */
export async function getTrainedExercises(): Promise<TrainedExercise[]> {
  const response = await api.get("/me/exercises");
  return response.data;
}
