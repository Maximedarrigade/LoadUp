import { useCallback, useState } from "react";
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { getMealsByDate, deleteMeal, DayMeals } from "@/api/meals";
import MacroProgress from "@/components/MacroProgress";
import ScanMealButton from "@/components/ScanMealButton";
import { PROTEIN_FOODS, CARB_FOODS, FAT_FOODS } from "@/constants/macroFoods";
import PressableScale from "@/components/ui/PressableScale";
import Reveal from "@/components/ui/Reveal";
import { Colors, FontFamily, Radii, Surfaces } from "@/theme";

export default function NutritionScreen() {
  const [data, setData] = useState<DayMeals | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const result = await getMealsByDate();
      setData(result);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function handleDeleteMeal(mealId: string) {
    try {
      await deleteMeal(mealId);
      setConfirmingId(null);
      load();
    } catch (error) {
      console.error(error);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  const hasProfile = data?.targetCalories != null;

  return (
    <View style={styles.container}>
      {/* Iron Log 2.0 : titre, scan, résumé et repas apparaissent en cascade. */}
      <Reveal index={0}>
        <Text style={styles.title}>Nutrition</Text>
      </Reveal>

      <Reveal index={1} style={styles.scanWrap}>
        <ScanMealButton />
      </Reveal>

      {hasProfile ? (
        <Reveal index={2} style={styles.summaryCard}>
          <MacroProgress
            label="Calories"
            consumed={data!.totalCalories}
            target={data!.targetCalories!}
            unit="kcal"
          />
          <MacroProgress
            label="Protéines"
            consumed={data!.totalProtein}
            target={data!.targetProtein!}
            unit="g"
            foods={PROTEIN_FOODS}
          />
          <MacroProgress
            label="Glucides"
            consumed={data!.totalCarbs}
            target={data!.targetCarbs!}
            unit="g"
            foods={CARB_FOODS}
          />
          <MacroProgress
            label="Lipides"
            consumed={data!.totalFat}
            target={data!.targetFat!}
            unit="g"
            foods={FAT_FOODS}
          />
          {data!.caloriesTargetClamped ? (
            <Text style={styles.warningText}>
              Avec ton profil, le calcul descendait sous le minimum conseillé : l'objectif est
              ramené à {data!.targetCalories} kcal par jour.
            </Text>
          ) : null}
          {data!.carbsTargetClamped ? (
            <Text style={styles.warningText}>
              Avec ton profil, le calcul donnait moins de 50 g de glucides : l'objectif est
              ramené à ce minimum.
            </Text>
          ) : null}
          <Text style={styles.disclaimer}>
            Objectifs indicatifs, calculés à partir de ton profil (lipides 25 % des calories,
            glucides pour le reste).
          </Text>
          <PressableScale onPress={() => router.push("/nutrition-profile")}>
            <Text style={styles.editProfileLink}>Modifier mon profil →</Text>
          </PressableScale>
        </Reveal>
      ) : (
        <Reveal index={2}>
          <PressableScale
            style={styles.setupCard}
            scaleTo={0.98}
            onPress={() => router.push("/nutrition-profile")}
          >
            <Text style={styles.setupCardText}>
              Configure ton profil pour connaître tes objectifs caloriques →
            </Text>
          </PressableScale>
        </Reveal>
      )}

      <Reveal index={3}>
        <PressableScale style={styles.addButton} onPress={() => router.push("/create-meal")}>
          <Text style={styles.addButtonText}>+ Nouveau repas</Text>
        </PressableScale>
      </Reveal>

      <FlatList
        data={data?.meals ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ gap: 12, marginTop: 16, paddingBottom: 20 }}
        ListEmptyComponent={<Text style={styles.empty}>Aucun repas enregistré aujourd'hui.</Text>}
        renderItem={({ item: meal, index }) => (
          <Reveal index={4 + index} style={styles.mealCard}>
            <View style={styles.mealHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.mealName}>{meal.name}</Text>
                <Text style={styles.mealTotals}>
                  {meal.totalCalories} kcal — P {meal.totalProtein} g · G {meal.totalCarbs} g · L{" "}
                  {meal.totalFat} g
                </Text>
              </View>
              <PressableScale
                style={styles.iconButton}
                onPress={() => setConfirmingId(meal.id)}
              >
                <Ionicons name="trash" size={18} color={Colors.accent} />
              </PressableScale>
            </View>

            {confirmingId === meal.id ? (
              <View style={styles.confirmBox}>
                <Text style={styles.confirmText}>Supprimer "{meal.name}" ?</Text>
                <View style={styles.confirmActions}>
                  <PressableScale
                    style={styles.cancelButton}
                    onPress={() => setConfirmingId(null)}
                  >
                    <Text style={styles.cancelButtonText}>Annuler</Text>
                  </PressableScale>
                  <PressableScale
                    style={styles.confirmButton}
                    onPress={() => handleDeleteMeal(meal.id)}
                  >
                    <Text style={styles.confirmButtonText}>Confirmer</Text>
                  </PressableScale>
                </View>
              </View>
            ) : (
              meal.ingredients.map((ingredient) => (
                <Text key={ingredient.id} style={styles.ingredientText}>
                  • {ingredient.name} ({ingredient.weightInGrams}g)
                </Text>
              ))
            )}
          </Reveal>
        )}
      />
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
    fontSize: 26,
    textTransform: "uppercase",
    color: Colors.ink,
    marginBottom: 16,
  },
  scanWrap: {
    marginBottom: 16,
  },
  summaryCard: {
    ...Surfaces.card,
    padding: 18,
    gap: 12,
  },
  warningText: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 12,
    color: Colors.flame,
  },
  disclaimer: {
    fontFamily: FontFamily.body,
    fontSize: 11,
    color: Colors.muted,
    fontStyle: "italic",
  },
  editProfileLink: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 13,
    color: Colors.accent,
    marginTop: 4,
  },
  setupCard: {
    ...Surfaces.card,
    borderColor: Colors.flameBorder,
    padding: 18,
  },
  setupCardText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 14,
    color: Colors.flame,
  },
  // Bouton secondaire : fond transparent + bordure claire.
  addButton: {
    ...Surfaces.buttonSecondary,
    marginTop: 16,
  },
  addButtonText: {
    fontFamily: FontFamily.bodySemiBold,
    color: Colors.ink,
    fontSize: 14,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  mealCard: {
    ...Surfaces.card,
    padding: 16,
  },
  mealHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  mealName: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 16,
    color: Colors.ink,
  },
  mealTotals: {
    fontFamily: FontFamily.mono,
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
  },
  iconButton: {
    ...Surfaces.iconButton,
    padding: 6,
  },
  ingredientText: {
    fontFamily: FontFamily.body,
    fontSize: 13,
    color: Colors.muted,
    marginTop: 6,
  },
  confirmBox: {
    marginTop: 10,
  },
  confirmText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 13,
    color: Colors.accent,
  },
  confirmActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
  },
  cancelButton: {
    ...Surfaces.buttonSecondary,
    flex: 1,
    minHeight: 44, // bouton compact, dans la carte du repas
  },
  cancelButtonText: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 13,
    color: Colors.ink,
  },
  confirmButton: {
    flex: 1,
    minHeight: 44,
    backgroundColor: Colors.accent,
    borderRadius: Radii.button,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmButtonText: {
    fontFamily: FontFamily.bodyBold,
    color: Colors.onAccent,
    fontSize: 13,
  },
  empty: {
    fontFamily: FontFamily.body,
    textAlign: "center",
    color: Colors.muted,
    marginTop: 20,
  },
});
