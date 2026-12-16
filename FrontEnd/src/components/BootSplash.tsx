import { Image, StyleSheet, View } from "react-native";
import { Colors } from "@/theme";
import splashLogo from "@/assets/images/splash-logo.png";

/**
 * Écran de démarrage affiché pendant le chargement des polices.
 * Même visuel que l'écran de démarrage natif (app.json) : fond #100F0D, icône au centre,
 * "LOADUP" en Oswald espacé dessous. Le mot est inclus dans l'image car, à ce moment-là,
 * la police Oswald n'est pas encore chargée.
 * Sur le web, le HTML statique est généré polices déjà déclarées : cet écran n'y apparaît
 * qu'un court instant (ou pas du tout) pendant le chargement des fichiers de police.
 */
export default function BootSplash() {
  return (
    <View style={styles.container}>
      <Image
        source={splashLogo}
        style={styles.logo}
        resizeMode="contain"
        accessibilityLabel="LoadUp"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.bg,
  },
  // Image source en 800 × 600 : on garde le même rapport largeur/hauteur.
  logo: {
    width: 200,
    height: 150,
  },
});
