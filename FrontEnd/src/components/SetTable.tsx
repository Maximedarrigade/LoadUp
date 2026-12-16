import { useEffect, useRef } from "react";
import { View, Text, TextInput, StyleSheet, ActivityIndicator, Keyboard } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import PressableScale from "@/components/ui/PressableScale";
import GradientFill from "@/components/ui/GradientFill";
import { formatWeight } from "@/utils/sessionStats";
import { Colors, FontFamily, Motion, Radii, Surfaces } from "@/theme";

export type DoneSet = { weightUsed: number; repsDone: number };

type SetTableProps = {
  /** Nombre de séries prévues pour l'exercice. */
  targetSets: number;
  /** Numéro de la prochaine série à faire (la seule modifiable / validable), null si tout est fait. */
  activeSetIndex: number | null;
  /** Séries déjà validées dans la séance, par numéro de série. */
  doneSets: Map<number, DoneSet>;
  /** Texte de la colonne "Précédent" pour une série (dernière séance), null → tiret. */
  previousFor: (setIndex: number) => string | null;
  /** Poids / répétitions saisis pour la série active. */
  weight: string;
  reps: string;
  onChangeWeight: (value: string) => void;
  onChangeReps: (value: string) => void;
  /** Objectif de répétitions (placeholder "Obj. N"). */
  targetReps?: number;
  /** ✓ affiché "plein" seulement si poids, répétitions et ressenti sont renseignés (sinon grisé :
   * un tap affiche alors ce qui manque, via onValidate). */
  canValidate: boolean;
  /** Série en cours d'envoi à l'API (affiche un indicateur sur son ✓). */
  busySetIndex: number | null;
  onValidate: () => void;
  /** Re-tap sur le ✓ d'une série validée : annule la validation. */
  onUnvalidate: (setIndex: number) => void;
  /** Exercice à la barre : ouvre le calculateur de disques (bouton dans la colonne "kg"). */
  onOpenPlates?: () => void;
};

/**
 * Tableau des séries d'un exercice : Série | Précédent | kg | Reps | ✓.
 * - Séries validées : ligne légèrement teintée, ✓ plein ; re-tap → annulation.
 * - Série active : champs poids / répétitions ; ✓ grisé tant que tout n'est pas rempli
 *   (le ressenti, obligatoire, est choisi sous le tableau).
 * - Séries suivantes : estompées, non modifiables (les séries se font dans l'ordre).
 */
export default function SetTable(props: SetTableProps) {
  const { targetSets, activeSetIndex, doneSets } = props;
  const repsInputRef = useRef<TextInput>(null);
  const rows = Array.from({ length: targetSets }, (_, i) => i + 1);

  return (
    <View style={styles.table}>
      {/* En-tête des colonnes. */}
      <View style={styles.headerRow}>
        <Text style={[styles.headerCell, styles.colSet]}>Série</Text>
        <Text style={[styles.headerCell, styles.colPrevious]}>Précédent</Text>
        {props.onOpenPlates ? (
          // Bouton "disques" à côté du poids, seulement pour les exercices à la barre.
          <View style={styles.colWeight}>
            <PressableScale
              style={styles.platesButton}
              onPress={props.onOpenPlates}
              accessibilityLabel="Calculateur de disques"
              hitSlop={6}
            >
              <Ionicons name="disc-outline" size={14} color={Colors.accent} />
              <Text style={[styles.headerCell, styles.platesText]}>kg</Text>
            </PressableScale>
          </View>
        ) : (
          <Text style={[styles.headerCell, styles.colWeight]}>kg</Text>
        )}
        <Text style={[styles.headerCell, styles.colReps]}>Reps</Text>
        <View style={styles.colCheck} />
      </View>

      {rows.map((setIndex) => {
        const done = doneSets.get(setIndex);
        const isActive = !done && setIndex === activeSetIndex;
        const previous = props.previousFor(setIndex);

        return (
          <View
            key={setIndex}
            style={[styles.row, done && styles.rowDone, isActive && styles.rowActive, !done && !isActive && styles.rowLater]}
          >
            <Text style={[styles.cell, styles.colSet, styles.setNumber]}>{setIndex}</Text>
            <Text style={[styles.cell, styles.colPrevious, styles.previous]} numberOfLines={1}>
              {previous ?? "–"}
            </Text>

            {done ? (
              <>
                <Text style={[styles.cell, styles.colWeight, styles.value]}>{formatWeight(done.weightUsed)}</Text>
                <Text style={[styles.cell, styles.colReps, styles.value]}>{done.repsDone}</Text>
              </>
            ) : isActive ? (
              <>
                <TextInput
                  style={[styles.input, styles.colWeight]}
                  value={props.weight}
                  onChangeText={props.onChangeWeight}
                  placeholder="0"
                  placeholderTextColor={Colors.muted}
                  keyboardType="decimal-pad"
                  returnKeyType="next"
                  onSubmitEditing={() => repsInputRef.current?.focus()}
                  accessibilityLabel={`Poids de la série ${setIndex}`}
                />
                <TextInput
                  ref={repsInputRef}
                  style={[styles.input, styles.colReps]}
                  value={props.reps}
                  onChangeText={props.onChangeReps}
                  placeholder={props.targetReps ? `${props.targetReps}` : "0"}
                  placeholderTextColor={Colors.muted}
                  keyboardType="number-pad"
                  returnKeyType="done"
                  onSubmitEditing={() => Keyboard.dismiss()}
                  accessibilityLabel={`Répétitions de la série ${setIndex}`}
                />
              </>
            ) : (
              <>
                <Text style={[styles.cell, styles.colWeight, styles.placeholder]}>–</Text>
                <Text style={[styles.cell, styles.colReps, styles.placeholder]}>–</Text>
              </>
            )}

            <View style={styles.colCheck}>
              <CheckButton
                checked={!!done}
                enabled={!!done || isActive}
                dimmed={isActive && !props.canValidate}
                visible={!!done || isActive}
                busy={props.busySetIndex === setIndex}
                onPress={() => (done ? props.onUnvalidate(setIndex) : props.onValidate())}
                label={done ? `Annuler la série ${setIndex}` : `Valider la série ${setIndex}`}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

/**
 * Bouton ✓ d'une ligne. Quand la série devient validée, il fait un petit rebond
 * (grossit puis revient avec un ressort) ; sans animation si "Réduire les animations" est activé.
 */
function CheckButton({
  checked,
  enabled,
  dimmed,
  visible,
  busy,
  onPress,
  label,
}: {
  checked: boolean;
  enabled: boolean;
  dimmed?: boolean;
  visible: boolean;
  busy: boolean;
  onPress: () => void;
  label: string;
}) {
  const scale = useSharedValue(1);
  const wasChecked = useRef(checked);

  useEffect(() => {
    // Rebond uniquement au passage "non validée → validée".
    if (checked && !wasChecked.current) {
      scale.value = withSequence(
        withTiming(1.25, { duration: 120, reduceMotion: Motion.reduceMotion }),
        withSpring(1, { ...Motion.spring, reduceMotion: Motion.reduceMotion })
      );
    }
    wasChecked.current = checked;
  }, [checked]);

  const bounceStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  if (!visible) return <View style={[styles.check, styles.checkHidden]} />;

  return (
    <Animated.View style={bounceStyle}>
      <PressableScale
        style={[styles.check, checked ? styles.checkOn : styles.checkOff, (!enabled || dimmed) && styles.checkDisabled]}
        onPress={onPress}
        disabled={!enabled || busy}
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled: !enabled }}
        accessibilityLabel={label}
        hitSlop={6}
      >
        {checked ? <GradientFill radius={Radii.md} /> : null}
        {busy ? (
          <ActivityIndicator size="small" color={checked ? Colors.onAccent : Colors.accent} />
        ) : (
          <Ionicons name="checkmark" size={22} color={checked ? Colors.onAccent : Colors.muted} />
        )}
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  table: {
    alignSelf: "stretch",
    gap: 6,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
  },
  headerCell: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.muted,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: Radii.button,
    borderWidth: 1,
    borderColor: "transparent",
  },
  // Série validée : légère teinte orange.
  rowDone: {
    backgroundColor: Colors.accentSoft,
  },
  // Série à faire maintenant : carte mise en avant.
  rowActive: {
    ...Surfaces.card,
    borderRadius: Radii.button,
  },
  // Séries suivantes : estompées.
  rowLater: {
    opacity: 0.45,
  },
  // Largeurs des colonnes (identiques pour l'en-tête et les lignes).
  colSet: { width: 36, textAlign: "center" },
  colPrevious: { flex: 1 },
  colWeight: { width: 68, textAlign: "center" },
  colReps: { width: 56, textAlign: "center" },
  colCheck: { width: 44, alignItems: "center" },
  cell: {
    fontFamily: FontFamily.mono,
    fontSize: 15,
    color: Colors.ink,
  },
  setNumber: {
    fontFamily: FontFamily.monoBold,
    color: Colors.muted,
  },
  previous: {
    fontSize: 13,
    color: Colors.muted,
  },
  value: {
    fontFamily: FontFamily.monoBold,
    fontVariant: ["tabular-nums"],
  },
  placeholder: {
    color: Colors.muted,
  },
  input: {
    ...Surfaces.input,
    paddingVertical: 8,
    paddingHorizontal: 4,
    fontFamily: FontFamily.monoBold,
    fontSize: 17,
    color: Colors.ink,
  },
  check: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  checkOff: {
    backgroundColor: Colors.surface2,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  checkOn: {
    backgroundColor: Colors.accent, // couleur de secours sous le dégradé
  },
  checkDisabled: {
    opacity: 0.4,
  },
  checkHidden: {
    opacity: 0,
  },
  // Petite pastille "◎ kg" qui ouvre le calculateur de disques.
  platesButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    alignSelf: "center",
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: Radii.pill,
    backgroundColor: Colors.accentSoft,
  },
  platesText: {
    color: Colors.accent,
  },
});
