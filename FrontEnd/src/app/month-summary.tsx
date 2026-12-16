import { useEffect, useState } from "react";
import { View, Text, ScrollView, ActivityIndicator, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getTrainingStats, type TrainingStats } from "@/api/stats";
import PressableScale from "@/components/ui/PressableScale";
import GradientFill from "@/components/ui/GradientFill";
import Reveal from "@/components/ui/Reveal";
import AnimatedNumber from "@/components/ui/AnimatedNumber";
import { addDays, addMonths, dayKey, formatTotalDuration, monthLabel, startOfMonth, startOfWeek } from "@/utils/dates";
import { formatVolume, formatWeight } from "@/utils/sessionStats";
import { summarizePeriod } from "@/utils/trainingStats";
import { Colors, FontFamily, Radii, Surfaces } from "@/theme";

const WEEK_DAYS = ["L", "M", "M", "J", "V", "S", "D"];

/**
 * Bilan d'un mois : séances, kg soulevés, temps total, records, calendrier avec les jours
 * d'entraînement colorés, et plus grosse progression du mois.
 * Flèches pour revenir aux mois précédents (le mois en cours est le dernier accessible).
 */
export default function MonthSummaryScreen() {
  const [month, setMonth] = useState(() => startOfMonth());
  const [stats, setStats] = useState<TrainingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const isCurrentMonth = dayKey(month) === dayKey(startOfMonth());

  // Rechargé à chaque changement de mois.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getTrainingStats(month, addMonths(month, 1))
      .then((data) => {
        if (!cancelled) {
          setStats(data);
          setError("");
        }
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setError("Bilan indisponible. Vérifie ta connexion.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [month]);

  const summary = stats ? summarizePeriod(stats) : null;
  // Jours d'entraînement, dans le fuseau du téléphone.
  const trainedDays = new Set(stats?.sessions.map((session) => dayKey(new Date(session.startedAt))) ?? []);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {/* Mois affiché + flèches de navigation. */}
      <Reveal index={0} style={styles.header}>
        <PressableScale
          style={styles.arrow}
          onPress={() => setMonth((m) => addMonths(m, -1))}
          accessibilityLabel="Mois précédent"
        >
          <Ionicons name="chevron-back" size={20} color={Colors.ink} />
        </PressableScale>
        <Text style={styles.title}>{monthLabel(month)}</Text>
        <PressableScale
          style={[styles.arrow, isCurrentMonth && styles.arrowDisabled]}
          onPress={() => setMonth((m) => addMonths(m, 1))}
          disabled={isCurrentMonth}
          accessibilityLabel="Mois suivant"
        >
          <Ionicons name="chevron-forward" size={20} color={Colors.ink} />
        </PressableScale>
      </Reveal>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {loading || !summary ? (
        <ActivityIndicator size="large" color={Colors.accent} style={{ marginTop: 40 }} />
      ) : (
        <>
          {/* Chiffres clés (défilent jusqu'à leur valeur). */}
          <Reveal index={1} style={styles.grid}>
            <Tile label={summary.sessionCount > 1 ? "Séances" : "Séance"} value={summary.sessionCount} />
            <Tile label="Soulevés" value={summary.totalVolume} format={formatVolume} unit="kg" />
            <Tile label="Temps total" value={summary.totalDurationMs} format={formatTotalDuration} />
            <Tile label={summary.records.length > 1 ? "Records" : "Record"} value={summary.records.length} />
          </Reveal>

          {/* Calendrier du mois : jours d'entraînement en dégradé. */}
          <Reveal index={2} style={styles.card}>
            <Text style={styles.cardLabel}>Jours d'entraînement</Text>
            <Calendar month={month} trainedDays={trainedDays} />
          </Reveal>

          {/* Plus grosse progression du mois. */}
          <Reveal index={3} style={styles.card}>
            <Text style={styles.cardLabel}>Plus grosse progression</Text>
            {summary.biggestProgression ? (
              <>
                <Text style={styles.progressName}>{summary.biggestProgression.name}</Text>
                <Text style={styles.progressValue}>
                  +{formatWeight(summary.biggestProgression.gain)} kg
                  <Text style={styles.progressMeta}>
                    {"  "}
                    {formatWeight(summary.biggestProgression.bestWeight)} kg × {summary.biggestProgression.bestReps},
                    avant {formatWeight(summary.biggestProgression.previousBest ?? 0)} kg
                  </Text>
                </Text>
              </>
            ) : (
              <Text style={styles.progressMeta}>Aucun nouveau meilleur poids ce mois-ci.</Text>
            )}
          </Reveal>
        </>
      )}
    </ScrollView>
  );
}

/** Tuile de chiffre clé. */
function Tile({ label, value, format, unit }: { label: string; value: number; format?: (v: number) => string; unit?: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>
        <AnimatedNumber value={value} format={format} />
        {unit ? <Text style={styles.tileUnit}> {unit}</Text> : null}
      </Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

/** Grille du mois (semaines du lundi au dimanche), jours entraînés colorés, aujourd'hui entouré. */
function Calendar({ month, trainedDays }: { month: Date; trainedDays: Set<string> }) {
  const firstCell = startOfWeek(month);
  const nextMonth = addMonths(month, 1);
  const cells: Date[] = [];
  for (let day = firstCell; day < nextMonth || cells.length % 7 !== 0; day = addDays(day, 1)) cells.push(day);
  const today = dayKey(new Date());

  return (
    <View>
      <View style={styles.weekRow}>
        {WEEK_DAYS.map((label, i) => (
          <Text key={i} style={styles.weekDay}>
            {label}
          </Text>
        ))}
      </View>
      <View style={styles.daysGrid}>
        {cells.map((day) => {
          const key = dayKey(day);
          const inMonth = day.getMonth() === month.getMonth();
          const trained = inMonth && trainedDays.has(key);
          return (
            <View key={key} style={styles.dayCell}>
              <View
                style={[styles.day, key === today && styles.dayToday]}
                accessibilityLabel={trained ? `${day.getDate()} : entraînement` : undefined}
              >
                {trained ? <GradientFill radius={Radii.pill} /> : null}
                <Text style={[styles.dayText, !inMonth && styles.dayOut, trained && styles.dayTextTrained]}>
                  {day.getDate()}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontFamily: FontFamily.headingBold,
    fontSize: 24,
    textTransform: "uppercase",
    color: Colors.ink,
  },
  arrow: {
    width: 40,
    height: 40,
    borderRadius: Radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  arrowDisabled: {
    opacity: 0.3,
  },
  error: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 13,
    color: Colors.danger,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  tile: {
    ...Surfaces.card,
    width: "48%",
    flexGrow: 1,
    padding: 14,
    gap: 2,
  },
  tileValue: {
    fontFamily: FontFamily.monoBold,
    fontSize: 24,
    color: Colors.ink,
    fontVariant: ["tabular-nums"],
  },
  tileUnit: {
    fontFamily: FontFamily.mono,
    fontSize: 13,
    color: Colors.muted,
  },
  tileLabel: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.muted,
  },
  card: {
    ...Surfaces.card,
    padding: 16,
    gap: 10,
  },
  cardLabel: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.muted,
  },
  weekRow: {
    flexDirection: "row",
    marginBottom: 4,
  },
  weekDay: {
    width: `${100 / 7}%`,
    textAlign: "center",
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    color: Colors.muted,
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    width: `${100 / 7}%`,
    alignItems: "center",
    paddingVertical: 3,
  },
  day: {
    width: 36,
    height: 36,
    borderRadius: Radii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  dayToday: {
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  dayText: {
    fontFamily: FontFamily.mono,
    fontSize: 14,
    color: Colors.ink,
  },
  dayOut: {
    color: Colors.line,
  },
  dayTextTrained: {
    fontFamily: FontFamily.monoBold,
    color: Colors.onAccent,
  },
  progressName: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 16,
    color: Colors.ink,
  },
  progressValue: {
    fontFamily: FontFamily.monoBold,
    fontSize: 20,
    color: Colors.flame,
  },
  progressMeta: {
    fontFamily: FontFamily.mono,
    fontSize: 13,
    color: Colors.muted,
  },
});
