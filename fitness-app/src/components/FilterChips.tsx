import { Pressable, ScrollView, StyleSheet, Text } from "react-native";

interface Props {
  options: string[];
  selected: string | null;
  onSelect: (value: string | null) => void;
  labelFor?: (value: string) => string;
}

export function FilterChips({ options, selected, onSelect, labelFor = (v) => v }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.row}
    >
      {options.map((option) => {
        const active = option === selected;
        return (
          <Pressable
            key={option}
            onPress={() => onSelect(active ? null : option)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.text, active && styles.textActive]}>
              {labelFor(option)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, flexShrink: 0 },
  row: { paddingHorizontal: 16, paddingVertical: 4, gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  chipActive: { backgroundColor: "#111827", borderColor: "#111827" },
  text: { fontSize: 13, color: "#374151" },
  textActive: { color: "#FFFFFF", fontWeight: "600" },
});
