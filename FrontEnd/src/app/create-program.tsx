import { useCallback, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  Keyboard,
  GestureResponderEvent,
  Platform,
  ScrollView,
  StyleSheet,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { createProgram, createProgramDay, createProgramExercise } from "@/api/programs";
import { useExerciseSelectionStore } from "@/store/exerciseSelectionStore";
import ExerciseThumbnail from "@/components/ExerciseThumbnail";
import IronButton from "@/components/IronButton";
import PressableScale from "@/components/ui/PressableScale";
import GradientFill from "@/components/ui/GradientFill";
import { Colors, FontFamily, Radii, Surfaces } from "@/theme";

type ExerciseForm = {
  name: string;
  // Nom affiché pour un exercice du catalogue (français s'il existe) ; `name` reste le nom anglais.
  displayName?: string;
  sets: string;
  reps: string;
  rest: string;
  exerciseLibraryId?: string | null;
  gifUrl?: string | null;
  manualMode?: boolean;
};

type DayForm = {
  name: string;
  exercises: ExerciseForm[];
};

export default function CreateProgramScreen() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [days, setDays] = useState<DayForm[]>([
    { name: "", exercises: [{ name: "", sets: "", reps: "", rest: "" }] },
  ]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [activeSlot, setActiveSlot] = useState<{ dayIndex: number; exerciseIndex: number } | null>(
    null
  );
  const selected = useExerciseSelectionStore((state) => state.selected);
  const clearSelected = useExerciseSelectionStore((state) => state.clear);

  useFocusEffect(
    useCallback(() => {
      if (selected && activeSlot) {
        setDays((prev) => {
          const updated = prev.map((day) => ({ ...day, exercises: [...day.exercises] }));
          updated[activeSlot.dayIndex].exercises[activeSlot.exerciseIndex] = {
            ...updated[activeSlot.dayIndex].exercises[activeSlot.exerciseIndex],
            name: selected.name,
            displayName: selected.displayName,
            exerciseLibraryId: selected.id,
            gifUrl: selected.gifUrl,
            manualMode: false,
          };
          return updated;
        });
        setActiveSlot(null);
        clearSelected();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selected, activeSlot, clearSelected])
  );

  function openCatalogFor(dayIndex: number, exerciseIndex: number) {
    setActiveSlot({ dayIndex, exerciseIndex });
    router.push("/exercise-library");
  }

  function enableManualModeFor(dayIndex: number, exerciseIndex: number) {
    const updated = [...days];
    updated[dayIndex].exercises[exerciseIndex] = {
      ...updated[dayIndex].exercises[exerciseIndex],
      name: "",
      displayName: undefined,
      exerciseLibraryId: null,
      gifUrl: null,
      manualMode: true,
    };
    setDays(updated);
  }

  function addDay() {
    setDays([...days, { name: "", exercises: [{ name: "", sets: "", reps: "", rest: "" }] }]);
  }

  function removeDay(dayIndex: number) {
    setDays(days.filter((_, i) => i !== dayIndex));
  }

  function updateDayName(dayIndex: number, value: string) {
    const updated = [...days];
    updated[dayIndex].name = value;
    setDays(updated);
  }

  function addExercise(dayIndex: number) {
    const updated = [...days];
    updated[dayIndex].exercises.push({ name: "", sets: "", reps: "", rest: "" });
    setDays(updated);
  }

  function removeExercise(dayIndex: number, exerciseIndex: number) {
    const updated = [...days];
    updated[dayIndex].exercises = updated[dayIndex].exercises.filter(
      (_, i) => i !== exerciseIndex
    );
    setDays(updated);
  }

  function updateExerciseField(
    dayIndex: number,
    exerciseIndex: number,
    field: "name" | "sets" | "reps" | "rest",
    value: string
  ) {
    const updated = [...days];
    updated[dayIndex].exercises[exerciseIndex][field] = value;
    setDays(updated);
  }

  async function handleSubmit() {
    setError("");

    if (!name.trim()) {
      setError("Le nom du programme est requis.");
      return;
    }

    for (const day of days) {
      if (!day.name.trim()) {
        setError("Chaque jour doit avoir un nom.");
        return;
      }
      for (const ex of day.exercises) {
        if (!ex.name.trim() || !ex.sets || !ex.reps || !ex.rest) {
          setError(`Complète tous les champs des exercices du jour "${day.name}".`);
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      const program = await createProgram(name, description);

      for (let dayOrder = 0; dayOrder < days.length; dayOrder++) {
        const day = days[dayOrder];
        const createdDay = await createProgramDay(program.id, day.name, dayOrder);

        for (let exOrder = 0; exOrder < day.exercises.length; exOrder++) {
          const ex = day.exercises[exOrder];
          await createProgramExercise(
            createdDay.id,
            ex.name,
            parseInt(ex.sets, 10),
            parseInt(ex.reps, 10),
            parseInt(ex.rest, 10),
            exOrder,
            ex.exerciseLibraryId ?? null
          );
        }
      }

      router.replace("/");
    } catch (err: any) {
      setError(err?.response?.data?.error || "Erreur lors de la création du programme.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleOutsidePress(event: GestureResponderEvent) {
    // On web, a tap on a nested TextInput fires a click that bubbles up to
    // this wrapper too. Only dismiss when the tap landed on the wrapper
    // itself, otherwise the keyboard we just opened gets closed immediately.
    if (Platform.OS !== "web" || event.target === event.currentTarget) {
      Keyboard.dismiss();
    }
  }

  return (
    <TouchableWithoutFeedback onPress={handleOutsidePress} accessible={false}>
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Nouveau programme</Text>

      <TextInput
        style={styles.input}
        placeholder="Nom du programme"
        value={name}
        onChangeText={setName}
        placeholderTextColor={Colors.muted}
        maxLength={100}
      />
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Détails (facultatif)"
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={3}
        placeholderTextColor={Colors.muted}
        maxLength={500}
      />

      {days.map((day, dayIndex) => (
        <View key={dayIndex} style={styles.dayBlock}>
          <View style={styles.dayHeader}>
            <TextInput
              style={[styles.input, styles.dayNameInput]}
              placeholder={`Nom du jour ${dayIndex + 1} (ex: Pecs-Triceps)`}
              value={day.name}
              onChangeText={(value) => updateDayName(dayIndex, value)}
              placeholderTextColor={Colors.muted}
              maxLength={100}
            />
            {days.length > 1 ? (
              <PressableScale onPress={() => removeDay(dayIndex)}>
                <Text style={styles.removeText}>Supprimer le jour</Text>
              </PressableScale>
            ) : null}
          </View>

          {day.exercises.map((exercise, exerciseIndex) => (
            <View key={exerciseIndex} style={styles.exerciseBlock}>
              {exercise.manualMode ? (
                <TextInput
                  style={styles.input}
                  placeholder="Nom de l'exercice"
                  value={exercise.name}
                  onChangeText={(value) =>
                    updateExerciseField(dayIndex, exerciseIndex, "name", value)
                  }
                  placeholderTextColor={Colors.muted}
                  maxLength={100}
                />
              ) : (
                <View style={styles.pickerRow}>
                  <PressableScale
                    style={[styles.input, styles.pickerField]}
                    onPress={() => openCatalogFor(dayIndex, exerciseIndex)}
                  >
                    <Text style={exercise.name ? styles.pickerValue : styles.pickerPlaceholder}>
                      {exercise.displayName || exercise.name || "Toucher pour choisir dans le catalogue"}
                    </Text>
                  </PressableScale>
                  <PressableScale
                    style={styles.gifButton}
                    onPress={() => openCatalogFor(dayIndex, exerciseIndex)}
                  >
                    <GradientFill radius={Radii.md} />
                    <Ionicons name="images" size={20} color={Colors.onAccent} />
                  </PressableScale>
                </View>
              )}

              {exercise.gifUrl ? (
                <View style={styles.libraryBadge}>
                  <ExerciseThumbnail
                    exerciseId={exercise.exerciseLibraryId}
                    gifUrl={exercise.gifUrl}
                    size={40}
                  />
                  <Text style={styles.libraryBadgeText}>Exercice du catalogue sélectionné</Text>
                </View>
              ) : null}

              <PressableScale
                onPress={() =>
                  exercise.manualMode
                    ? openCatalogFor(dayIndex, exerciseIndex)
                    : enableManualModeFor(dayIndex, exerciseIndex)
                }
              >
                <Text style={styles.manualLink}>
                  {exercise.manualMode
                    ? "Choisir dans le catalogue à la place"
                    : "Je ne trouve pas mon exercice ? Saisir un nom manuellement"}
                </Text>
              </PressableScale>

              <View style={styles.row}>
                <TextInput
                  style={[styles.input, styles.smallInput, styles.numericInput]}
                  placeholder="Séries"
                  value={exercise.sets}
                  onChangeText={(value) =>
                    updateExerciseField(dayIndex, exerciseIndex, "sets", value)
                  }
                  keyboardType="numeric"
                  maxLength={2}
                  placeholderTextColor={Colors.muted}
                  returnKeyType="done"
                  onSubmitEditing={() => Keyboard.dismiss()}
                />
                <TextInput
                  style={[styles.input, styles.smallInput, styles.numericInput]}
                  placeholder="Reps"
                  value={exercise.reps}
                  onChangeText={(value) =>
                    updateExerciseField(dayIndex, exerciseIndex, "reps", value)
                  }
                  keyboardType="numeric"
                  maxLength={2}
                  placeholderTextColor={Colors.muted}
                  returnKeyType="done"
                  onSubmitEditing={() => Keyboard.dismiss()}
                />
                <TextInput
                  style={[styles.input, styles.smallInput, styles.numericInput]}
                  placeholder="Pause (s)"
                  value={exercise.rest}
                  onChangeText={(value) =>
                    updateExerciseField(dayIndex, exerciseIndex, "rest", value)
                  }
                  keyboardType="numeric"
                  placeholderTextColor={Colors.muted}
                  returnKeyType="done"
                  onSubmitEditing={() => Keyboard.dismiss()}
                />
              </View>
              {day.exercises.length > 1 ? (
                <PressableScale onPress={() => removeExercise(dayIndex, exerciseIndex)}>
                  <Text style={styles.removeText}>Supprimer cet exercice</Text>
                </PressableScale>
              ) : null}
            </View>
          ))}

          <PressableScale
            style={styles.addExerciseButton}
            onPress={() => addExercise(dayIndex)}
          >
            <Text style={styles.addExerciseButtonText}>+ Ajouter un exercice</Text>
          </PressableScale>
        </View>
      ))}

      <PressableScale style={styles.addDayButton} onPress={addDay}>
        <Text style={styles.addDayButtonText}>+ Ajouter un jour</Text>
      </PressableScale>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <IronButton
        label={submitting ? "Création..." : "Créer le programme"}
        onPress={handleSubmit}
        disabled={submitting}
        loading={submitting}
        style={{ marginTop: 16, marginBottom: 40 }}
      />
    </ScrollView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    paddingTop: 40,
    gap: 12,
  },
  title: {
    fontFamily: FontFamily.headingBold,
    fontSize: 24,
    textTransform: "uppercase",
    color: Colors.ink,
    marginBottom: 12,
  },
  input: {
    ...Surfaces.input,
    fontFamily: FontFamily.body,
    fontSize: 16,
    color: Colors.ink,
    backgroundColor: Colors.surface,
    padding: 12, // gardé à 12 : les petits champs Séries/Reps/Pause sont étroits
  },
  numericInput: {
    fontFamily: FontFamily.mono,
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
  },
  dayBlock: {
    ...Surfaces.card,
    marginTop: 16,
    gap: 10,
    padding: 16,
  },
  dayHeader: {
    gap: 6,
  },
  dayNameInput: {
    fontFamily: FontFamily.bodySemiBold,
  },
  exerciseBlock: {
    // Exercice dans un jour : bloc plus clair posé sur la carte du jour.
    borderWidth: 1,
    gap: 8,
    backgroundColor: Colors.surface2,
    borderColor: Colors.border,
    borderRadius: Radii.button,
    padding: 12,
  },
  row: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  smallInput: {
    width: 70,
    flex: 0,
  },
  pickerRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "stretch",
  },
  pickerField: {
    flex: 1,
  },
  gifButton: {
    // Bouton catalogue : dégradé (GradientFill), orange en secours.
    backgroundColor: Colors.accent,
    width: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radii.md,
  },
  pickerPlaceholder: {
    fontFamily: FontFamily.body,
    fontSize: 16,
    color: Colors.muted,
  },
  pickerValue: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 16,
    color: Colors.ink,
  },
  libraryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.surface2,
    padding: 6,
    borderRadius: Radii.md,
  },
  libraryBadgeText: {
    fontFamily: FontFamily.body,
    fontSize: 12,
    color: Colors.muted,
    flex: 1,
  },
  manualLink: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 12,
    color: Colors.accent,
  },
  removeText: {
    fontFamily: FontFamily.bodyMedium,
    color: Colors.accent,
    fontSize: 13,
  },
  addExerciseButton: {
    // Boutons d'ajout : secondaires (transparents, bordure claire).
    ...Surfaces.buttonSecondary,
  },
  addExerciseButtonText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 13,
    color: Colors.ink,
  },
  addDayButton: {
    ...Surfaces.buttonSecondary,
    marginTop: 12,
  },
  addDayButtonText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 14,
    color: Colors.ink,
  },
  error: {
    fontFamily: FontFamily.bodyMedium,
    color: Colors.accent,
    textAlign: "center",
  },
});
