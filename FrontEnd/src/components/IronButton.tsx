import { Text, StyleSheet, ViewStyle, StyleProp, ActivityIndicator } from "react-native";
import { Colors, FontFamily, Radii, ButtonMinHeight, Surfaces, Shadows } from "@/theme";
import PressableScale from "@/components/ui/PressableScale";
import GradientFill from "@/components/ui/GradientFill";

type IronButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** "dark" : bouton sombre, à utiliser posé sur une carte en dégradé orange. */
  variant?: "primary" | "outline" | "dark";
  style?: StyleProp<ViewStyle>;
};

/**
 * Bouton Iron Log 2.0 (mêmes props et même comportement qu'en v1, seul le look change) :
 * - "primary" : dégradé orange → ambre, texte foncé, petit halo orange ;
 * - "outline" : bouton secondaire, fond transparent et bordure claire ;
 * - "dark" : fond quasi noir, pour rester visible sur une carte en dégradé.
 * Hauteur mini 52 px, rayon 16 px, et il s'enfonce légèrement quand on appuie.
 */
export default function IronButton({
  label,
  onPress,
  disabled,
  loading,
  variant = "primary",
  style,
}: IronButtonProps) {
  const isPrimary = variant === "primary";
  const isDark = variant === "dark";

  return (
    <PressableScale
      style={[
        styles.base,
        isPrimary ? styles.primary : isDark ? styles.dark : styles.outline,
        disabled && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
    >
      {/* Le dégradé est dessiné sous le texte, aux mêmes arrondis que le bouton. */}
      {isPrimary ? <GradientFill radius={Radii.button} /> : null}
      {loading ? (
        <ActivityIndicator color={isPrimary ? Colors.onAccent : Colors.accent} />
      ) : (
        <Text style={[styles.text, isPrimary ? styles.primaryText : styles.outlineText]}>
          {label}
        </Text>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: ButtonMinHeight,
    borderRadius: Radii.button,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: {
    // Couleur de secours si le dégradé ne s'affiche pas.
    backgroundColor: Colors.accent,
    boxShadow: Shadows.accent,
  },
  outline: {
    ...Surfaces.buttonSecondary,
  },
  dark: {
    backgroundColor: Colors.onAccent,
  },
  disabled: {
    opacity: 0.5,
  },
  text: {
    fontFamily: FontFamily.bodyBold,
    fontSize: 15,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  primaryText: {
    color: Colors.onAccent,
  },
  outlineText: {
    color: Colors.ink,
  },
});
