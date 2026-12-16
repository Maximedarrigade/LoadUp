import { Stack } from "expo-router";
import { View, StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import AppHeader from "@/components/AppHeader";
import FloatingTabBar from "@/components/FloatingTabBar";
import BootSplash from "@/components/BootSplash";
import ScreenBackground from "@/components/ui/ScreenBackground";
import { Colors, HeaderHeight, useAppFonts } from "@/theme";

export default function RootLayout() {
  const fontsLoaded = useAppFonts();

  // Pendant le chargement des polices : écran de démarrage (icône + "LOADUP").
  if (!fontsLoaded) {
    return <BootSplash />;
  }

  // GestureHandlerRootView : requis par react-native-sortables (glisser-déposer).
  return (
    <GestureHandlerRootView style={styles.root}>
      {/* Fond global (lueur + grain) visible derrière l'en-tête transparent et la barre du bas. */}
      <ScreenBackground style={StyleSheet.absoluteFill} />

      <AppHeader />
      <View style={{ flex: 1 }}>
        <Stack
          screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.bg } }}
          // Chaque écran a son propre fond opaque (pour que les transitions natives ne
          // superposent pas deux écrans), dont la lueur est remontée de la hauteur de
          // l'en-tête : elle prolonge ainsi exactement celle du fond global.
          screenLayout={({ children }) => (
            <ScreenBackground offsetY={HeaderHeight}>{children}</ScreenBackground>
          )}
        >
          <Stack.Screen
            name="start-day"
            options={{ presentation: "modal", animation: "slide_from_bottom" }}
          />
        </Stack>
      </View>

      {/* Barre d'onglets flottante (masquée sur les écrans de connexion et pendant une séance). */}
      <FloatingTabBar />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
});
