/**
 * Traductions françaises des données ExerciseDB (groupes musculaires, muscles, matériel).
 *
 * En base, ces valeurs restent en anglais (elles viennent du catalogue ExerciseDB et servent
 * de filtres côté API) : on ne traduit qu'à l'affichage. Toujours passer la valeur brute à l'API.
 *
 * Listes de référence : https://oss.exercisedb.dev/api/v1/bodyparts, /muscles, /equipments.
 * Les clés sont en minuscules : la recherche ignore la casse. Une valeur inconnue (nouvelle
 * valeur ajoutée au catalogue) est affichée telle quelle, avec une majuscule.
 */

/** Groupes musculaires (`bodyParts`) : les 10 valeurs du catalogue. */
const BODY_PARTS: Record<string, string> = {
  back: "Dos",
  cardio: "Cardio",
  chest: "Pectoraux",
  "lower arms": "Avant-bras",
  "lower legs": "Mollets",
  neck: "Cou",
  shoulders: "Épaules",
  "upper arms": "Bras",
  "upper legs": "Cuisses",
  waist: "Abdominaux",
};

/** Muscles ciblés et secondaires (`targetMuscles`, `secondaryMuscles`). */
const MUSCLES: Record<string, string> = {
  abdominals: "Abdominaux",
  abductors: "Abducteurs",
  adductors: "Adducteurs",
  "ankle stabilizers": "Stabilisateurs de la cheville",
  ankles: "Chevilles",
  back: "Dos",
  biceps: "Biceps",
  brachialis: "Brachial",
  calves: "Mollets",
  "cardiovascular system": "Système cardiovasculaire",
  core: "Gainage",
  deltoids: "Deltoïdes",
  "erector spinae": "Érecteurs du rachis",
  feet: "Pieds",
  forearms: "Avant-bras",
  glutes: "Fessiers",
  "grip muscles": "Muscles de la préhension",
  hamstrings: "Ischio-jambiers",
  hands: "Mains",
  "hip flexors": "Fléchisseurs de la hanche",
  "latissimus dorsi": "Grand dorsal",
  "levator scapulae": "Élévateur de la scapula",
  obliques: "Obliques",
  pectorals: "Pectoraux",
  quadriceps: "Quadriceps",
  "rear deltoids": "Deltoïdes postérieurs",
  rhomboids: "Rhomboïdes",
  "rotator cuff": "Coiffe des rotateurs",
  "serratus anterior": "Dentelé antérieur",
  soleus: "Soléaire",
  sternocleidomastoid: "Sterno-cléido-mastoïdien",
  "tibialis anterior": "Tibial antérieur",
  trapezius: "Trapèzes",
  triceps: "Triceps",
  "upper back": "Haut du dos",
  "wrist extensors": "Extenseurs du poignet",
  "wrist flexors": "Fléchisseurs du poignet",
  wrists: "Poignets",
};

/** Matériel (`equipments`). */
const EQUIPMENTS: Record<string, string> = {
  "ab wheel": "Roue abdominale",
  assisted: "Assisté",
  barbell: "Barre",
  bodyweight: "Poids du corps",
  "bosu ball": "Bosu",
  cable: "Poulie",
  dumbbell: "Haltère",
  "elliptical machine": "Vélo elliptique",
  "ez bar": "Barre EZ",
  hammer: "Marteau",
  kettlebell: "Kettlebell",
  "leverage machine": "Machine guidée",
  "medicine ball": "Médecine-ball",
  "olympic barbell": "Barre olympique",
  "resistance band": "Élastique",
  roller: "Rouleau",
  rope: "Corde",
  "skierg machine": "Ski-ergomètre",
  "ski ergometer": "Ski-ergomètre",
  "sled machine": "Traîneau",
  "smith machine": "Smith machine",
  "stability ball": "Ballon de stabilité",
  "stationary bike": "Vélo d'appartement",
  "stepmill machine": "Simulateur d'escalier",
  "suspension trainer": "Sangles de suspension",
  "tennis ball": "Balle de tennis",
  tire: "Pneu",
  towel: "Serviette",
  "trap bar": "Trap bar",
  "upper body ergometer": "Ergomètre à bras",
  weighted: "Lesté",
};

// Valeur inconnue : affichée telle quelle avec une majuscule (jamais de chaîne vide).
function fallback(value: string) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

function lookup(dictionary: Record<string, string>, value: string) {
  return dictionary[value.trim().toLowerCase()] ?? fallback(value);
}

/** Groupe musculaire en français ("upper arms" → "Bras"). */
export function bodyPartLabel(value: string) {
  return lookup(BODY_PARTS, value);
}

/** Muscle en français ("latissimus dorsi" → "Grand dorsal"). */
export function muscleLabel(value: string) {
  return lookup(MUSCLES, value);
}

/** Matériel en français ("dumbbell" → "Haltère"). */
export function equipmentLabel(value: string) {
  return lookup(EQUIPMENTS, value);
}

/**
 * Liste de groupes musculaires traduits, sans doublon et dans l'ordre d'apparition
 * (ex. pour le bilan de fin de séance : ["chest", "upper arms", "chest"] → ["Pectoraux", "Bras"]).
 */
export function bodyPartLabels(values: Iterable<string>) {
  return Array.from(new Set(Array.from(values, bodyPartLabel)));
}
