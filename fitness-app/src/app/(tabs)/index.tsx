import { useMemo, useState } from "react";
import { FlatList, StyleSheet, Text, TextInput, View } from "react-native";
import { ExerciseCard } from "../../components/ExerciseCard";
import { FilterChips } from "../../components/FilterChips";
import { EXERCISES } from "../../lib/data";
import { categoryLabel, equipmentLabel } from "../../lib/labels";
import { filterExercises, uniqueValues } from "../../lib/search";

export default function LibraryScreen() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [equipment, setEquipment] = useState<string | null>(null);

  const categories = useMemo(() => uniqueValues(EXERCISES, "category"), []);
  const equipments = useMemo(() => uniqueValues(EXERCISES, "equipment"), []);
  const results = useMemo(
    () => filterExercises(EXERCISES, { query, category, equipment }),
    [query, category, equipment]
  );

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.search}
        placeholder="Search exercises..."
        placeholderTextColor="#9CA3AF"
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
      />
      <FilterChips
        options={categories}
        selected={category}
        onSelect={setCategory}
        labelFor={categoryLabel}
      />
      <FilterChips
        options={equipments}
        selected={equipment}
        onSelect={setEquipment}
        labelFor={equipmentLabel}
      />
      <Text style={styles.count}>
        {results.length === 1 ? "1 exercise" : `${results.length} exercises`}
      </Text>
      <FlatList
        style={styles.list}
        data={results}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ExerciseCard exercise={item} />}
        initialNumToRender={12}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  search: {
    margin: 16,
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    fontSize: 15,
    color: "#111827",
  },
  count: { marginHorizontal: 16, marginTop: 6, marginBottom: 2, fontSize: 12, color: "#6B7280" },
  list: { flex: 1 },
  listContent: { paddingBottom: 24 },
});
