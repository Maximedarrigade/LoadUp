import { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { router } from "expo-router";
import {
  getExerciseLibrary,
  getExerciseLibraryBodyParts,
  LibraryExercise,
} from "@/api/exerciseLibrary";
import { libraryExerciseName } from "@/utils/exerciseName";
import { useExerciseSelectionStore } from "@/store/exerciseSelectionStore";
import ExerciseThumbnail from "@/components/ExerciseThumbnail";
import PressableScale from "@/components/ui/PressableScale";
import GradientFill from "@/components/ui/GradientFill";
import { bodyPartLabel, equipmentLabel } from "@/utils/bodyParts";
import { Colors, FontFamily, Radii, Surfaces } from "@/theme";

// La liste n'affiche que des miniatures statiques (quelques Ko) : un GIF animé pèse
// ~2 Mo décodé, et en monter des dizaines pendant le scroll saturait Safari iOS.
// Le GIF animé n'est affiché qu'une fois l'exercice choisi.
const ExerciseRow = memo(function ExerciseRow({
  item,
  onSelect,
}: {
  item: LibraryExercise;
  onSelect: (exercise: LibraryExercise) => void;
}) {
  return (
    <PressableScale
      style={styles.card}
      scaleTo={0.98} // ligne large : enfoncement plus discret
      onPress={() => onSelect(item)}
    >
      <ExerciseThumbnail exerciseId={item.id} gifUrl={item.gifUrl} size={56} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.cardName, item.nameFr ? null : styles.cardNameEnglish]}>
          {libraryExerciseName(item)}
        </Text>
        <Text style={styles.cardMeta}>
          {/* Groupes musculaires et matériel traduits à l'affichage (valeurs en anglais en base). */}
          {item.bodyParts.map(bodyPartLabel).join(", ")}
          {item.equipments.length ? ` — ${item.equipments.map(equipmentLabel).join(", ")}` : ""}
        </Text>
      </View>
    </PressableScale>
  );
});

export default function ExerciseLibraryScreen() {
  const setSelected = useExerciseSelectionStore((state) => state.setSelected);

  const [search, setSearch] = useState("");
  const [bodyParts, setBodyParts] = useState<string[]>([]);
  const [activeBodyPart, setActiveBodyPart] = useState<string | null>(null);
  const [exercises, setExercises] = useState<LibraryExercise[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const requestIdRef = useRef(0);
  const hasSelectedRef = useRef(false);

  useEffect(() => {
    getExerciseLibraryBodyParts()
      // Tri alphabétique sur le libellé français affiché (l'API trie sur l'anglais).
      .then((parts) =>
        setBodyParts([...parts].sort((a, b) => bodyPartLabel(a).localeCompare(bodyPartLabel(b), "fr")))
      )
      .catch((error) => console.error(error));
  }, []);

  const loadExercises = useCallback(async (searchValue: string, bodyPart: string | null) => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const result = await getExerciseLibrary({
        search: searchValue || undefined,
        bodyPart: bodyPart || undefined,
      });
      // Ignore une réponse périmée (recherche modifiée entre-temps).
      if (requestId !== requestIdRef.current) return;
      setExercises(result.data);
      setNextCursor(result.nextCursor);
    } catch (error) {
      console.error(error);
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadExercises(search, activeBodyPart);
    }, 300);
    return () => clearTimeout(timeout);
  }, [search, activeBodyPart, loadExercises]);

  async function handleLoadMore() {
    if (!nextCursor || loadingMore) return;
    const requestId = requestIdRef.current;
    setLoadingMore(true);
    try {
      const result = await getExerciseLibrary({
        search: search || undefined,
        bodyPart: activeBodyPart || undefined,
        cursor: nextCursor,
      });
      if (requestId !== requestIdRef.current) return;
      setExercises((prev) => [...prev, ...result.data]);
      setNextCursor(result.nextCursor);
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingMore(false);
    }
  }

  const handleSelect = useCallback((exercise: LibraryExercise) => {
    // Un double-tap déclencherait deux router.back() et quitterait aussi l'écran parent.
    if (hasSelectedRef.current) return;
    hasSelectedRef.current = true;
    setSelected({
      id: exercise.id,
      name: exercise.name,
      displayName: libraryExerciseName(exercise),
      gifUrl: exercise.gifUrl,
    });
    router.back();
  }, [setSelected]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Catalogue d'exercices</Text>

      <TextInput
        style={styles.searchInput}
        placeholder="Rechercher un exercice..."
        value={search}
        onChangeText={setSearch}
        placeholderTextColor={Colors.muted}
      />

      <View style={styles.filtersWrap}>
        {bodyParts.map((item) => {
          const isActive = activeBodyPart === item;
          return (
            <PressableScale
              key={item}
              style={[styles.filterChip, isActive && styles.filterChipActive]}
              onPress={() => setActiveBodyPart(isActive ? null : item)}
            >
              {isActive ? <GradientFill radius={Radii.pill} /> : null}
              <Text
                style={[styles.filterChipText, isActive && styles.filterChipTextActive]}
                numberOfLines={1}
              >
                {/* Libellé en français ; la valeur brute (anglais) reste celle envoyée à l'API. */}
                {bodyPartLabel(item)}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={Colors.accent} style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={exercises}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ gap: 10, marginTop: 12 }}
          onEndReachedThreshold={0.4}
          onEndReached={handleLoadMore}
          ListEmptyComponent={<Text style={styles.empty}>Aucun exercice trouvé.</Text>}
          ListFooterComponent={
            loadingMore ? <ActivityIndicator color={Colors.accent} style={{ marginTop: 12 }} /> : null
          }
          initialNumToRender={10}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews
          renderItem={({ item }) => <ExerciseRow item={item} onSelect={handleSelect} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 24,
  },
  title: {
    fontFamily: FontFamily.headingBold,
    fontSize: 22,
    textTransform: "uppercase",
    color: Colors.ink,
    marginBottom: 12,
  },
  searchInput: {
    ...Surfaces.input,
    fontFamily: FontFamily.body,
    fontSize: 16,
    color: Colors.ink,
    backgroundColor: Colors.surface,
    padding: 14,
  },
  filtersWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  filterChip: {
    // Filtres par muscle : pastilles ; la pastille active porte le dégradé.
    ...Surfaces.chip,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  filterChipActive: {
    backgroundColor: Colors.accent,
    borderColor: "transparent",
  },
  filterChipText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 13,
    color: Colors.ink,
    textTransform: "capitalize",
  },
  filterChipTextActive: {
    color: Colors.onAccent,
  },
  card: {
    ...Surfaces.card,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: Radii.button,
    padding: 12,
  },
  cardName: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 15,
    color: Colors.ink,
  },
  // Les noms anglais d'ExerciseDB sont en minuscules ; les noms français ont déjà leur majuscule.
  cardNameEnglish: {
    textTransform: "capitalize",
  },
  cardMeta: {
    fontFamily: FontFamily.body,
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
    textTransform: "capitalize",
  },
  empty: {
    fontFamily: FontFamily.body,
    textAlign: "center",
    color: Colors.muted,
    marginTop: 20,
  },
});
