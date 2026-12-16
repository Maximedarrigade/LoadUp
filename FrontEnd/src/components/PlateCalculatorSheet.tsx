import { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import PressableScale from "@/components/ui/PressableScale";
import GradientFill from "@/components/ui/GradientFill";
import { BAR_WEIGHT, PLATE_STEP, computePlates } from "@/utils/plates";
import { formatWeight } from "@/utils/sessionStats";
import { Colors, FontFamily, Motion, Radii, Surfaces, ButtonMinHeight, Shadows } from "@/theme";

type PlateCalculatorSheetProps = {
  /** Poids de la série au moment de l'ouverture (pré-rempli). */
  initialWeight: number;
  onClose: () => void;
  /** "Utiliser ce poids" : remet le poids choisi dans la série. */
  onApply: (weight: number) => void;
};

// Hauteur et teinte de chaque disque sur le dessin (les plus lourds sont les plus grands).
const PLATE_STYLE: Record<number, { height: number; width: number; color: string }> = {
  25: { height: 96, width: 14, color: Colors.accent },
  20: { height: 88, width: 13, color: Colors.accentMid },
  15: { height: 78, width: 12, color: Colors.flame },
  10: { height: 66, width: 11, color: Colors.ink },
  5: { height: 52, width: 10, color: Colors.muted },
  2.5: { height: 42, width: 8, color: Colors.borderStrong },
  1.25: { height: 34, width: 7, color: Colors.line },
};

// Distance de départ du panneau (il monte depuis le bas, comme le panneau de repos).
const SHEET_OFFSET = 520;

/**
 * Calculateur de disques (séance, exercices à la barre) : barre de 20 kg, disques 25 → 1,25 kg.
 * Poids pré-rempli, boutons - / + de 2,5 kg, dessin de la barre avec les disques de chaque côté,
 * liste "Disque de X kg × N" (par côté) et bouton "Utiliser ce poids".
 * Avec "Réduire les animations", le panneau apparaît directement, sans glisser.
 */
export default function PlateCalculatorSheet({ initialWeight, onClose, onApply }: PlateCalculatorSheetProps) {
  // Point de départ : le poids de la série, jamais moins que la barre seule.
  const [weight, setWeight] = useState(() => Math.max(BAR_WEIGHT, initialWeight || BAR_WEIGHT));
  const { perSide, loaded, remainder } = computePlates(weight);

  const offset = useSharedValue(SHEET_OFFSET);
  useEffect(() => {
    offset.value = withTiming(0, { duration: 320, easing: Easing.out(Easing.cubic), reduceMotion: Motion.reduceMotion });
  }, []);
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));

  // Disques d'un côté, du plus lourd (près du centre) au plus léger (vers l'extérieur).
  const sidePlates = perSide.flatMap((plate) => Array.from({ length: plate.count }, () => plate.weight));

  return (
    <View style={styles.backdrop}>
      <Animated.View style={[styles.sheet, sheetStyle]} accessibilityViewIsModal>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title}>Disques</Text>
          <PressableScale style={styles.close} onPress={onClose} accessibilityLabel="Fermer le calculateur">
            <Ionicons name="close" size={20} color={Colors.muted} />
          </PressableScale>
        </View>

        {/* Poids total et réglage par pas de 2,5 kg. */}
        <View style={styles.weightRow}>
          <PressableScale
            style={styles.stepButton}
            onPress={() => setWeight((w) => Math.max(BAR_WEIGHT, w - PLATE_STEP))}
            accessibilityLabel="Retirer 2,5 kg"
          >
            <Ionicons name="remove" size={24} color={Colors.ink} />
          </PressableScale>
          <View style={styles.weightBox}>
            <Text style={styles.weight}>{formatWeight(weight)}</Text>
            <Text style={styles.weightUnit}>kg au total</Text>
          </View>
          <PressableScale
            style={styles.stepButton}
            onPress={() => setWeight((w) => w + PLATE_STEP)}
            accessibilityLabel="Ajouter 2,5 kg"
          >
            <Ionicons name="add" size={24} color={Colors.ink} />
          </PressableScale>
        </View>

        {/* Dessin de la barre : disques identiques de chaque côté. */}
        <View style={styles.bar} accessibilityLabel={`Barre de ${BAR_WEIGHT} kg chargée à ${formatWeight(loaded)} kg`}>
          <View style={styles.barLine} />
          <View style={styles.side}>
            {[...sidePlates].reverse().map((plate, i) => (
              <Plate key={`l${i}`} weight={plate} />
            ))}
          </View>
          <View style={styles.barCenter} />
          <View style={styles.side}>
            {sidePlates.map((plate, i) => (
              <Plate key={`r${i}`} weight={plate} />
            ))}
          </View>
        </View>

        {/* Liste des disques, par côté. */}
        <View style={styles.list}>
          <Text style={styles.listLabel}>Par côté (barre de {BAR_WEIGHT} kg)</Text>
          {perSide.length === 0 ? (
            <Text style={styles.listItem}>Barre seule</Text>
          ) : (
            perSide.map((plate) => (
              <Text key={plate.weight} style={styles.listItem}>
                Disque de {formatWeight(plate.weight)} kg × {plate.count}
              </Text>
            ))
          )}
          {remainder > 0 ? (
            <Text style={styles.warning}>
              {formatWeight(weight)} kg ne tombe pas juste : barre chargée à {formatWeight(loaded)} kg.
            </Text>
          ) : null}
        </View>

        <PressableScale style={styles.applyButton} onPress={() => onApply(loaded)}>
          <GradientFill radius={Radii.button} />
          <Text style={styles.applyText}>Utiliser ce poids ({formatWeight(loaded)} kg)</Text>
        </PressableScale>
      </Animated.View>
    </View>
  );
}

/** Un disque vu de profil. */
function Plate({ weight }: { weight: number }) {
  const style = PLATE_STYLE[weight] ?? PLATE_STYLE[1.25];
  return <View style={[styles.plate, { height: style.height, width: style.width, backgroundColor: style.color }]} />;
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
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 16,
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: Radii.pill,
    backgroundColor: Colors.borderStrong,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontFamily: FontFamily.headingBold,
    fontSize: 22,
    textTransform: "uppercase",
    color: Colors.ink,
  },
  close: {
    padding: 6,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface2,
  },
  weightRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepButton: {
    width: 52,
    height: 52,
    borderRadius: Radii.button,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  weightBox: {
    alignItems: "center",
  },
  weight: {
    fontFamily: FontFamily.monoBold,
    fontSize: 40,
    color: Colors.flame,
    fontVariant: ["tabular-nums"],
  },
  weightUnit: {
    fontFamily: FontFamily.body,
    fontSize: 12,
    color: Colors.muted,
  },
  bar: {
    height: 110,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  // Barre horizontale qui traverse tout le dessin, derrière les disques.
  barLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.surface2,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  side: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  // Partie centrale de la barre (zone des mains), entre les deux côtés chargés.
  barCenter: {
    width: 90,
  },
  plate: {
    borderRadius: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  list: {
    gap: 4,
  },
  listLabel: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.muted,
    marginBottom: 2,
  },
  listItem: {
    fontFamily: FontFamily.mono,
    fontSize: 15,
    color: Colors.ink,
  },
  warning: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 13,
    color: Colors.flame,
    marginTop: 4,
  },
  applyButton: {
    minHeight: ButtonMinHeight,
    borderRadius: Radii.button,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.accent, // couleur de secours sous le dégradé
    boxShadow: Shadows.accent,
  },
  applyText: {
    fontFamily: FontFamily.bodyBold,
    fontSize: 15,
    color: Colors.onAccent,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
});
