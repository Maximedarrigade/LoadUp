/**
 * "Iron Log 2.0" — palette de couleurs unique de l'application (pas de variante claire :
 * l'esprit atelier/industriel du design est pensé pour un fond sombre).
 * Toutes les couleurs de l'app doivent venir d'ici plutôt que d'être en dur dans les écrans.
 */
export const Colors = {
  bg: "#100F0D", // fond principal, noir charbon chaud
  surface: "#1A1815", // cartes, blocs
  surface2: "#262320", // champs de saisie, boutons d'icône, éléments posés sur une carte
  ink: "#F3EFE7", // texte principal, blanc craie
  muted: "#8C877D", // texte secondaire, labels
  line: "#38352F", // séparateurs et bordures des champs de saisie (opaques)
  accent: "#FF4520", // orange sécurité — CTA, liens actifs, highlights
  accentMid: "#FF7A1A", // orange intermédiaire, utilisé au milieu du dégradé principal
  flame: "#FFB020", // ambre — streak, alertes positives, timers

  // Bordures translucides "verre" des cartes et boutons secondaires.
  border: "rgba(255,255,255,0.07)", // contour standard des cartes
  borderStrong: "rgba(255,255,255,0.16)", // contour des boutons secondaires (plus visible)
  highlight: "rgba(255,255,255,0.06)", // reflet intérieur en haut des cartes

  // Teintes d'accent translucides.
  accentSoft: "rgba(255,69,32,0.16)", // pastille de l'onglet actif, chips sélectionnés
  flameSoft: "rgba(255,176,32,0.10)", // fond de la pastille de série (streak)
  flameBorder: "rgba(255,176,32,0.28)", // contour de la pastille de série
  // Carte des muscles : niveaux "peu" et "moyen" (rien = surface2, beaucoup = accent).
  muscleLow: "rgba(255,69,32,0.30)",
  muscleMedium: "rgba(255,122,26,0.65)",

  // Texte posé sur le dégradé orange (foncé pour rester lisible).
  onAccent: "#12110F",

  // Fond semi-transparent de la barre de navigation flottante.
  tabBar: "rgba(26,24,21,0.92)",

  // Voile sombre derrière les menus et fenêtres modales.
  overlay: "rgba(0,0,0,0.5)",

  // Alias fonctionnels dérivés de la palette de base, pour éviter de recoder
  // du orange/rouge "en dur" pour les états d'erreur ou de danger.
  danger: "#FF4520",
} as const;

export type ColorToken = keyof typeof Colors;

/**
 * Dégradé principal (≈135° : du coin haut-gauche vers le coin bas-droit).
 * Format directement compatible avec <LinearGradient {...Gradients.primary} />.
 * Utilisé pour les boutons principaux, la carte "Séance en cours" et les éléments actifs.
 */
export const Gradients = {
  primary: {
    colors: [Colors.accent, Colors.accentMid, Colors.flame] as const,
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
  },
} as const;
