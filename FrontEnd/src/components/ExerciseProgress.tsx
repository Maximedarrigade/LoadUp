import { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from "react-native-reanimated";
import GradientFill from "@/components/ui/GradientFill";
import { Colors, FontFamily, Motion, Radii, Surfaces } from "@/theme";

type ExerciseProgressProps = {
  /** Séries validées sur l'exercice affiché. */
  doneSets: number;
  targetSets: number;
  /** Exercice suivant de la séance (null si c'est le dernier). */
  next: { name: string; targetSets: number; targetReps?: number } | null;
};

/**
 * Progression de l'exercice en cours ("2 / 4 séries") avec une barre qui se remplit,
 * et aperçu de l'exercice suivant. Remplissage instantané si "Réduire les animations" est activé.
 */
export default function ExerciseProgress({ doneSets, targetSets, next }: ExerciseProgressProps) {
  const ratio = targetSets > 0 ? Math.min(doneSets / targetSets, 1) : 0;

  const fill = useSharedValue(0);
  useEffect(() => {
    fill.value = withTiming(ratio, {
      duration: Motion.fillDuration,
      easing: Easing.out(Easing.cubic),
      reduceMotion: Motion.reduceMotion,
    });
  }, [ratio]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.label}>Progression</Text>
        <Text style={styles.count}>
          {doneSets} / {targetSets} <Text style={styles.unit}>séries</Text>
        </Text>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, fillStyle]}>
          <GradientFill radius={Radii.pill} />
        </Animated.View>
      </View>
      <Text style={styles.next} numberOfLines={1}>
        {next ? (
          <>
            Ensuite : <Text style={styles.nextName}>{next.name}</Text>
            {next.targetReps ? ` · ${next.targetSets} × ${next.targetReps}` : ` · ${next.targetSets} séries`}
          </>
        ) : (
          "Dernier exercice de la séance"
        )}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...Surfaces.card,
    alignSelf: "stretch",
    padding: 14,
    gap: 8,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  label: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.muted,
  },
  count: {
    fontFamily: FontFamily.monoBold,
    fontSize: 16,
    color: Colors.ink,
    fontVariant: ["tabular-nums"],
  },
  unit: {
    fontFamily: FontFamily.mono,
    fontSize: 12,
    color: Colors.muted,
  },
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
  next: {
    fontFamily: FontFamily.body,
    fontSize: 13,
    color: Colors.muted,
  },
  nextName: {
    fontFamily: FontFamily.bodySemiBold,
    color: Colors.ink,
  },
});
