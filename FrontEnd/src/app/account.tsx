import { useState } from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { router } from "expo-router";
import { useAuthStore } from "@/store/authStore";
import { deleteAccount, updateProfile } from "@/api/auth";
import DismissKeyboardView from "@/components/DismissKeyboardView";
import IronButton from "@/components/IronButton";
import PressableScale from "@/components/ui/PressableScale";
import Reveal from "@/components/ui/Reveal";
import { Colors, FontFamily, Radii, Surfaces, ButtonMinHeight } from "@/theme";

export default function AccountScreen() {
  const { user, token, logout, setAuth } = useAuthStore();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");

  function startEditing() {
    setName(user?.name ?? "");
    setEmail(user?.email ?? "");
    setError("");
    setSuccess("");
    setEditing(true);
  }

  async function handleSave() {
    setError("");
    setSuccess("");

    if (!name.trim() || !email.trim()) {
      setError("Le nom et l'email sont requis.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProfile({ name: name.trim(), email: email.trim() });
      if (token) {
        setAuth({ id: updated.id, name: updated.name, email: updated.email }, token);
      }
      setEditing(false);
      setSuccess("Profil mis à jour avec succès.");
    } catch (err: any) {
      const message = err?.response?.data?.error || "Erreur lors de la mise à jour du profil.";
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
    setError("");
    try {
      await deleteAccount();
      logout();
      router.replace("/login");
    } catch (err) {
      setError("Erreur lors de la suppression du compte.");
    }
  }

  return (
    <DismissKeyboardView style={styles.container}>
      <Text style={styles.title}>Mon compte</Text>

      {editing ? (
        <View style={styles.editBlock}>
          <TextInput
            style={styles.input}
            placeholder="Nom"
            value={name}
            onChangeText={setName}
            placeholderTextColor={Colors.muted}
            maxLength={50}
          />
          <TextInput
            style={styles.input}
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholderTextColor={Colors.muted}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.editActions}>
            <PressableScale
              style={styles.cancelButton}
              onPress={() => {
                setEditing(false);
                setError("");
              }}
            >
              <Text style={styles.cancelButtonText}>Annuler</Text>
            </PressableScale>
            <IronButton
              label={saving ? "Enregistrement..." : "Enregistrer"}
              onPress={handleSave}
              disabled={saving}
              loading={saving}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      ) : (
        <>
          {success ? <Text style={styles.success}>{success}</Text> : null}

          {/* Iron Log 2.0 : les cartes apparaissent l'une après l'autre. */}
          <Reveal index={0} style={styles.infoBlock}>
            <Text style={styles.label}>Nom</Text>
            <Text style={styles.value}>{user?.name}</Text>
          </Reveal>

          <Reveal index={1} style={styles.infoBlock}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>{user?.email}</Text>
          </Reveal>

          <Reveal index={2}>
            <PressableScale style={styles.editButton} onPress={startEditing}>
              <Text style={styles.editButtonText}>Modifier mon profil</Text>
            </PressableScale>
          </Reveal>
        </>
      )}

      {confirmingDelete ? (
        <View style={styles.confirmBox}>
          <Text style={styles.confirmText}>
            Supprimer ton compte supprimera définitivement tous tes programmes et
            ton historique. Cette action est irréversible.
          </Text>
          {error && !editing ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.confirmActions}>
            <PressableScale
              style={styles.cancelButton}
              onPress={() => setConfirmingDelete(false)}
            >
              <Text style={styles.cancelButtonText}>Annuler</Text>
            </PressableScale>
            <PressableScale
              style={styles.confirmButton}
              onPress={handleDeleteAccount}
            >
              <Text style={styles.confirmButtonText}>Confirmer la suppression</Text>
            </PressableScale>
          </View>
        </View>
      ) : (
        <PressableScale
          style={styles.deleteButton}
          onPress={() => setConfirmingDelete(true)}
        >
          <Text style={styles.deleteButtonText}>Supprimer mon compte</Text>
        </PressableScale>
      )}

      {/* Crédit (anciennement en pied de page de toutes les pages), poussé tout en bas de l'écran. */}
      <Text style={styles.credit}>Développé par Maxime Darrigade</Text>
    </DismissKeyboardView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    paddingTop: 40,
    gap: 16,
    // Pas de couleur de fond : on laisse voir le fond commun (lueur + grain).
  },
  title: {
    fontFamily: FontFamily.headingBold,
    fontSize: 26,
    textTransform: "uppercase",
    color: Colors.ink,
    marginBottom: 12,
  },
  infoBlock: {
    ...Surfaces.card,
    padding: 16,
  },
  label: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: Colors.muted,
    marginBottom: 4,
  },
  value: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 16,
    color: Colors.ink,
  },
  // Bouton secondaire : fond transparent + bordure claire.
  editButton: {
    ...Surfaces.buttonSecondary,
  },
  editButtonText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 15,
    color: Colors.ink,
  },
  editBlock: {
    gap: 10,
  },
  input: {
    ...Surfaces.input,
    padding: 14,
    fontFamily: FontFamily.body,
    fontSize: 16,
    color: Colors.ink,
  },
  editActions: {
    flexDirection: "row",
    gap: 8,
  },
  success: {
    fontFamily: FontFamily.bodySemiBold,
    color: Colors.flame,
    fontSize: 13,
    textAlign: "center",
  },
  // Action dangereuse : bouton secondaire à bordure orange.
  deleteButton: {
    ...Surfaces.buttonSecondary,
    borderColor: Colors.accent,
    marginTop: 20,
  },
  deleteButtonText: {
    fontFamily: FontFamily.bodySemiBold,
    color: Colors.accent,
    fontSize: 15,
  },
  confirmBox: {
    ...Surfaces.card,
    borderColor: Colors.accent,
    marginTop: 20,
    padding: 16,
    gap: 10,
  },
  confirmText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 14,
    color: Colors.accent,
  },
  error: {
    fontFamily: FontFamily.bodyMedium,
    color: Colors.accent,
    fontSize: 13,
  },
  confirmActions: {
    flexDirection: "row",
    gap: 8,
  },
  cancelButton: {
    ...Surfaces.buttonSecondary,
    flex: 1,
    paddingHorizontal: 12,
  },
  cancelButtonText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 14,
    color: Colors.ink,
  },
  // Confirmation de suppression : orange plein (pas de dégradé, pour la distinguer d'une action positive).
  confirmButton: {
    flex: 1,
    minHeight: ButtonMinHeight,
    backgroundColor: Colors.accent,
    paddingHorizontal: 12,
    borderRadius: Radii.button,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmButtonText: {
    fontFamily: FontFamily.bodyBold,
    color: Colors.onAccent,
    fontSize: 13,
    textAlign: "center",
  },
  // Crédit discret en bas de l'écran (marginTop "auto" le pousse tout en bas).
  credit: {
    marginTop: "auto",
    textAlign: "center",
    fontFamily: FontFamily.body,
    fontSize: 11,
    color: Colors.muted,
    opacity: 0.7,
  },
});
