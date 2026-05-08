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

import { PrinterWidth, ShopDetails, useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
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
}: {
  icon: string;
  label: string;
  subtitle?: string;
  onPress?: () => void;
  danger?: boolean;
}) {
  const colors = useColors();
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
        <Text style={[styles.rowLabel, { color: danger ? colors.destructive : colors.foreground }]}>{label}</Text>
        {subtitle && <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>{subtitle}</Text>}
      </View>
      {onPress && <Feather name="chevron-right" size={16} color={colors.mutedForeground} />}
    </TouchableOpacity>
  );
}

const PRINTER_WIDTHS: { value: PrinterWidth; label: string; desc: string }[] = [
  { value: "58mm", label: "58 mm", desc: "Small pocket printers · narrow receipt" },
  { value: "80mm", label: "80 mm", desc: "Standard counter printers · wider receipt" },
];

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { shopDetails, updateShopDetails, exportData, importData, clearBillHistory, products, bills } = useApp();

  const [local, setLocal] = useState<ShopDetails>(shopDetails);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setLocal(shopDetails);
  }, [shopDetails]);

  const handleChange = (field: keyof ShopDetails, value: string) => {
    setLocal((prev) => ({ ...prev, [field]: value }));
    setDirty(true);
  };

  const handlePrinterWidth = (w: PrinterWidth) => {
    Haptics.selectionAsync();
    setLocal((prev) => ({ ...prev, printerWidth: w }));
    setDirty(true);
  };

  const handleSave = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateShopDetails(local);
    setDirty(false);
    Alert.alert("Saved", "Settings updated successfully.");
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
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
            <Text style={[styles.fieldHint, { color: colors.mutedForeground }]}>Printed at the top of every receipt</Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.searchBg }]}
              value={local.name}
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
              value={local.phone}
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
              value={local.address}
              onChangeText={(v) => handleChange("address", v)}
              placeholder="e.g. No. 5, Main St, Colombo"
              placeholderTextColor={colors.mutedForeground}
              multiline
            />
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Receipt Footer Message</Text>
            <Text style={[styles.fieldHint, { color: colors.mutedForeground }]}>Printed at the bottom of every receipt (Sinhala supported)</Text>
            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.searchBg }]}
              value={local.receiptMessage}
              onChangeText={(v) => handleChange("receiptMessage", v)}
              placeholder="e.g. ස්තූතියි · Thank you"
              placeholderTextColor={colors.mutedForeground}
            />
          </View>

          {dirty && (
            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleSave}>
              <Feather name="save" size={16} color="#fff" />
              <Text style={styles.saveBtnText}>Save Settings</Text>
            </TouchableOpacity>
          )}
        </SectionCard>

        {/* Printer */}
        <SectionCard title="PRINTER">
          {/* Paper width selector */}
          <Text style={[styles.fieldLabel, { color: colors.foreground, marginBottom: 4 }]}>Receipt Paper Width</Text>
          <Text style={[styles.fieldHint, { color: colors.mutedForeground, marginBottom: 10 }]}>
            Select the paper width of your Bluetooth thermal printer
          </Text>
          <View style={styles.printerWidthRow}>
            {PRINTER_WIDTHS.map((pw) => {
              const active = local.printerWidth === pw.value;
              return (
                <TouchableOpacity
                  key={pw.value}
                  style={[
                    styles.printerWidthBtn,
                    {
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.primary + "12" : colors.searchBg,
                    },
                  ]}
                  onPress={() => handlePrinterWidth(pw.value)}
                >
                  <View style={[styles.printerWidthRadio, { borderColor: active ? colors.primary : colors.border }]}>
                    {active && <View style={[styles.printerWidthRadioDot, { backgroundColor: colors.primary }]} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.printerWidthLabel, { color: active ? colors.primary : colors.foreground }]}>
                      {pw.label}
                    </Text>
                    <Text style={[styles.printerWidthDesc, { color: colors.mutedForeground }]}>{pw.desc}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={[styles.printerInfo, { backgroundColor: colors.secondary, marginTop: 10 }]}>
            <Feather name="info" size={16} color={colors.primary} />
            <Text style={[styles.printerInfoText, { color: colors.mutedForeground }]}>
              Pair your printer in device Settings → Bluetooth, then use the Print button after completing a bill.
            </Text>
          </View>

          <SettingsRow
            icon="bluetooth"
            label="Open Bluetooth Settings"
            subtitle="Pair your thermal printer here"
            onPress={() => Alert.alert(
              "Bluetooth Pairing",
              "Go to your phone's Settings → Bluetooth and pair your thermal printer. Once paired, it will appear in the print dialog when you tap 'Print Receipt'.",
              [{ text: "OK" }]
            )}
          />
          <SettingsRow icon="info" label="PDF Fallback" subtitle="If printer unavailable, use 'Share PDF' on the receipt screen" />
        </SectionCard>

        {/* Database */}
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
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); exportData(); }}
          />
          <SettingsRow
            icon="download"
            label="Import Database"
            subtitle="Merge products & bills from a backup file (nothing deleted)"
            onPress={() =>
              Alert.alert(
                "Import Database",
                "This will merge the selected file into your existing data. Nothing will be deleted.",
                [
                  { text: "Cancel", style: "cancel" },
                  { text: "Choose File", onPress: () => importData() },
                ]
              )
            }
          />
          <SettingsRow
            icon="trash-2"
            label="Clear Bill History"
            subtitle="Delete all bills — products are kept"
            onPress={() =>
              Alert.alert(
                "Clear Bill History",
                "All past bills will be permanently deleted. Products will not be affected.",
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
              )
            }
            danger
          />
        </SectionCard>

        {/* About */}
        <SectionCard title="ABOUT">
          <SettingsRow icon="package" label="Kade Billing" subtitle="Shop billing and management system" />
          <SettingsRow icon="shield" label="Data stored locally" subtitle="All your data stays on this device" />
        </SectionCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  card: { borderRadius: 16, borderWidth: 1, overflow: "hidden", padding: 16 },
  sectionTitle: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 14 },
  fieldGroup: { gap: 4, marginBottom: 4 },
  fieldLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  fieldHint: { fontSize: 11, fontFamily: "Inter_400Regular" },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15, fontFamily: "Inter_400Regular", marginTop: 6 },
  divider: { height: 1, marginVertical: 12 },
  saveBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 13, borderRadius: 12, marginTop: 12 },
  saveBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold" },

  // Printer width
  printerWidthRow: { gap: 8 },
  printerWidthBtn: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 12, borderWidth: 2 },
  printerWidthRadio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  printerWidthRadioDot: { width: 10, height: 10, borderRadius: 5 },
  printerWidthLabel: { fontSize: 15, fontFamily: "Inter_700Bold" },
  printerWidthDesc: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  printerInfo: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12, borderRadius: 10 },
  printerInfoText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },

  // Settings rows
  settingsRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13, borderBottomWidth: 1 },
  rowIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  rowSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },

  // Stats
  statsRow: { flexDirection: "row", alignItems: "center", paddingBottom: 14, marginBottom: 4, borderBottomWidth: 1 },
  statItem: { flex: 1, alignItems: "center", gap: 2 },
  statNum: { fontSize: 28, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  statDivider: { width: 1, height: 40 },
});
