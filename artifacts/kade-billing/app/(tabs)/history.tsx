import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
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
  return d.toLocaleDateString("en-LK", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }) + " · " + d.toLocaleTimeString("en-LK", { hour: "2-digit", minute: "2-digit" });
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
  if (!bill) return null;

  return (
    <Modal visible={visible} transparent animationType="slide">
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[styles.detailSheet, { backgroundColor: colors.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handle, { backgroundColor: colors.muted }]} />
          <View style={styles.detailHeader}>
            <Text style={[styles.detailTitle, { color: colors.foreground }]}>
              Bill Details
            </Text>
            <Text style={[styles.detailDate, { color: colors.mutedForeground }]}>
              {formatDateTime(bill.timestamp)}
            </Text>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 380 }}>
            {bill.items.map((item: CartItem) => {
              const price = item.customPrice ?? item.product.price;
              const lineTotal = price * item.quantity;
              const isWeighted = item.product.unit !== "piece";
              return (
                <View
                  key={item.cartId}
                  style={[styles.detailRow, { borderBottomColor: colors.border }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemNameSi, { color: colors.foreground }]}>
                      {item.product.nameSi}
                    </Text>
                    <Text style={[styles.itemNameEn, { color: colors.mutedForeground }]}>
                      {item.product.nameEn}
                    </Text>
                    <Text style={[styles.itemMeta, { color: colors.mutedForeground }]}>
                      {item.quantity}{isWeighted ? ` ${item.product.unit}` : ""} × Rs. {price.toFixed(2)}
                    </Text>
                  </View>
                  <Text style={[styles.lineTotal, { color: colors.foreground }]}>
                    {lineTotal.toFixed(2)}
                  </Text>
                </View>
              );
            })}
          </ScrollView>

          <View style={[styles.summaryBox, { backgroundColor: colors.secondary }]}>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Total</Text>
              <Text style={[styles.summaryValue, { color: colors.foreground }]}>
                {formatPrice(bill.total)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Cash</Text>
              <Text style={[styles.summaryValue, { color: colors.foreground }]}>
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

  const todayTotal = bills
    .filter(
      (b) => new Date(b.timestamp).toDateString() === new Date().toDateString()
    )
    .reduce((s, b) => s + b.total, 0);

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
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          History
        </Text>
      </View>

      {bills.length > 0 && (
        <View style={[styles.todaySummary, { backgroundColor: colors.primary }]}>
          <Text style={styles.todayLabel}>Today's Revenue</Text>
          <Text style={styles.todayAmount}>{formatPrice(todayTotal)}</Text>
          <Text style={styles.todayCount}>
            {bills.filter(
              (b) =>
                new Date(b.timestamp).toDateString() ===
                new Date().toDateString()
            ).length}{" "}
            bills today
          </Text>
        </View>
      )}

      {bills.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="clock" size={48} color={colors.border} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            No bills yet
          </Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Completed bills will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={bills}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            padding: 16,
            paddingBottom: Platform.OS === "web" ? 120 : 100,
          }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => {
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  todaySummary: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 20,
  },
  todayLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  todayAmount: {
    color: "#fff",
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    marginTop: 4,
  },
  todayCount: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 4,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 40,
  },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginBottom: 10,
    gap: 12,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTotal: { fontSize: 18, fontFamily: "Inter_700Bold" },
  cardTime: { fontSize: 12, fontFamily: "Inter_400Regular" },
  cardMeta: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 4 },
  cardDate: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  detailSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 16 },
  detailHeader: { marginBottom: 16 },
  detailTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  detailDate: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  itemNameSi: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  itemNameEn: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  itemMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  lineTotal: { fontSize: 15, fontFamily: "Inter_700Bold" },
  summaryBox: { borderRadius: 12, padding: 14, marginTop: 16, gap: 8 },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  summaryValue: { fontSize: 16, fontFamily: "Inter_700Bold" },
});
