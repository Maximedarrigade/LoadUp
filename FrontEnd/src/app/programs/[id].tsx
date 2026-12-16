import { useCallback, useState } from "react";
import { View, Text, ActivityIndicator, StyleSheet } from "react-native";
import Animated, { useAnimatedRef } from "react-native-reanimated";
import Sortable from "react-native-sortables";
import { useLocalSearchParams, router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getProgramById, deleteProgram, deleteProgramExercise, reorderProgramExercises } from "@/api/programs";
import ExerciseThumbnail from "@/components/ExerciseThumbnail";
import { programExerciseName } from "@/utils/exerciseName";
import IronButton from "@/components/IronButton";
import PressableScale from "@/components/ui/PressableScale";
import Reveal from "@/components/ui/Reveal";
import { Colors, FontFamily, Radii, Surfaces, ButtonMinHeight } from "@/theme";

type Exercise = {
  id: string;
  name: string;
  targetSets: number;
  targetReps: number;
  restDuration: number;
  exerciseLibrary: {
    id: string;
    name: string;
    nameFr?: string | null;
    gifUrl: string;
    bodyParts?: string[];
    equipments?: string[];
  } | null;
};

type Day = {
  id: string;
  name: string;
  exercises: Exercise[];
};

type ProgramDetail = {
  id: string;
  name: string;
  description: string | null;
  days: Day[];
};

export default function ProgramDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [program, setProgram] = useState<ProgramDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmingExerciseId, setConfirmingExerciseId] = useState<string | null>(null);
  const [reorderError, setReorderError] = useState("");
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  const loadProgram = useCallback(async () => {
    try {
      const data = await getProgramById(id);
      setProgram(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadProgram();
    }, [loadProgram])
  );

  async function handleConfirmDelete() {
    if (!program) return;
    try {
      await deleteProgram(program.id);
      router.replace("/");
    } catch (error) {
      console.error(error);
    }
  }

  // Glisser-déposer : nouvel ordre affiché tout de suite, puis enregistré.
  // En cas d'échec, on recharge le programme pour revenir à l'ordre enregistré.
  async function handleExercisesDragEnd(dayId: string, previous: Exercise[], data: Exercise[]) {
    if (data === previous) return;
    setProgram((prev) =>
      prev
        ? { ...prev, days: prev.days.map((day) => (day.id === dayId ? { ...day, exercises: data } : day)) }
        : prev
    );
    setReorderError("");
    try {
      await reorderProgramExercises(dayId, data.map((exercise) => exercise.id));
    } catch (error) {
      console.error(error);
      setReorderError("Nouvel ordre non enregistré. Réessaie.");
      loadProgram();
    }
  }

  async function handleDeleteExercise(exerciseId: string) {
    try {
      await deleteProgramExercise(exerciseId);
      setConfirmingExerciseId(null);
      loadProgram();
    } catch (error) {
      console.error(error);
    }
  }

  const renderExercise = (exercise: Exercise, dayExerciseCount: number) => (
    <View style={styles.exerciseCard}>
      {confirmingExerciseId === exercise.id ? (
        <View>
          <Text style={styles.confirmTextSmall}>
            Supprimer "{programExerciseName(exercise)}" ?
          </Text>
          <View style={styles.confirmActionsSmall}>
            <PressableScale
              style={styles.cancelButtonSmall}
              onPress={() => setConfirmingExerciseId(null)}
            >
              <Text style={styles.cancelButtonText}>Annuler</Text>
            </PressableScale>
            <PressableScale
              style={styles.confirmButtonSmall}
              onPress={() => handleDeleteExercise(exercise.id)}
            >
              <Text style={styles.confirmButtonText}>Confirmer</Text>
            </PressableScale>
          </View>
        </View>
      ) : (
        <>
          <View style={styles.exerciseHeader}>
            {dayExerciseCount > 1 ? (
              <Sortable.Handle>
                <View style={styles.dragHandle}>
                  <Ionicons name="reorder-three" size={22} color={Colors.muted} />
                </View>
              </Sortable.Handle>
            ) : null}
            <ExerciseThumbnail
              exerciseId={exercise.exerciseLibrary?.id}
              gifUrl={exercise.exerciseLibrary?.gifUrl}
              size={48}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.exerciseName}>{programExerciseName(exercise)}</Text>
              <Text style={styles.exerciseDetails}>
                {exercise.targetSets} séries × {exercise.targetReps} reps —{" "}
                {exercise.restDuration}s de pause
              </Text>
            </View>
            <View style={styles.exerciseIcons}>
              <PressableScale
                style={styles.iconButtonSmall}
                onPress={() =>
                  router.push({
                    pathname: "/edit-exercise",
                    params: {
                      exerciseId: exercise.id,
                      currentName: programExerciseName(exercise),
                      storedName: exercise.name,
                      currentSets: String(exercise.targetSets),
                      currentReps: String(exercise.targetReps),
                      currentRest: String(exercise.restDuration),
                    },
                  })
                }
              >
                <Ionicons name="pencil" size={16} color={Colors.ink} />
              </PressableScale>
              <PressableScale
                style={styles.iconButtonSmall}
                onPress={() => setConfirmingExerciseId(exercise.id)}
              >
                <Ionicons name="trash" size={16} color={Colors.accent} />
              </PressableScale>
            </View>
          </View>

          <PressableScale
            style={styles.progressLink}
            onPress={() =>
              router.push({
                pathname: "/progress",
                params: { exerciseId: exercise.id, exerciseName: programExerciseName(exercise) },
              })
            }
          >
            <Text style={styles.progressLinkText}>Voir la progression →</Text>
          </PressableScale>
        </>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  if (!program) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>Programme introuvable.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Iron Log 2.0 : les blocs apparaissent les uns après les autres. */}
      <Reveal index={0}>
        <Text style={styles.title}>{program.name}</Text>
        {program.description ? (
          <Text style={styles.description}>{program.description}</Text>
        ) : null}
      </Reveal>

      {confirmingDelete ? (
        <View style={styles.confirmBox}>
          <Text style={styles.confirmText}>
            Supprimer "{program.name}" ? Cette action est irréversible.
          </Text>
          <View style={styles.confirmActions}>
            <PressableScale
              style={styles.cancelButton}
              onPress={() => setConfirmingDelete(false)}
            >
              <Text style={styles.cancelButtonText}>Annuler</Text>
            </PressableScale>
            <PressableScale style={styles.confirmButton} onPress={handleConfirmDelete}>
              <Text style={styles.confirmButtonText}>Confirmer</Text>
            </PressableScale>
          </View>
        </View>
      ) : (
        <View style={styles.actionsRow}>
          <PressableScale
            style={styles.iconButton}
            onPress={() =>
              router.push({
                pathname: "/edit-program",
                params: {
                  id: program.id,
                  currentName: program.name,
                  currentDescription: program.description || "",
                },
              })
            }
          >
            <Ionicons name="pencil" size={20} color={Colors.ink} />
          </PressableScale>

          <PressableScale
            style={styles.iconButton}
            onPress={() => setConfirmingDelete(true)}
          >
            <Ionicons name="trash" size={20} color={Colors.accent} />
          </PressableScale>
        </View>
      )}

      <Reveal index={1}>
      <PressableScale
        style={styles.addDayButton}
        onPress={() =>
          router.push({ pathname: "/create-day", params: { programId: program.id } })
        }
      >
        <Text style={styles.addDayButtonText}>+ Ajouter un jour</Text>
      </PressableScale>
      </Reveal>

      {reorderError ? <Text style={styles.reorderError}>{reorderError}</Text> : null}

      <Animated.ScrollView
        ref={scrollRef}
        contentContainerStyle={{ gap: 24, marginTop: 24, paddingBottom: 40 }}
      >
        {program.days.length === 0 ? (
          <Text style={styles.emptyText}>Aucun jour dans ce programme.</Text>
        ) : null}
        {program.days.map((day, dayIndex) => (
          <Reveal key={day.id} index={2 + dayIndex}>
            <Text style={styles.dayTitle}>{day.name}</Text>

            <IronButton
              label="▶ Démarrer"
              style={styles.startDayButton}
              onPress={() =>
                router.push({
                  pathname: "/start-day",
                  params: {
                    programId: program.id,
                    dayId: day.id,
                    dayName: day.name,
                    exercisesQueue: JSON.stringify(
                      day.exercises.map((e) => ({
                        id: e.id,
                        name: programExerciseName(e),
                        targetSets: e.targetSets,
                        targetReps: e.targetReps,
                        restDuration: e.restDuration,
                        gifUrl: e.exerciseLibrary?.gifUrl ?? null,
                        libraryId: e.exerciseLibrary?.id ?? null,
                        bodyParts: e.exerciseLibrary?.bodyParts ?? [],
                        // Matériel : affiche le calculateur de disques sur les exercices à la barre.
                        equipments: e.exerciseLibrary?.equipments ?? [],
                      }))
                    ),
                  },
                })
              }
            />

            {day.exercises.length > 0 ? (
              <View style={styles.exerciseList}>
                <Sortable.Grid
                  columns={1}
                  rowGap={8}
                  data={day.exercises}
                  keyExtractor={(exercise) => exercise.id}
                  renderItem={({ item }) => renderExercise(item, day.exercises.length)}
                  onDragEnd={({ data }) => handleExercisesDragEnd(day.id, day.exercises, data)}
                  scrollableRef={scrollRef}
                  customHandle
                />
              </View>
            ) : null}

            <PressableScale
              style={styles.addExerciseButton}
              onPress={() =>
                router.push({ pathname: "/create-exercise", params: { dayId: day.id } })
              }
            >
              <Text style={styles.addExerciseButtonText}>+ Ajouter un exercice</Text>
            </PressableScale>
          </Reveal>
        ))}
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 24,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontFamily: FontFamily.headingBold,
    fontSize: 26,
    textTransform: "uppercase",
    color: Colors.ink,
  },
  description: {
    fontFamily: FontFamily.body,
    fontSize: 14,
    color: Colors.muted,
    marginTop: 4,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  iconButton: {
    ...Surfaces.iconButton,
    padding: 10,
  },
  confirmBox: {
    ...Surfaces.card,
    borderColor: Colors.accent,
    marginTop: 16,
    padding: 16,
  },
  confirmText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 14,
    color: Colors.accent,
  },
  confirmActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  cancelButton: {
    ...Surfaces.buttonSecondary,
    flex: 1,
  },
  cancelButtonText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 14,
    color: Colors.ink,
  },
  confirmButton: {
    flex: 1,
    minHeight: ButtonMinHeight,
    backgroundColor: Colors.accent,
    borderRadius: Radii.button,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmButtonText: {
    fontFamily: FontFamily.bodyBold,
    fontSize: 14,
    color: Colors.onAccent,
  },
  // Bouton secondaire : fond transparent + bordure claire.
  addDayButton: {
    ...Surfaces.buttonSecondary,
    marginTop: 16,
  },
  addDayButtonText: {
    fontFamily: FontFamily.bodySemiBold,
    color: Colors.ink,
    fontSize: 14,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  dayTitle: {
    fontFamily: FontFamily.headingSemiBold,
    fontSize: 19,
    textTransform: "uppercase",
    color: Colors.ink,
    marginBottom: 10,
  },
  startDayButton: {
    marginBottom: 12,
  },
  exerciseCard: {
    ...Surfaces.card,
    padding: 14,
  },
  exerciseList: {
    marginBottom: 8,
  },
  dragHandle: {
    paddingVertical: 4,
  },
  reorderError: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 13,
    color: Colors.danger,
    marginTop: 12,
  },
  exerciseHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  exerciseIcons: {
    flexDirection: "row",
    gap: 6,
  },
  iconButtonSmall: {
    ...Surfaces.iconButton,
    padding: 6,
    borderRadius: Radii.sm,
  },
  exerciseName: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 16,
    color: Colors.ink,
  },
  exerciseDetails: {
    fontFamily: FontFamily.mono,
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
  },
  progressLink: {
    marginTop: 10,
  },
  progressLinkText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 13,
    color: Colors.accent,
  },
  confirmTextSmall: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 13,
    color: Colors.accent,
  },
  confirmActionsSmall: {
    flexDirection: "row",
    gap: 6,
    marginTop: 8,
  },
  cancelButtonSmall: {
    ...Surfaces.buttonSecondary,
    flex: 1,
    minHeight: 44, // bouton compact, à l'intérieur d'une carte d'exercice
  },
  confirmButtonSmall: {
    flex: 1,
    minHeight: 44,
    backgroundColor: Colors.accent,
    borderRadius: Radii.button,
    alignItems: "center",
    justifyContent: "center",
  },
  addExerciseButton: {
    ...Surfaces.buttonSecondary,
    marginTop: 4,
  },
  addExerciseButtonText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 13,
    color: Colors.ink,
  },
  emptyText: {
    fontFamily: FontFamily.body,
    textAlign: "center",
    color: Colors.muted,
    marginTop: 20,
  },
});
