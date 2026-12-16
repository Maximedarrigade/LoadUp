import { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { applyProgramTemplate, getWorkoutTemplates, type TemplateProgram } from "@/api/templates";
import IronButton from "@/components/IronButton";
import PressableScale from "@/components/ui/PressableScale";
import GradientFill from "@/components/ui/GradientFill";
import Reveal from "@/components/ui/Reveal";
import { Colors, FontFamily, Radii, Surfaces } from "@/theme";

/**
 * Premier lancement guidé (Iron Log 2.0, étape 3).
 * Ouvert UNIQUEMENT juste après l'inscription (écran register) : un compte existant n'y passe
 * jamais, même sans programme. Rien n'est enregistré côté serveur à part le programme ajouté.
 * 3 questions (objectif, niveau, séances par semaine) → un des 4 programmes prêts proposé,
 * bouton pour l'ajouter, lien "Passer" pour aller directement à l'accueil.
 */

type Goal = "muscle" | "strength" | "fat" | "fitness";
type Level = "beginner" | "intermediate" | "advanced";

const GOALS: { value: Goal; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: "muscle", label: "Prendre du muscle", icon: "barbell" },
  { value: "strength", label: "Gagner en force", icon: "flash" },
  { value: "fat", label: "Perdre du gras", icon: "flame" },
  { value: "fitness", label: "Garder la forme", icon: "heart" },
];

const LEVELS: { value: Level; label: string; hint: string }[] = [
  { value: "beginner", label: "Débutant", hint: "Moins de 6 mois de musculation" },
  { value: "intermediate", label: "Intermédiaire", hint: "6 mois à 2 ans" },
  { value: "advanced", label: "Confirmé", hint: "Plus de 2 ans" },
];

const FREQUENCIES = [2, 3, 4, 5];

// Conseils affichés avec le programme proposé, selon l'objectif.
const GOAL_ADVICE: Record<Goal, string> = {
  muscle: "Vise 8 à 12 répétitions avec 60 à 90 s de repos, et augmente la charge quand toutes les séries deviennent faciles.",
  strength: "Sur les gros mouvements, vise 3 à 6 répétitions lourdes avec 2 à 3 min de repos.",
  fat: "Garde des charges lourdes pour préserver ton muscle, ajoute 2 à 3 séances de cardio léger et suis tes repas dans l'onglet Nutrition.",
  fitness: "Vise 10 à 15 répétitions avec des repos courts : la régularité compte plus que la charge.",
};

/**
 * Programme prêt proposé (identifiants de BackEnd/data/workout-templates.json) :
 * 2–3 séances → Full body 3 jours ; 4 → Haut/Bas (débutant) ou Push/Pull/Legs + Rappel ;
 * 5 → Haut/Bas (débutant) ou Split 5 jours.
 */
function recommendTemplate(level: Level, perWeek: number) {
  if (perWeek <= 3) return "full-body-3-jours";
  if (level === "beginner") return "haut-bas";
  return perWeek === 4 ? "push-pull-legs-rappel" : "split-5-jours";
}

// Précision affichée quand le programme ne correspond pas exactement au nombre de séances choisi.
function frequencyNote(templateId: string, level: Level, perWeek: number) {
  if (perWeek === 2) return "Avec 2 séances par semaine, enchaîne les séances A, B puis C, et recommence.";
  if (perWeek === 5 && level === "beginner" && templateId === "haut-bas")
    return "Pour débuter, 4 séances suffisent : ta 5e séance peut être du cardio léger.";
  return null;
}

export default function OnboardingScreen() {
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [level, setLevel] = useState<Level | null>(null);
  const [perWeek, setPerWeek] = useState<number | null>(null);
  const [templates, setTemplates] = useState<TemplateProgram[]>([]);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  // Les programmes prêts sont chargés dès l'ouverture, pour afficher le résultat sans attente.
  useEffect(() => {
    getWorkoutTemplates()
      .then((data) => setTemplates(data.programs))
      .catch((err) => console.error(err));
  }, []);

  function skip() {
    router.replace("/");
  }

  async function addProgram(templateId: string) {
    setError("");
    setAdding(true);
    try {
      const { programId } = await applyProgramTemplate(templateId);
      router.replace(`/programs/${programId}`);
    } catch (err) {
      console.error(err);
      setError("Programme non ajouté. Vérifie ta connexion et réessaie.");
      setAdding(false);
    }
  }

  const recommendedId = level && perWeek ? recommendTemplate(level, perWeek) : null;
  const recommended = templates.find((t) => t.id === recommendedId) ?? null;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {/* Avancement : 3 questions puis le résultat. */}
      <View style={styles.dots}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.dot, i <= step && styles.dotActive]} />
        ))}
      </View>

      {/* key={step} : chaque étape rejoue l'apparition en cascade. */}
      <View key={step} style={styles.step}>
        {step === 0 ? (
          <>
            <Reveal index={0}>
              <Text style={styles.kicker}>Bienvenue 👋</Text>
              <Text style={styles.title}>Quel est ton objectif ?</Text>
            </Reveal>
            {GOALS.map((option, i) => (
              <Reveal key={option.value} index={1 + i}>
                <Choice
                  label={option.label}
                  icon={option.icon}
                  selected={goal === option.value}
                  onPress={() => {
                    setGoal(option.value);
                    setStep(1);
                  }}
                />
              </Reveal>
            ))}
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Reveal index={0}>
              <Text style={styles.title}>Ton niveau ?</Text>
            </Reveal>
            {LEVELS.map((option, i) => (
              <Reveal key={option.value} index={1 + i}>
                <Choice
                  label={option.label}
                  hint={option.hint}
                  selected={level === option.value}
                  onPress={() => {
                    setLevel(option.value);
                    setStep(2);
                  }}
                />
              </Reveal>
            ))}
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Reveal index={0}>
              <Text style={styles.title}>Combien de séances par semaine ?</Text>
            </Reveal>
            <Reveal index={1} style={styles.frequencyRow}>
              {FREQUENCIES.map((value) => {
                const selected = perWeek === value;
                return (
                  <PressableScale
                    key={value}
                    style={[styles.frequency, selected && styles.frequencySelected]}
                    onPress={() => {
                      setPerWeek(value);
                      setStep(3);
                    }}
                    accessibilityLabel={`${value} séances par semaine`}
                  >
                    {selected ? <GradientFill radius={Radii.button} /> : null}
                    <Text style={[styles.frequencyText, selected && styles.frequencyTextSelected]}>{value}</Text>
                  </PressableScale>
                );
              })}
            </Reveal>
          </>
        ) : null}

        {step === 3 && goal && level && perWeek && recommendedId ? (
          <>
            <Reveal index={0}>
              <Text style={styles.kicker}>Notre proposition</Text>
              <Text style={styles.title}>{recommended?.name ?? "Programme prêt"}</Text>
            </Reveal>
            <Reveal index={1} style={styles.card}>
              {recommended ? (
                <>
                  <Text style={styles.description}>{recommended.description}</Text>
                  <Text style={styles.days}>
                    {recommended.days.length} jours · {recommended.days.map((day) => day.name).join(" · ")}
                  </Text>
                </>
              ) : (
                <Text style={styles.description}>Programmes prêts indisponibles pour le moment.</Text>
              )}
              {frequencyNote(recommendedId, level, perWeek) ? (
                <Text style={styles.note}>{frequencyNote(recommendedId, level, perWeek)}</Text>
              ) : null}
            </Reveal>
            <Reveal index={2} style={styles.card}>
              <View style={styles.adviceHeader}>
                <Ionicons name="bulb-outline" size={16} color={Colors.flame} />
                <Text style={styles.adviceTitle}>Conseil</Text>
              </View>
              <Text style={styles.description}>{GOAL_ADVICE[goal]}</Text>
            </Reveal>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Reveal index={3}>
              <IronButton
                label="Ajouter ce programme"
                onPress={() => addProgram(recommendedId)}
                loading={adding}
                disabled={!recommended}
              />
            </Reveal>
          </>
        ) : null}
      </View>

      {/* Navigation : retour à la question précédente, ou passer directement à l'accueil. */}
      <View style={styles.footer}>
        {step > 0 ? (
          <PressableScale onPress={() => setStep((s) => s - 1)} hitSlop={8} accessibilityLabel="Question précédente">
            <Text style={styles.link}>← Retour</Text>
          </PressableScale>
        ) : (
          <View />
        )}
        <PressableScale onPress={skip} hitSlop={8}>
          <Text style={styles.link}>Passer</Text>
        </PressableScale>
      </View>
    </ScrollView>
  );
}

/** Carte de réponse (une ligne, icône facultative, sélection en dégradé). */
function Choice({
  label,
  hint,
  icon,
  selected,
  onPress,
}: {
  label: string;
  hint?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      style={[styles.choice, selected && styles.choiceSelected]}
      scaleTo={0.98}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
    >
      {selected ? <GradientFill radius={Radii.button} /> : null}
      {icon ? <Ionicons name={icon} size={22} color={selected ? Colors.onAccent : Colors.accent} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={[styles.choiceLabel, selected && styles.choiceLabelSelected]}>{label}</Text>
        {hint ? <Text style={[styles.choiceHint, selected && styles.choiceLabelSelected]}>{hint}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={selected ? Colors.onAccent : Colors.muted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    padding: 20,
    paddingTop: 24,
    paddingBottom: 32,
    gap: 20,
  },
  dots: {
    flexDirection: "row",
    gap: 6,
  },
  dot: {
    flex: 1,
    height: 4,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface2,
  },
  dotActive: {
    backgroundColor: Colors.accent,
  },
  step: {
    gap: 12,
  },
  kicker: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 13,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.flame,
    marginBottom: 4,
  },
  title: {
    fontFamily: FontFamily.headingBold,
    fontSize: 28,
    textTransform: "uppercase",
    color: Colors.ink,
    marginBottom: 6,
  },
  choice: {
    ...Surfaces.card,
    borderRadius: Radii.button,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  choiceSelected: {
    borderColor: "transparent",
    backgroundColor: Colors.accent, // couleur de secours sous le dégradé
  },
  choiceLabel: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 16,
    color: Colors.ink,
  },
  choiceLabelSelected: {
    color: Colors.onAccent,
  },
  choiceHint: {
    fontFamily: FontFamily.body,
    fontSize: 13,
    color: Colors.muted,
    marginTop: 2,
  },
  frequencyRow: {
    flexDirection: "row",
    gap: 10,
  },
  frequency: {
    ...Surfaces.card,
    flex: 1,
    height: 72,
    borderRadius: Radii.button,
    alignItems: "center",
    justifyContent: "center",
  },
  frequencySelected: {
    borderColor: "transparent",
    backgroundColor: Colors.accent,
  },
  frequencyText: {
    fontFamily: FontFamily.monoBold,
    fontSize: 28,
    color: Colors.ink,
  },
  frequencyTextSelected: {
    color: Colors.onAccent,
  },
  card: {
    ...Surfaces.card,
    padding: 16,
    gap: 8,
  },
  description: {
    fontFamily: FontFamily.body,
    fontSize: 15,
    lineHeight: 21,
    color: Colors.ink,
  },
  days: {
    fontFamily: FontFamily.mono,
    fontSize: 13,
    color: Colors.muted,
  },
  note: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 13,
    color: Colors.flame,
  },
  adviceHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  adviceTitle: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.flame,
  },
  error: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 13,
    color: Colors.danger,
    textAlign: "center",
  },
  footer: {
    marginTop: "auto",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  link: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 15,
    color: Colors.muted,
  },
});
