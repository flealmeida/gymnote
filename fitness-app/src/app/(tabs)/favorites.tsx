import { useMemo } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { ExerciseCard } from "../../components/ExerciseCard";
import { EXERCISES } from "../../lib/data";
import { useFavorites } from "../../lib/favorites";

export default function FavoritesScreen() {
  const { ids } = useFavorites();
  const favorites = useMemo(
    () => EXERCISES.filter((ex) => ids.includes(ex.id)),
    [ids]
  );

  if (favorites.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>No favorites yet</Text>
        <Text style={styles.emptyText}>
          Tap the heart on an exercise to save it here.
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.list}
      data={favorites}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ExerciseCard exercise={item} />}
      contentContainerStyle={styles.listContent}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: "#F9FAFB" },
  listContent: { paddingVertical: 8, paddingBottom: 24 },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    backgroundColor: "#F9FAFB",
  },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: "#111827", marginBottom: 8 },
  emptyText: { fontSize: 14, color: "#6B7280", textAlign: "center", lineHeight: 20 },
});
