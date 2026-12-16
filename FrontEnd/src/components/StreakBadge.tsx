import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors, FontFamily, Surfaces } from "@/theme";
import AnimatedNumber from "@/components/ui/AnimatedNumber";

type StreakBadgeProps = {
  currentStreak: number;
};

export default function StreakBadge({ currentStreak }: StreakBadgeProps) {
  if (currentStreak <= 0) {
    return (
      <View style={[styles.container, styles.emptyContainer]}>
        <Text style={styles.emptyText}>Commence ta série aujourd'hui !</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Ionicons name="flame" size={18} color={Colors.flame} />
      <Text style={styles.text}>
        {/* Le nombre de jours défile jusqu'à sa valeur à l'ouverture. */}
        <AnimatedNumber value={currentStreak} style={styles.count} /> jour{currentStreak > 1 ? "s" : ""}{" "}
        consécutif{currentStreak > 1 ? "s" : ""}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    // Iron Log 2.0 : pastille en pilule, teintée ambre (couleur "flamme" de la série).
    ...Surfaces.chip,
    backgroundColor: Colors.flameSoft,
    borderColor: Colors.flameBorder,
    marginBottom: 16,
  },
  emptyContainer: {
    backgroundColor: Colors.surface2,
    borderColor: Colors.border,
  },
  text: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 13,
    color: Colors.flame,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  count: {
    fontFamily: FontFamily.monoBold,
  },
  emptyText: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 13,
    color: Colors.muted,
  },
});
