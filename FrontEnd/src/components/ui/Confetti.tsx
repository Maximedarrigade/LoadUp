import { useEffect, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { Colors } from "@/theme";

// Nombre de confettis : volontairement réduit pour rester fluide sur un petit téléphone.
const PIECES = 26;
const DURATION = 1800;
const COLORS = [Colors.accent, Colors.accentMid, Colors.flame, Colors.ink];

// Paramètres tirés au hasard une seule fois par confetti (position, vitesse, rotation…).
type Piece = { x: number; drift: number; delay: number; spin: number; size: number; color: string };

function makePieces(width: number): Piece[] {
  return Array.from({ length: PIECES }, (_, i) => ({
    x: Math.random() * width,
    drift: (Math.random() - 0.5) * 120,
    delay: Math.random() * 300,
    spin: (Math.random() - 0.5) * 720,
    size: 6 + Math.random() * 6,
    color: COLORS[i % COLORS.length],
  }));
}

/**
 * Petite pluie de confettis jouée une seule fois (≈ 2 s), sans boucle.
 * Utilisée uniquement quand un nouveau meilleur poids est battu.
 * Si "Réduire les animations" est activé, rien n'est affiché.
 * Ne capte pas les touches (pointerEvents="none").
 */
export default function Confetti() {
  const reduceMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  // Tirage figé au premier rendu (pas de nouveaux confettis à chaque re-rendu).
  const [pieces] = useState(() => makePieces(width));

  if (reduceMotion) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((piece, i) => (
        <ConfettiPiece key={i} piece={piece} fall={height * 0.9} />
      ))}
    </View>
  );
}

/** Un confetti : chute + dérive latérale + rotation, avec son propre petit retard de départ. */
function ConfettiPiece({ piece, fall }: { piece: Piece; fall: number }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(
      piece.delay,
      withTiming(1, { duration: DURATION - piece.delay, easing: Easing.out(Easing.quad) })
    );
  }, []);

  const style = useAnimatedStyle(() => {
    const t = progress.value;
    return {
      opacity: 1 - t * t,
      transform: [
        { translateX: piece.x + piece.drift * t },
        { translateY: -20 + fall * t },
        { rotate: `${piece.spin * t}deg` },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.piece,
        { width: piece.size, height: piece.size * 0.6, backgroundColor: piece.color },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  piece: {
    position: "absolute",
    top: 0,
    left: 0,
    borderRadius: 1,
  },
});
