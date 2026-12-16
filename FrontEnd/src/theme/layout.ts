/**
 * "Iron Log 2.0" — constantes de mise en page.
 * Formes plus douces que la v1 : cartes et boutons arrondis, pastilles en pilule.
 */

/** Rayons d'arrondi par type d'élément. */
export const Radii = {
  sm: 8, // petits éléments (badges, vignettes)
  md: 12, // champs de saisie, boutons d'icône, tuiles internes
  button: 16, // boutons (primaires et secondaires)
  card: 20, // cartes
  tabBar: 22, // barre de navigation flottante
  pill: 999, // pastilles / chips : arrondi complet
} as const;

/**
 * Rayon "par défaut" historique, encore utilisé par les éléments qui ne sont
 * ni cartes, ni boutons, ni chips (champs de saisie, petites tuiles…).
 */
export const Radius = Radii.md;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/** Hauteur minimale des boutons (confort tactile). */
export const ButtonMinHeight = 52;

/**
 * Hauteur fixe de l'en-tête de l'app (logo + menu ☰).
 * Sert aussi à aligner la lueur orange de chaque écran avec celle de l'en-tête.
 */
export const HeaderHeight = 94;

/** Épaisseur de la bordure gauche des cartes de programme (v1, gardée pour compatibilité). */
export const AccentBorderWidth = 3;
