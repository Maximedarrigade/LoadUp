import { StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Gradients, Radii } from "@/theme";

type GradientFillProps = {
  /** Rayon des coins, à aligner sur celui du conteneur (rayon d'un bouton par défaut). */
  radius?: number;
};

/**
 * Remplit tout son parent avec le dégradé principal (orange → ambre, ≈135°).
 * À placer en premier enfant d'un conteneur : le contenu suivant s'affiche par-dessus.
 * Le rayon est appliqué directement au dégradé, donc pas besoin d'overflow: "hidden"
 * sur le parent (ce qui couperait son ombre).
 */
export default function GradientFill({ radius = Radii.button }: GradientFillProps) {
  return (
    <LinearGradient
      {...Gradients.primary}
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
    />
  );
}
