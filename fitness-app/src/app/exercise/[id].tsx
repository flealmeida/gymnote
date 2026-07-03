import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { getExerciseById } from "../../lib/data";
import { useFavorites } from "../../lib/favorites";
import { categoryColor, categoryLabel, equipmentLabel } from "../../lib/labels";

export default function ExerciseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const exercise = getExerciseById(id ?? "");
  const { isFavorite, toggle } = useFavorites();

  if (!exercise) {
    return (
      <View style={styles.notFound}>
        <Text>Exercise not found.</Text>
      </View>
    );
  }

  const fav = isFavorite(exercise.id);

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={() => toggle(exercise.id)} hitSlop={12}>
              <Ionicons
                name={fav ? "heart" : "heart-outline"}
                size={26}
                color={fav ? "#DC2626" : "#111827"}
              />
            </Pressable>
          ),
        }}
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.name}>{exercise.name}</Text>

        <View style={styles.tags}>
          <View style={[styles.tag, { backgroundColor: categoryColor(exercise.category) }]}>
            <Text style={styles.tagTextLight}>{categoryLabel(exercise.category)}</Text>
          </View>
          <View style={styles.tagOutline}>
            <Text style={styles.tagText}>Target: {exercise.target}</Text>
          </View>
          <View style={styles.tagOutline}>
            <Text style={styles.tagText}>{equipmentLabel(exercise.equipment)}</Text>
          </View>
        </View>

        {exercise.secondaryMuscles.length > 0 && (
          <Text style={styles.secondary}>
            Secondary muscles: {exercise.secondaryMuscles.join(", ")}
          </Text>
        )}

        <Text style={styles.sectionTitle}>Instructions</Text>
        {exercise.steps.map((step, index) => (
          <View key={index} style={styles.stepRow}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>{index + 1}</Text>
            </View>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  content: { padding: 16, paddingBottom: 40 },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center" },
  name: {
    fontSize: 22,
    fontWeight: "700",
    textTransform: "capitalize",
    color: "#111827",
    marginBottom: 12,
  },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  tag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  tagOutline: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#FFFFFF",
  },
  tagText: { fontSize: 13, color: "#374151", textTransform: "capitalize" },
  tagTextLight: { fontSize: 13, color: "#FFFFFF", fontWeight: "600" },
  secondary: { fontSize: 13, color: "#6B7280", marginBottom: 16, textTransform: "capitalize" },
  sectionTitle: { fontSize: 17, fontWeight: "700", color: "#111827", marginBottom: 10 },
  stepRow: { flexDirection: "row", marginBottom: 12, gap: 10 },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  stepNumberText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  stepText: { flex: 1, fontSize: 15, lineHeight: 22, color: "#374151" },
});
