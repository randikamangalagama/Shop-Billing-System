import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ShopDetails, useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const colors = useColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>{title}</Text>
      {children}
    </View>
  );
}

function SettingsRow({
  icon,
  label,
  subtitle,
  onPress,
  danger,
  rightEl,
}: {
  icon: string;
  label: string;
  subtitle?: string;
  onPress?: () => void;
  danger?: boolean;
  rightEl?: React.ReactNode;
}) {
  const colors = useColors();
  const color = danger ? colors.destructive : colors.foreground;
  return (
    <TouchableOpacity
      style={[styles.settingsRow, { borderBottomColor: colors.border }]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.6 : 1}
    >
      <View style={[styles.rowIcon, { backgroundColor: danger ? colors.destructive + "18" : colors.secondary }]}>
        <Feather name={icon as "settings"} size={18} color={danger ? colors.destructive : colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowLabel, { color }]}>{label}</Text>
        {subtitle && (
          <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>{subtitle}</Text>
        )}
      </View>
      {rightEl ?? (onPress && (
        <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
      ))}
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { shopDetails, updateShopDetails, exportData, importData, clearBillHistory, products, bills } = useApp();

  const [localShop, setLocalShop] = useState<ShopDetails>(shopDetails);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setLocalShop(shopDetails);
  }, [shopDetails]);

  const handleChange = (field: keyof ShopDetails, value: string) => {
    setLocalShop((prev) => ({ ...prev, [field]: value }));
    setDirty(true);
  };

  const handleSaveShop = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateShopDetails(localShop);
    setDirty(false);
    Alert.alert("Saved", "Shop details updated successfully.");
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.card, paddingTop: topPad + 12, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Settings</Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: bottomPad + 24 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Shop Details */}
        <SectionCard title="SHOP DETAILS">
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Shop Name</Text>
            <Text style={[styles.fieldHint, { color: colors.mutedForeground }]}>
              Printed at the top of every receipt
            </Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.searchBg }]}
              value={localShop.name}
              onChangeText={(v) => handleChange("name", v)}
              placeholder="e.g. Sampath Kade"
              placeholderTextColor={colors.mutedForeground}
            />
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Contact Number</Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.searchBg }]}
              value={localShop.phone}
              onChangeText={(v) => handleChange("phone", v)}
              placeholder="e.g. 077 123 4567"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="phone-pad"
            />
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Address</Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.searchBg }]}
              value={localShop.address}
              onChangeText={(v) => handleChange("address", v)}
              placeholder="e.g. No. 5, Main St, Colombo"
              placeholderTextColor={colors.mutedForeground}
              multiline
            />
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Receipt Footer Message</Text>
            <Text style={[styles.fieldHint, { color: colors.mutedForeground }]}>
              Printed at the bottom of every receipt (supports Sinhala)
            </Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.searchBg }]}
              value={localShop.receiptMessage}
              onChangeText={(v) => handleChange("receiptMessage", v)}
              placeholder="e.g. ස්තූතියි · Thank you"
              placeholderTextColor={colors.mutedForeground}
            />
          </View>
          {dirty && (
            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: colors.primary }]}
              onPress={handleSaveShop}
            >
              <Feather name="save" size={16} color="#fff" />
              <Text style={styles.saveBtnText}>Save Shop Details</Text>
            </TouchableOpacity>
          )}
        </SectionCard>

        {/* Printer Settings */}
        <SectionCard title="PRINTER">
          <View style={[styles.printerInfo, { backgroundColor: colors.secondary }]}>
            <Feather name="printer" size={28} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.printerTitle, { color: colors.foreground }]}>Bluetooth Thermal Printer</Text>
              <Text style={[styles.printerSub, { color: colors.mutedForeground }]}>
                Pair your printer in your device's Bluetooth settings, then use the Print button after billing.
              </Text>
            </View>
          </View>
          <SettingsRow
            icon="bluetooth"
            label="Open Device Bluetooth Settings"
            subtitle="Pair your thermal printer here"
            onPress={() => {
              Alert.alert(
                "Bluetooth Pairing",
                "Go to your device Settings → Bluetooth, and pair your thermal printer. Once paired, it will appear as a print option when you tap 'Print Receipt' after completing a bill.",
                [{ text: "OK" }]
              );
            }}
          />
          <SettingsRow
            icon="info"
            label="PDF Fallback"
            subtitle="If printer is unavailable, tap 'Share PDF' on the receipt screen to share via WhatsApp, email, etc."
          />
        </SectionCard>

        {/* Database / Import-Export */}
        <SectionCard title="DATABASE & BACKUP">
          <View style={[styles.statsRow, { borderBottomColor: colors.border }]}>
            <View style={styles.statItem}>
              <Text style={[styles.statNum, { color: colors.primary }]}>{products.length}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Products</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statNum, { color: colors.primary }]}>{bills.length}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Bills</Text>
            </View>
          </View>

          <SettingsRow
            icon="upload"
            label="Export Database"
            subtitle="Save all products & bills as a backup file"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              exportData();
            }}
          />
          <SettingsRow
            icon="download"
            label="Import Database"
            subtitle="Merge products & bills from a backup file"
            onPress={() => {
              Alert.alert(
                "Import Database",
                "This will merge the selected backup file into your existing data. Nothing will be deleted.",
                [
                  { text: "Cancel", style: "cancel" },
                  { text: "Choose File", onPress: () => importData() },
                ]
              );
            }}
          />
          <SettingsRow
            icon="trash-2"
            label="Clear Bill History"
            subtitle="Delete all bills (products are kept)"
            onPress={() => {
              Alert.alert(
                "Clear Bill History",
                "Are you sure? All past bills will be permanently deleted. Your products will not be affected.",
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Clear History",
                    style: "destructive",
                    onPress: () => {
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                      clearBillHistory();
                    },
                  },
                ]
              );
            }}
            danger
          />
        </SectionCard>

        {/* About */}
        <SectionCard title="ABOUT">
          <SettingsRow
            icon="package"
            label="Kade Billing"
            subtitle="Shop billing and management system"
          />
          <SettingsRow
            icon="shield"
            label="Data stored locally"
            subtitle="All your data stays on this device"
          />
        </SectionCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
    padding: 16,
    gap: 0,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginBottom: 14,
  },
  fieldGroup: { gap: 4, marginBottom: 4 },
  fieldLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  fieldHint: { fontSize: 11, fontFamily: "Inter_400Regular" },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    marginTop: 6,
  },
  divider: { height: 1, marginVertical: 12 },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 12,
  },
  saveBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold" },
  printerInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 14,
    borderRadius: 12,
    marginBottom: 4,
  },
  printerTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  printerSub: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18, marginTop: 2 },
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  rowIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  rowSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: 14,
    marginBottom: 4,
    borderBottomWidth: 1,
  },
  statItem: { flex: 1, alignItems: "center", gap: 2 },
  statNum: { fontSize: 28, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  statDivider: { width: 1, height: 40 },
});
