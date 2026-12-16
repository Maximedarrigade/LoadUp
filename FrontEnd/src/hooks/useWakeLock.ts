import { useEffect } from "react";
import { Platform } from "react-native";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";

// Identifiant de la demande "écran allumé" côté natif (expo-keep-awake).
const KEEP_AWAKE_TAG = "loadup-workout";

/**
 * Garde l'écran allumé tant que le composant qui l'utilise est affiché (écran de séance).
 *
 * - Web : API Screen Wake Lock du navigateur. Le navigateur relâche le verrou quand l'onglet
 *   passe en arrière-plan : on le redemande au retour au premier plan.
 * - Natif : expo-keep-awake.
 * Si ce n'est pas supporté (ancien navigateur, iPhone < iOS 16.4…) ou refusé (batterie faible),
 * on ignore silencieusement : aucune erreur visible pour l'utilisateur.
 */
export function useWakeLock() {
  useEffect(() => {
    if (Platform.OS !== "web") {
      activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
      return () => {
        deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
      };
    }

    // Typage minimal : l'API n'existe pas dans tous les navigateurs.
    type WakeLockSentinel = { release: () => Promise<void> };
    const wakeLock = (typeof navigator !== "undefined" ? (navigator as any).wakeLock : undefined) as
      | { request: (type: "screen") => Promise<WakeLockSentinel> }
      | undefined;
    if (!wakeLock) return;

    let sentinel: WakeLockSentinel | null = null;
    let disposed = false;

    async function acquire() {
      try {
        const lock = await wakeLock!.request("screen");
        // L'écran a pu être quitté pendant la demande : on relâche tout de suite.
        if (disposed) lock.release().catch(() => {});
        else sentinel = lock;
      } catch {
        // Refusé ou non supporté : on ne fait rien.
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible") acquire();
    }

    acquire();
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      sentinel?.release().catch(() => {});
      sentinel = null;
    };
  }, []);
}
