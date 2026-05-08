import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Bill, CartItem, useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { generateReceiptHtml } from "@/utils/receipt";

function formatPrice(price: number) {
  return `Rs. ${price.toFixed(2)}`;
}

function timeAgo(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

function formatDateTime(timestamp: number): string {
  const d = new Date(timestamp);
  return (
    d.toLocaleDateString("en-LK", { day: "2-digit", month: "short", year: "numeric" }) +
    " · " +
    d.toLocaleTimeString("en-LK", { hour: "2-digit", minute: "2-digit" })
  );
}

async function shareAsPdf(html: string) {
  try {
    const { uri } = await Print.printToFileAsync({ html, width: 320 });
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(uri, {
        mimeType: "application/pdf",
        dialogTitle: "Share Receipt",
        UTI: "com.adobe.pdf",
      });
    } else {
      Alert.alert("PDF saved", uri);
    }
  } catch (e) {
    Alert.alert("PDF Error", String(e));
  }
}

function BillDetailModal({
  bill,
  visible,
  onClose,
}: {
  bill: Bill | null;
  visible: boolean;
  onClose: () => void;
}) {
  const colors = useColors();
  const { shopDetails } = useApp();
  if (!bill) return null;

  const handleReprint = () => {
    const html = generateReceiptHtml(bill, shopDetails);
    if (Platform.OS === "web") {
      Alert.alert("Print", "Printing is only available on mobile devices.");
      return;
    }
    Alert.alert(
      "Print or Share",
      "Choose how to handle the receipt",
      [
        {
          text: "Print via Bluetooth",
          onPress: async () => {
            try {
              await Print.printAsync({ html });
            } catch {
              Alert.alert("Printer unavailable", "Sharing as PDF instead.");
              await shareAsPdf(html);
            }
          },
        },
        {
          text: "Share as PDF",
          onPress: () => shareAsPdf(html),
        },
        { text: "Cancel", style: "cancel" },
      ]
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[styles.detailSheet, { backgroundColor: colors.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: colors.muted }]} />
          <View style={styles.detailHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.detailTitle, { color: colors.foreground }]}>Bill Details</Text>
              <Text style={[styles.detailDate, { color: colors.mutedForeground }]}>
                {formatDateTime(bill.timestamp)}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.reprintBtn, { backgroundColor: colors.secondary }]}
              onPress={handleReprint}
            >
              <Feather name="printer" size={16} color={colors.primary} />
              <Text style={[styles.reprintText, { color: colors.primary }]}>Print</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 340 }}>
            {/* Column headers */}
            <View style={[styles.colHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.colHeaderText, { color: colors.mutedForeground, flex: 2 }]}>Item</Text>
              <Text style={[styles.colHeaderText, { color: colors.mutedForeground, flex: 1, textAlign: "right" }]}>Qty</Text>
              <Text style={[styles.colHeaderText, { color: colors.mutedForeground, flex: 1.2, textAlign: "right" }]}>Total</Text>
            </View>

            {bill.items.map((item: CartItem) => {
              const qtyDisplay = item.sellUnit === "piece"
                ? `${item.quantity}`
                : `${item.quantity}${item.sellUnit}`;
              const lineTotal = item.lineTotal ?? (item.customPrice ?? item.product.price) * item.quantity;
              return (
                <View
                  key={item.cartId}
                  style={[styles.detailRow, { borderBottomColor: colors.border }]}
                >
                  <View style={{ flex: 2 }}>
                    <Text style={[styles.itemNameSi, { color: colors.foreground }]}>
                      {item.product.nameSi}
                    </Text>
                    <Text style={[styles.itemNameEn, { color: colors.mutedForeground }]}>
                      {item.product.nameEn}
                    </Text>
                    {(item.sellUnit && item.sellUnit !== item.product.unit) && (
                      <Text style={[styles.itemNameEn, { color: colors.mutedForeground }]}>
                        @{item.product.price}/{item.product.unit}
                      </Text>
                    )}
                  </View>
                  <Text style={[styles.itemVal, { color: colors.mutedForeground, flex: 1 }]}>
                    {qtyDisplay}
                  </Text>
                  <Text style={[styles.lineTotal, { color: colors.foreground, flex: 1.2 }]}>
                    Rs. {lineTotal.toFixed(2)}
                  </Text>
                </View>
              );
            })}
          </ScrollView>

          <View style={[styles.summaryBox, { backgroundColor: colors.secondary }]}>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.foreground }]}>Total</Text>
              <Text style={[styles.summaryValue, { color: colors.foreground }]}>
                {formatPrice(bill.total)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Cash</Text>
              <Text style={[styles.summaryValue, { color: colors.mutedForeground }]}>
                {formatPrice(bill.cash)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.success }]}>Balance</Text>
              <Text style={[styles.summaryValue, { color: colors.success }]}>
                {formatPrice(bill.change)}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.pdfBtn, { backgroundColor: colors.primary }]}
            onPress={() => {
              const html = generateReceiptHtml(bill, shopDetails);
              shareAsPdf(html);
            }}
          >
            <Feather name="share-2" size={16} color="#fff" />
            <Text style={styles.pdfBtnText}>Share as PDF</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { bills } = useApp();
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const todayBills = bills.filter(
    (b) => new Date(b.timestamp).toDateString() === new Date().toDateString()
  );
  const todayTotal = todayBills.reduce((s, b) => s + b.total, 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.card, paddingTop: topPad + 12, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>History</Text>
      </View>

      {bills.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="clock" size={52} color={colors.border} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No bills yet</Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Completed bills will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={bills}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            todayBills.length > 0 ? (
              <View style={[styles.todaySummary, { backgroundColor: colors.primary }]}>
                <Text style={styles.todayLabel}>Today's Revenue</Text>
                <Text style={styles.todayAmount}>{formatPrice(todayTotal)}</Text>
                <Text style={styles.todayCount}>{todayBills.length} bill{todayBills.length !== 1 ? "s" : ""} today</Text>
              </View>
            ) : null
          }
          contentContainerStyle={{ padding: 16, gap: 0, paddingBottom: bottomPad + 24 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => {
                Haptics.selectionAsync();
                setSelectedBill(item);
                setDetailVisible(true);
              }}
              activeOpacity={0.7}
            >
              <View style={{ flex: 1 }}>
                <View style={styles.cardTop}>
                  <Text style={[styles.cardTotal, { color: colors.primary }]}>
                    {formatPrice(item.total)}
                  </Text>
                  <Text style={[styles.cardTime, { color: colors.mutedForeground }]}>
                    {timeAgo(item.timestamp)}
                  </Text>
                </View>
                <Text style={[styles.cardMeta, { color: colors.mutedForeground }]}>
                  {item.items.length} item{item.items.length !== 1 ? "s" : ""} · Cash {formatPrice(item.cash)} · Change {formatPrice(item.change)}
                </Text>
                <Text style={[styles.cardDate, { color: colors.mutedForeground }]}>
                  {formatDateTime(item.timestamp)}
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        />
      )}

      <BillDetailModal
        bill={selectedBill}
        visible={detailVisible}
        onClose={() => setDetailVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  todaySummary: { borderRadius: 16, padding: 20, marginBottom: 14 },
  todayLabel: { color: "rgba(255,255,255,0.75)", fontSize: 13, fontFamily: "Inter_500Medium" },
  todayAmount: { color: "#fff", fontSize: 32, fontFamily: "Inter_700Bold", marginTop: 4 },
  todayCount: { color: "rgba(255,255,255,0.75)", fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 4 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  card: { flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1, padding: 16, gap: 12 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTotal: { fontSize: 18, fontFamily: "Inter_700Bold" },
  cardTime: { fontSize: 12, fontFamily: "Inter_400Regular" },
  cardMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 4 },
  cardDate: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  detailSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 36, gap: 14 },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 8 },
  detailHeaderRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  detailTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  detailDate: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  reprintBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10 },
  reprintText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  colHeader: { flexDirection: "row", paddingBottom: 8, borderBottomWidth: 1, marginBottom: 4 },
  colHeaderText: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, textTransform: "uppercase" },
  detailRow: { flexDirection: "row", alignItems: "flex-start", paddingVertical: 9, borderBottomWidth: 1, gap: 4 },
  itemNameSi: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  itemNameEn: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  itemVal: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "right", paddingTop: 2 },
  lineTotal: { fontSize: 13, fontFamily: "Inter_700Bold", textAlign: "right" },
  summaryBox: { borderRadius: 12, padding: 14, gap: 6 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  summaryLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  summaryValue: { fontSize: 16, fontFamily: "Inter_700Bold" },
  pdfBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 12 },
  pdfBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold" },
});
