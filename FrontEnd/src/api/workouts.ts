import api from "./client";

export type SetFeeling = "easy" | "normal" | "hard";

export type WorkoutSet = {
  id: string;
  sessionId: string;
  programExerciseId: string;
  setIndex: number;
  weightUsed: number;
  repsDone: number;
  feeling: SetFeeling | null;
};

export type WorkoutSession = {
  id: string;
  startedAt: string;
  finishedAt: string | null;
  programDayId: string | null;
  sets: WorkoutSet[];
};

export type ExerciseHistoryEntry = {
  id: string;
  date: string;
  source: "log" | "session";
  weightUsed: number;
  repsDone: number;
  setsDone: number;
  sets: { setIndex: number; weightUsed: number; repsDone: number }[];
};

export async function startWorkoutSession(programDayId: string): Promise<WorkoutSession> {
  const response = await api.post("/sessions", { programDayId });
  return response.data;
}

export async function getCurrentWorkoutSession(): Promise<WorkoutSession | null> {
  const response = await api.get("/sessions/current");
  return response.data;
}

export async function saveWorkoutSet(
  sessionId: string,
  programExerciseId: string,
  setIndex: number,
  weightUsed: number,
  repsDone: number,
  feeling?: SetFeeling
): Promise<WorkoutSet> {
  const response = await api.post(`/sessions/${sessionId}/sets`, {
    programExerciseId,
    setIndex,
    weightUsed,
    repsDone,
    feeling,
  });
  return response.data;
}

// Annule la validation d'une série (re-tap sur ✓). Refusé par l'API une fois la séance terminée.
export async function deleteWorkoutSet(sessionId: string, programExerciseId: string, setIndex: number) {
  await api.delete(`/sessions/${sessionId}/sets/${programExerciseId}/${setIndex}`);
}

export async function finishWorkoutSession(sessionId: string) {
  const response = await api.post(`/sessions/${sessionId}/finish`);
  return response.data;
}

// `scope: "all"` : historique regroupé de ce mouvement à travers tous les programmes du compte
// (même exercice du catalogue). Sans option : cet exercice du programme seulement (séance).
export async function getExerciseHistory(
  exerciseId: string,
  options?: { scope?: "all" }
): Promise<ExerciseHistoryEntry[]> {
  const response = await api.get(`/exercises/${exerciseId}/history`, {
    params: options?.scope ? { scope: options.scope } : {},
  });
  return response.data;
}
