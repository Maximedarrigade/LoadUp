import { useEffect, useState } from "react";
import { View, Text, ScrollView, ActivityIndicator, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getExerciseHistory, type ExerciseHistoryEntry } from "@/api/workouts";
import LineChart from "@/components/LineChart";
import PressableScale from "@/components/ui/PressableScale";
import GradientFill from "@/components/ui/GradientFill";
import Reveal from "@/components/ui/Reveal";
import { bestSet, weeklyPoints, type ProgressMetric } from "@/utils/exerciseProgress";
import { formatVolume, formatWeight } from "@/utils/sessionStats";
import { shortDate } from "@/utils/dates";
import { Colors, FontFamily, Radii, Surfaces } from "@/theme";

// Anciennes entrées (WorkoutLog) : un résumé "poids — séries × reps".
// Nouvelles séances : le détail série par série.
function describeEntry(entry: ExerciseHistoryEntry) {
  if (entry.source === "log") {
    return `${formatWeight(entry.weightUsed)} kg — ${entry.setsDone} séries × ${entry.repsDone} reps`;
  }
  return entry.sets.map((set) => `${formatWeight(set.weightUsed)}×${set.repsDone}`).join(" · ");
}

// Les 3 onglets de la courbe et la mise en forme de leurs valeurs.
const METRICS: { value: ProgressMetric; label: string; format: (v: number) => string }[] = [
  { value: "maxWeight", label: "Poids max", format: (v) => `${formatWeight(v)} kg` },
  { value: "volume", label: "Volume", format: (v) => `${formatVolume(v)} kg` },
  { value: "reps", label: "Reps", format: (v) => `${Math.round(v)} reps` },
];

/**
 * Progression d'un exercice.
 * L'historique est regroupé à travers tous les programmes du compte quand l'exercice vient
 * du catalogue (?scope=all côté API) ; un exercice saisi à la main garde son seul historique.
 * - courbe des 12 dernières semaines : Poids max / Volume / Reps, point touchable ;
 * - meilleure série, évolution depuis le début, liste des dernières séances.
 */
export default function ProgressScreen() {
  const { exerciseId, exerciseName } = useLocalSearchParams<{
    exerciseId: string;
    exerciseName: string;
  }>();

  const [logs, setLogs] = useState<ExerciseHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [metric, setMetric] = useState<ProgressMetric>("maxWeight");

  useEffect(() => {
    async function load() {
      try {
        const data = await getExerciseHistory(exerciseId, { scope: "all" });
        setLogs(data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [exerciseId]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  // Évolution depuis le début (message existant, conservé).
  const first = logs[logs.length - 1];
  const latest = logs[0];
  const progressionKg = first && latest ? latest.weightUsed - first.weightUsed : 0;

  const metricConfig = METRICS.find((m) => m.value === metric) ?? METRICS[0];
  const points = weeklyPoints(logs, metric);
  const best = bestSet(logs);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Reveal index={0}>
        <Text style={styles.title}>{exerciseName}</Text>
      </Reveal>

      {logs.length === 0 ? (
        <Text style={styles.empty}>Aucune séance enregistrée pour cet exercice.</Text>
      ) : (
        <>
          {/* Courbe et ses 3 onglets. */}
          <Reveal index={1} style={styles.card}>
            <View style={styles.tabs}>
              {METRICS.map((option) => {
                const active = option.value === metric;
                return (
                  <PressableScale
                    key={option.value}
                    style={[styles.tab, active && styles.tabActive]}
                    onPress={() => setMetric(option.value)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                  >
                    {active ? <GradientFill radius={Radii.pill} /> : null}
                    <Text style={[styles.tabText, active && styles.tabTextActive]}>{option.label}</Text>
                  </PressableScale>
                );
              })}
            </View>
            <LineChart
              // Nouveau graphique (sélection remise à zéro) à chaque changement d'onglet.
              key={metric}
              points={points.map((p) => ({ label: shortDate(p.weekStart), value: p.value }))}
              formatValue={metricConfig.format}
              describePoint={(i) => `Semaine du ${shortDate(points[i].weekStart)}`}
            />
            <Text style={styles.hint}>12 dernières semaines · touche un point pour voir sa valeur</Text>
          </Reveal>

          {/* Meilleure série et évolution depuis le début. */}
          <Reveal index={2} style={styles.row}>
            {best ? (
              <View style={[styles.card, styles.half]}>
                <View style={styles.bestHeader}>
                  <Ionicons name="trophy" size={16} color={Colors.flame} />
                  <Text style={styles.cardLabel}>Meilleure série</Text>
                </View>
                <Text style={styles.bestValue}>
                  {formatWeight(best.weight)} kg × {best.reps}
                </Text>
                <Text style={styles.meta}>le {shortDate(new Date(best.date))}</Text>
              </View>
            ) : null}
            <View style={[styles.card, styles.half]}>
              <Text style={styles.cardLabel}>Depuis le début</Text>
              <Text
                style={[
                  styles.bestValue,
                  progressionKg > 0 && styles.positive,
                  progressionKg < 0 && styles.negative,
                ]}
              >
                {progressionKg > 0
                  ? `+${formatWeight(progressionKg)} kg`
                  : progressionKg < 0
                  ? `${formatWeight(progressionKg)} kg`
                  : "Stable"}
              </Text>
              <Text style={styles.meta}>
                {logs.length} séance{logs.length > 1 ? "s" : ""}
              </Text>
            </View>
          </Reveal>

          {/* Dernières séances (du plus récent au plus ancien). */}
          <Reveal index={3} style={styles.sectionLabelRow}>
            <Text style={styles.sectionLabel}>Dernières séances</Text>
            <View style={styles.sectionLine} />
          </Reveal>
          {logs.map((item, index) => {
            const date = new Date(item.date).toLocaleDateString("fr-FR", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            });
            return (
              // Iron Log 2.0 : les séances apparaissent en cascade.
              <Reveal key={item.id} index={4 + index} style={styles.logCard}>
                <Text style={styles.logDate}>{date}</Text>
                <Text style={styles.logDetails}>{describeEntry(item)}</Text>
              </Reveal>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 12,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontFamily: FontFamily.headingBold,
    fontSize: 24,
    textTransform: "uppercase",
    color: Colors.ink,
  },
  empty: {
    fontFamily: FontFamily.body,
    textAlign: "center",
    color: Colors.muted,
    marginTop: 20,
  },
  card: {
    ...Surfaces.card,
    padding: 16,
    gap: 10,
  },
  tabs: {
    flexDirection: "row",
    gap: 8,
  },
  tab: {
    ...Surfaces.chip,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  tabActive: {
    backgroundColor: Colors.accent, // couleur de secours sous le dégradé
    borderColor: "transparent",
  },
  tabText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 13,
    color: Colors.ink,
  },
  tabTextActive: {
    color: Colors.onAccent,
  },
  hint: {
    fontFamily: FontFamily.body,
    fontSize: 11,
    color: Colors.muted,
    fontStyle: "italic",
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  half: {
    flex: 1,
    gap: 4,
  },
  bestHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  cardLabel: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.muted,
  },
  bestValue: {
    fontFamily: FontFamily.monoBold,
    fontSize: 18,
    color: Colors.ink,
  },
  positive: {
    color: Colors.flame,
  },
  negative: {
    color: Colors.accent,
  },
  meta: {
    fontFamily: FontFamily.body,
    fontSize: 12,
    color: Colors.muted,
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
  // Ligne d'une séance : date à gauche, détail des séries à droite (comme avant).
  logCard: {
    ...Surfaces.card,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    borderRadius: Radii.button,
    padding: 14,
  },
  logDate: {
    fontFamily: FontFamily.mono,
    fontSize: 14,
    color: Colors.muted,
  },
  logDetails: {
    flexShrink: 1,
    textAlign: "right",
    fontFamily: FontFamily.monoBold,
    fontSize: 14,
    color: Colors.ink,
    fontVariant: ["tabular-nums"],
  },
});
