import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { Product, Unit, useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const UNITS: { value: Unit; label: string; description: string }[] = [
  { value: "piece", label: "Piece", description: "Item / unit price" },
  { value: "kg", label: "kg", description: "Price per kilogram" },
  { value: "g", label: "g", description: "Price per gram" },
  { value: "ml", label: "ml", description: "Price per milliliter" },
  { value: "L", label: "L", description: "Price per litre" },
];

export default function ProductAddScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { products, addProduct, updateProduct } = useApp();

  const existing = id ? products.find((p) => p.id === id) : undefined;

  const [nameEn, setNameEn] = useState(existing?.nameEn ?? "");
  const [nameSi, setNameSi] = useState(existing?.nameSi ?? "");
  const [unit, setUnit] = useState<Unit>(existing?.unit ?? "piece");
  const [price, setPrice] = useState(existing?.price?.toString() ?? "");

  const isEdit = !!existing;

  const handleSave = () => {
    if (!nameEn.trim()) {
      Alert.alert("Missing name", "Please enter the English name.");
      return;
    }
    if (!nameSi.trim()) {
      Alert.alert("Missing name", "Please enter the Sinhala name.");
      return;
    }
    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      Alert.alert("Invalid price", "Please enter a valid price.");
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    if (isEdit && existing) {
      updateProduct({ ...existing, nameEn: nameEn.trim(), nameSi: nameSi.trim(), unit, price: priceNum });
    } else {
      addProduct({ nameEn: nameEn.trim(), nameSi: nameSi.trim(), unit, price: priceNum });
    }

    router.back();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.card,
            paddingTop: Platform.OS === "web" ? 67 : insets.top + 12,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          {isEdit ? "Edit Product" : "Add Product"}
        </Text>
        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: colors.primary }]}
          onPress={handleSave}
        >
          <Text style={styles.saveBtnText}>Save</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAwareScrollView
        contentContainerStyle={styles.form}
        keyboardShouldPersistTaps="handled"
        bottomOffset={20}
      >
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
            PRODUCT NAMES
          </Text>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              English Name
            </Text>
            <Text style={[styles.hint, { color: colors.mutedForeground }]}>
              Used for search by cashier
            </Text>
            <TextInput
              style={[
                styles.input,
                { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.searchBg },
              ]}
              value={nameEn}
              onChangeText={setNameEn}
              placeholder="e.g. Dhal (Parippu)"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="words"
              returnKeyType="next"
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              Sinhala Name (සිංහල)
            </Text>
            <Text style={[styles.hint, { color: colors.mutedForeground }]}>
              Printed on receipt
            </Text>
            <TextInput
              style={[
                styles.input,
                { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.searchBg },
              ]}
              value={nameSi}
              onChangeText={setNameSi}
              placeholder="e.g. පරිප්පු"
              placeholderTextColor={colors.mutedForeground}
              returnKeyType="next"
            />
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
            UNIT OF MEASURE
          </Text>
          <View style={styles.unitGrid}>
            {UNITS.map((u) => {
              const selected = unit === u.value;
              return (
                <TouchableOpacity
                  key={u.value}
                  style={[
                    styles.unitOption,
                    {
                      borderColor: selected ? colors.primary : colors.border,
                      backgroundColor: selected ? colors.primary + "18" : colors.searchBg,
                    },
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setUnit(u.value);
                  }}
                >
                  <Text
                    style={[
                      styles.unitLabel,
                      { color: selected ? colors.primary : colors.foreground },
                    ]}
                  >
                    {u.label}
                  </Text>
                  <Text
                    style={[
                      styles.unitDesc,
                      { color: selected ? colors.primary : colors.mutedForeground },
                    ]}
                  >
                    {u.description}
                  </Text>
                  {selected && (
                    <View style={[styles.unitCheck, { backgroundColor: colors.primary }]}>
                      <Feather name="check" size={10} color="#fff" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
            PRICING
          </Text>
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              Price (Rs.) per {unit === "piece" ? "item" : unit}
            </Text>
            {unit !== "piece" && (
              <Text style={[styles.hint, { color: colors.mutedForeground }]}>
                Total = price × quantity entered during billing
              </Text>
            )}
            <View style={styles.priceRow}>
              <View style={[styles.currencyBadge, { backgroundColor: colors.secondary }]}>
                <Text style={[styles.currencyText, { color: colors.primary }]}>Rs.</Text>
              </View>
              <TextInput
                style={[
                  styles.priceInput,
                  { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.searchBg },
                ]}
                value={price}
                onChangeText={setPrice}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={colors.mutedForeground}
                returnKeyType="done"
                onSubmitEditing={handleSave}
              />
            </View>
          </View>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { flex: 1, fontSize: 18, fontFamily: "Inter_700Bold" },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  saveBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold" },
  form: { padding: 16, gap: 14, paddingBottom: 60 },
  section: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
    padding: 16,
    gap: 14,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
  },
  field: { gap: 4 },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  hint: { fontSize: 12, fontFamily: "Inter_400Regular" },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    marginTop: 4,
  },
  divider: { height: 1 },
  unitGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  unitOption: {
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 12,
    minWidth: "29%",
    flex: 1,
    position: "relative",
  },
  unitLabel: { fontSize: 16, fontFamily: "Inter_700Bold" },
  unitDesc: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  unitCheck: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  priceRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  currencyBadge: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 10,
  },
  currencyText: { fontSize: 15, fontFamily: "Inter_700Bold" },
  priceInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
});
