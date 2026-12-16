import { useEffect, useRef, useState } from "react";
import { Text, type StyleProp, type TextStyle } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { Motion } from "@/theme";

type AnimatedNumberProps = {
  value: number;
  /** Mise en forme du nombre affiché (arrondi, séparateur de milliers…). */
  format?: (value: number) => string;
  style?: StyleProp<TextStyle>;
};

// Décélération douce : rapide au début, ralentit en arrivant sur la valeur.
function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Chiffre clé qui "défile" jusqu'à sa valeur (0 → valeur à l'ouverture, puis
 * ancienne → nouvelle valeur si la donnée change).
 * Animation ponctuelle (< 1 s, via requestAnimationFrame), jamais en boucle.
 * Avec "Réduire les animations" activé, la valeur finale s'affiche directement.
 */
export default function AnimatedNumber({
  value,
  format = (v) => String(Math.round(v)),
  style,
}: AnimatedNumberProps) {
  const reduceMotion = useReducedMotion();
  const [displayed, setDisplayed] = useState(reduceMotion ? value : 0);
  // Dernière valeur affichée : point de départ de la prochaine animation.
  const fromRef = useRef(reduceMotion ? value : 0);

  useEffect(() => {
    if (reduceMotion) {
      fromRef.current = value;
      setDisplayed(value);
      return;
    }

    const from = fromRef.current;
    const start = Date.now();
    let frame = 0;

    const tick = () => {
      const progress = Math.min((Date.now() - start) / Motion.countDuration, 1);
      const current = from + (value - from) * easeOutCubic(progress);
      fromRef.current = current;
      setDisplayed(current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [value, reduceMotion]);

  return <Text style={style}>{format(displayed)}</Text>;
}
