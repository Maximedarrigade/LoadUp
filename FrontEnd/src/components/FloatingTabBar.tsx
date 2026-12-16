import { useEffect, useState } from "react";
import { View, Text, StyleSheet, type LayoutChangeEvent } from "react-native";
import { router, usePathname } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { Colors, FontFamily, Radii, Motion, Shadows } from "@/theme";
import PressableScale from "@/components/ui/PressableScale";

type Tab = {
  label: string;
  href: "/" | "/nutrition" | "/stats" | "/account";
  icon: keyof typeof Ionicons.glyphMap;
};

// Onglets : ceux du menu ☰ de l'en-tête (qui reste en place) + "Stats" (étape 3 d'Iron Log 2.0).
const TABS: Tab[] = [
  { label: "Programmes", href: "/", icon: "barbell" },
  { label: "Nutrition", href: "/nutrition", icon: "restaurant" },
  { label: "Stats", href: "/stats", icon: "stats-chart" },
  { label: "Compte", href: "/account", icon: "person" },
];

// Écrans où la barre est masquée : connexion (pas encore connecté) et séance en cours
// (pour ne pas gêner le minuteur ni quitter la séance par erreur).
const HIDDEN_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/log-workout",
  "/timer",
  "/onboarding", // premier lancement guidé, juste après l'inscription
];

// Écrans rattachés à l'onglet Nutrition (la pastille reste sous "Nutrition").
const NUTRITION_ROUTES = ["/nutrition", "/nutrition-profile", "/create-meal", "/scan-meal"];
// Écrans rattachés à l'onglet Stats (la progression d'un exercice y est aussi rattachée).
const STATS_ROUTES = ["/stats", "/progress", "/muscle-map", "/month-summary"];

// Marge intérieure de la barre : la pastille glisse à l'intérieur de cette marge.
const BAR_PADDING = 6;

/** Onglet actif selon l'écran affiché : tout ce qui concerne l'entraînement relève de "Programmes". */
function activeTabIndex(pathname: string) {
  if (pathname === "/account") return 3;
  if (STATS_ROUTES.some((route) => pathname.startsWith(route))) return 2;
  if (NUTRITION_ROUTES.some((route) => pathname.startsWith(route))) return 1;
  return 0;
}

/**
 * Barre de navigation flottante "Iron Log 2.0", détachée des bords (marges de 16 px).
 * Une pastille orange translucide glisse avec un léger rebond sous l'onglet actif
 * (déplacement instantané si "Réduire les animations" est activé).
 * Elle prend sa place sous le contenu, sans le recouvrir : aucun bouton d'écran n'est masqué.
 */
export default function FloatingTabBar() {
  const pathname = usePathname();
  const activeIndex = activeTabIndex(pathname);
  const [tabWidth, setTabWidth] = useState(0);
  const pillX = useSharedValue(0);

  // Fait glisser la pastille quand l'onglet actif change.
  useEffect(() => {
    if (tabWidth > 0) {
      pillX.value = withSpring(activeIndex * tabWidth, {
        ...Motion.spring,
        reduceMotion: Motion.reduceMotion,
      });
    }
  }, [activeIndex, tabWidth]);

  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: pillX.value }] }));

  // Largeur d'un onglet = largeur intérieure de la barre / nombre d'onglets.
  function handleLayout(event: LayoutChangeEvent) {
    const width = (event.nativeEvent.layout.width - BAR_PADDING * 2) / TABS.length;
    // Au premier affichage, la pastille se place directement, sans glisser depuis la gauche.
    if (tabWidth === 0) pillX.value = activeIndex * width;
    setTabWidth(width);
  }

  if (HIDDEN_ROUTES.includes(pathname)) return null;

  return (
    <View style={styles.wrapper}>
      <View style={styles.bar} onLayout={handleLayout}>
        {tabWidth > 0 ? (
          <Animated.View pointerEvents="none" style={[styles.pill, { width: tabWidth }, pillStyle]} />
        ) : null}

        {TABS.map((tab, index) => {
          const active = index === activeIndex;
          const color = active ? Colors.accent : Colors.muted;
          return (
            <PressableScale
              key={tab.href}
              style={styles.tab}
              // navigate (et non push) : revient à l'écran déjà ouvert au lieu d'en empiler un double.
              onPress={() => router.navigate(tab.href)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label}
            >
              <Ionicons name={active ? tab.icon : (`${tab.icon}-outline` as Tab["icon"])} size={22} color={color} />
              <Text style={[styles.label, { color }]}>{tab.label}</Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 8,
  },
  bar: {
    flexDirection: "row",
    padding: BAR_PADDING,
    borderRadius: Radii.tabBar,
    backgroundColor: Colors.tabBar,
    borderWidth: 1,
    borderColor: Colors.border,
    boxShadow: Shadows.floating,
  },
  pill: {
    position: "absolute",
    top: BAR_PADDING,
    bottom: BAR_PADDING,
    left: BAR_PADDING,
    borderRadius: Radii.tabBar - BAR_PADDING,
    backgroundColor: Colors.accentSoft,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    gap: 2,
  },
  label: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 0.3,
  },
});
