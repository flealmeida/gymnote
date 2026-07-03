import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { categoryColor, categoryLabel, equipmentLabel } from "../lib/labels";
import { Exercise } from "../lib/types";

export function ExerciseCard({ exercise }: { exercise: Exercise }) {
  return (
    // TODO Task 9: remover o "as any" quando a rota /exercise/[id] existir
    <Link href={`/exercise/${exercise.id}` as any} asChild>
      <Pressable style={styles.card} android_ripple={{ color: "#E5E7EB" }}>
        <View
          style={[styles.dot, { backgroundColor: categoryColor(exercise.category) }]}
        />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {exercise.name}
          </Text>
          <Text style={styles.meta}>
            {categoryLabel(exercise.category)} · {equipmentLabel(exercise.equipment)}
          </Text>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    marginHorizontal: 16,
    marginVertical: 5,
    elevation: 1,
  },
  dot: { width: 14, height: 14, borderRadius: 7, marginRight: 12 },
  info: { flex: 1 },
  name: { fontSize: 16, fontWeight: "600", textTransform: "capitalize", color: "#111827" },
  meta: { fontSize: 13, color: "#6B7280", marginTop: 2 },
});
