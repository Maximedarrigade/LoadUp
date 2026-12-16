import { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from "react-native-reanimated";
import GradientFill from "@/components/ui/GradientFill";
import PressableScale from "@/components/ui/PressableScale";
import { Colors, FontFamily, Motion, Radii, Surfaces } from "@/theme";
import { MIXED_FOODS_NOTE } from "@/constants/macroFoods";

type Props = {
  label: string;
  consumed: number;
  target: number;
  unit: string;
  /** Exemples d'aliments ; si fourni, ajoute un accordéon « Où en trouver ? » (fermé par défaut). */
  foods?: readonly string[];
};

/**
 * Barre de progression d'un macro : consommé du jour / cible, avec le reste à consommer.
 * Iron Log 2.0 : la barre se remplit depuis zéro à l'ouverture (en dégradé, ou ambre si
 * l'objectif est dépassé). Remplissage immédiat si "Réduire les animations" est activé.
 */
export default function MacroProgress({ label, consumed, target, unit, foods }: Props) {
  const [showFoods, setShowFoods] = useState(false);
  const ratio = target > 0 ? consumed / target : 0;
  const over = consumed > target;
  const remaining = Math.abs(target - consumed);

  // Part remplie (0 → 1), animée à chaque changement de valeur.
  const fill = useSharedValue(0);
  useEffect(() => {
    fill.value = withTiming(Math.min(ratio, 1), {
      duration: Motion.fillDuration,
      easing: Easing.out(Easing.cubic),
      reduceMotion: Motion.reduceMotion,
    });
  }, [ratio]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>
          {consumed} <Text style={styles.target}>/ {target} {unit}</Text>
        </Text>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, over && styles.fillOver, fillStyle]}>
          {over ? null : <GradientFill radius={Radii.pill} />}
        </Animated.View>
      </View>
      <View style={styles.row}>
        <Text style={[styles.remaining, over && { color: Colors.flame }]}>
          {over ? `+${remaining} ${unit} au-dessus` : `Reste ${remaining} ${unit}`}
        </Text>
        {foods ? (
          <PressableScale onPress={() => setShowFoods((prev) => !prev)} hitSlop={8}>
            <Text style={styles.foodsToggle}>Où en trouver ? {showFoods ? "▴" : "▾"}</Text>
          </PressableScale>
        ) : null}
      </View>
      {foods && showFoods ? (
        <View style={styles.foodsBox}>
          <View style={styles.chips}>
            {foods.map((food) => (
              <Text key={food} style={styles.chip}>
                {food}
              </Text>
            ))}
          </View>
          <Text style={styles.mixedNote}>{MIXED_FOODS_NOTE}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  label: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 14,
    color: Colors.muted,
  },
  value: {
    fontFamily: FontFamily.monoBold,
    fontSize: 16,
    color: Colors.ink,
    fontVariant: ["tabular-nums"],
  },
  target: {
    fontFamily: FontFamily.mono,
    fontSize: 13,
    color: Colors.muted,
  },
  // Rail arrondi ; la partie remplie porte le dégradé principal.
  track: {
    height: 8,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface2,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: Radii.pill,
    backgroundColor: Colors.accent, // couleur de secours sous le dégradé
  },
  // Objectif dépassé : ambre plein.
  fillOver: {
    backgroundColor: Colors.flame,
  },
  remaining: {
    fontFamily: FontFamily.mono,
    fontSize: 11,
    color: Colors.muted,
    fontVariant: ["tabular-nums"],
  },
  foodsToggle: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 12,
    color: Colors.accent,
  },
  foodsBox: {
    backgroundColor: Colors.surface2,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    padding: 10,
    gap: 8,
    marginTop: 2,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  chip: {
    fontFamily: FontFamily.body,
    fontSize: 12,
    color: Colors.ink,
    // Pastille (chip) à arrondi complet.
    ...Surfaces.chip,
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: "hidden",
  },
  mixedNote: {
    fontFamily: FontFamily.body,
    fontSize: 11,
    color: Colors.muted,
    fontStyle: "italic",
  },
});
