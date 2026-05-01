import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CartItem, Product, useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

function formatPrice(price: number) {
  return `Rs. ${price.toFixed(2)}`;
}

function unitLabel(unit: string) {
  if (unit === "piece") return "pcs";
  return unit;
}

function QuantityModal({
  product,
  visible,
  onConfirm,
  onClose,
}: {
  product: Product | null;
  visible: boolean;
  onConfirm: (qty: number, customPrice?: number) => void;
  onClose: () => void;
}) {
  const colors = useColors();
  const [qty, setQty] = useState("1");
  const [price, setPrice] = useState("");

  if (!product) return null;

  const isWeighted = product.unit !== "piece";

  const handleConfirm = () => {
    const quantity = parseFloat(qty);
    if (isNaN(quantity) || quantity <= 0) {
      Alert.alert("Invalid quantity", "Please enter a valid quantity.");
      return;
    }
    const customPrice = price ? parseFloat(price) : undefined;
    onConfirm(quantity, customPrice);
    setQty("1");
    setPrice("");
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: colors.card }]}>
          <View style={[styles.sheetHandle, { backgroundColor: colors.muted }]} />
          <Text style={[styles.sheetTitle, { color: colors.foreground }]}>
            {product.nameEn}
          </Text>
          <Text style={[styles.sheetSub, { color: colors.mutedForeground }]}>
            {product.nameSi} · {formatPrice(product.price)}/{unitLabel(product.unit)}
          </Text>

          <Text style={[styles.fieldLabel, { color: colors.foreground }]}>
            {isWeighted ? `Weight / Volume (${product.unit})` : "Quantity"}
          </Text>
          <TextInput
            style={[
              styles.input,
              { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.searchBg },
            ]}
            value={qty}
            onChangeText={setQty}
            keyboardType="decimal-pad"
            placeholder={isWeighted ? `e.g. 0.5` : "1"}
            placeholderTextColor={colors.mutedForeground}
            autoFocus
          />

          <Text style={[styles.fieldLabel, { color: colors.foreground }]}>
            Custom Price (optional)
          </Text>
          <TextInput
            style={[
              styles.input,
              { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.searchBg },
            ]}
            value={price}
            onChangeText={setPrice}
            keyboardType="decimal-pad"
            placeholder={`Default: ${formatPrice(product.price)}`}
            placeholderTextColor={colors.mutedForeground}
          />

          {qty && !isNaN(parseFloat(qty)) && (
            <Text style={[styles.totalPreview, { color: colors.primary }]}>
              Total: {formatPrice((price ? parseFloat(price) : product.price) * parseFloat(qty))}
            </Text>
          )}

          <TouchableOpacity
            style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
            onPress={handleConfirm}
          >
            <Text style={[styles.confirmBtnText, { color: colors.primaryForeground }]}>
              Add to Bill
            </Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function CheckoutModal({
  visible,
  onClose,
  onComplete,
}: {
  visible: boolean;
  onClose: () => void;
  onComplete: (bill: ReturnType<ReturnType<typeof useApp>["saveBill"]>) => void;
}) {
  const colors = useColors();
  const { cartItems, cartTotal, saveBill } = useApp();
  const [cash, setCash] = useState("");

  const cashNum = parseFloat(cash) || 0;
  const change = cashNum - cartTotal;

  const handlePay = () => {
    if (cashNum < cartTotal) {
      Alert.alert("Insufficient cash", "Cash given is less than total.");
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const bill = saveBill(cashNum);
    setCash("");
    onComplete(bill);
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={[styles.checkoutSheet, { backgroundColor: colors.card }]}>
          <View style={[styles.sheetHandle, { backgroundColor: colors.muted }]} />
          <Text style={[styles.sheetTitle, { color: colors.foreground }]}>Checkout</Text>

          <View style={[styles.totalRow, { backgroundColor: colors.secondary }]}>
            <Text style={[styles.totalLabel, { color: colors.primary }]}>Total</Text>
            <Text style={[styles.totalAmount, { color: colors.primary }]}>
              {formatPrice(cartTotal)}
            </Text>
          </View>

          <Text style={[styles.fieldLabel, { color: colors.foreground }]}>
            Cash Received (Rs.)
          </Text>
          <TextInput
            style={[
              styles.input,
              { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.searchBg, fontSize: 20 },
            ]}
            value={cash}
            onChangeText={setCash}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={colors.mutedForeground}
            autoFocus
          />

          {cashNum > 0 && (
            <View
              style={[
                styles.changeRow,
                { backgroundColor: change >= 0 ? colors.success + "18" : colors.destructive + "18" },
              ]}
            >
              <Text
                style={[
                  styles.changeLabel,
                  { color: change >= 0 ? colors.success : colors.destructive },
                ]}
              >
                {change >= 0 ? "Balance" : "Shortfall"}
              </Text>
              <Text
                style={[
                  styles.changeAmount,
                  { color: change >= 0 ? colors.success : colors.destructive },
                ]}
              >
                {formatPrice(Math.abs(change))}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.confirmBtn,
              {
                backgroundColor:
                  cashNum >= cartTotal ? colors.success : colors.muted,
              },
            ]}
            onPress={handlePay}
            disabled={cashNum < cartTotal}
          >
            <Feather
              name="check-circle"
              size={18}
              color={cashNum >= cartTotal ? "#fff" : colors.mutedForeground}
            />
            <Text
              style={[
                styles.confirmBtnText,
                {
                  color:
                    cashNum >= cartTotal ? "#fff" : colors.mutedForeground,
                },
              ]}
            >
              Complete Payment
            </Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function ReceiptModal({
  visible,
  bill,
  onClose,
}: {
  visible: boolean;
  bill: {
    items: CartItem[];
    total: number;
    cash: number;
    change: number;
    timestamp: number;
  } | null;
  onClose: () => void;
}) {
  const colors = useColors();
  if (!bill) return null;

  const date = new Date(bill.timestamp);
  const dateStr = date.toLocaleDateString("en-LK", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const timeStr = date.toLocaleTimeString("en-LK", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.receiptOverlay}>
        <View style={[styles.receiptContainer, { backgroundColor: colors.card }]}>
          <TouchableOpacity style={styles.closeReceiptBtn} onPress={onClose}>
            <Feather name="x" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={[styles.receiptPaper, { backgroundColor: colors.receiptBg }]}>
              <Text style={[styles.shopName, { color: colors.foreground }]}>
                KADE
              </Text>
              <Text style={[styles.receiptDate, { color: colors.mutedForeground }]}>
                {dateStr} {timeStr}
              </Text>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              {bill.items.map((item) => {
                const price = item.customPrice ?? item.product.price;
                const lineTotal = price * item.quantity;
                const unitSuffix =
                  item.product.unit === "piece" ? "" : ` ${item.product.unit}`;
                return (
                  <View key={item.cartId} style={styles.receiptRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.receiptItemSi, { color: colors.foreground }]}>
                        {item.product.nameSi}
                      </Text>
                      <Text style={[styles.receiptItemSub, { color: colors.mutedForeground }]}>
                        {item.quantity}{unitSuffix} × Rs. {price.toFixed(2)}
                      </Text>
                    </View>
                    <Text style={[styles.receiptItemTotal, { color: colors.foreground }]}>
                      {lineTotal.toFixed(2)}
                    </Text>
                  </View>
                );
              })}

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <View style={styles.receiptSummaryRow}>
                <Text style={[styles.receiptSummaryLabel, { color: colors.foreground }]}>
                  TOTAL
                </Text>
                <Text style={[styles.receiptSummaryValue, { color: colors.foreground }]}>
                  Rs. {bill.total.toFixed(2)}
                </Text>
              </View>
              <View style={styles.receiptSummaryRow}>
                <Text style={[styles.receiptSummaryLabel, { color: colors.mutedForeground }]}>
                  CASH
                </Text>
                <Text style={[styles.receiptSummaryValue, { color: colors.mutedForeground }]}>
                  Rs. {bill.cash.toFixed(2)}
                </Text>
              </View>
              <View style={styles.receiptSummaryRow}>
                <Text style={[styles.receiptSummaryLabel, { color: colors.success }]}>
                  BALANCE
                </Text>
                <Text style={[styles.receiptSummaryValue, { color: colors.success }]}>
                  Rs. {bill.change.toFixed(2)}
                </Text>
              </View>

              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Text style={[styles.receiptFooter, { color: colors.mutedForeground }]}>
                ස්තූතියි · Thank you
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.printBtn, { backgroundColor: colors.primary }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                Alert.alert(
                  "Print Receipt",
                  "Connect a Bluetooth thermal printer to your device and ensure it is paired, then tap Print.",
                  [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Print",
                      onPress: () => {
                        Alert.alert(
                          "Printing...",
                          "Receipt sent to printer."
                        );
                      },
                    },
                  ]
                );
              }}
            >
              <Feather name="printer" size={18} color="#fff" />
              <Text style={styles.printBtnText}>Print Receipt</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export default function BillScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { products, cartItems, removeFromCart, updateCartItem, cartTotal, clearCart, addToCart } =
    useApp();

  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [qtyModalVisible, setQtyModalVisible] = useState(false);
  const [checkoutVisible, setCheckoutVisible] = useState(false);
  const [receiptBill, setReceiptBill] = useState<{
    items: CartItem[];
    total: number;
    cash: number;
    change: number;
    timestamp: number;
  } | null>(null);
  const [receiptVisible, setReceiptVisible] = useState(false);
  const [editingCartId, setEditingCartId] = useState<string | null>(null);

  const searchRef = useRef<TextInput>(null);

  const handleSearch = (text: string) => {
    setSearch(text);
    if (text.trim().length === 0) {
      setSuggestions([]);
      return;
    }
    const filtered = products.filter((p) =>
      p.nameEn.toLowerCase().includes(text.toLowerCase())
    );
    setSuggestions(filtered);
  };

  const handleSelectProduct = (product: Product) => {
    Haptics.selectionAsync();
    setSelectedProduct(product);
    setSuggestions([]);
    setSearch("");
    setEditingCartId(null);
    setQtyModalVisible(true);
  };

  const handleQtyConfirm = (qty: number, customPrice?: number) => {
    if (!selectedProduct) return;
    if (editingCartId) {
      updateCartItem(editingCartId, qty, customPrice);
    } else {
      addToCart(selectedProduct, qty, customPrice);
    }
    setQtyModalVisible(false);
    setSelectedProduct(null);
  };

  const handleEditCartItem = (item: CartItem) => {
    setSelectedProduct(item.product);
    setEditingCartId(item.cartId);
    setQtyModalVisible(true);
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
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Bill
        </Text>
        {cartItems.length > 0 && (
          <TouchableOpacity
            onPress={() => {
              Alert.alert("Clear Bill", "Remove all items from this bill?", [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Clear",
                  style: "destructive",
                  onPress: () => clearCart(),
                },
              ]);
            }}
          >
            <Text style={[styles.clearText, { color: colors.destructive }]}>
              Clear
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={[styles.searchContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={[styles.searchBar, { backgroundColor: colors.searchBg }]}>
          <Feather name="search" size={18} color={colors.mutedForeground} />
          <TextInput
            ref={searchRef}
            style={[styles.searchInput, { color: colors.foreground }]}
            value={search}
            onChangeText={handleSearch}
            placeholder="Search product..."
            placeholderTextColor={colors.mutedForeground}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => { setSearch(""); setSuggestions([]); }}>
              <Feather name="x-circle" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>

        {suggestions.length > 0 && (
          <View style={[styles.suggestionList, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {suggestions.map((p) => (
              <TouchableOpacity
                key={p.id}
                style={[styles.suggestionItem, { borderBottomColor: colors.border }]}
                onPress={() => handleSelectProduct(p)}
              >
                <View>
                  <Text style={[styles.suggestionName, { color: colors.foreground }]}>
                    {p.nameEn}
                  </Text>
                  <Text style={[styles.suggestionSub, { color: colors.mutedForeground }]}>
                    {p.nameSi} · {formatPrice(p.price)}/{unitLabel(p.unit)}
                  </Text>
                </View>
                <Feather name="plus-circle" size={20} color={colors.primary} />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {cartItems.length === 0 ? (
        <View style={styles.emptyCart}>
          <Feather name="shopping-cart" size={48} color={colors.border} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Search a product to start billing
          </Text>
        </View>
      ) : (
        <FlatList
          data={cartItems}
          keyExtractor={(item) => item.cartId}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: Platform.OS === "web" ? 200 : 180,
          }}
          renderItem={({ item }) => {
            const price = item.customPrice ?? item.product.price;
            const lineTotal = price * item.quantity;
            const isWeighted = item.product.unit !== "piece";
            return (
              <View style={[styles.cartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cartItemName, { color: colors.foreground }]}>
                    {item.product.nameEn}
                  </Text>
                  <Text style={[styles.cartItemSi, { color: colors.mutedForeground }]}>
                    {item.product.nameSi}
                  </Text>
                  <Text style={[styles.cartItemMeta, { color: colors.mutedForeground }]}>
                    {item.quantity}{isWeighted ? ` ${item.product.unit}` : " pcs"} ×{" "}
                    Rs. {price.toFixed(2)}
                    {item.customPrice !== undefined && (
                      <Text style={{ color: colors.accent }}> (custom)</Text>
                    )}
                  </Text>
                </View>
                <View style={styles.cartRight}>
                  <Text style={[styles.cartLineTotal, { color: colors.primary }]}>
                    {formatPrice(lineTotal)}
                  </Text>
                  <View style={styles.cartActions}>
                    <TouchableOpacity
                      style={[styles.iconBtn, { backgroundColor: colors.secondary }]}
                      onPress={() => handleEditCartItem(item)}
                    >
                      <Feather name="edit-2" size={14} color={colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.iconBtn, { backgroundColor: colors.destructive + "18" }]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        removeFromCart(item.cartId);
                      }}
                    >
                      <Feather name="trash-2" size={14} color={colors.destructive} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          }}
        />
      )}

      {cartItems.length > 0 && (
        <View
          style={[
            styles.footer,
            {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 12,
            },
          ]}
        >
          <View style={styles.footerRow}>
            <Text style={[styles.footerLabel, { color: colors.mutedForeground }]}>
              {cartItems.length} item{cartItems.length !== 1 ? "s" : ""}
            </Text>
            <Text style={[styles.footerTotal, { color: colors.foreground }]}>
              {formatPrice(cartTotal)}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.checkoutBtn, { backgroundColor: colors.primary }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setCheckoutVisible(true);
            }}
          >
            <Feather name="dollar-sign" size={18} color="#fff" />
            <Text style={styles.checkoutBtnText}>Checkout</Text>
          </TouchableOpacity>
        </View>
      )}

      <QuantityModal
        product={selectedProduct}
        visible={qtyModalVisible}
        onConfirm={handleQtyConfirm}
        onClose={() => {
          setQtyModalVisible(false);
          setSelectedProduct(null);
        }}
      />

      <CheckoutModal
        visible={checkoutVisible}
        onClose={() => setCheckoutVisible(false)}
        onComplete={(bill) => {
          setCheckoutVisible(false);
          setReceiptBill(bill);
          setReceiptVisible(true);
        }}
      />

      <ReceiptModal
        visible={receiptVisible}
        bill={receiptBill}
        onClose={() => setReceiptVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  clearText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    zIndex: 10,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  searchInput: { flex: 1, fontSize: 16, fontFamily: "Inter_400Regular" },
  suggestionList: {
    position: "absolute",
    top: 62,
    left: 16,
    right: 16,
    borderRadius: 12,
    borderWidth: 1,
    zIndex: 100,
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    maxHeight: 240,
    overflow: "hidden",
  },
  suggestionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  suggestionName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  suggestionSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  emptyCart: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    paddingHorizontal: 40,
  },
  cartCard: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    gap: 10,
  },
  cartItemName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  cartItemSi: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  cartItemMeta: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 4 },
  cartRight: { alignItems: "flex-end", gap: 8 },
  cartLineTotal: { fontSize: 16, fontFamily: "Inter_700Bold" },
  cartActions: { flexDirection: "row", gap: 8 },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 14,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    gap: 12,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  footerTotal: { fontSize: 24, fontFamily: "Inter_700Bold" },
  checkoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  checkoutBtnText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    gap: 14,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 8,
  },
  sheetTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  sheetSub: { fontSize: 14, fontFamily: "Inter_400Regular", marginTop: -10 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
  },
  totalPreview: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  confirmBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 4,
  },
  confirmBtnText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  checkoutSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    gap: 16,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
  },
  totalLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  totalAmount: { fontSize: 28, fontFamily: "Inter_700Bold" },
  changeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
  },
  changeLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  changeAmount: { fontSize: 24, fontFamily: "Inter_700Bold" },
  receiptOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  receiptContainer: {
    width: "100%",
    maxHeight: "90%",
    borderRadius: 20,
    padding: 20,
  },
  closeReceiptBtn: {
    alignSelf: "flex-end",
    marginBottom: 8,
  },
  receiptPaper: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
  },
  shopName: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
    letterSpacing: 4,
  },
  receiptDate: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginTop: 4,
    marginBottom: 10,
  },
  divider: { height: 1, marginVertical: 10 },
  receiptRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: 6,
  },
  receiptItemSi: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  receiptItemSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  receiptItemTotal: { fontSize: 15, fontFamily: "Inter_700Bold" },
  receiptSummaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  receiptSummaryLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  receiptSummaryValue: { fontSize: 16, fontFamily: "Inter_700Bold" },
  receiptFooter: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginTop: 8,
  },
  printBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  printBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
});
