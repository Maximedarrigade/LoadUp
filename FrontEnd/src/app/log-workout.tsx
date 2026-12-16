import { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Keyboard, ScrollView, StyleSheet } from "react-native";
import { router } from "expo-router";
import {
  deleteWorkoutSet,
  finishWorkoutSession,
  getCurrentWorkoutSession,
  getExerciseHistory,
  saveWorkoutSet,
  type SetFeeling,
  type WorkoutSet,
} from "@/api/workouts";
import {
  clearActiveWorkout,
  loadActiveWorkout,
  saveActiveWorkout,
  type ActiveWorkout,
} from "@/store/activeWorkout";
import RestSheet from "@/components/RestSheet";
import SetTable, { type DoneSet } from "@/components/SetTable";
import ExerciseProgress from "@/components/ExerciseProgress";
import SessionSummary from "@/components/SessionSummary";
import PlateCalculatorSheet from "@/components/PlateCalculatorSheet";
import { isBarbellExercise } from "@/utils/plates";
import ExerciseGif from "@/components/ExerciseGif";
import DismissKeyboardView from "@/components/DismissKeyboardView";
import IronButton from "@/components/IronButton";
import SessionSetsRecap from "@/components/SessionSetsRecap";
import FeelingSelector from "@/components/FeelingSelector";
import { confirmAction } from "@/utils/confirm";
import PressableScale from "@/components/ui/PressableScale";
import Reveal from "@/components/ui/Reveal";
import { useWakeLock } from "@/hooks/useWakeLock";
import {
  computeSessionSummary,
  formatWeight,
  lastPastEntry,
  previousSetText,
  type HistoryByExercise,
  type SessionSummaryData,
} from "@/utils/sessionStats";
import { Colors, FontFamily } from "@/theme";

// Étapes de l'écran. Le repos n'est plus une étape : c'est un panneau (RestSheet) posé
// par-dessus l'étape en cours. "summary" = bilan affiché après "Terminer la séance".
type Phase = "loading" | "missing" | "set" | "exerciseDone" | "finish" | "summary";

// Repos en cours : durée et texte d'information du panneau. `key` relance le minuteur
// à zéro à chaque nouveau repos (nouveau montage du panneau).
type Rest = { key: number; seconds: number; subtitle: string };

const EXERCISE_DONE_MESSAGES = [
  "T'as arraché le matos ou quoi ?!",
  "La fonte a demandé grâce.",
  "Même Hercule prend des notes.",
  "Thor a demandé ton numéro.",
  "Le tapis de sol a eu peur.",
  "Popeye appelle, il veut des conseils.",
  "La barre a posté sa démission.",
  "Tes biceps demandent une augmentation.",
  "Le miroir de la salle a pris une photo souvenir.",
];

const DAY_DONE_MESSAGES = [
  "Les poids ont pas fait les malins aujourd'hui !",
  "La salle de sport te doit des excuses.",
  "T'as tellement forcé que la barre a demandé un CDI.",
  "Aujourd'hui, c'est toi le patron de la fonte.",
  "Ton canapé t'attend, il a préparé le café.",
  "Bravo, t'as fait pleurer la gravité.",
  "Les haltères parlent encore de toi dans le vestiaire.",
  "T'as mis la salle en PLS.",
  "Ta douche t'attend, elle a mérité sa pause aussi.",
];

function randomItem(items: string[]) {
  return items[Math.floor(Math.random() * items.length)];
}

function nextPosition(workout: ActiveWorkout): ActiveWorkout {
  const exercise = workout.queue[workout.exerciseIndex];
  if (exercise && workout.setIndex < exercise.targetSets) {
    return { ...workout, setIndex: workout.setIndex + 1 };
  }
  return { ...workout, exerciseIndex: workout.exerciseIndex + 1, setIndex: 1 };
}

const WEIGHT_STEP = 2.5;

type Suggestion = { weight: number; message: string | null };

// Poids suggéré pour une série, d'après la série précédente du même exercice dans la séance :
// Facile → +2,5 kg, Difficile → -2,5 kg, Normal (ou pas de ressenti) → même poids.
// Ne concerne que la séance en cours ; null s'il n'y a pas encore de série sur cet exercice.
function suggestFromPreviousSet(sets: WorkoutSet[], exerciseId: string, setIndex: number): Suggestion | null {
  const previous = sets
    .filter((set) => set.programExerciseId === exerciseId && set.setIndex < setIndex)
    .sort((a, b) => b.setIndex - a.setIndex)[0];
  if (!previous) return null;

  if (previous.feeling === "easy") {
    const weight = previous.weightUsed + WEIGHT_STEP;
    return { weight, message: `Série facile — essaie ${formatWeight(weight)} kg cette fois` };
  }
  if (previous.feeling === "hard" && previous.weightUsed >= WEIGHT_STEP) {
    const weight = previous.weightUsed - WEIGHT_STEP;
    return { weight, message: `Série difficile — essaie ${formatWeight(weight)} kg cette fois` };
  }
  return { weight: previous.weightUsed, message: null };
}

function hasSet(sets: WorkoutSet[], exerciseId: string, setIndex: number) {
  return sets.some((set) => set.programExerciseId === exerciseId && set.setIndex === setIndex);
}

// Si l'appli a été fermée juste après l'enregistrement d'une série, mais avant la mise à jour
// de la position locale, on saute les séries que l'API a déjà reçues.
function skipSavedSets(workout: ActiveWorkout, sets: WorkoutSet[]) {
  let position = workout;
  while (
    position.exerciseIndex < position.queue.length &&
    hasSet(sets, position.queue[position.exerciseIndex].id, position.setIndex)
  ) {
    position = nextPosition(position);
  }
  return position;
}

export default function LogWorkoutScreen() {
  const [workout, setWorkout] = useState<ActiveWorkout | null>(null);
  const [sessionSets, setSessionSets] = useState<WorkoutSet[]>([]);
  const [phase, setPhase] = useState<Phase>("loading");
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");
  const [feeling, setFeeling] = useState<SetFeeling | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [doneExerciseName, setDoneExerciseName] = useState("");
  // Historique de chaque exercice de la séance (colonne "Précédent", poids pré-rempli, bilan).
  const [history, setHistory] = useState<HistoryByExercise>({});
  // Heure de début de la séance (durée du bilan).
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [rest, setRest] = useState<Rest | null>(null);
  // Série en cours d'envoi (validation ou annulation) : indicateur sur son ✓.
  const [busySetIndex, setBusySetIndex] = useState<number | null>(null);
  const [summary, setSummary] = useState<SessionSummaryData | null>(null);
  // Calculateur de disques ouvert (exercices à la barre uniquement).
  const [platesOpen, setPlatesOpen] = useState(false);
  // Valeurs d'une série qu'on vient d'annuler : remises dans les champs pour la corriger vite.
  const restoreValuesRef = useRef<DoneSet | null>(null);

  // L'écran reste allumé pendant toute la séance (ignoré sans erreur si non supporté).
  useWakeLock();

  const current = workout ? workout.queue[workout.exerciseIndex] : undefined;
  const suggestion =
    workout && current ? suggestFromPreviousSet(sessionSets, current.id, workout.setIndex) : null;
  const exerciseDoneMessage = useMemo(() => randomItem(EXERCISE_DONE_MESSAGES), [doneExerciseName]);
  const dayDoneMessage = useMemo(() => randomItem(DAY_DONE_MESSAGES), []);

  useEffect(() => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    async function restore() {
      const local = await loadActiveWorkout();
      if (!local) {
        setPhase("missing");
        return;
      }

      let sets: WorkoutSet[] = [];
      setStartedAt(local.startedAt ?? null);
      try {
        const session = await getCurrentWorkoutSession();
        if (!session || session.id !== local.sessionId) {
          // La séance a été terminée (ou remplacée) entre-temps : rien à reprendre.
          await clearActiveWorkout();
          setPhase("missing");
          return;
        }
        sets = session.sets;
        // Séance démarrée avant cette version : l'heure de début vient de l'API.
        setStartedAt(local.startedAt ?? session.startedAt);
      } catch (err) {
        // Hors ligne : on reprend sur la position locale, l'API rattrapera à la prochaine série.
        console.error(err);
      }

      const position = skipSavedSets(local, sets);
      if (position !== local) await saveActiveWorkout(position);

      setSessionSets(sets);
      setWorkout(position);
      setPhase(position.exerciseIndex >= position.queue.length ? "finish" : "set");

      // Historique de chaque exercice, chargé en parallèle. Un échec (hors ligne) laisse
      // simplement la colonne "Précédent" vide et le bilan sans comparaison.
      const results = await Promise.allSettled(local.queue.map((exercise) => getExerciseHistory(exercise.id)));
      const loaded: HistoryByExercise = {};
      results.forEach((result, i) => {
        if (result.status === "fulfilled") loaded[local.queue[i].id] = result.value;
        else console.error(result.reason);
      });
      setHistory(loaded);
    }
    restore();
  }, []);

  // Pré-remplit le poids : la suggestion tirée de la série précédente dans la séance, sinon
  // le poids de la dernière fois sur cet exercice. Les répétitions et le ressenti sont toujours à saisir.
  // Après l'annulation d'une série, ses valeurs sont remises dans les champs (le ressenti reste à choisir).
  const positionKey = workout ? `${workout.exerciseIndex}-${workout.setIndex}` : "";
  useEffect(() => {
    if (!workout || !current) return;
    setFeeling(null);
    setError("");

    const restored = restoreValuesRef.current;
    restoreValuesRef.current = null;
    if (restored) {
      setWeight(formatWeight(restored.weightUsed));
      setReps(String(restored.repsDone));
      return;
    }

    setReps("");
    if (suggestion) {
      setWeight(formatWeight(suggestion.weight));
      return;
    }
    setWeight("");
  }, [positionKey]);

  // Sans suggestion, le poids vient de la dernière séance sur cet exercice (dès que l'historique
  // est chargé, et seulement si le champ est encore vide).
  useEffect(() => {
    if (!workout || !current || suggestion) return;
    const latest = lastPastEntry(history[current.id], workout.sessionId);
    if (latest) setWeight((prev) => prev || formatWeight(latest.weightUsed));
  }, [positionKey, history]);

  function storeSet(saved: WorkoutSet) {
    setSessionSets((prev) => [
      ...prev.filter(
        (set) => !(set.programExerciseId === saved.programExerciseId && set.setIndex === saved.setIndex)
      ),
      saved,
    ]);
  }

  // Correction d'une série déjà validée : même route que la validation (upsert côté API).
  // Refusée par l'API une fois la séance terminée.
  async function handleCorrectSet(exerciseId: string, setIndex: number, weightUsed: number, repsDone: number) {
    if (!workout) return;
    const saved = await saveWorkoutSet(workout.sessionId, exerciseId, setIndex, weightUsed, repsDone);
    storeSet(saved);
  }

  async function handleValidateSet() {
    // Double tap sur ✓ : on ignore le second tant que la série part à l'API.
    if (!workout || !current || saving) return;
    setError("");

    const weightNum = parseFloat(weight.replace(",", "."));
    const repsNum = parseInt(reps, 10);
    if (isNaN(weightNum) || isNaN(repsNum)) {
      setError("Merci de remplir le poids et les répétitions.");
      return;
    }
    if (!feeling) {
      setError("Indique ton ressenti sur la série.");
      return;
    }

    setSaving(true);
    setBusySetIndex(workout.setIndex);
    let saved: WorkoutSet;
    try {
      saved = await saveWorkoutSet(
        workout.sessionId,
        current.id,
        workout.setIndex,
        weightNum,
        repsNum,
        feeling
      );
    } catch (err) {
      console.error(err);
      setError("Série non enregistrée. Vérifie ta connexion et réessaie.");
      setSaving(false);
      setBusySetIndex(null);
      return;
    }

    storeSet(saved);

    // Prochaine série à faire. Si une série avait été annulée puis refaite, les séries
    // suivantes peuvent déjà être enregistrées : on les saute.
    const updatedSets = [
      ...sessionSets.filter(
        (set) => !(set.programExerciseId === saved.programExerciseId && set.setIndex === saved.setIndex)
      ),
      saved,
    ];
    const next = skipSavedSets(nextPosition(workout), updatedSets);
    await saveActiveWorkout(next);
    setWorkout(next);
    setSaving(false);
    setBusySetIndex(null);
    Keyboard.dismiss();

    // Repos lancé automatiquement après chaque série, sauf après la toute dernière de la séance.
    const restSeconds = current.restDuration || 60;
    if (next.exerciseIndex === workout.exerciseIndex) {
      startRest(restSeconds, `Prochaine : série ${next.setIndex}/${current.targetSets}`);
    } else if (next.exerciseIndex >= next.queue.length) {
      setPhase("finish");
    } else {
      setDoneExerciseName(current.name);
      setPhase("exerciseDone");
      startRest(restSeconds, `Ensuite : ${next.queue[next.exerciseIndex].name}`);
    }
  }

  function startRest(seconds: number, subtitle: string) {
    setRest((prev) => ({ key: (prev?.key ?? 0) + 1, seconds, subtitle }));
  }

  // Fin du repos (temps écoulé ou "Passer") : on ferme le panneau. Après la dernière série
  // d'un exercice, on enchaîne directement sur l'exercice suivant.
  function handleRestFinish() {
    setRest(null);
    setPhase((prev) => (prev === "exerciseDone" ? "set" : prev));
  }

  // Re-tap sur le ✓ d'une série validée de l'exercice affiché : la série est supprimée côté API
  // et redevient la prochaine à faire (ses valeurs sont remises dans les champs).
  async function handleUnvalidateSet(setIndex: number) {
    if (!workout || !current || busySetIndex !== null) return;
    const existing = sessionSets.find(
      (set) => set.programExerciseId === current.id && set.setIndex === setIndex
    );
    setError("");
    setBusySetIndex(setIndex);
    try {
      await deleteWorkoutSet(workout.sessionId, current.id, setIndex);
    } catch (err) {
      console.error(err);
      setError("Annulation non enregistrée. Vérifie ta connexion et réessaie.");
      setBusySetIndex(null);
      return;
    }

    setSessionSets((prev) =>
      prev.filter((set) => !(set.programExerciseId === current.id && set.setIndex === setIndex))
    );
    const position = { ...workout, setIndex: Math.min(workout.setIndex, setIndex) };
    if (existing) restoreValuesRef.current = { weightUsed: existing.weightUsed, repsDone: existing.repsDone };
    await saveActiveWorkout(position);
    setWorkout(position);
    setRest(null); // un repos en cours n'a plus de sens : la série est à refaire
    setBusySetIndex(null);
  }

  async function handleFinish() {
    if (!workout) return;
    setError("");
    setFinishing(true);
    try {
      await finishWorkoutSession(workout.sessionId);
    } catch (err) {
      console.error(err);
      setError("Impossible de terminer la séance. Vérifie ta connexion et réessaie.");
      setFinishing(false);
      return;
    }
    await clearActiveWorkout();

    // Bilan calculé dans l'appli (séries de la séance + historique déjà chargé).
    setSummary(
      computeSessionSummary({
        queue: workout.queue,
        sets: sessionSets,
        history,
        sessionId: workout.sessionId,
        startedAt,
        finishedAt: new Date(),
      })
    );
    setRest(null);
    setFinishing(false);
    setPhase("summary");
  }

  function handleFinishEarly() {
    confirmAction(
      "Terminer la séance ?",
      "Les séries restantes ne seront pas faites. Les séries déjà validées restent enregistrées.",
      handleFinish,
      "Terminer"
    );
  }

  if (phase === "loading") {
    return <View style={styles.center} />;
  }

  // Bilan de fin de séance (la séance est déjà clôturée côté API).
  if (phase === "summary" && summary && workout) {
    return (
      <SessionSummary
        summary={summary}
        dayName={workout.dayName}
        headline={dayDoneMessage}
        onDone={() => router.replace(`/programs/${workout.programId}`)}
      />
    );
  }

  if (phase === "missing" || !workout) {
    return (
      <View style={styles.center}>
        <Text style={styles.exerciseName}>Aucune séance en cours.</Text>
        <IronButton label="Retour à l'accueil" onPress={() => router.replace("/")} />
      </View>
    );
  }

  const recap = (
    <SessionSetsRecap queue={workout.queue} sets={sessionSets} onSave={handleCorrectSet} />
  );

  // Panneau de repos, posé par-dessus l'étape affichée.
  const restSheet = rest ? (
    <RestSheet
      key={rest.key}
      initialSeconds={rest.seconds}
      subtitle={rest.subtitle}
      onFinish={handleRestFinish}
    />
  ) : null;

  if (phase === "finish") {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={[styles.scrollContent, styles.centered]}>
        <Text style={styles.doneTitle}>{dayDoneMessage}</Text>
        <Text style={styles.exerciseName}>{workout.dayName}</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <IronButton label="Terminer la séance" onPress={handleFinish} loading={finishing} />
        {recap}
      </ScrollView>
    );
  }

  if (!current) return null;

  if (phase === "exerciseDone") {
    return (
      <View style={styles.screen}>
        {/* Pendant le repos, le message remonte en haut pour ne pas être caché par le panneau. */}
        <View style={[styles.center, rest && styles.topAligned]}>
          <Text style={styles.doneTitle}>{exerciseDoneMessage}</Text>
          <Text style={styles.exerciseName}>{doneExerciseName}</Text>
          <IronButton label="Exercice suivant →" onPress={handleRestFinish} />
        </View>
        {restSheet}
      </View>
    );
  }

  // Séries de l'exercice affiché, déjà validées dans la séance.
  const doneSets = new Map<number, DoneSet>(
    sessionSets
      .filter((set) => set.programExerciseId === current.id)
      .map((set) => [set.setIndex, { weightUsed: set.weightUsed, repsDone: set.repsDone }])
  );
  const lastTime = lastPastEntry(history[current.id], workout.sessionId);
  const nextExercise = workout.queue[workout.exerciseIndex + 1] ?? null;
  // ✓ "plein" seulement quand poids, répétitions et ressenti sont renseignés.
  const canValidate =
    !isNaN(parseFloat(weight.replace(",", "."))) && !isNaN(parseInt(reps, 10)) && feeling !== null;

  return (
    <View style={styles.screen}>
      <DismissKeyboardView style={styles.screen}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Iron Log 2.0 : les blocs apparaissent en cascade à l'ouverture de l'écran. */}
          <Reveal index={0} style={styles.exerciseHeader}>
            <ExerciseGif gifUrl={current.gifUrl} size={72} />
            <View style={{ flex: 1 }}>
              <Text style={styles.progressLabel}>
                Exercice {workout.exerciseIndex + 1}/{workout.queue.length}
              </Text>
              <Text style={[styles.exerciseName, styles.exerciseNameLeft]}>{current.name}</Text>
            </View>
          </Reveal>

          <Reveal index={1} style={styles.fullWidth}>
            <ExerciseProgress
              doneSets={doneSets.size}
              targetSets={current.targetSets}
              next={nextExercise}
            />
          </Reveal>

          {suggestion?.message ? <Text style={styles.suggestion}>{suggestion.message}</Text> : null}

          <Reveal index={2} style={styles.fullWidth}>
            <SetTable
              targetSets={current.targetSets}
              activeSetIndex={workout.setIndex}
              doneSets={doneSets}
              previousFor={(setIndex) => previousSetText(lastTime, setIndex)}
              weight={weight}
              reps={reps}
              onChangeWeight={setWeight}
              onChangeReps={setReps}
              targetReps={current.targetReps}
              canValidate={canValidate}
              busySetIndex={busySetIndex}
              onValidate={handleValidateSet}
              onUnvalidate={handleUnvalidateSet}
              onOpenPlates={isBarbellExercise(current.equipments) ? () => setPlatesOpen(true) : undefined}
            />
          </Reveal>

          {/* Ressenti obligatoire de la série en cours (aucune valeur par défaut). */}
          <Reveal index={3} style={styles.fullWidth}>
            <FeelingSelector value={feeling} onChange={setFeeling} />
          </Reveal>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <PressableScale onPress={handleFinishEarly} hitSlop={8}>
            <Text style={styles.finishEarlyText}>Terminer la séance maintenant</Text>
          </PressableScale>

          {recap}
        </ScrollView>
      </DismissKeyboardView>
      {restSheet}
      {platesOpen ? (
        <PlateCalculatorSheet
          initialWeight={parseFloat(weight.replace(",", ".")) || 0}
          onClose={() => setPlatesOpen(false)}
          onApply={(value) => {
            // "Utiliser ce poids" : le poids chargé sur la barre remplace celui de la série.
            setWeight(formatWeight(value));
            setPlatesOpen(false);
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    padding: 20,
    gap: 16,
  },
  topAligned: {
    justifyContent: "flex-start",
    paddingTop: 40,
  },
  // Étape "fin" : contenu centré verticalement comme avant.
  centered: {
    justifyContent: "center",
  },
  // En-tête de l'exercice : animation à gauche, numéro et nom à droite.
  exerciseHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    alignSelf: "stretch",
  },
  exerciseNameLeft: {
    textAlign: "left",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    gap: 16,
  },
  progressLabel: {
    fontFamily: FontFamily.mono,
    fontSize: 14,
    color: Colors.muted,
  },
  exerciseName: {
    fontFamily: FontFamily.headingSemiBold,
    fontSize: 22,
    textTransform: "uppercase",
    color: Colors.ink,
    textAlign: "center",
  },
  doneTitle: {
    fontFamily: FontFamily.headingBold,
    fontSize: 24,
    textTransform: "uppercase",
    color: Colors.flame,
    textAlign: "center",
  },
  suggestion: {
    fontFamily: FontFamily.monoBold,
    fontSize: 14,
    color: Colors.flame,
    textAlign: "center",
  },
  fullWidth: {
    alignSelf: "stretch",
  },
  finishEarlyText: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 14,
    color: Colors.muted,
    textDecorationLine: "underline",
  },
  error: {
    fontFamily: FontFamily.bodyMedium,
    color: Colors.danger,
    textAlign: "center",
  },
});
