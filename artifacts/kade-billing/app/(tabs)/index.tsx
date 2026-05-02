import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import React, { useRef, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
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
import { generateReceiptHtml } from "@/utils/receipt";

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
  initialQty,
  initialCustomPrice,
}: {
  product: Product | null;
  visible: boolean;
  onConfirm: (qty: number, customPrice?: number) => void;
  onClose: () => void;
  initialQty?: number;
  initialCustomPrice?: number;
}) {
  const colors = useColors();
  const [qty, setQty] = useState(initialQty?.toString() ?? "1");
  const [price, setPrice] = useState(initialCustomPrice?.toString() ?? "");

  React.useEffect(() => {
    setQty(initialQty?.toString() ?? "1");
    setPrice(initialCustomPrice?.toString() ?? "");
  }, [product, initialQty, initialCustomPrice]);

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
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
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
            placeholder={isWeighted ? "0.5" : "1"}
            placeholderTextColor={colors.mutedForeground}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleConfirm}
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

          {qty && !isNaN(parseFloat(qty)) && parseFloat(qty) > 0 && (
            <Text style={[styles.totalPreview, { color: colors.primary }]}>
              Total: {formatPrice(
                (price && !isNaN(parseFloat(price)) ? parseFloat(price) : product.price) * parseFloat(qty)
              )}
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
      </KeyboardAvoidingView>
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
  onComplete: (bill: Bill) => void;
}) {
  const colors = useColors();
  const { cartItems, cartTotal, saveBill } = useApp();
  const [cash, setCash] = useState("");

  const cashNum = parseFloat(cash) || 0;
  const change = cashNum - cartTotal;
  const canPay = cashNum >= cartTotal && cartTotal > 0;

  const handlePay = () => {
    if (!canPay) {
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
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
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
              {
                borderColor: colors.border,
                color: colors.foreground,
                backgroundColor: colors.searchBg,
                fontSize: 24,
                fontFamily: "Inter_700Bold",
              },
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
              <Text style={[styles.changeLabel, { color: change >= 0 ? colors.success : colors.destructive }]}>
                {change >= 0 ? "Balance" : "Shortfall"}
              </Text>
              <Text style={[styles.changeAmount, { color: change >= 0 ? colors.success : colors.destructive }]}>
                {formatPrice(Math.abs(change))}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.confirmBtn, { backgroundColor: canPay ? colors.success : colors.muted }]}
            onPress={handlePay}
          >
            <Feather name="check-circle" size={18} color={canPay ? "#fff" : colors.mutedForeground} />
            <Text style={[styles.confirmBtnText, { color: canPay ? "#fff" : colors.mutedForeground }]}>
              Complete Payment
            </Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

type BillShape = {
  items: CartItem[];
  total: number;
  cash: number;
  change: number;
  timestamp: number;
};
type Bill = BillShape & { id: string };

async function printOrShareReceipt(bill: Bill, shopDetails: ReturnType<typeof useApp>["shopDetails"]) {
  const html = generateReceiptHtml(bill, shopDetails);
  try {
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
              Alert.alert("Print Error", "Could not connect to printer. Sharing as PDF instead.");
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
  } catch (e) {
    Alert.alert("Error", String(e));
  }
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

function ReceiptModal({
  visible,
  bill,
  onClose,
}: {
  visible: boolean;
  bill: Bill | null;
  onClose: () => void;
}) {
  const colors = useColors();
  const { shopDetails } = useApp();
  if (!bill) return null;

  const date = new Date(bill.timestamp);
  const dateStr = date.toLocaleDateString("en-LK", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const timeStr = date.toLocaleTimeString("en-LK", { hour: "2-digit", minute: "2-digit" });

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.receiptOverlay}>
        <View style={[styles.receiptContainer, { backgroundColor: colors.card }]}>
          <TouchableOpacity style={styles.closeReceiptBtn} onPress={onClose}>
            <Feather name="x" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={[styles.receiptPaper, { backgroundColor: colors.receiptBg, borderColor: colors.border }]}>
              <Text style={[styles.shopName, { color: colors.foreground }]}>
                {shopDetails.name || "KADE"}
              </Text>
              {!!shopDetails.phone && (
                <Text style={[styles.shopMeta, { color: colors.mutedForeground }]}>{shopDetails.phone}</Text>
              )}
              {!!shopDetails.address && (
                <Text style={[styles.shopMeta, { color: colors.mutedForeground }]}>{shopDetails.address}</Text>
              )}
              <Text style={[styles.receiptDate, { color: colors.mutedForeground }]}>
                {dateStr}  {timeStr}
              </Text>
              <View style={[styles.dashedLine, { borderColor: colors.border }]} />

              <View style={styles.receiptHeader}>
                <Text style={[styles.receiptColLabel, { color: colors.mutedForeground, flex: 2 }]}>Item</Text>
                <Text style={[styles.receiptColLabel, { color: colors.mutedForeground, flex: 1, textAlign: "right" }]}>Qty</Text>
                <Text style={[styles.receiptColLabel, { color: colors.mutedForeground, flex: 1.2, textAlign: "right" }]}>Price</Text>
                <Text style={[styles.receiptColLabel, { color: colors.mutedForeground, flex: 1.2, textAlign: "right" }]}>Total</Text>
              </View>

              {bill.items.map((item) => {
                const price = item.customPrice ?? item.product.price;
                const lineTotal = price * item.quantity;
                const unitSuffix = item.product.unit === "piece" ? "" : ` ${item.product.unit}`;
                return (
                  <View key={item.cartId} style={styles.receiptItemRow}>
                    <View style={{ flex: 2 }}>
                      <Text style={[styles.receiptItemSi, { color: colors.foreground }]}>
                        {item.product.nameSi}
                      </Text>
                    </View>
                    <Text style={[styles.receiptItemVal, { color: colors.mutedForeground, flex: 1 }]}>
                      {item.quantity}{unitSuffix}
                    </Text>
                    <Text style={[styles.receiptItemVal, { color: colors.mutedForeground, flex: 1.2 }]}>
                      {price.toFixed(2)}
                    </Text>
                    <Text style={[styles.receiptItemTotal, { color: colors.foreground, flex: 1.2 }]}>
                      {lineTotal.toFixed(2)}
                    </Text>
                  </View>
                );
              })}

              <View style={[styles.dashedLine, { borderColor: colors.border }]} />

              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.foreground }]}>TOTAL</Text>
                <Text style={[styles.summaryValue, { color: colors.foreground }]}>Rs. {bill.total.toFixed(2)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>CASH</Text>
                <Text style={[styles.summaryValue, { color: colors.mutedForeground }]}>Rs. {bill.cash.toFixed(2)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.success }]}>BALANCE</Text>
                <Text style={[styles.summaryValue, { color: colors.success }]}>Rs. {bill.change.toFixed(2)}</Text>
              </View>

              <View style={[styles.dashedLine, { borderColor: colors.border }]} />
              <Text style={[styles.receiptFooter, { color: colors.mutedForeground }]}>
                {shopDetails.receiptMessage || "ස්තූතියි · Thank you"}
              </Text>
            </View>

            <View style={styles.printOptions}>
              <TouchableOpacity
                style={[styles.printBtn, { backgroundColor: colors.primary }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  printOrShareReceipt(bill, shopDetails);
                }}
              >
                <Feather name="printer" size={18} color="#fff" />
                <Text style={styles.printBtnText}>Print Receipt</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.shareBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
                onPress={() => {
                  const html = generateReceiptHtml(bill, shopDetails);
                  shareAsPdf(html);
                }}
              >
                <Feather name="share-2" size={18} color={colors.foreground} />
                <Text style={[styles.shareBtnText, { color: colors.foreground }]}>Share PDF</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export default function BillScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    products,
    cartItems,
    removeFromCart,
    updateCartItem,
    cartTotal,
    clearCart,
    addToCart,
  } = useApp();

  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [editInitialQty, setEditInitialQty] = useState<number | undefined>();
  const [editInitialPrice, setEditInitialPrice] = useState<number | undefined>();
  const [qtyModalVisible, setQtyModalVisible] = useState(false);
  const [checkoutVisible, setCheckoutVisible] = useState(false);
  const [receiptBill, setReceiptBill] = useState<Bill | null>(null);
  const [receiptVisible, setReceiptVisible] = useState(false);
  const [editingCartId, setEditingCartId] = useState<string | null>(null);

  const searchRef = useRef<TextInput>(null);

  const handleSearch = (text: string) => {
    setSearch(text);
    if (text.trim().length === 0) {
      setSuggestions([]);
      return;
    }
    const q = text.toLowerCase();
    const filtered = products.filter((p) => p.nameEn.toLowerCase().includes(q));
    setSuggestions(filtered.slice(0, 6));
  };

  const handleSelectProduct = (product: Product) => {
    Haptics.selectionAsync();
    setSelectedProduct(product);
    setSuggestions([]);
    setSearch("");
    setEditingCartId(null);
    setEditInitialQty(undefined);
    setEditInitialPrice(undefined);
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
    setEditingCartId(null);
  };

  const handleEditCartItem = (item: CartItem) => {
    setSelectedProduct(item.product);
    setEditingCartId(item.cartId);
    setEditInitialQty(item.quantity);
    setEditInitialPrice(item.customPrice);
    setQtyModalVisible(true);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.card, paddingTop: topPad + 12, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Bill</Text>
        {cartItems.length > 0 && (
          <TouchableOpacity
            onPress={() =>
              Alert.alert("Clear Bill", "Remove all items from this bill?", [
                { text: "Cancel", style: "cancel" },
                { text: "Clear", style: "destructive", onPress: clearCart },
              ])
            }
          >
            <Text style={[styles.clearText, { color: colors.destructive }]}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Search */}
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
                <View style={{ flex: 1 }}>
                  <Text style={[styles.suggestionName, { color: colors.foreground }]}>{p.nameEn}</Text>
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

      {/* Content */}
      {cartItems.length === 0 ? (
        <View style={styles.emptyCart}>
          <Feather name="shopping-cart" size={52} color={colors.border} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Bill is empty</Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Search a product above to start billing
          </Text>
        </View>
      ) : (
        <FlatList
          data={cartItems}
          keyExtractor={(item) => item.cartId}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10 }}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const price = item.customPrice ?? item.product.price;
            const lineTotal = price * item.quantity;
            const isWeighted = item.product.unit !== "piece";
            return (
              <View style={[styles.cartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.cartItemName, { color: colors.foreground }]}>
                    {item.product.nameEn}
                  </Text>
                  <Text style={[styles.cartItemSi, { color: colors.mutedForeground }]}>
                    {item.product.nameSi}
                  </Text>
                  <Text style={[styles.cartItemMeta, { color: colors.mutedForeground }]}>
                    {item.quantity}{isWeighted ? ` ${item.product.unit}` : " pcs"} × Rs.{" "}
                    {price.toFixed(2)}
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

      {/* Footer — always in flex flow, never absolute */}
      {cartItems.length > 0 && (
        <View
          style={[
            styles.footer,
            { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: bottomPad + 12 },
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
            <Feather name="dollar-sign" size={20} color="#fff" />
            <Text style={styles.checkoutBtnText}>Checkout</Text>
          </TouchableOpacity>
        </View>
      )}

      <QuantityModal
        product={selectedProduct}
        visible={qtyModalVisible}
        initialQty={editInitialQty}
        initialCustomPrice={editInitialPrice}
        onConfirm={handleQtyConfirm}
        onClose={() => {
          setQtyModalVisible(false);
          setSelectedProduct(null);
          setEditingCartId(null);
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
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    zIndex: 10,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
  },
  searchInput: { flex: 1, fontSize: 16, fontFamily: "Inter_400Regular" },
  suggestionList: {
    position: "absolute",
    top: 62,
    left: 14,
    right: 14,
    borderRadius: 12,
    borderWidth: 1,
    zIndex: 100,
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    overflow: "hidden",
  },
  suggestionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  suggestionName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  suggestionSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  emptyCart: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    paddingHorizontal: 40,
    lineHeight: 20,
  },
  cartCard: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    padding: 13,
    marginBottom: 8,
    gap: 10,
  },
  cartItemName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  cartItemSi: { fontSize: 12, fontFamily: "Inter_400Regular" },
  cartItemMeta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  cartRight: { alignItems: "flex-end", gap: 8 },
  cartLineTotal: { fontSize: 16, fontFamily: "Inter_700Bold" },
  cartActions: { flexDirection: "row", gap: 8 },
  iconBtn: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  footer: {
    paddingTop: 14,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    gap: 10,
  },
  footerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  footerLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  footerTotal: { fontSize: 26, fontFamily: "Inter_700Bold" },
  checkoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
  },
  checkoutBtnText: { color: "#fff", fontSize: 17, fontFamily: "Inter_700Bold" },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40, gap: 14 },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 8 },
  sheetTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  sheetSub: { fontSize: 14, fontFamily: "Inter_400Regular", marginTop: -8 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16, fontFamily: "Inter_400Regular" },
  totalPreview: { fontSize: 20, fontFamily: "Inter_700Bold", textAlign: "center" },
  confirmBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 15, borderRadius: 14, marginTop: 4 },
  confirmBtnText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  checkoutSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40, gap: 16 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, borderRadius: 12 },
  totalLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  totalAmount: { fontSize: 30, fontFamily: "Inter_700Bold" },
  changeRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 14, borderRadius: 12 },
  changeLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  changeAmount: { fontSize: 26, fontFamily: "Inter_700Bold" },
  receiptOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", alignItems: "center", padding: 16 },
  receiptContainer: { width: "100%", maxHeight: "92%", borderRadius: 20, padding: 18 },
  closeReceiptBtn: { alignSelf: "flex-end", marginBottom: 6 },
  receiptPaper: { padding: 18, borderRadius: 12, borderWidth: 1, marginBottom: 14 },
  shopName: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "center", letterSpacing: 4 },
  shopMeta: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 2 },
  receiptDate: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 6, marginBottom: 8 },
  dashedLine: { borderTopWidth: 1, borderStyle: "dashed", marginVertical: 10 },
  receiptHeader: { flexDirection: "row", marginBottom: 4 },
  receiptColLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, textTransform: "uppercase" },
  receiptItemRow: { flexDirection: "row", alignItems: "flex-start", paddingVertical: 5 },
  receiptItemSi: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  receiptItemVal: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "right" },
  receiptItemTotal: { fontSize: 13, fontFamily: "Inter_700Bold", textAlign: "right" },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 3 },
  summaryLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  summaryValue: { fontSize: 16, fontFamily: "Inter_700Bold" },
  receiptFooter: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 6 },
  printOptions: { flexDirection: "row", gap: 10 },
  printBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14 },
  printBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold" },
  shareBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14, borderWidth: 1 },
  shareBtnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
});
