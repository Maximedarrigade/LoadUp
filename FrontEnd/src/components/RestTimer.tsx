import { View, Text, StyleSheet } from "react-native";
import { useRestCountdown } from "@/hooks/useRestCountdown";
import PressableScale from "@/components/ui/PressableScale";
import { Colors, FontFamily, Radii, Surfaces, ButtonMinHeight, Shadows } from "@/theme";
import GradientFill from "@/components/ui/GradientFill";

type RestTimerProps = {
  initialSeconds: number;
  onFinish?: () => void;
};

export default function RestTimer({ initialSeconds, onFinish }: RestTimerProps) {
  // Toute la logique (heure de fin absolue, pause, +/-10s, bip/vibration) est dans le hook partagé.
  const { display, isRunning, toggle, reset, addTime } = useRestCountdown(initialSeconds, onFinish);

  return (
    <View style={styles.container}>
      <Text style={styles.time}>{display}</Text>

      <View style={styles.row}>
        <PressableScale style={styles.smallButton} onPress={() => addTime(-10)}>
          <Text style={styles.smallButtonText}>-10s</Text>
        </PressableScale>
        <PressableScale style={styles.smallButton} onPress={() => addTime(10)}>
          <Text style={styles.smallButtonText}>+10s</Text>
        </PressableScale>
      </View>

      <PressableScale style={styles.mainButton} onPress={toggle}>
        {/* Bouton principal en dégradé, comme les autres actions principales. */}
        <GradientFill radius={Radii.button} />
        <Text style={styles.mainButtonText}>{isRunning ? "Pause" : "Reprendre"}</Text>
      </PressableScale>

      <PressableScale onPress={reset}>
        <Text style={styles.resetText}>Réinitialiser</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    padding: 20,
    gap: 16,
  },
  time: {
    fontFamily: FontFamily.monoBold,
    fontSize: 64,
    color: Colors.flame,
    fontVariant: ["tabular-nums"],
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  // -10s / +10s : pastilles (chips) à arrondi complet.
  smallButton: {
    ...Surfaces.chip,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  smallButtonText: {
    fontFamily: FontFamily.mono,
    fontSize: 14,
    color: Colors.ink,
  },
  mainButton: {
    minHeight: ButtonMinHeight,
    justifyContent: "center",
    backgroundColor: Colors.accent, // couleur de secours sous le dégradé
    boxShadow: Shadows.accent,
    paddingHorizontal: 48,
    borderRadius: Radii.button,
  },
  mainButtonText: {
    fontFamily: FontFamily.bodyBold,
    color: Colors.onAccent,
    fontSize: 16,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  resetText: {
    fontFamily: FontFamily.bodyMedium,
    color: Colors.muted,
    fontSize: 14,
  },
});
