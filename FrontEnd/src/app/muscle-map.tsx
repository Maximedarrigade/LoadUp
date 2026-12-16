import { useCallback, useState } from "react";
import { View, Text, ScrollView, ActivityIndicator, StyleSheet } from "react-native";
import { useFocusEffect } from "expo-router";
import { getTrainingStats, type TrainingStats } from "@/api/stats";
import BodyMap, { BodyMapLegend, LEVEL_COLORS, muscleLevel, type StatsPeriod } from "@/components/BodyMap";
import PressableScale from "@/components/ui/PressableScale";
import GradientFill from "@/components/ui/GradientFill";
import Reveal from "@/components/ui/Reveal";
import { bodyPartLabel } from "@/utils/bodyParts";
import { addDays, addMonths, startOfMonth, startOfWeek } from "@/utils/dates";
import { Colors, FontFamily, Radii, Surfaces } from "@/theme";

// Les 10 groupes du catalogue, pour lister aussi ceux qui n'ont pas été travaillés.
const ALL_BODY_PARTS = [
  "chest",
  "back",
  "shoulders",
  "upper arms",
  "lower arms",
  "waist",
  "upper legs",
  "lower legs",
  "neck",
  "cardio",
];

const PERIODS: { value: StatsPeriod; label: string }[] = [
  { value: "week", label: "Semaine" },
  { value: "month", label: "Mois" },
];

/**
 * Carte des muscles : silhouettes de face et de dos colorées selon le nombre de séries par
 * groupe musculaire (rien / peu / moyen / beaucoup), sur la semaine ou le mois en cours,
 * puis la liste des groupes avec leur nombre de séries (noms en français).
 */
export default function MuscleMapScreen() {
  const [period, setPeriod] = useState<StatsPeriod>("week");
  const [stats, setStats] = useState<Record<StatsPeriod, TrainingStats | null>>({ week: null, month: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Les deux périodes sont chargées ensemble : changer d'onglet est instantané.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      async function load() {
        const weekStart = startOfWeek();
        const monthStart = startOfMonth();
        try {
          const [week, month] = await Promise.all([
            getTrainingStats(weekStart, addDays(weekStart, 7)),
            getTrainingStats(monthStart, addMonths(monthStart, 1)),
          ]);
          if (!cancelled) {
            setStats({ week, month });
            setError("");
          }
        } catch (err) {
          console.error(err);
          if (!cancelled) setError("Carte indisponible. Vérifie ta connexion.");
        } finally {
          if (!cancelled) setLoading(false);
        }
      }
      load();
      return () => {
        cancelled = true;
      };
    }, [])
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  const current = stats[period];
  const sets = current?.bodyPartSets ?? {};
  // Groupes triés du plus travaillé au moins travaillé ; les exercices hors catalogue à la fin.
  const rows = ALL_BODY_PARTS.map((part) => ({ part, count: sets[part] ?? 0 })).sort((a, b) => b.count - a.count);
  const unknown = sets.unknown ?? 0;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Reveal index={0}>
        <Text style={styles.title}>Carte des muscles</Text>
      </Reveal>

      {/* Choix de la période : pastilles, la pastille active porte le dégradé. */}
      <Reveal index={1} style={styles.segment}>
        {PERIODS.map((option) => {
          const active = option.value === period;
          return (
            <PressableScale
              key={option.value}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setPeriod(option.value)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              {active ? <GradientFill radius={Radii.pill} /> : null}
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{option.label}</Text>
            </PressableScale>
          );
        })}
      </Reveal>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Reveal index={2} style={styles.card}>
        <BodyMap bodyPartSets={sets} period={period} height={280} />
        <BodyMapLegend />
      </Reveal>

      <Reveal index={3} style={styles.card}>
        <Text style={styles.cardLabel}>Séries par groupe musculaire</Text>
        {rows.map(({ part, count }) => (
          <View key={part} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: LEVEL_COLORS[muscleLevel(count, period)] }]} />
            <Text style={[styles.rowName, count === 0 && styles.rowMuted]}>{bodyPartLabel(part)}</Text>
            <Text style={[styles.rowCount, count === 0 && styles.rowMuted]}>{count}</Text>
          </View>
        ))}
        {unknown > 0 ? (
          <View style={styles.row}>
            <View style={[styles.dot, { backgroundColor: Colors.surface2 }]} />
            <Text style={styles.rowName}>Exercices hors catalogue</Text>
            <Text style={styles.rowCount}>{unknown}</Text>
          </View>
        ) : null}
        <Text style={styles.hint}>
          {period === "week"
            ? "Repères par semaine : peu = 1 à 5 séries, moyen = 6 à 11, beaucoup = 12 et plus."
            : "Repères par mois : peu = 1 à 23 séries, moyen = 24 à 47, beaucoup = 48 et plus."}
        </Text>
      </Reveal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: 20,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 14,
  },
  title: {
    fontFamily: FontFamily.headingBold,
    fontSize: 26,
    textTransform: "uppercase",
    color: Colors.ink,
  },
  segment: {
    flexDirection: "row",
    gap: 8,
  },
  chip: {
    ...Surfaces.chip,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  chipActive: {
    backgroundColor: Colors.accent, // couleur de secours sous le dégradé
    borderColor: "transparent",
  },
  chipText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 14,
    color: Colors.ink,
  },
  chipTextActive: {
    color: Colors.onAccent,
  },
  error: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 13,
    color: Colors.danger,
  },
  card: {
    ...Surfaces.card,
    padding: 16,
    gap: 12,
  },
  cardLabel: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.muted,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  rowName: {
    flex: 1,
    fontFamily: FontFamily.bodyMedium,
    fontSize: 15,
    color: Colors.ink,
  },
  rowCount: {
    fontFamily: FontFamily.monoBold,
    fontSize: 15,
    color: Colors.ink,
    fontVariant: ["tabular-nums"],
  },
  rowMuted: {
    color: Colors.muted,
  },
  hint: {
    fontFamily: FontFamily.body,
    fontSize: 12,
    color: Colors.muted,
    fontStyle: "italic",
  },
});
