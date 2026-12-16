import { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, FlatList } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getStreak } from "@/api/streak";
import { getExerciseHistory, startWorkoutSession } from "@/api/workouts";
import { saveActiveWorkout, type QueueExercise } from "@/store/activeWorkout";
import StreakBadge from "@/components/StreakBadge";
import IronButton from "@/components/IronButton";
import ExerciseThumbnail from "@/components/ExerciseThumbnail";
import PressableScale from "@/components/ui/PressableScale";
import Reveal from "@/components/ui/Reveal";
import { bodyPartLabels } from "@/utils/bodyParts";
import { Colors, FontFamily, Radii, Surfaces } from "@/theme";

type LastPerformance = { weightUsed: number; repsDone: number } | null;

// Estimation grossière : ~2 à 2,5 min par série (échauffement + exécution + repos).
const MINUTES_PER_SET = 2.25;

function formatWeight(weight: number) {
  return Number.isInteger(weight) ? String(weight) : weight.toFixed(1).replace(".", ",");
}

export default function StartDayScreen() {
  const { programId, dayId, dayName, exercisesQueue } = useLocalSearchParams<{
    programId: string;
    dayId: string;
    dayName: string;
    exercisesQueue: string;
  }>();

  const queue: QueueExercise[] = useMemo(() => JSON.parse(exercisesQueue || "[]"), [exercisesQueue]);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [lastPerformances, setLastPerformances] = useState<Record<string, LastPerformance>>({});
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState("");

  useEffect(() => {
    getStreak()
      .then((data) => setCurrentStreak(data.currentStreak))
      .catch((error) => console.error(error));
  }, []);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled(queue.map((exercise) => getExerciseHistory(exercise.id))).then((results) => {
      if (cancelled) return;
      const next: Record<string, LastPerformance> = {};
      results.forEach((result, index) => {
        const exerciseId = queue[index].id;
        if (result.status === "fulfilled" && result.value.length > 0) {
          const [latest] = result.value;
          next[exerciseId] = { weightUsed: latest.weightUsed, repsDone: latest.repsDone };
        } else {
          next[exerciseId] = null;
        }
      });
      setLastPerformances(next);
    });

    return () => {
      cancelled = true;
    };
  }, [exercisesQueue]);

  const totalSets = queue.reduce((sum, exercise) => sum + exercise.targetSets, 0);
  const estimatedMinutes = Math.max(1, Math.round(totalSets * MINUTES_PER_SET));

  const muscleGroups = useMemo(() => {
    const groups = new Set<string>();
    queue.forEach((exercise) => exercise.bodyParts?.forEach((part) => groups.add(part)));
    // Affichés en français (ex. "chest" → "Pectoraux"), sans doublon après traduction.
    return bodyPartLabels(groups).join(" · ");
  }, [queue]);

  async function handleStart() {
    setStartError("");
    setStarting(true);
    try {
      const session = await startWorkoutSession(dayId);
      await saveActiveWorkout({
        sessionId: session.id,
        programId,
        dayId,
        dayName,
        queue,
        exerciseIndex: 0,
        setIndex: 1,
        // Heure de début renvoyée par l'API : sert à la durée du bilan de fin de séance.
        startedAt: session.startedAt,
      });
      router.replace("/log-workout");
    } catch (error) {
      console.error(error);
      setStartError("Impossible de démarrer la séance. Vérifie ta connexion.");
      setStarting(false);
    }
  }

  function handleClose() {
    router.back();
  }

  return (
    <View style={styles.container}>
      <Reveal index={0} style={styles.header}>
        <PressableScale style={styles.closeButton} onPress={handleClose} hitSlop={12}>
          <Ionicons name="close" size={24} color={Colors.muted} />
        </PressableScale>

        <Text style={styles.dayName}>{dayName}</Text>
        {muscleGroups ? (
          <Text style={styles.muscleGroups} numberOfLines={1}>
            {muscleGroups}
          </Text>
        ) : null}

        <StreakBadge currentStreak={currentStreak} />
      </Reveal>

      <Reveal index={1} style={styles.statsRow}>
        <View style={styles.statTile}>
          <Text style={styles.statValue}>{queue.length}</Text>
          <Text style={styles.statLabel}>Exercices</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statTile}>
          <Text style={styles.statValue}>{totalSets}</Text>
          <Text style={styles.statLabel}>Séries</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statTile}>
          <Text style={styles.statValue}>~{estimatedMinutes}</Text>
          <Text style={styles.statLabel}>Min</Text>
        </View>
      </Reveal>

      <View style={styles.sectionLabelRow}>
        <Text style={styles.sectionLabel}>Au programme</Text>
        <View style={styles.sectionLine} />
      </View>

      <FlatList
        data={queue}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ gap: 10, paddingBottom: 20 }}
        style={{ flex: 1 }}
        renderItem={({ item, index }) => {
          const lastPerf = lastPerformances[item.id];
          return (
            <Reveal index={2 + index} style={styles.exerciseRow}>
              <Text style={styles.exerciseIndex}>{index + 1}</Text>
              <ExerciseThumbnail exerciseId={item.libraryId} gifUrl={item.gifUrl} size={48} />
              <View style={{ flex: 1 }}>
                <Text style={styles.exerciseName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.exerciseLastPerf}>
                  {lastPerf
                    ? `Dernière fois — ${formatWeight(lastPerf.weightUsed)} kg × ${lastPerf.repsDone}`
                    : lastPerf === null
                    ? "Pas encore de séance enregistrée"
                    : "…"}
                </Text>
              </View>
              <Text style={styles.exerciseSets}>{item.targetSets}×</Text>
            </Reveal>
          );
        }}
      />

      <View style={styles.footer}>
        {startError ? <Text style={styles.startError}>{startError}</Text> : null}
        <IronButton
          label="Commencer la séance"
          onPress={handleStart}
          loading={starting}
          disabled={queue.length === 0}
        />
        <PressableScale onPress={handleClose} style={styles.cancelLink}>
          <Text style={styles.cancelLinkText}>Annuler</Text>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  // En-tête sans fond : la lueur orange du fond reste visible.
  header: {
    padding: 20,
    paddingTop: 24,
    paddingBottom: 4,
  },
  // Bouton de fermeture dans une pastille ronde.
  closeButton: {
    position: "absolute",
    top: 20,
    right: 16,
    zIndex: 1,
    padding: 6,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dayName: {
    fontFamily: FontFamily.headingBold,
    fontSize: 30,
    textTransform: "uppercase",
    color: Colors.ink,
    paddingRight: 36,
  },
  muscleGroups: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 13,
    color: Colors.muted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: 4,
    marginBottom: 14,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    ...Surfaces.card,
    margin: 20,
    marginBottom: 12,
    paddingVertical: 16,
  },
  statTile: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: Colors.line,
  },
  statValue: {
    fontFamily: FontFamily.monoBold,
    fontSize: 22,
    color: Colors.ink,
    fontVariant: ["tabular-nums"],
  },
  statLabel: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.muted,
  },
  sectionLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  sectionLabel: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: Colors.muted,
  },
  sectionLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.line,
  },
  exerciseRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...Surfaces.card,
    padding: 12,
    marginHorizontal: 20,
  },
  exerciseIndex: {
    fontFamily: FontFamily.mono,
    fontSize: 13,
    color: Colors.muted,
    width: 16,
    textAlign: "center",
  },
  exerciseName: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 15,
    color: Colors.ink,
  },
  exerciseLastPerf: {
    fontFamily: FontFamily.mono,
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
  },
  exerciseSets: {
    fontFamily: FontFamily.monoBold,
    fontSize: 16,
    color: Colors.accent,
    fontVariant: ["tabular-nums"],
  },
  footer: {
    padding: 20,
    paddingTop: 12,
  },
  startError: {
    fontFamily: FontFamily.bodyMedium,
    color: Colors.danger,
    textAlign: "center",
    marginBottom: 10,
  },
  cancelLink: {
    alignItems: "center",
    paddingVertical: 14,
  },
  cancelLinkText: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 14,
    color: Colors.muted,
  },
});
