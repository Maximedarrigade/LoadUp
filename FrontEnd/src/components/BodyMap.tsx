import { View, Text, StyleSheet } from "react-native";
import Svg, { Circle, Ellipse, Rect, G } from "react-native-svg";
import { Colors, FontFamily } from "@/theme";

/** Niveau de travail d'un groupe musculaire sur la période. */
export type MuscleLevel = "none" | "low" | "medium" | "high";
export type StatsPeriod = "week" | "month";

/**
 * Seuils validés : par semaine, rien = 0, peu = 1 à 5, moyen = 6 à 11, beaucoup = 12 et plus.
 * Pour un mois, les mêmes seuils × 4.
 */
export function muscleLevel(sets: number, period: StatsPeriod): MuscleLevel {
  const factor = period === "month" ? 4 : 1;
  if (sets <= 0) return "none";
  if (sets < 6 * factor) return "low";
  if (sets < 12 * factor) return "medium";
  return "high";
}

/** Couleur de remplissage par niveau (orange de plus en plus soutenu). */
export const LEVEL_COLORS: Record<MuscleLevel, string> = {
  none: Colors.surface2,
  low: Colors.muscleLow,
  medium: Colors.muscleMedium,
  high: Colors.accent,
};

export const LEVEL_LABELS: Record<MuscleLevel, string> = {
  none: "Rien",
  low: "Peu",
  medium: "Moyen",
  high: "Beaucoup",
};

type BodyMapProps = {
  /** Séries par groupe musculaire (clés du catalogue en anglais : "chest", "upper legs"…). */
  bodyPartSets: Record<string, number>;
  period: StatsPeriod;
  /** Hauteur de chaque silhouette (la largeur suit le rapport 1:2). */
  height?: number;
  /** Afficher "Face" / "Dos" sous les silhouettes. */
  showLabels?: boolean;
};

// Parties neutres (tête, mains, pieds, bassin) : jamais colorées.
const NEUTRAL = Colors.surface2;
const OUTLINE = Colors.border;

/**
 * Silhouettes simplifiées de face et de dos (formes géométriques dans un repère 200 × 400),
 * chaque zone colorée selon le nombre de séries du groupe musculaire correspondant.
 * Correspondance avec les 10 groupes du catalogue :
 * - face : cou, épaules, pectoraux, bras, avant-bras, abdominaux, cuisses, mollets ;
 * - dos : cou, épaules, dos, bras, avant-bras, bas du dos (abdominaux / "waist"), fessiers et
 *   cuisses (cuisses), mollets. Le cardio n'a pas de zone : il apparaît seulement dans la liste.
 * Dessin statique (aucune animation).
 */
export default function BodyMap({ bodyPartSets, period, height = 260, showLabels = true }: BodyMapProps) {
  const fill = (part: string) => LEVEL_COLORS[muscleLevel(bodyPartSets[part] ?? 0, period)];
  const width = height / 2;

  return (
    <View style={styles.row}>
      <View style={styles.figure}>
        <Svg width={width} height={height} viewBox="0 0 200 400">
          <Common fill={fill} />
          {/* Face : pectoraux et abdominaux. */}
          <Rect x={70} y={74} width={29} height={42} rx={12} fill={fill("chest")} stroke={OUTLINE} />
          <Rect x={101} y={74} width={29} height={42} rx={12} fill={fill("chest")} stroke={OUTLINE} />
          <Rect x={76} y={120} width={48} height={64} rx={12} fill={fill("waist")} stroke={OUTLINE} />
          <Rect x={72} y={186} width={56} height={22} rx={10} fill={NEUTRAL} stroke={OUTLINE} />
        </Svg>
        {showLabels ? <Text style={styles.label}>Face</Text> : null}
      </View>
      <View style={styles.figure}>
        <Svg width={width} height={height} viewBox="0 0 200 400">
          <Common fill={fill} />
          {/* Dos : grand bloc du dos, bas du dos, fessiers (rattachés aux cuisses). */}
          <Rect x={70} y={72} width={60} height={76} rx={16} fill={fill("back")} stroke={OUTLINE} />
          <Rect x={76} y={150} width={48} height={34} rx={10} fill={fill("waist")} stroke={OUTLINE} />
          <Rect x={72} y={186} width={56} height={28} rx={12} fill={fill("upper legs")} stroke={OUTLINE} />
        </Svg>
        {showLabels ? <Text style={styles.label}>Dos</Text> : null}
      </View>
    </View>
  );
}

/** Parties communes aux deux vues : tête, cou, épaules, bras, mains, jambes, pieds. */
function Common({ fill }: { fill: (part: string) => string }) {
  return (
    <G>
      <Ellipse cx={100} cy={32} rx={20} ry={24} fill={NEUTRAL} stroke={OUTLINE} />
      <Rect x={91} y={54} width={18} height={16} rx={5} fill={fill("neck")} stroke={OUTLINE} />
      {/* Épaules */}
      <Ellipse cx={60} cy={84} rx={16} ry={14} fill={fill("shoulders")} stroke={OUTLINE} />
      <Ellipse cx={140} cy={84} rx={16} ry={14} fill={fill("shoulders")} stroke={OUTLINE} />
      {/* Bras (haut) */}
      <Rect x={42} y={98} width={19} height={58} rx={9} fill={fill("upper arms")} stroke={OUTLINE} />
      <Rect x={139} y={98} width={19} height={58} rx={9} fill={fill("upper arms")} stroke={OUTLINE} />
      {/* Avant-bras */}
      <Rect x={38} y={160} width={17} height={56} rx={8} fill={fill("lower arms")} stroke={OUTLINE} />
      <Rect x={145} y={160} width={17} height={56} rx={8} fill={fill("lower arms")} stroke={OUTLINE} />
      {/* Mains */}
      <Circle cx={46} cy={226} r={8} fill={NEUTRAL} stroke={OUTLINE} />
      <Circle cx={154} cy={226} r={8} fill={NEUTRAL} stroke={OUTLINE} />
      {/* Cuisses */}
      <Rect x={72} y={212} width={27} height={82} rx={12} fill={fill("upper legs")} stroke={OUTLINE} />
      <Rect x={101} y={212} width={27} height={82} rx={12} fill={fill("upper legs")} stroke={OUTLINE} />
      {/* Mollets */}
      <Rect x={75} y={298} width={22} height={74} rx={10} fill={fill("lower legs")} stroke={OUTLINE} />
      <Rect x={103} y={298} width={22} height={74} rx={10} fill={fill("lower legs")} stroke={OUTLINE} />
      {/* Pieds */}
      <Ellipse cx={86} cy={382} rx={13} ry={7} fill={NEUTRAL} stroke={OUTLINE} />
      <Ellipse cx={114} cy={382} rx={13} ry={7} fill={NEUTRAL} stroke={OUTLINE} />
    </G>
  );
}

/** Légende des 4 niveaux (pastilles de couleur). */
export function BodyMapLegend() {
  return (
    <View style={styles.legend}>
      {(Object.keys(LEVEL_LABELS) as MuscleLevel[]).map((level) => (
        <View key={level} style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: LEVEL_COLORS[level] }]} />
          <Text style={styles.legendText}>{LEVEL_LABELS[level]}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 24,
  },
  figure: {
    alignItems: "center",
    gap: 6,
  },
  label: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.muted,
  },
  legend: {
    flexDirection: "row",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 14,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  legendText: {
    fontFamily: FontFamily.body,
    fontSize: 12,
    color: Colors.muted,
  },
});
