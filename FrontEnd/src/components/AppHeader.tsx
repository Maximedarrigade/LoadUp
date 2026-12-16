import { useState } from "react";
import { View, Text, Image, TouchableOpacity, StyleSheet, Modal } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "@/store/authStore";
import { Colors, FontFamily, Radii, HeaderHeight, Shadows, Surfaces } from "@/theme";
import PressableScale from "@/components/ui/PressableScale";
// Logo texte "LOADUP" (Oswald, fond transparent) généré par scripts/generate-icons.js.
import wordmark from "@/assets/images/wordmark.png";

/**
 * En-tête de l'app : logo (retour à l'accueil) + menu ☰ (programmes, nutrition, compte, déconnexion).
 * Iron Log 2.0 : fond transparent pour laisser voir la lueur orange du fond, hauteur fixe
 * (HeaderHeight) pour que la lueur de chaque écran se raccorde à celle de l'en-tête.
 */
export default function AppHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const logout = useAuthStore((state) => state.logout);

  function navigateAndClose(path: string) {
    setMenuOpen(false);
    router.push(path as any);
  }

  function handleLogout() {
    setMenuOpen(false);
    logout();
    router.replace("/login");
  }

  return (
    <View style={styles.container}>
      <PressableScale onPress={() => router.replace("/")}>
        <Image
          source={wordmark}
          style={styles.wordmark}
          resizeMode="contain"
          accessibilityRole="header"
          accessibilityLabel="LoadUp"
        />
      </PressableScale>

      <PressableScale onPress={() => setMenuOpen(true)} style={styles.menuButton}>
        <Ionicons name="menu" size={24} color={Colors.ink} />
      </PressableScale>

      <Modal visible={menuOpen} transparent animationType="fade">
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={() => setMenuOpen(false)}
        >
          <View style={styles.menu}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => navigateAndClose("/")}
            >
              <Text style={styles.menuItemText}>Mes programmes</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => navigateAndClose("/nutrition")}
            >
              <Text style={styles.menuItemText}>Nutrition</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => navigateAndClose("/account")}
            >
              <Text style={styles.menuItemText}>Mon compte</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
              <Text style={[styles.menuItemText, styles.logoutText]}>
                Se déconnecter
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: HeaderHeight,
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 20,
    // Transparent : la lueur et le grain du fond passent derrière l'en-tête.
    backgroundColor: "transparent",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  // Image source en 600 × 120 : même rapport 5:1.
  wordmark: {
    width: 110,
    height: 22,
  },
  // Bouton ☰ dans une petite pastille ronde.
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: Radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  overlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
  },
  menu: {
    ...Surfaces.card,
    position: "absolute",
    top: HeaderHeight,
    right: 20,
    borderRadius: Radii.button,
    boxShadow: Shadows.floating,
    paddingVertical: 6,
    minWidth: 200,
  },
  menuItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  menuItemText: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 15,
    color: Colors.ink,
  },
  logoutText: {
    color: Colors.accent,
  },
});
