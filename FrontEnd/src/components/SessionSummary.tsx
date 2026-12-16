import { ScrollView, View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import IronButton from "@/components/IronButton";
import Reveal from "@/components/ui/Reveal";
import AnimatedNumber from "@/components/ui/AnimatedNumber";
import Confetti from "@/components/ui/Confetti";
import { formatVolume, formatWeight, formatDuration, type SessionSummaryData } from "@/utils/sessionStats";
import { Colors, FontFamily, Radii, Surfaces } from "@/theme";

type SessionSummaryProps = {
  summary: SessionSummaryData;
  dayName: string;
  /** Petite phrase de félicitations (messages humoristiques existants). */
  headline: string;
  onDone: () => void;
};

// Date courte en français : "12 déc."
function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

/**
 * Bilan de fin de séance, affiché après "Terminer la séance" :
 * durée, kg soulevés et nombre de séries (chiffres qui défilent), nouveaux meilleurs poids,
 * comparaison avec la dernière fois sur ce jour de programme, groupes musculaires travaillés.
 * Confettis uniquement s'il y a au moins un nouveau meilleur poids.
 * Toutes les animations respectent "Réduire les animations" (Reveal, AnimatedNumber, Confetti).
 */
export default function SessionSummary({ summary, dayName, headline, onDone }: SessionSummaryProps) {
  const { durationMs, totalVolume, setCount, records, lastTime, muscleGroups } = summary;
  const diff = lastTime ? totalVolume - lastTime.volume : null;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Reveal index={0} style={styles.header}>
          <Text style={styles.kicker}>Séance terminée</Text>
          <Text style={styles.title}>{dayName}</Text>
          <Text style={styles.headline}>{headline}</Text>
        </Reveal>

        {/* Chiffres clés de la séance. */}
        <Reveal index={1} style={styles.statsRow}>
          <View style={styles.statTile}>
            {durationMs !== null ? (
              <AnimatedNumber
                value={durationMs}
                format={(ms) => formatDuration(ms)}
                style={styles.statValue}
              />
            ) : (
              <Text style={styles.statValue}>–</Text>
            )}
            <Text style={styles.statLabel}>Durée</Text>
          </View>
          <View style={styles.statTile}>
            <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
              <AnimatedNumber value={totalVolume} format={formatVolume} />
              <Text style={styles.statUnit}> kg</Text>
            </Text>
            <Text style={styles.statLabel}>Soulevés</Text>
          </View>
          <View style={styles.statTile}>
            <AnimatedNumber value={setCount} style={styles.statValue} />
            <Text style={styles.statLabel}>{setCount > 1 ? "Séries" : "Série"}</Text>
          </View>
        </Reveal>

        {/* Comparaison avec la dernière fois sur ce jour de programme. */}
        <Reveal index={2} style={styles.card}>
          <Text style={styles.cardLabel}>Par rapport à la dernière fois</Text>
          {lastTime && diff !== null ? (
            <Text style={styles.compare}>
              <Text style={[styles.compareValue, diff >= 0 ? styles.positive : styles.negative]}>
                {diff >= 0 ? "+" : "−"}
                {formatVolume(Math.abs(diff))} kg
              </Text>
              <Text style={styles.compareMeta}>
                {"  "}({formatVolume(lastTime.volume)} kg le {shortDate(lastTime.date)})
              </Text>
            </Text>
          ) : (
            <Text style={styles.compareMeta}>Première fois sur cette séance.</Text>
          )}
        </Reveal>

        {/* Nouveaux meilleurs poids. */}
        {records.length > 0 ? (
          <Reveal index={3} style={[styles.card, styles.recordCard]}>
            <View style={styles.recordHeader}>
              <Ionicons name="trophy" size={18} color={Colors.flame} />
              <Text style={styles.recordTitle}>
                {records.length > 1 ? "Nouveaux meilleurs poids" : "Nouveau meilleur poids"}
              </Text>
            </View>
            {records.map((record) => (
              <View key={record.exerciseName} style={styles.recordRow}>
                <Text style={styles.recordName} numberOfLines={1}>
                  {record.exerciseName}
                </Text>
                <Text style={styles.recordValue}>
                  {formatWeight(record.weight)} kg × {record.reps}
                  <Text style={styles.recordBefore}>, avant {formatWeight(record.previousWeight)} kg</Text>
                </Text>
              </View>
            ))}
          </Reveal>
        ) : null}

        {/* Groupes musculaires travaillés, en pastilles. */}
        {muscleGroups.length > 0 ? (
          <Reveal index={4} style={styles.card}>
            <Text style={styles.cardLabel}>Muscles travaillés</Text>
            <View style={styles.chips}>
              {muscleGroups.map((group) => (
                <Text key={group} style={styles.chip}>
                  {group}
                </Text>
              ))}
            </View>
          </Reveal>
        ) : null}

        <Reveal index={5}>
          <IronButton label="Retour au programme" onPress={onDone} />
        </Reveal>
      </ScrollView>

      {/* Confettis par-dessus l'écran, seulement pour un nouveau record. */}
      {records.length > 0 ? <Confetti /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 24,
    paddingBottom: 40,
    gap: 14,
  },
  header: {
    alignItems: "center",
    gap: 4,
    marginBottom: 6,
  },
  kicker: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: Colors.flame,
  },
  title: {
    fontFamily: FontFamily.headingBold,
    fontSize: 30,
    textTransform: "uppercase",
    color: Colors.ink,
    textAlign: "center",
  },
  headline: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 14,
    color: Colors.muted,
    textAlign: "center",
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
  },
  statTile: {
    ...Surfaces.card,
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: "center",
    gap: 4,
  },
  statValue: {
    fontFamily: FontFamily.monoBold,
    fontSize: 20,
    color: Colors.ink,
    fontVariant: ["tabular-nums"],
  },
  statUnit: {
    fontFamily: FontFamily.mono,
    fontSize: 12,
    color: Colors.muted,
  },
  statLabel: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.muted,
  },
  card: {
    ...Surfaces.card,
    padding: 16,
    gap: 8,
  },
  cardLabel: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.muted,
  },
  compare: {
    fontFamily: FontFamily.mono,
  },
  compareValue: {
    fontFamily: FontFamily.monoBold,
    fontSize: 20,
  },
  positive: {
    color: Colors.flame,
  },
  negative: {
    color: Colors.muted,
  },
  // Police à chasse fixe : elle contient l'espace fine des milliers ("1 755"), absente d'Inter.
  compareMeta: {
    fontFamily: FontFamily.mono,
    fontSize: 13,
    color: Colors.muted,
  },
  // Carte des records : bordure ambre.
  recordCard: {
    borderColor: Colors.flameBorder,
    backgroundColor: Colors.surface,
  },
  recordHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  recordTitle: {
    fontFamily: FontFamily.headingSemiBold,
    fontSize: 16,
    textTransform: "uppercase",
    color: Colors.flame,
  },
  recordRow: {
    gap: 2,
  },
  recordName: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 15,
    color: Colors.ink,
  },
  recordValue: {
    fontFamily: FontFamily.monoBold,
    fontSize: 15,
    color: Colors.ink,
  },
  recordBefore: {
    fontFamily: FontFamily.mono,
    fontSize: 13,
    color: Colors.muted,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    ...Surfaces.chip,
    overflow: "hidden",
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 13,
    color: Colors.ink,
    borderRadius: Radii.pill,
  },
});
