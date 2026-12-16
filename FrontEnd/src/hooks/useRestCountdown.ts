import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

/**
 * Logique du minuteur de repos, partagée par RestTimer (écran /timer) et RestSheet
 * (panneau de repos de la séance). Reprise telle quelle de l'ancien RestTimer.
 *
 * Le chrono repose sur une heure de fin absolue plutôt que sur un compteur décrémenté :
 * si le navigateur met la page en pause (écran verrouillé), le temps restant est
 * simplement recalculé à partir de Date.now() au réveil.
 */
export function useRestCountdown(initialSeconds: number, onFinish?: () => void) {
  const [endAt, setEndAt] = useState(() => Date.now() + initialSeconds * 1000);
  // Temps restant figé pendant une pause (null quand le chrono tourne).
  const [pausedMs, setPausedMs] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  // Durée de référence de l'anneau : la durée initiale, agrandie si on ajoute du temps au-delà.
  const [totalMs, setTotalMs] = useState(initialSeconds * 1000);
  const finishedRef = useRef(false);

  const isRunning = pausedMs === null;
  const remainingMs = isRunning ? Math.max(0, endAt - now) : pausedMs;
  const secondsLeft = Math.ceil(remainingMs / 1000);

  useEffect(() => {
    if (!isRunning) return;

    const tick = () => setNow(Date.now());
    const interval = setInterval(tick, 250);

    // Au retour au premier plan, on rafraîchit immédiatement sans attendre le prochain tick.
    const onVisibilityChange = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") tick();
    };
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibilityChange);
    }

    return () => {
      clearInterval(interval);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
    };
  }, [isRunning]);

  // Si on ajoute du temps au-delà de la durée de départ, l'anneau repart de plein
  // (sa durée de référence suit le temps restant le plus long atteint).
  useEffect(() => {
    if (remainingMs > totalMs) setTotalMs(remainingMs);
  }, [remainingMs, totalMs]);

  useEffect(() => {
    if (secondsLeft === 0 && !finishedRef.current) {
      finishedRef.current = true;
      notifyEndOfRest();
      if (onFinish) onFinish();
    }
  }, [secondsLeft]);

  function notifyEndOfRest() {
    // Vibration (fonctionne sur web mobile + natif)
    if (Platform.OS === "web") {
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(400);
      }

      // Son simple via l'API Web Audio (bip généré, pas besoin de fichier externe)
      try {
        const AudioContextClass =
          (window as any).AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioContextClass();
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        oscillator.connect(gain);
        gain.connect(ctx.destination);
        oscillator.frequency.value = 880;
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        oscillator.start();
        oscillator.stop(ctx.currentTime + 0.3);
      } catch (e) {
        console.log("Son non disponible", e);
      }

      // Notification navigateur (nécessite la permission utilisateur)
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        new Notification("LoadUp", { body: "Pause terminée, pousse fainéant" });
      }
    }
  }

  function toggle() {
    const current = Date.now();
    if (isRunning) {
      setPausedMs(Math.max(0, endAt - current));
    } else {
      setEndAt(current + (pausedMs ?? 0));
      setPausedMs(null);
    }
    setNow(current);
  }

  function reset() {
    const current = Date.now();
    finishedRef.current = false;
    setEndAt(current + initialSeconds * 1000);
    setPausedMs(null);
    setTotalMs(initialSeconds * 1000);
    setNow(current);
  }

  function addTime(seconds: number) {
    const current = Date.now();
    if (isRunning) {
      setEndAt((prev) => Math.max(current, prev + seconds * 1000));
    } else {
      setPausedMs((prev) => Math.max(0, (prev ?? 0) + seconds * 1000));
    }
    setNow(current);
  }

  /** "Passer" : termine le repos tout de suite, sans bip ni vibration (on est déjà devant l'écran). */
  function skip() {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (onFinish) onFinish();
  }

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const display = `${minutes}:${seconds.toString().padStart(2, "0")}`;

  return {
    display,
    isRunning,
    remainingMs,
    totalMs,
    /** Part du repos restante, de 1 (début) à 0 (fin) : sert à vider l'anneau. */
    remainingRatio: totalMs > 0 ? Math.min(1, remainingMs / totalMs) : 0,
    toggle,
    reset,
    addTime,
    skip,
  };
}
