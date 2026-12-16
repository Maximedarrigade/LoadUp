import { useRef, useState } from "react";
import { View, Text, TextInput, Image, StyleSheet } from "react-native";
import { router } from "expo-router";
import { login } from "@/api/auth";
import { useAuthStore } from "@/store/authStore";
import IronButton from "@/components/IronButton";
import { authErrorMessage } from "@/utils/authError";
import PressableScale from "@/components/ui/PressableScale";
import Reveal from "@/components/ui/Reveal";
import appIcon from "@/assets/images/app-icon.png";
import { Colors, FontFamily, Surfaces } from "@/theme";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Garde synchrone : deux appuis rapprochés ne doivent envoyer qu'une requête.
  const submittingRef = useRef(false);
  const setAuth = useAuthStore((state) => state.setAuth);

  async function handleLogin() {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError("");
    try {
      const data = await login(email, password);
      setAuth(data.user, data.token);
      router.replace("/");
    } catch (err) {
      setError(
        authErrorMessage(err, {
          unauthorized: "Email ou mot de passe incorrect.",
          fallback: "Erreur lors de la connexion.",
        })
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.container}>
      {/* Iron Log 2.0 : icône de l'appli au-dessus du nom, qui apparaissent en fondu. */}
      <Reveal index={0} style={styles.brand}>
        <Image source={appIcon} style={styles.appIcon} accessibilityIgnoresInvertColors />
        <Text style={styles.title}>LoadUp</Text>
      </Reveal>

      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholderTextColor={Colors.muted}
      />

      <TextInput
        style={styles.input}
        placeholder="Mot de passe"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholderTextColor={Colors.muted}
        maxLength={72}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <IronButton label="Se connecter" onPress={handleLogin} loading={submitting} style={{ marginTop: 12 }} />

      <PressableScale onPress={() => router.push("/register")}>
        <Text style={styles.linkText}>Pas encore de compte ? S'inscrire</Text>
      </PressableScale>

      <PressableScale onPress={() => router.push("/forgot-password")}>
        <Text style={styles.linkText}>Mot de passe oublié ?</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  brand: {
    alignItems: "center",
    gap: 16,
    marginBottom: 24,
  },
  // Icône carrée pleine (app-icon.png) : on l'arrondit ici comme une icône d'écran d'accueil.
  appIcon: {
    width: 72,
    height: 72,
    borderRadius: 18,
  },
  title: {
    fontFamily: FontFamily.headingBold,
    fontSize: 36,
    textTransform: "uppercase",
    textAlign: "center",
    color: Colors.ink,
    letterSpacing: 6, // même esprit que le logo "LOADUP" espacé
  },
  input: {
    ...Surfaces.input,
    fontFamily: FontFamily.body,
    fontSize: 16,
    color: Colors.ink,
    backgroundColor: Colors.surface,
    padding: 14,
  },
  error: {
    fontFamily: FontFamily.bodyMedium,
    color: Colors.accent,
    textAlign: "center",
  },
  linkText: {
    fontFamily: FontFamily.bodyMedium,
    textAlign: "center",
    color: Colors.accent,
    marginTop: 16,
    fontSize: 14,
  },
});
