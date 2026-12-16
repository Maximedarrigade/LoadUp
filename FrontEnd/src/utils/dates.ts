/**
 * Petits calculs de dates pour les statistiques, toujours dans le fuseau du téléphone
 * (le serveur reçoit des bornes déjà calculées, comme pour "Cette semaine" sur l'accueil).
 */

/** Lundi 0 h de la semaine de `date`. */
export function startOfWeek(date = new Date()) {
  const d = new Date(date);
  const daysSinceMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - daysSinceMonday);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Premier jour du mois de `date`, 0 h. */
export function startOfMonth(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

/** Même jour décalé de `months` mois (utilisé sur un 1er du mois, donc sans débordement). */
export function addMonths(date: Date, months: number) {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

export function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/** Clé "AAAA-MM-JJ" du jour local (pour comparer des jours sans tenir compte de l'heure). */
export function dayKey(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "décembre 2026" */
export function monthLabel(date: Date) {
  return date.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
}

/** "12 déc." */
export function shortDate(date: Date) {
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

/** Durée cumulée lisible : "45 min", "3 h 20". */
export function formatTotalDuration(ms: number) {
  const totalMinutes = Math.round(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours} h ${String(minutes).padStart(2, "0")}` : `${minutes} min`;
}
