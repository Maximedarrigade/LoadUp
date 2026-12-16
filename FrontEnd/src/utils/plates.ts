/**
 * Calculateur de disques : répartition d'un poids total sur une barre olympique.
 * Barre de 20 kg, disques disponibles 25 / 20 / 15 / 10 / 5 / 2,5 / 1,25 kg, mêmes disques
 * de chaque côté. Répartition "gloutonne" : on met d'abord les plus gros disques possibles.
 */
export const BAR_WEIGHT = 20;
export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25] as const;
export const PLATE_STEP = 2.5; // pas des boutons - / + (plus petit écart réalisable : 2 × 1,25 kg)

/** Équipements du catalogue considérés comme "à la barre" (barre droite de 20 kg). */
const BARBELL_EQUIPMENTS = ["barbell", "olympic barbell"];

export function isBarbellExercise(equipments?: string[]) {
  return !!equipments?.some((equipment) => BARBELL_EQUIPMENTS.includes(equipment.trim().toLowerCase()));
}

export type PlateLoad = {
  /** Disques d'UN côté, du plus lourd au plus léger, avec leur nombre. */
  perSide: { weight: number; count: number }[];
  /** Poids réellement chargé (barre + disques). */
  loaded: number;
  /** Écart avec le poids demandé quand il ne tombe pas juste (0 sinon). */
  remainder: number;
};

export function computePlates(total: number): PlateLoad {
  // En dessous du poids de la barre : barre seule.
  let side = Math.max(0, (total - BAR_WEIGHT) / 2);
  const perSide: PlateLoad["perSide"] = [];
  for (const plate of PLATES) {
    // Petite tolérance pour les arrondis des nombres à virgule (ex. 1,25).
    const count = Math.floor(side / plate + 1e-9);
    if (count > 0) {
      perSide.push({ weight: plate, count });
      side -= count * plate;
    }
  }
  const loaded = BAR_WEIGHT + 2 * perSide.reduce((sum, p) => sum + p.weight * p.count, 0);
  return { perSide, loaded, remainder: Math.max(0, Math.round((total - loaded) * 100) / 100) };
}
