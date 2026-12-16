import type { ViewStyle } from "react-native";
import { Colors } from "./colors";
import { Radii } from "./layout";

/**
 * "Iron Log 2.0" — styles de surface réutilisables, à étaler dans les StyleSheet
 * des écrans (`...Surfaces.card`) pour que toutes les cartes aient le même rendu.
 *
 * `boxShadow` est géré nativement par React Native (nouvelle architecture) et par
 * react-native-web : la valeur "inset" dessine le petit reflet clair en haut de la carte.
 */
export const Shadows = {
  // Ombre douce sous les cartes + reflet intérieur en haut.
  card: "inset 0px 1px 0px rgba(255,255,255,0.06), 0px 6px 16px rgba(0,0,0,0.28)",
  // Ombre de la barre de navigation flottante (un peu plus marquée car elle "flotte").
  floating: "inset 0px 1px 0px rgba(255,255,255,0.06), 0px 10px 24px rgba(0,0,0,0.45)",
  // Halo orange discret sous les boutons principaux.
  accent: "0px 6px 16px rgba(255,69,32,0.28)",
} as const;

export const Surfaces = {
  /** Carte standard : fond surface, rayon 20, bordure translucide, reflet et ombre. */
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    borderWidth: 1,
    borderColor: Colors.border,
    boxShadow: Shadows.card,
  } satisfies ViewStyle,

  /** Pastille (chip) : arrondi complet, fond légèrement plus clair. */
  chip: {
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface2,
    paddingVertical: 8,
    paddingHorizontal: 14,
  } satisfies ViewStyle,

  /** Chip sélectionnée / active : teinte orange translucide. */
  chipActive: {
    backgroundColor: Colors.accentSoft,
    borderColor: Colors.accent,
  } satisfies ViewStyle,

  /** Bouton secondaire : fond transparent + bordure claire. */
  buttonSecondary: {
    minHeight: 52,
    borderRadius: Radii.button,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  } satisfies ViewStyle,

  /** Petit bouton d'icône carré (crayon, poubelle…). */
  iconButton: {
    padding: 8,
    borderRadius: Radii.md,
    backgroundColor: Colors.surface2,
    borderWidth: 1,
    borderColor: Colors.border,
  } satisfies ViewStyle,

  /** Champ de saisie. */
  input: {
    backgroundColor: Colors.surface2,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
  } satisfies ViewStyle,
} as const;
