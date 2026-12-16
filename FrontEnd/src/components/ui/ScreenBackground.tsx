import type { ReactNode } from "react";
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { Colors } from "@/theme";
import grain from "@/assets/images/grain.png";

// Rayon de la lueur orange (en px). Son centre est posé sur le coin haut-droit de l'écran.
const GLOW_RADIUS = 360;
// Intensité de la lueur au centre (orange accent à 22 %), qui s'efface vers le fond.
const GLOW_OPACITY = 0.22;
// Opacité de la texture de grain posée sur tout le fond.
const GRAIN_OPACITY = 0.08;

type ScreenBackgroundProps = {
  /**
   * Distance entre le haut de l'écran du téléphone et le haut de ce fond.
   * Le fond de chaque page commence sous l'en-tête : on remonte la lueur d'autant
   * pour qu'elle prolonge exactement celle dessinée derrière l'en-tête.
   */
  offsetY?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

/**
 * Fond "Iron Log 2.0" : couleur de fond + lueur radiale orange en haut à droite + grain léger.
 * Tout est statique (aucune animation) pour rester léger sur les petits téléphones :
 * un SVG pour la lueur et une petite image de 128 px répétée en mosaïque pour le grain.
 */
export default function ScreenBackground({ offsetY = 0, style, children }: ScreenBackgroundProps) {
  return (
    <View style={[styles.root, style]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.decor]}>
        <Svg
          width={GLOW_RADIUS * 2}
          height={GLOW_RADIUS * 2}
          style={[styles.glow, { top: -GLOW_RADIUS - offsetY }]}
        >
          <Defs>
            <RadialGradient id="screenGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={Colors.accent} stopOpacity={GLOW_OPACITY} />
              <Stop offset="0.45" stopColor={Colors.accent} stopOpacity={GLOW_OPACITY * 0.4} />
              <Stop offset="1" stopColor={Colors.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#screenGlow)" />
        </Svg>
        <Image source={grain} resizeMode="repeat" style={styles.grain} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  decor: {
    overflow: "hidden",
  },
  glow: {
    position: "absolute",
    right: -GLOW_RADIUS,
  },
  grain: {
    ...StyleSheet.absoluteFill,
    width: "100%",
    height: "100%",
    opacity: GRAIN_OPACITY,
  },
});
