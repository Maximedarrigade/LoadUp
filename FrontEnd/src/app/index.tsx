import { useCallback, useEffect, useState } from "react";
import { View, Text, ActivityIndicator, StyleSheet } from "react-native";
import Animated, { useAnimatedRef } from "react-native-reanimated";
import Sortable, { type SortableGridDragEndParams } from "react-native-sortables";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "@/store/authStore";
import { getPrograms, deleteProgram, reorderPrograms } from "@/api/programs";
import { getStreak, getWeekSummary, type WeekSummary } from "@/api/streak";
import { finishWorkoutSession, getCurrentWorkoutSession } from "@/api/workouts";
import { clearActiveWorkout, loadActiveWorkout, type ActiveWorkout } from "@/store/activeWorkout";
import { confirmAction } from "@/utils/confirm";
import StreakBadge from "@/components/StreakBadge";
import IronButton from "@/components/IronButton";
import PressableScale from "@/components/ui/PressableScale";
import GradientFill from "@/components/ui/GradientFill";
import Reveal from "@/components/ui/Reveal";
import AnimatedNumber from "@/components/ui/AnimatedNumber";
import { Colors, FontFamily, Radii, Surfaces, ButtonMinHeight } from "@/theme";

type Program = {
  id: string;
  name: string;
  description: string | null;
};

// Volume arrondi au kilo, avec séparateur de milliers : 12450 → "12 450".
function formatVolume(volume: number) {
  return Math.round(volume)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, "\u202F");
}

export default function HomeScreen() {
  const { user, isHydrated, hydrate } = useAuthStore();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loadingPrograms, setLoadingPrograms] = useState(true);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkout | null>(null);
  const [weekSummary, setWeekSummary] = useState<WeekSummary | null>(null);
  const [reorderError, setReorderError] = useState("");
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  useEffect(() => {
    hydrate();
  }, []);

  useEffect(() => {
    if (isHydrated && !user) {
      router.replace("/login");
    }
  }, [isHydrated, user]);

  const loadPrograms = useCallback(async () => {
    try {
      const data = await getPrograms();
      setPrograms(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingPrograms(false);
    }
  }, []);

  const loadStreak = useCallback(async () => {
    try {
      const data = await getStreak();
      setCurrentStreak(data.currentStreak);
    } catch (error) {
      console.error(error);
    }
  }, []);

  const loadWeekSummary = useCallback(async () => {
    try {
      setWeekSummary(await getWeekSummary());
    } catch (error) {
      console.error(error);
    }
  }, []);

  // Séance démarrée mais pas terminée (appli fermée en cours de route) : on propose de la reprendre.
  const loadActiveWorkoutBanner = useCallback(async () => {
    const local = await loadActiveWorkout();
    if (!local) {
      setActiveWorkout(null);
      return;
    }
    try {
      const session = await getCurrentWorkoutSession();
      if (!session || session.id !== local.sessionId) {
        await clearActiveWorkout();
        setActiveWorkout(null);
        return;
      }
    } catch (error) {
      // Hors ligne : on se fie à l'état local et on propose quand même la reprise.
      console.error(error);
    }
    setActiveWorkout(local);
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (user) {
        loadPrograms();
        loadStreak();
        loadActiveWorkoutBanner();
        loadWeekSummary();
      }
    }, [user, loadPrograms, loadStreak, loadActiveWorkoutBanner, loadWeekSummary])
  );

  function handleAbandonWorkout() {
    if (!activeWorkout) return;
    const { sessionId } = activeWorkout;
    confirmAction(
      "Abandonner la séance en cours ?",
      "Les séries déjà validées restent enregistrées.",
      async () => {
        try {
          await finishWorkoutSession(sessionId);
        } catch (error) {
          // Sans réseau, la séance sera clôturée côté API au prochain démarrage de séance.
          console.error(error);
        }
        await clearActiveWorkout();
        setActiveWorkout(null);
      },
      "Abandonner"
    );
  }

  // Glisser-déposer : on affiche le nouvel ordre tout de suite, puis on l'enregistre.
  // En cas d'échec, on recharge la liste depuis l'API pour revenir à l'ordre enregistré.
  async function handleProgramsDragEnd({ data }: SortableGridDragEndParams<Program>) {
    if (data === programs) return;
    setPrograms(data);
    setReorderError("");
    try {
      await reorderPrograms(data.map((program) => program.id));
    } catch (error) {
      console.error(error);
      setReorderError("Nouvel ordre non enregistré. Réessaie.");
      loadPrograms();
    }
  }

  async function confirmDelete(id: string) {
    try {
      await deleteProgram(id);
      setConfirmingId(null);
      loadPrograms();
    } catch (error) {
      console.error(error);
    }
  }

  // Iron Log 2.0 : chaque carte apparaît en cascade, après les 5 blocs du haut de l'écran.
  const renderProgram = ({ item, index }: { item: Program; index: number }) => (
    <Reveal index={5 + index} style={styles.card}>
      {confirmingId === item.id ? (
        <View>
          <Text style={styles.confirmText}>
            Supprimer "{item.name}" ? Cette action est irréversible.
          </Text>
          <View style={styles.confirmActions}>
            <PressableScale
              style={styles.cancelButton}
              onPress={() => setConfirmingId(null)}
            >
              <Text style={styles.cancelButtonText}>Annuler</Text>
            </PressableScale>
            <PressableScale
              style={styles.confirmButton}
              onPress={() => confirmDelete(item.id)}
            >
              <Text style={styles.confirmButtonText}>Confirmer</Text>
            </PressableScale>
          </View>
        </View>
      ) : (
        <>
          <View style={styles.cardHeader}>
            {programs.length > 1 ? (
              <Sortable.Handle>
                <View style={styles.dragHandle}>
                  <Ionicons name="reorder-three" size={24} color={Colors.muted} />
                </View>
              </Sortable.Handle>
            ) : null}
            <PressableScale
              style={{ flex: 1 }}
              scaleTo={0.98}
              onPress={() => router.push(`/programs/${item.id}`)}
            >
              <Text style={styles.cardTitle}>{item.name}</Text>
              {item.description ? (
                <Text style={styles.cardDescription}>{item.description}</Text>
              ) : null}
            </PressableScale>
          </View>

          <View style={styles.cardActions}>
            <PressableScale
              style={styles.iconButton}
              onPress={() =>
                router.push({
                  pathname: "/edit-program",
                  params: {
                    id: item.id,
                    currentName: item.name,
                    currentDescription: item.description || "",
                  },
                })
              }
            >
              <Ionicons name="pencil" size={18} color={Colors.ink} />
            </PressableScale>

            <PressableScale
              style={styles.iconButton}
              onPress={() => setConfirmingId(item.id)}
            >
              <Ionicons name="trash" size={18} color={Colors.accent} />
            </PressableScale>
          </View>
        </>
      )}
    </Reveal>
  );

  if (!isHydrated || loadingPrograms) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  return (
    // Pas de couleur de fond : on laisse voir le fond commun (lueur + grain).
    <View style={{ flex: 1 }}>
      <View style={styles.container}>
        <Reveal index={0}>
          <Text style={styles.title}>Bonjour {user?.name}</Text>
        </Reveal>
        <Reveal index={1}>
          <StreakBadge currentStreak={currentStreak} />
        </Reveal>

        {activeWorkout ? (
          // Carte mise en avant : fond en dégradé principal, texte foncé.
          <Reveal index={2} style={styles.resumeCard}>
            <GradientFill radius={Radii.card} />
            <Text style={styles.resumeLabel}>Séance en cours</Text>
            <Text style={[styles.cardTitle, styles.resumeTitle]}>{activeWorkout.dayName}</Text>
            <Text style={styles.resumeProgress}>
              {activeWorkout.exerciseIndex >= activeWorkout.queue.length
                ? "Toutes les séries sont faites"
                : `Exercice ${activeWorkout.exerciseIndex + 1}/${activeWorkout.queue.length} · Série ${activeWorkout.setIndex}`}
            </Text>
            <IronButton
              label="Reprendre la séance en cours"
              onPress={() => router.push("/log-workout")}
              style={styles.resumeButton}
              variant="dark"
            />
            <PressableScale onPress={handleAbandonWorkout} style={styles.resumeAbandon} hitSlop={8}>
              <Text style={styles.resumeAbandonText}>Abandonner</Text>
            </PressableScale>
          </Reveal>
        ) : null}

        <Reveal index={3} style={styles.sectionLabelRow}>
          <Text style={styles.sectionLabel}>Cette semaine</Text>
          <View style={styles.sectionLine} />
        </Reveal>

        {/* Chiffres clés de la semaine : ils défilent de 0 jusqu'à leur valeur. */}
        <Reveal index={3} style={styles.weekRow}>
          <View style={styles.weekTile}>
            {weekSummary ? (
              <AnimatedNumber value={weekSummary.sessionCount} style={styles.weekValue} />
            ) : (
              <Text style={styles.weekValue}>–</Text>
            )}
            <Text style={styles.weekLabel}>
              {weekSummary?.sessionCount === 1 ? "Séance" : "Séances"}
            </Text>
          </View>
          <View style={styles.weekTile}>
            <Text style={styles.weekValue} numberOfLines={1} adjustsFontSizeToFit>
              {weekSummary ? (
                <AnimatedNumber value={weekSummary.totalVolume} format={formatVolume} />
              ) : (
                "–"
              )}
              <Text style={styles.weekUnit}> kg</Text>
            </Text>
            <Text style={styles.weekLabel}>Volume soulevé</Text>
          </View>
        </Reveal>

        <Reveal index={4} style={styles.sectionLabelRow}>
          <Text style={styles.sectionLabel}>Mes programmes</Text>
          <View style={styles.sectionLine} />
        </Reveal>

        {reorderError ? <Text style={styles.reorderError}>{reorderError}</Text> : null}

        <Animated.ScrollView ref={scrollRef} contentContainerStyle={{ paddingBottom: 90 }}>
          {programs.length === 0 ? (
            <Text style={styles.empty}>Aucun programme pour l'instant.</Text>
          ) : (
            <Sortable.Grid
              columns={1}
              rowGap={12}
              data={programs}
              keyExtractor={(item) => item.id}
              renderItem={renderProgram}
              onDragEnd={handleProgramsDragEnd}
              scrollableRef={scrollRef}
              customHandle
            />
          )}
        </Animated.ScrollView>
      </View>

      <View style={styles.addButtonWrap}>
        <IronButton label="+ Nouveau programme" onPress={() => router.push("/new-program")} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 24,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontFamily: FontFamily.headingBold,
    fontSize: 28,
    textTransform: "uppercase",
    color: Colors.ink,
    marginBottom: 14,
  },
  sectionLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  sectionLabel: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: Colors.muted,
  },
  sectionLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.line,
  },
  addButtonWrap: {
    padding: 20,
    paddingTop: 0,
    paddingBottom: 4,
  },
  weekRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  weekTile: {
    ...Surfaces.card,
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 14,
    gap: 4,
  },
  weekValue: {
    fontFamily: FontFamily.monoBold,
    fontSize: 26,
    color: Colors.ink,
    fontVariant: ["tabular-nums"],
  },
  weekUnit: {
    fontFamily: FontFamily.mono,
    fontSize: 14,
    color: Colors.muted,
  },
  weekLabel: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.muted,
  },
  // Carte "Séance en cours" : le dégradé (GradientFill) est dessiné dessous, texte foncé.
  resumeCard: {
    ...Surfaces.card,
    backgroundColor: Colors.accent, // couleur de secours si le dégradé ne s'affiche pas
    borderWidth: 0,
    padding: 18,
    marginBottom: 20,
  },
  resumeLabel: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: Colors.onAccent,
    opacity: 0.75,
    marginBottom: 4,
  },
  resumeTitle: {
    color: Colors.onAccent,
  },
  resumeProgress: {
    fontFamily: FontFamily.mono,
    fontSize: 13,
    color: Colors.onAccent,
    opacity: 0.8,
    marginTop: 4,
  },
  resumeButton: {
    marginTop: 14,
  },
  resumeAbandon: {
    alignItems: "center",
    paddingTop: 12,
  },
  resumeAbandonText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 14,
    color: Colors.onAccent,
    opacity: 0.8,
  },
  card: {
    ...Surfaces.card,
    padding: 16,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dragHandle: {
    paddingVertical: 4,
    paddingRight: 4,
  },
  reorderError: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 13,
    color: Colors.danger,
    marginBottom: 8,
  },
  cardTitle: {
    fontFamily: FontFamily.headingSemiBold,
    fontSize: 18,
    textTransform: "uppercase",
    color: Colors.ink,
  },
  cardDescription: {
    fontFamily: FontFamily.body,
    fontSize: 14,
    color: Colors.muted,
    marginTop: 4,
  },
  cardActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    justifyContent: "flex-end",
  },
  iconButton: {
    ...Surfaces.iconButton,
  },
  confirmText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 14,
    color: Colors.accent,
  },
  confirmActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  cancelButton: {
    ...Surfaces.buttonSecondary,
    flex: 1,
  },
  cancelButtonText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 14,
    color: Colors.ink,
  },
  confirmButton: {
    flex: 1,
    minHeight: ButtonMinHeight,
    backgroundColor: Colors.accent,
    borderRadius: Radii.button,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmButtonText: {
    fontFamily: FontFamily.bodyBold,
    fontSize: 14,
    color: Colors.onAccent,
  },
  empty: {
    fontFamily: FontFamily.body,
    textAlign: "center",
    color: Colors.muted,
    marginTop: 40,
  },
});
