import { useCallback, useState } from "react";
import { View, Text, ScrollView, ActivityIndicator, StyleSheet } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getTrainedExercises, getTrainingStats, type TrainedExercise, type TrainingStats } from "@/api/stats";
import BodyMap from "@/components/BodyMap";
import PressableScale from "@/components/ui/PressableScale";
import Reveal from "@/components/ui/Reveal";
import AnimatedNumber from "@/components/ui/AnimatedNumber";
import { bodyPartLabels } from "@/utils/bodyParts";
import { addDays, addMonths, formatTotalDuration, monthLabel, shortDate, startOfMonth, startOfWeek } from "@/utils/dates";
import { formatVolume, formatWeight } from "@/utils/sessionStats";
import { summarizePeriod, totalSets } from "@/utils/trainingStats";
import { Colors, FontFamily, Radii, Surfaces } from "@/theme";

/**
 * Onglet "Stats" : point d'entrée des écrans de statistiques.
 * - Bilan du mois en cours (4 chiffres) → écran complet avec calendrier ;
 * - Carte des muscles de la semaine (miniature) → écran complet Semaine / Mois ;
 * - Liste des exercices déjà travaillés → progression de l'exercice (historique regroupé).
 * Données rechargées à chaque retour sur l'onglet.
 */
export default function StatsScreen() {
  const [month, setMonth] = useState<TrainingStats | null>(null);
  const [week, setWeek] = useState<TrainingStats | null>(null);
  const [exercises, setExercises] = useState<TrainedExercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      async function load() {
        const monthStart = startOfMonth();
        const weekStart = startOfWeek();
        try {
          const [monthStats, weekStats, trained] = await Promise.all([
            getTrainingStats(monthStart, addMonths(monthStart, 1)),
            getTrainingStats(weekStart, addDays(weekStart, 7)),
            getTrainedExercises(),
          ]);
          if (cancelled) return;
          setMonth(monthStats);
          setWeek(weekStats);
          setExercises(trained);
          setError("");
        } catch (err) {
          console.error(err);
          if (!cancelled) setError("Statistiques indisponibles. Vérifie ta connexion.");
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

  const summary = month ? summarizePeriod(month) : null;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Reveal index={0}>
        <Text style={styles.title}>Stats</Text>
      </Reveal>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {/* Bilan du mois en cours. */}
      {summary ? (
        <Reveal index={1}>
          <PressableScale style={styles.card} scaleTo={0.98} onPress={() => router.push("/month-summary")}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Bilan de {monthLabel(new Date())}</Text>
              <Ionicons name="chevron-forward" size={18} color={Colors.muted} />
            </View>
            <View style={styles.statsGrid}>
              <Stat label={summary.sessionCount > 1 ? "Séances" : "Séance"} value={summary.sessionCount} />
              <Stat label="Soulevés" value={summary.totalVolume} format={formatVolume} unit="kg" />
              <Stat label="Temps" value={summary.totalDurationMs} format={formatTotalDuration} />
              <Stat label={summary.records.length > 1 ? "Records" : "Record"} value={summary.records.length} />
            </View>
          </PressableScale>
        </Reveal>
      ) : null}

      {/* Carte des muscles de la semaine (miniature). */}
      {week ? (
        <Reveal index={2}>
          <PressableScale style={styles.card} scaleTo={0.98} onPress={() => router.push("/muscle-map")}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Muscles cette semaine</Text>
              <Ionicons name="chevron-forward" size={18} color={Colors.muted} />
            </View>
            <View style={styles.mapRow}>
              <BodyMap bodyPartSets={week.bodyPartSets} period="week" height={150} showLabels={false} />
              <View style={styles.mapInfo}>
                <Text style={styles.mapValue}>{totalSets(week)}</Text>
                <Text style={styles.mapLabel}>séries cette semaine</Text>
              </View>
            </View>
          </PressableScale>
        </Reveal>
      ) : null}

      {/* Progression par exercice. */}
      <Reveal index={3} style={styles.sectionLabelRow}>
        <Text style={styles.sectionLabel}>Progression par exercice</Text>
        <View style={styles.sectionLine} />
      </Reveal>

      {exercises.length === 0 && !error ? (
        <Text style={styles.empty}>Termine une première séance pour voir ta progression ici.</Text>
      ) : null}

      {exercises.map((exercise, index) => (
        <Reveal key={exercise.key} index={4 + index}>
          <PressableScale
            style={styles.exerciseRow}
            scaleTo={0.98}
            onPress={() =>
              router.push({
                pathname: "/progress",
                params: { exerciseId: exercise.programExerciseId, exerciseName: exercise.name },
              })
            }
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.exerciseName} numberOfLines={1}>
                {exercise.name}
              </Text>
              <Text style={styles.exerciseMeta} numberOfLines={1}>
                {[
                  bodyPartLabels(exercise.bodyParts).join(", "),
                  `${exercise.sessionCount} séance${exercise.sessionCount > 1 ? "s" : ""}`,
                  `dernière le ${shortDate(new Date(exercise.lastDate))}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
            <Text style={styles.exerciseBest}>{formatWeight(exercise.bestWeight)} kg</Text>
            <Ionicons name="chevron-forward" size={18} color={Colors.muted} />
          </PressableScale>
        </Reveal>
      ))}
    </ScrollView>
  );
}

/** Un chiffre clé qui défile jusqu'à sa valeur. */
function Stat({
  label,
  value,
  format,
  unit,
}: {
  label: string;
  value: number;
  format?: (value: number) => string;
  unit?: string;
}) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
        <AnimatedNumber value={value} format={format} />
        {unit ? <Text style={styles.statUnit}> {unit}</Text> : null}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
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
    fontSize: 28,
    textTransform: "uppercase",
    color: Colors.ink,
  },
  error: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 13,
    color: Colors.danger,
  },
  card: {
    ...Surfaces.card,
    padding: 16,
    gap: 14,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: {
    fontFamily: FontFamily.headingSemiBold,
    fontSize: 17,
    textTransform: "uppercase",
    color: Colors.ink,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 14,
  },
  stat: {
    width: "50%",
    gap: 2,
  },
  statValue: {
    fontFamily: FontFamily.monoBold,
    fontSize: 24,
    color: Colors.ink,
    fontVariant: ["tabular-nums"],
  },
  statUnit: {
    fontFamily: FontFamily.mono,
    fontSize: 13,
    color: Colors.muted,
  },
  statLabel: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.muted,
  },
  mapRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  mapInfo: {
    flex: 1,
    alignItems: "center",
  },
  mapValue: {
    fontFamily: FontFamily.monoBold,
    fontSize: 32,
    color: Colors.ink,
  },
  mapLabel: {
    fontFamily: FontFamily.body,
    fontSize: 12,
    color: Colors.muted,
    textAlign: "center",
  },
  sectionLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 6,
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
  empty: {
    fontFamily: FontFamily.body,
    fontSize: 14,
    color: Colors.muted,
    textAlign: "center",
    marginTop: 8,
  },
  exerciseRow: {
    ...Surfaces.card,
    borderRadius: Radii.button,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
  },
  exerciseName: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 15,
    color: Colors.ink,
  },
  exerciseMeta: {
    fontFamily: FontFamily.body,
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
  },
  exerciseBest: {
    fontFamily: FontFamily.monoBold,
    fontSize: 15,
    color: Colors.flame,
  },
});
