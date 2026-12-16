import { useCallback, useRef, useState } from "react";
import { View, Text, TextInput, Keyboard, StyleSheet } from "react-native";
import { useLocalSearchParams, useFocusEffect, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { createProgramExercise } from "@/api/programs";
import { useExerciseSelectionStore } from "@/store/exerciseSelectionStore";
import ExerciseThumbnail from "@/components/ExerciseThumbnail";
import DismissKeyboardView from "@/components/DismissKeyboardView";
import IronButton from "@/components/IronButton";
import PressableScale from "@/components/ui/PressableScale";
import GradientFill from "@/components/ui/GradientFill";
import { Colors, FontFamily, Radii, Surfaces } from "@/theme";

export default function CreateExerciseScreen() {
  const { dayId } = useLocalSearchParams<{ dayId: string }>();
  const selected = useExerciseSelectionStore((state) => state.selected);
  const clearSelected = useExerciseSelectionStore((state) => state.clear);

  const [name, setName] = useState("");
  // Nom affiché pour un exercice du catalogue (français s'il existe) ; `name` reste le nom anglais.
  const [displayName, setDisplayName] = useState("");
  const [sets, setSets] = useState("");
  const [reps, setReps] = useState("");
  const [rest, setRest] = useState("");
  const [error, setError] = useState("");
  const [libraryExercise, setLibraryExercise] = useState<{ id: string; gifUrl: string } | null>(
    null
  );
  const [manualMode, setManualMode] = useState(false);
  const repsInputRef = useRef<TextInput>(null);
  const restInputRef = useRef<TextInput>(null);

  useFocusEffect(
    useCallback(() => {
      if (selected) {
        setName(selected.name);
        setDisplayName(selected.displayName);
        setLibraryExercise({ id: selected.id, gifUrl: selected.gifUrl });
        setManualMode(false);
        clearSelected();
      }
    }, [selected, clearSelected])
  );

  function openCatalog() {
    router.push("/exercise-library");
  }

  function enableManualMode() {
    setManualMode(true);
    setLibraryExercise(null);
    setName("");
    setDisplayName("");
  }

  async function handleSubmit() {
    setError("");
    const setsNum = parseInt(sets, 10);
    const repsNum = parseInt(reps, 10);
    const restNum = parseInt(rest, 10);

    if (!name.trim() || isNaN(setsNum) || isNaN(repsNum) || isNaN(restNum)) {
      setError("Merci de remplir tous les champs correctement.");
      return;
    }

    try {
      await createProgramExercise(
        dayId,
        name,
        setsNum,
        repsNum,
        restNum,
        undefined,
        libraryExercise?.id ?? null
      );
      router.back();
    } catch (err: any) {
      setError(err?.response?.data?.error || "Erreur lors de la création de l'exercice.");
    }
  }

  return (
    <DismissKeyboardView style={styles.container}>
      <Text style={styles.title}>Nouvel exercice</Text>

      {manualMode ? (
        <TextInput
          style={styles.input}
          placeholder="Nom de l'exercice"
          value={name}
          onChangeText={setName}
          placeholderTextColor={Colors.muted}
          maxLength={100}
        />
      ) : (
        <View style={styles.pickerRow}>
          <PressableScale style={[styles.input, styles.pickerField]} onPress={openCatalog}>
            <Text style={name ? styles.pickerValue : styles.pickerPlaceholder}>
              {displayName || name || "Toucher pour choisir dans le catalogue"}
            </Text>
          </PressableScale>
          <PressableScale style={styles.gifButton} onPress={openCatalog}>
            <GradientFill radius={Radii.md} />
            <Ionicons name="images" size={22} color={Colors.onAccent} />
          </PressableScale>
        </View>
      )}

      {libraryExercise ? (
        <View style={styles.libraryBadge}>
          <ExerciseThumbnail
            exerciseId={libraryExercise.id}
            gifUrl={libraryExercise.gifUrl}
            size={44}
          />
          <Text style={styles.libraryBadgeText}>Exercice du catalogue sélectionné</Text>
        </View>
      ) : null}

      <PressableScale onPress={manualMode ? openCatalog : enableManualMode}>
        <Text style={styles.manualLink}>
          {manualMode
            ? "Choisir dans le catalogue à la place"
            : "Je ne trouve pas mon exercice ? Saisir un nom manuellement"}
        </Text>
      </PressableScale>

      <TextInput
        style={[styles.input, styles.numericInput]}
        placeholder="Nombre de séries"
        value={sets}
        onChangeText={setSets}
        keyboardType="numeric"
        placeholderTextColor={Colors.muted}
        returnKeyType="next"
        onSubmitEditing={() => repsInputRef.current?.focus()}
      />
      <TextInput
        ref={repsInputRef}
        style={[styles.input, styles.numericInput]}
        placeholder="Nombre de répétitions"
        value={reps}
        onChangeText={setReps}
        keyboardType="numeric"
        placeholderTextColor={Colors.muted}
        returnKeyType="next"
        onSubmitEditing={() => restInputRef.current?.focus()}
      />
      <TextInput
        ref={restInputRef}
        style={[styles.input, styles.numericInput]}
        placeholder="Durée de pause (secondes)"
        value={rest}
        onChangeText={setRest}
        keyboardType="numeric"
        placeholderTextColor={Colors.muted}
        returnKeyType="done"
        onSubmitEditing={() => Keyboard.dismiss()}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <IronButton label="Ajouter l'exercice" onPress={handleSubmit} style={{ marginTop: 12 }} />
    </DismissKeyboardView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    padding: 12, // gardé à 12 : certains champs numériques sont étroits
  },
  numericInput: {
    fontFamily: FontFamily.mono,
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
    width: 48,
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
  manualLink: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 13,
    color: Colors.accent,
  },
  libraryBadge: {
    ...Surfaces.card,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 8,
    borderRadius: Radii.button,
  },
  libraryBadgeText: {
    fontFamily: FontFamily.body,
    fontSize: 13,
    color: Colors.muted,
    flex: 1,
  },
  error: {
    fontFamily: FontFamily.bodyMedium,
    color: Colors.accent,
    textAlign: "center",
  },
});
