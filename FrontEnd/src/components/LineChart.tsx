import { useState } from "react";
import { View, Text, Pressable, StyleSheet, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from "react-native-svg";
import { Colors, FontFamily, Radii } from "@/theme";

export type ChartPoint = { label: string; value: number | null };

type LineChartProps = {
  points: ChartPoint[];
  /** Mise en forme d'une valeur (axe et bulle), ex. "82,5 kg". */
  formatValue: (value: number) => string;
  /** Texte de la bulle pour un point touché, ex. "Semaine du 12 déc.". */
  describePoint: (index: number) => string;
  height?: number;
};

const PADDING_X = 14;
const PADDING_TOP = 16;
const PADDING_BOTTOM = 24;

/**
 * Courbe simple en SVG (sans bibliothèque de graphiques) :
 * - une ligne reliant les semaines qui ont une valeur (les semaines vides sont sautées),
 * - une aire en dégradé sous la ligne, un point par semaine renseignée,
 * - toucher une colonne sélectionne la semaine et affiche sa valeur au-dessus du graphique.
 * Dessin statique : aucune animation, donc rien à faire pour "Réduire les animations".
 */
export default function LineChart({ points, formatValue, describePoint, height = 180 }: LineChartProps) {
  const [width, setWidth] = useState(0);
  // Par défaut, la dernière semaine renseignée est sélectionnée.
  const lastIndex = points.reduce((last, point, i) => (point.value !== null ? i : last), -1);
  const [selected, setSelected] = useState<number | null>(null);
  const active = selected ?? (lastIndex >= 0 ? lastIndex : null);

  const values = points.map((p) => p.value).filter((v): v is number => v !== null);
  const max = values.length ? Math.max(...values) : 0;
  const min = values.length ? Math.min(...values) : 0;
  // Marge verticale pour que la courbe ne colle pas aux bords ; plage minimale si tout est égal.
  const span = max - min || Math.max(1, max * 0.2);
  const top = max + span * 0.15;
  const bottom = Math.max(0, min - span * 0.15);

  const innerWidth = Math.max(0, width - PADDING_X * 2);
  const innerHeight = height - PADDING_TOP - PADDING_BOTTOM;
  const step = points.length > 1 ? innerWidth / (points.length - 1) : 0;
  const x = (i: number) => PADDING_X + i * step;
  const y = (v: number) => PADDING_TOP + innerHeight * (1 - (v - bottom) / (top - bottom || 1));

  const coords = points
    .map((p, i) => (p.value === null ? null : { i, x: x(i), y: y(p.value) }))
    .filter((c): c is { i: number; x: number; y: number } => c !== null);
  const linePath = coords.map((c, k) => `${k === 0 ? "M" : "L"}${c.x},${c.y}`).join(" ");
  const areaPath =
    coords.length > 1
      ? `${linePath} L${coords[coords.length - 1].x},${PADDING_TOP + innerHeight} L${coords[0].x},${PADDING_TOP + innerHeight} Z`
      : "";

  const activeValue = active !== null ? points[active]?.value : null;

  return (
    <View>
      {/* Bulle : valeur de la semaine sélectionnée. */}
      <View style={styles.readout}>
        <Text style={styles.readoutValue}>{activeValue !== null && activeValue !== undefined ? formatValue(activeValue) : "–"}</Text>
        <Text style={styles.readoutLabel}>
          {active !== null ? describePoint(active) : "Aucune séance sur la période"}
          {active !== null && activeValue === null ? " · pas de séance" : ""}
        </Text>
      </View>

      <View style={{ height }} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 ? (
          <Svg width={width} height={height}>
            <Defs>
              <LinearGradient id="chartArea" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={Colors.accent} stopOpacity={0.35} />
                <Stop offset="1" stopColor={Colors.accent} stopOpacity={0} />
              </LinearGradient>
              <LinearGradient id="chartLine" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={Colors.accent} />
                <Stop offset="1" stopColor={Colors.flame} />
              </LinearGradient>
            </Defs>
            {/* Ligne de base. */}
            <Line
              x1={PADDING_X}
              x2={width - PADDING_X}
              y1={PADDING_TOP + innerHeight}
              y2={PADDING_TOP + innerHeight}
              stroke={Colors.line}
              strokeWidth={1}
            />
            {/* Repère vertical de la semaine sélectionnée. */}
            {active !== null ? (
              <Line
                x1={x(active)}
                x2={x(active)}
                y1={PADDING_TOP}
                y2={PADDING_TOP + innerHeight}
                stroke={Colors.borderStrong}
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            ) : null}
            {areaPath ? <Path d={areaPath} fill="url(#chartArea)" /> : null}
            {coords.length > 1 ? (
              <Path d={linePath} stroke="url(#chartLine)" strokeWidth={3} fill="none" strokeLinejoin="round" strokeLinecap="round" />
            ) : null}
            {coords.map((c) => (
              <Circle
                key={c.i}
                cx={c.x}
                cy={c.y}
                r={c.i === active ? 6 : 4}
                fill={c.i === active ? Colors.flame : Colors.bg}
                stroke={c.i === active ? Colors.ink : Colors.accent}
                strokeWidth={2}
              />
            ))}
          </Svg>
        ) : null}

        {/* Zones tactiles : une colonne par semaine, sur toute la hauteur. */}
        <View style={StyleSheet.absoluteFill}>
          {/* Marge (éventuellement négative) pour que chaque colonne soit centrée sur son point. */}
          <View style={[styles.hitRow, { marginHorizontal: PADDING_X - step / 2 }]}>
            {points.map((point, i) => (
              <Pressable
                key={i}
                style={styles.hitArea}
                onPress={() => setSelected(i)}
                accessibilityRole="button"
                accessibilityLabel={`${describePoint(i)} : ${point.value !== null ? formatValue(point.value) : "pas de séance"}`}
              />
            ))}
          </View>
        </View>

        {/* Repères de date sous l'axe : première et dernière semaine. */}
        <View style={styles.axis} pointerEvents="none">
          <Text style={styles.axisText}>{points[0]?.label}</Text>
          <Text style={styles.axisText}>{points[points.length - 1]?.label}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  readout: {
    alignSelf: "flex-start",
    backgroundColor: Colors.surface2,
    borderRadius: Radii.md,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  readoutValue: {
    fontFamily: FontFamily.monoBold,
    fontSize: 20,
    color: Colors.ink,
  },
  readoutLabel: {
    fontFamily: FontFamily.body,
    fontSize: 12,
    color: Colors.muted,
  },
  hitRow: {
    flex: 1,
    flexDirection: "row",
  },
  hitArea: {
    flex: 1,
  },
  axis: {
    position: "absolute",
    left: PADDING_X,
    right: PADDING_X,
    bottom: 0,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  axisText: {
    fontFamily: FontFamily.mono,
    fontSize: 11,
    color: Colors.muted,
  },
});
