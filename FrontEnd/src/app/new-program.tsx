import { View, Text, ScrollView, StyleSheet } from "react-native";
import { router, type Href } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import PressableScale from "@/components/ui/PressableScale";
import Reveal from "@/components/ui/Reveal";
import { Colors, FontFamily, Surfaces } from "@/theme";

type Choice = {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  href: Href;
};

const CHOICES: Choice[] = [
  {
    title: "Créer mon programme",
    description: "Je choisis mes exercices moi-même.",
    icon: "create-outline",
    href: "/create-program",
  },
  {
    title: "Ajouter une séance prête",
    description: "Une séance déjà remplie, à mettre dans un de mes programmes.",
    icon: "barbell-outline",
    href: "/template-sessions",
  },
  {
    title: "Prendre un programme prêt",
    description: "Un programme complet, déjà rempli.",
    icon: "calendar-outline",
    href: "/template-programs",
  },
];

export default function NewProgramScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Nouveau programme</Text>

      {/* Iron Log 2.0 : les choix apparaissent l'un après l'autre. */}
      {CHOICES.map((choice, index) => (
        <Reveal key={choice.title} index={index}>
        <PressableScale
          key={choice.title}
          style={styles.card}
          scaleTo={0.98} // carte entière cliquable : enfoncement plus discret
          onPress={() => router.push(choice.href)}
          activeOpacity={0.85}
        >
          <Ionicons name={choice.icon} size={26} color={Colors.accent} />
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{choice.title}</Text>
            <Text style={styles.cardDescription}>{choice.description}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.muted} />
        </PressableScale>
        </Reveal>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 24,
    gap: 12,
  },
  title: {
    fontFamily: FontFamily.headingBold,
    fontSize: 28,
    textTransform: "uppercase",
    color: Colors.ink,
    marginBottom: 8,
  },
  card: {
    ...Surfaces.card,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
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
});
