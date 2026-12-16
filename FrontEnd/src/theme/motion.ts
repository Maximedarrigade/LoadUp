import { Platform } from "react-native";
import { FadeInUp, ReduceMotion } from "react-native-reanimated";

/**
 * "Iron Log 2.0" — réglages communs des animations.
 *
 * Règle d'or : toutes les animations passent `ReduceMotion.System`. Si le téléphone a
 * l'option "Réduire les animations" activée, Reanimated saute directement à l'état final.
 * Les animations restent courtes et ponctuelles (aucune boucle) pour les téléphones modestes.
 */
export const Motion = {
  stagger: 60, // décalage entre deux cartes qui apparaissent (ms)
  maxStaggerIndex: 8, // au-delà, les cartes apparaissent sans délai supplémentaire
  enterDuration: 380, // durée de l'apparition d'une carte (ms)
  enterOffset: 12, // montée en pixels pendant l'apparition
  pressScale: 0.95, // échelle d'un bouton enfoncé
  countDuration: 900, // durée du défilement des chiffres clés (ms)
  fillDuration: 800, // durée du remplissage des barres de progression (ms)
  // Ressort léger avec un petit rebond (pastille du menu, boutons).
  spring: { damping: 14, stiffness: 180, mass: 1 },
  reduceMotion: ReduceMotion.System,
} as const;

/**
 * Animation d'apparition d'une carte : fondu + montée de quelques pixels,
 * décalée selon sa position (`index`) dans l'écran.
 */
export function enterAnimation(index = 0) {
  const step = Math.min(Math.max(index, 0), Motion.maxStaggerIndex);
  const animation = FadeInUp.duration(Motion.enterDuration)
    .delay(step * Motion.stagger)
    .reduceMotion(Motion.reduceMotion);

  // Sur le web, Reanimated fige en `position: absolute` les éléments dont l'animation
  // d'entrée est personnalisée (withInitialValues) une fois l'animation terminée, ce qui
  // superpose les cartes. On y garde donc l'animation FadeInUp standard (montée un peu
  // plus ample). Sur mobile natif, on règle la montée à `enterOffset` pixels.
  if (Platform.OS === "web") return animation;
  return animation.withInitialValues({
    opacity: 0,
    transform: [{ translateY: Motion.enterOffset }],
  });
}
