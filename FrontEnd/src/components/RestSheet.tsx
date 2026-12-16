import { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import { useRestCountdown } from "@/hooks/useRestCountdown";
import PressableScale from "@/components/ui/PressableScale";
import GradientFill from "@/components/ui/GradientFill";
import { Colors, FontFamily, Motion, Radii, Surfaces, ButtonMinHeight, Shadows } from "@/theme";

type RestSheetProps = {
  /** Durée du repos prévue pour l'exercice (secondes). */
  initialSeconds: number;
  /** Fin du repos (temps écoulé ou "Passer") : le parent ferme le panneau. */
  onFinish: () => void;
  /** Ligne d'information sous le titre (ex. "Prochaine : série 3/4"). */
  subtitle?: string;
};

// Dimensions de l'anneau.
const RING_SIZE = 200;
const STROKE = 12;
const RADIUS = (RING_SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
// Distance de départ du panneau (il monte depuis le bas de l'écran).
const SHEET_OFFSET = 480;

/**
 * Panneau de repos de la séance : il monte du bas de l'écran dès qu'une série est validée.
 * - Anneau qui se vide au fil du repos, temps restant au centre.
 * - Boutons existants (-10s / +10s, Pause / Reprendre, Réinitialiser) + "Passer".
 * Le temps est calculé sur l'heure de fin (hook useRestCountdown, identique à l'écran /timer) :
 * il reste juste même si le téléphone se met en veille.
 * Avec "Réduire les animations", le panneau apparaît directement, sans glisser.
 * L'anneau est simplement redessiné à chaque tick (4 fois par seconde) : pas d'animation en boucle.
 */
export default function RestSheet({ initialSeconds, onFinish, subtitle }: RestSheetProps) {
  const { display, isRunning, remainingRatio, toggle, reset, addTime, skip } = useRestCountdown(
    initialSeconds,
    onFinish
  );

  // Montée du panneau à l'ouverture.
  const offset = useSharedValue(SHEET_OFFSET);
  useEffect(() => {
    offset.value = withTiming(0, {
      duration: 320,
      easing: Easing.out(Easing.cubic),
      reduceMotion: Motion.reduceMotion,
    });
  }, []);
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));

  // Longueur du trait "vidée" : 0 au début du repos, tout le cercle à la fin.
  const dashOffset = CIRCUMFERENCE * (1 - remainingRatio);

  return (
    // Voile sombre sur la séance : évite d'annuler une série par erreur pendant le repos.
    <View style={styles.backdrop}>
      <Animated.View style={[styles.sheet, sheetStyle]} accessibilityViewIsModal>
        <View style={styles.handle} />
        <Text style={styles.title}>Repos</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

        <View style={styles.ringWrap}>
          <Svg width={RING_SIZE} height={RING_SIZE}>
            <Defs>
              {/* Dégradé principal appliqué au trait de l'anneau. */}
              <LinearGradient id="restRing" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={Colors.accent} />
                <Stop offset="0.5" stopColor={Colors.accentMid} />
                <Stop offset="1" stopColor={Colors.flame} />
              </LinearGradient>
            </Defs>
            {/* Rail de fond. */}
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RADIUS}
              stroke={Colors.surface2}
              strokeWidth={STROKE}
              fill="none"
            />
            {/* Partie restante : démarre en haut (rotation -90°) et se vide dans le sens horaire. */}
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RADIUS}
              stroke="url(#restRing)"
              strokeWidth={STROKE}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
              strokeDashoffset={dashOffset}
              transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
            />
          </Svg>
          <View style={styles.ringCenter} pointerEvents="none">
            <Text style={styles.time} accessibilityLiveRegion="polite">
              {display}
            </Text>
            {!isRunning ? <Text style={styles.paused}>En pause</Text> : null}
          </View>
        </View>

        <View style={styles.row}>
          <PressableScale style={styles.chip} onPress={() => addTime(-10)}>
            <Text style={styles.chipText}>-10s</Text>
          </PressableScale>
          <PressableScale style={styles.chip} onPress={() => addTime(10)}>
            <Text style={styles.chipText}>+10s</Text>
          </PressableScale>
          <PressableScale style={styles.chip} onPress={reset}>
            <Text style={styles.chipText}>Réinitialiser</Text>
          </PressableScale>
        </View>

        <View style={styles.actions}>
          <PressableScale style={styles.secondaryButton} onPress={toggle}>
            <Text style={styles.secondaryText}>{isRunning ? "Pause" : "Reprendre"}</Text>
          </PressableScale>
          <PressableScale style={styles.primaryButton} onPress={skip} accessibilityLabel="Passer le repos">
            <GradientFill radius={Radii.button} />
            <Text style={styles.primaryText}>Passer</Text>
          </PressableScale>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    justifyContent: "flex-end",
    backgroundColor: Colors.overlay,
  },
  sheet: {
    ...Surfaces.card,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 14,
  },
  // Petite poignée visuelle en haut du panneau.
  handle: {
    width: 40,
    height: 4,
    borderRadius: Radii.pill,
    backgroundColor: Colors.borderStrong,
    marginBottom: 4,
  },
  title: {
    fontFamily: FontFamily.headingBold,
    fontSize: 22,
    textTransform: "uppercase",
    color: Colors.ink,
  },
  subtitle: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 13,
    color: Colors.muted,
    marginTop: -8,
    textAlign: "center",
  },
  ringWrap: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  ringCenter: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  time: {
    fontFamily: FontFamily.monoBold,
    fontSize: 48,
    color: Colors.flame,
    fontVariant: ["tabular-nums"],
  },
  paused: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.muted,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  chip: {
    ...Surfaces.chip,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  chipText: {
    fontFamily: FontFamily.mono,
    fontSize: 14,
    color: Colors.ink,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    alignSelf: "stretch",
  },
  secondaryButton: {
    ...Surfaces.buttonSecondary,
    flex: 1,
  },
  secondaryText: {
    fontFamily: FontFamily.bodyBold,
    fontSize: 15,
    color: Colors.ink,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  primaryButton: {
    flex: 1,
    minHeight: ButtonMinHeight,
    borderRadius: Radii.button,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.accent, // couleur de secours sous le dégradé
    boxShadow: Shadows.accent,
  },
  primaryText: {
    fontFamily: FontFamily.bodyBold,
    fontSize: 15,
    color: Colors.onAccent,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
});
