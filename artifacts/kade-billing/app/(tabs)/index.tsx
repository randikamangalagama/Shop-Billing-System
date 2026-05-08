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

import {
  CartItem,
  Product,
  Unit,
  calcLineTotal,
  getSellUnits,
  useApp,
} from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { generateReceiptHtml } from "@/utils/receipt";

function formatPrice(n: number) {
  return `Rs. ${n.toFixed(2)}`;
}

function unitLabel(u: Unit) {
  return u === "piece" ? "pcs" : u;
}

// ─── Quantity / Unit Modal (appears at TOP so keyboard doesn't cover it) ──────
function QuantityModal({
  product,
  visible,
  onConfirm,
  onClose,
  initialQty,
  initialSellUnit,
  initialCustomPrice,
}: {
  product: Product | null;
  visible: boolean;
  onConfirm: (qty: number, sellUnit: Unit, customPrice?: number) => void;
  onClose: () => void;
  initialQty?: number;
  initialSellUnit?: Unit;
  initialCustomPrice?: number;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [qty, setQty] = useState(initialQty?.toString() ?? "");
  const [sellUnit, setSellUnit] = useState<Unit>(
    initialSellUnit ?? product?.unit ?? "piece"
  );
  const [customPriceStr, setCustomPriceStr] = useState(
    initialCustomPrice?.toString() ?? ""
  );

  React.useEffect(() => {
    if (visible && product) {
      setQty(initialQty?.toString() ?? "");
      setSellUnit(initialSellUnit ?? product.unit);
      setCustomPriceStr(initialCustomPrice?.toString() ?? "");
    }
  }, [visible, product, initialQty, initialSellUnit, initialCustomPrice]);

  if (!product) return null;

  const availableUnits = getSellUnits(product.unit);
  const qtyNum = parseFloat(qty) || 0;
  const customPriceNum = customPriceStr ? parseFloat(customPriceStr) : undefined;
  const preview = qtyNum > 0
    ? calcLineTotal(product, qtyNum, sellUnit, customPriceNum)
    : null;

  const handleConfirm = () => {
    const quantity = parseFloat(qty);
    if (isNaN(quantity) || quantity <= 0) {
      Alert.alert("Invalid quantity", "Please enter a valid amount.");
      return;
    }
    onConfirm(quantity, sellUnit, customPriceNum);
    setQty("");
    setCustomPriceStr("");
  };

  const pricePerSellUnit = (() => {
    if (product.unit === "kg" && sellUnit === "g") return product.price / 1000;
    if (product.unit === "g" && sellUnit === "kg") return product.price * 1000;
    if (product.unit === "L" && sellUnit === "ml") return product.price / 1000;
    if (product.unit === "ml" && sellUnit === "L") return product.price * 1000;
    return product.price;
  })();

  const topPad = Platform.OS === "web" ? 80 : insets.top + 16;

  return (
    <Modal visible={visible} transparent animationType="fade">
      {/* Overlay — tap outside to close */}
      <Pressable
        style={[styles.qtyOverlay, { paddingTop: topPad }]}
        onPress={onClose}
      >
        {/* Sheet — stops tap propagation */}
        <Pressable
          style={[styles.qtySheet, { backgroundColor: colors.card }]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <View style={styles.qtyHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.qtyProductName, { color: colors.foreground }]} numberOfLines={1}>
                {product.nameEn}
              </Text>
              <Text style={[styles.qtyProductSi, { color: colors.mutedForeground }]}>
                {product.nameSi} · {formatPrice(product.price)}/{product.unit}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Feather name="x" size={22} color={colors.mutedForeground} />
            </TouchableOpacity>
          </View>

          {/* Unit selector — only shown when multiple units available */}
          {availableUnits.length > 1 && (
            <View style={[styles.unitSelector, { backgroundColor: colors.searchBg }]}>
              {availableUnits.map((u) => (
                <TouchableOpacity
                  key={u}
                  style={[
                    styles.unitBtn,
                    sellUnit === u && { backgroundColor: colors.primary },
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSellUnit(u);
                  }}
                >
                  <Text
                    style={[
                      styles.unitBtnText,
                      { color: sellUnit === u ? "#fff" : colors.mutedForeground },
                    ]}
                  >
                    {u}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Quantity input */}
          <View style={styles.qtyRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.qtyFieldLabel, { color: colors.mutedForeground }]}>
                {product.unit === "piece" ? "Quantity" : `Amount (${sellUnit})`}
              </Text>
              <TextInput
                style={[
                  styles.qtyInput,
                  { borderColor: colors.primary, color: colors.foreground, backgroundColor: colors.searchBg },
                ]}
                value={qty}
                onChangeText={setQty}
                keyboardType="decimal-pad"
                placeholder={product.unit === "piece" ? "1" : `e.g. 500`}
                placeholderTextColor={colors.mutedForeground}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handleConfirm}
              />
            </View>
            {/* Live price preview badge */}
            {preview !== null && (
              <View style={[styles.previewBadge, { backgroundColor: colors.primary + "18" }]}>
                <Text style={[styles.previewLabel, { color: colors.mutedForeground }]}>Total</Text>
                <Text style={[styles.previewAmt, { color: colors.primary }]}>
                  {formatPrice(preview)}
                </Text>
                {availableUnits.length > 1 && (
                  <Text style={[styles.previewSub, { color: colors.mutedForeground }]}>
                    @{formatPrice(pricePerSellUnit)}/{sellUnit}
                  </Text>
                )}
              </View>
            )}
          </View>

          {/* Custom total override (collapsed by default) */}
          <Text style={[styles.qtyFieldLabel, { color: colors.mutedForeground, marginTop: 8 }]}>
            Custom total price (optional)
          </Text>
          <TextInput
            style={[
              styles.qtyInputSmall,
              { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.searchBg },
            ]}
            value={customPriceStr}
            onChangeText={setCustomPriceStr}
            keyboardType="decimal-pad"
            placeholder={preview !== null ? `Default: ${formatPrice(preview)}` : "Override total"}
            placeholderTextColor={colors.mutedForeground}
            returnKeyType="done"
            onSubmitEditing={handleConfirm}
          />

          <TouchableOpacity
            style={[styles.qtyConfirmBtn, { backgroundColor: colors.primary }]}
            onPress={handleConfirm}
          >
            <Feather name="plus" size={18} color="#fff" />
            <Text style={styles.qtyConfirmText}>Add to Bill</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ─── Checkout Modal ────────────────────────────────────────────────────────────
type BillType = {
  id: string;
  items: CartItem[];
  total: number;
  cash: number;
  change: number;
  timestamp: number;
};

function CheckoutModal({
  visible,
  onClose,
  onComplete,
}: {
  visible: boolean;
  onClose: () => void;
  onComplete: (bill: BillType) => void;
}) {
  const colors = useColors();
  const { cartTotal, saveBill } = useApp();
  const [cash, setCash] = useState("");

  const cashNum = parseFloat(cash) || 0;
  const change = cashNum - cartTotal;
  const canPay = cashNum >= cartTotal && cartTotal > 0;

  const handlePay = () => {
    if (!canPay) {
      Alert.alert("Insufficient cash", "Cash given is less than the total.");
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
        <Pressable style={styles.bottomOverlay} onPress={onClose}>
          <Pressable style={[styles.bottomSheet, { backgroundColor: colors.card }]}>
            <View style={[styles.handle, { backgroundColor: colors.muted }]} />
            <Text style={[styles.sheetTitle, { color: colors.foreground }]}>Checkout</Text>

            <View style={[styles.totalRow, { backgroundColor: colors.secondary }]}>
              <Text style={[styles.totalLabel, { color: colors.primary }]}>Total</Text>
              <Text style={[styles.totalAmt, { color: colors.primary }]}>{formatPrice(cartTotal)}</Text>
            </View>

            <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Cash Received (Rs.)</Text>
            <TextInput
              style={[
                styles.cashInput,
                { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.searchBg },
              ]}
              value={cash}
              onChangeText={setCash}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={colors.mutedForeground}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handlePay}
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
                <Text style={[styles.changeAmt, { color: change >= 0 ? colors.success : colors.destructive }]}>
                  {formatPrice(Math.abs(change))}
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.payBtn, { backgroundColor: canPay ? colors.success : colors.muted }]}
              onPress={handlePay}
            >
              <Feather name="check-circle" size={18} color={canPay ? "#fff" : colors.mutedForeground} />
              <Text style={[styles.payBtnText, { color: canPay ? "#fff" : colors.mutedForeground }]}>
                Complete Payment
              </Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── Receipt helpers ───────────────────────────────────────────────────────────
async function shareAsPdf(html: string) {
  try {
    const { uri } = await Print.printToFileAsync({ html, width: 320 });
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "Share Receipt", UTI: "com.adobe.pdf" });
    } else {
      Alert.alert("PDF saved", uri);
    }
  } catch (e) {
    Alert.alert("PDF Error", String(e));
  }
}

function printOrShare(bill: BillType, shopDetails: ReturnType<typeof useApp>["shopDetails"]) {
  if (Platform.OS === "web") {
    Alert.alert("Print", "Printing is only available on mobile.");
    return;
  }
  const html = generateReceiptHtml(bill, shopDetails);
  Alert.alert("Receipt", "How would you like to handle this receipt?", [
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
    { text: "Share as PDF", onPress: () => shareAsPdf(html) },
    { text: "Cancel", style: "cancel" },
  ]);
}

// ─── Receipt on-screen viewer ─────────────────────────────────────────────────
function ReceiptModal({ visible, bill, onClose }: { visible: boolean; bill: BillType | null; onClose: () => void }) {
  const colors = useColors();
  const { shopDetails } = useApp();
  if (!bill) return null;

  const date = new Date(bill.timestamp);
  const dateStr = date.toLocaleDateString("en-LK", { day: "2-digit", month: "2-digit", year: "numeric" });
  const timeStr = date.toLocaleTimeString("en-LK", { hour: "2-digit", minute: "2-digit" });

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.receiptOverlay}>
        <View style={[styles.receiptContainer, { backgroundColor: colors.card }]}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Feather name="x" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={[styles.receiptPaper, { backgroundColor: colors.receiptBg, borderColor: colors.border }]}>
              <Text style={[styles.shopName, { color: colors.foreground }]}>{shopDetails.name || "KADE"}</Text>
              {!!shopDetails.phone && <Text style={[styles.shopMeta, { color: colors.mutedForeground }]}>{shopDetails.phone}</Text>}
              {!!shopDetails.address && <Text style={[styles.shopMeta, { color: colors.mutedForeground }]}>{shopDetails.address}</Text>}
              <Text style={[styles.receiptDate, { color: colors.mutedForeground }]}>{dateStr}  {timeStr}</Text>

              <View style={[styles.dashed, { borderColor: colors.border }]} />

              <View style={styles.rcHeader}>
                <Text style={[styles.rcColHead, { color: colors.mutedForeground, flex: 2 }]}>Item</Text>
                <Text style={[styles.rcColHead, { color: colors.mutedForeground, flex: 1.2, textAlign: "right" }]}>Qty</Text>
                <Text style={[styles.rcColHead, { color: colors.mutedForeground, flex: 1.4, textAlign: "right" }]}>Total</Text>
              </View>

              {bill.items.map((item) => (
                <View key={item.cartId} style={styles.rcRow}>
                  <View style={{ flex: 2 }}>
                    <Text style={[styles.rcNameSi, { color: colors.foreground }]}>{item.product.nameSi}</Text>
                    <Text style={[styles.rcNameEn, { color: colors.mutedForeground }]}>{item.product.nameEn}</Text>
                    {item.customPrice === undefined && (
                      <Text style={[styles.rcPricePer, { color: colors.mutedForeground }]}>
                        @{formatPrice(item.product.price)}/{item.product.unit}
                      </Text>
                    )}
                  </View>
                  <Text style={[styles.rcVal, { color: colors.mutedForeground, flex: 1.2 }]}>
                    {item.quantity}{item.sellUnit === "piece" ? "" : item.sellUnit}
                  </Text>
                  <Text style={[styles.rcTotal, { color: colors.foreground, flex: 1.4 }]}>
                    {formatPrice(item.lineTotal)}
                  </Text>
                </View>
              ))}

              <View style={[styles.dashed, { borderColor: colors.border }]} />

              <View style={styles.summRow}>
                <Text style={[styles.summLabel, { color: colors.foreground }]}>TOTAL</Text>
                <Text style={[styles.summValue, { color: colors.foreground }]}>Rs. {bill.total.toFixed(2)}</Text>
              </View>
              <View style={styles.summRow}>
                <Text style={[styles.summLabel, { color: colors.mutedForeground }]}>CASH</Text>
                <Text style={[styles.summValue, { color: colors.mutedForeground }]}>Rs. {bill.cash.toFixed(2)}</Text>
              </View>
              <View style={styles.summRow}>
                <Text style={[styles.summLabel, { color: colors.success }]}>BALANCE</Text>
                <Text style={[styles.summValue, { color: colors.success }]}>Rs. {bill.change.toFixed(2)}</Text>
              </View>

              <View style={[styles.dashed, { borderColor: colors.border }]} />
              <Text style={[styles.receiptFooter, { color: colors.mutedForeground }]}>
                {shopDetails.receiptMessage || "ස්තූතියි · Thank you"}
              </Text>
            </View>

            <View style={styles.printOptions}>
              <TouchableOpacity
                style={[styles.printBtn, { backgroundColor: colors.primary }]}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); printOrShare(bill, shopDetails); }}
              >
                <Feather name="printer" size={18} color="#fff" />
                <Text style={styles.printBtnText}>Print Receipt</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.shareBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
                onPress={() => shareAsPdf(generateReceiptHtml(bill, shopDetails))}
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

// ─── Main Bill Screen ─────────────────────────────────────────────────────────
export default function BillScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { products, cartItems, removeFromCart, updateCartItem, cartTotal, clearCart, addToCart } = useApp();

  const [search, setSearch] = useState("");
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [editCartId, setEditCartId] = useState<string | null>(null);
  const [editInitialQty, setEditInitialQty] = useState<number | undefined>();
  const [editInitialSellUnit, setEditInitialSellUnit] = useState<Unit | undefined>();
  const [editInitialCustomPrice, setEditInitialCustomPrice] = useState<number | undefined>();
  const [qtyModalVisible, setQtyModalVisible] = useState(false);
  const [checkoutVisible, setCheckoutVisible] = useState(false);
  const [receiptBill, setReceiptBill] = useState<BillType | null>(null);
  const [receiptVisible, setReceiptVisible] = useState(false);
  const searchRef = useRef<TextInput>(null);

  const handleSearch = (text: string) => {
    setSearch(text);
    if (!text.trim()) { setSuggestions([]); return; }
    const q = text.toLowerCase();
    setSuggestions(products.filter((p) => p.nameEn.toLowerCase().includes(q)).slice(0, 6));
  };

  const handleSelectProduct = (product: Product) => {
    Haptics.selectionAsync();
    setSelectedProduct(product);
    setEditCartId(null);
    setEditInitialQty(undefined);
    setEditInitialSellUnit(undefined);
    setEditInitialCustomPrice(undefined);
    setSuggestions([]);
    setSearch("");
    setQtyModalVisible(true);
  };

  const handleEditCartItem = (item: CartItem) => {
    setSelectedProduct(item.product);
    setEditCartId(item.cartId);
    setEditInitialQty(item.quantity);
    setEditInitialSellUnit(item.sellUnit);
    setEditInitialCustomPrice(item.customPrice);
    setQtyModalVisible(true);
  };

  const handleQtyConfirm = (qty: number, sellUnit: Unit, customPrice?: number) => {
    if (!selectedProduct) return;
    if (editCartId) {
      updateCartItem(editCartId, qty, sellUnit, customPrice);
    } else {
      addToCart(selectedProduct, qty, sellUnit, customPrice);
    }
    setQtyModalVisible(false);
    setSelectedProduct(null);
    setEditCartId(null);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card, paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Bill</Text>
        {cartItems.length > 0 && (
          <TouchableOpacity onPress={() =>
            Alert.alert("Clear Bill", "Remove all items from this bill?", [
              { text: "Cancel", style: "cancel" },
              { text: "Clear", style: "destructive", onPress: clearCart },
            ])
          }>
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
                  <Text style={[styles.suggName, { color: colors.foreground }]}>{p.nameEn}</Text>
                  <Text style={[styles.suggSub, { color: colors.mutedForeground }]}>
                    {p.nameSi} · {formatPrice(p.price)}/{unitLabel(p.unit)}
                  </Text>
                </View>
                <Feather name="plus-circle" size={20} color={colors.primary} />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* Cart content */}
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
          renderItem={({ item }) => (
            <View style={[styles.cartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.cartNameEn, { color: colors.foreground }]}>{item.product.nameEn}</Text>
                <Text style={[styles.cartNameSi, { color: colors.mutedForeground }]}>{item.product.nameSi}</Text>
                <Text style={[styles.cartMeta, { color: colors.mutedForeground }]}>
                  {item.quantity}{item.sellUnit !== "piece" ? item.sellUnit : " pcs"}
                  {item.sellUnit !== item.product.unit && ` (${item.product.unit} rate)`}
                  {item.customPrice !== undefined && (
                    <Text style={{ color: colors.accent }}> · custom</Text>
                  )}
                </Text>
              </View>
              <View style={styles.cartRight}>
                <Text style={[styles.cartLineTotal, { color: colors.primary }]}>
                  {formatPrice(item.lineTotal)}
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
                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); removeFromCart(item.cartId); }}
                  >
                    <Feather name="trash-2" size={14} color={colors.destructive} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        />
      )}

      {/* Footer — always in flex flow */}
      {cartItems.length > 0 && (
        <View style={[styles.footer, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: bottomPad + 12 }]}>
          <View style={styles.footerRow}>
            <Text style={[styles.footerLabel, { color: colors.mutedForeground }]}>
              {cartItems.length} item{cartItems.length !== 1 ? "s" : ""}
            </Text>
            <Text style={[styles.footerTotal, { color: colors.foreground }]}>{formatPrice(cartTotal)}</Text>
          </View>
          <TouchableOpacity
            style={[styles.checkoutBtn, { backgroundColor: colors.primary }]}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setCheckoutVisible(true); }}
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
        initialSellUnit={editInitialSellUnit}
        initialCustomPrice={editInitialCustomPrice}
        onConfirm={handleQtyConfirm}
        onClose={() => { setQtyModalVisible(false); setSelectedProduct(null); setEditCartId(null); }}
      />

      <CheckoutModal
        visible={checkoutVisible}
        onClose={() => setCheckoutVisible(false)}
        onComplete={(bill) => { setCheckoutVisible(false); setReceiptBill(bill); setReceiptVisible(true); }}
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

  // Header
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  clearText: { fontSize: 14, fontFamily: "Inter_500Medium" },

  // Search
  searchContainer: { paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, zIndex: 10 },
  searchBar: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 11, borderRadius: 12 },
  searchInput: { flex: 1, fontSize: 16, fontFamily: "Inter_400Regular" },
  suggestionList: { position: "absolute", top: 62, left: 14, right: 14, borderRadius: 12, borderWidth: 1, zIndex: 100, elevation: 8, shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, overflow: "hidden" },
  suggestionItem: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, gap: 12 },
  suggName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  suggSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },

  // Empty cart
  emptyCart: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", paddingHorizontal: 40, lineHeight: 20 },

  // Cart items
  cartCard: { flexDirection: "row", borderRadius: 12, borderWidth: 1, padding: 13, marginBottom: 8, gap: 10 },
  cartNameEn: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  cartNameSi: { fontSize: 12, fontFamily: "Inter_400Regular" },
  cartMeta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  cartRight: { alignItems: "flex-end", gap: 8 },
  cartLineTotal: { fontSize: 16, fontFamily: "Inter_700Bold" },
  cartActions: { flexDirection: "row", gap: 8 },
  iconBtn: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },

  // Footer
  footer: { paddingTop: 14, paddingHorizontal: 16, borderTopWidth: 1, gap: 10 },
  footerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  footerLabel: { fontSize: 14, fontFamily: "Inter_400Regular" },
  footerTotal: { fontSize: 26, fontFamily: "Inter_700Bold" },
  checkoutBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 16, borderRadius: 14 },
  checkoutBtnText: { color: "#fff", fontSize: 17, fontFamily: "Inter_700Bold" },

  // Quantity modal — TOP positioned
  qtyOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-start" },
  qtySheet: { margin: 14, borderRadius: 20, padding: 18, gap: 10, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
  qtyHeader: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  qtyProductName: { fontSize: 18, fontFamily: "Inter_700Bold" },
  qtyProductSi: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  unitSelector: { flexDirection: "row", borderRadius: 12, padding: 4, gap: 4 },
  unitBtn: { flex: 1, alignItems: "center", paddingVertical: 10, borderRadius: 9 },
  unitBtnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
  qtyRow: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  qtyFieldLabel: { fontSize: 12, fontFamily: "Inter_500Medium", marginBottom: 4 },
  qtyInput: { borderWidth: 2, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 14, fontSize: 28, fontFamily: "Inter_700Bold" },
  qtyInputSmall: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, fontFamily: "Inter_400Regular" },
  previewBadge: { borderRadius: 12, padding: 12, alignItems: "center", minWidth: 90 },
  previewLabel: { fontSize: 10, fontFamily: "Inter_500Medium", letterSpacing: 0.5 },
  previewAmt: { fontSize: 20, fontFamily: "Inter_700Bold", marginTop: 2 },
  previewSub: { fontSize: 9, fontFamily: "Inter_400Regular", marginTop: 2, textAlign: "center" },
  qtyConfirmBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14, marginTop: 4 },
  qtyConfirmText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },

  // Checkout modal
  bottomOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  bottomSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40, gap: 14 },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 8 },
  sheetTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, borderRadius: 12 },
  totalLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  totalAmt: { fontSize: 30, fontFamily: "Inter_700Bold" },
  cashInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, fontSize: 28, fontFamily: "Inter_700Bold" },
  changeRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 14, borderRadius: 12 },
  changeLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  changeAmt: { fontSize: 26, fontFamily: "Inter_700Bold" },
  payBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 15, borderRadius: 14 },
  payBtnText: { fontSize: 16, fontFamily: "Inter_700Bold" },

  // Receipt modal
  receiptOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", alignItems: "center", padding: 16 },
  receiptContainer: { width: "100%", maxHeight: "92%", borderRadius: 20, padding: 18 },
  closeBtn: { alignSelf: "flex-end", marginBottom: 6 },
  receiptPaper: { padding: 18, borderRadius: 12, borderWidth: 1, marginBottom: 14 },
  shopName: { fontSize: 20, fontFamily: "Inter_700Bold", textAlign: "center", letterSpacing: 3 },
  shopMeta: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 2 },
  receiptDate: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 6, marginBottom: 8 },
  dashed: { borderTopWidth: 1, borderStyle: "dashed", marginVertical: 10 },
  rcHeader: { flexDirection: "row", marginBottom: 4 },
  rcColHead: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, textTransform: "uppercase" },
  rcRow: { flexDirection: "row", alignItems: "flex-start", paddingVertical: 6 },
  rcNameSi: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  rcNameEn: { fontSize: 11, fontFamily: "Inter_400Regular" },
  rcPricePer: { fontSize: 10, fontFamily: "Inter_400Regular" },
  rcVal: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "right", paddingTop: 2 },
  rcTotal: { fontSize: 13, fontFamily: "Inter_700Bold", textAlign: "right" },
  summRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 3 },
  summLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  summValue: { fontSize: 16, fontFamily: "Inter_700Bold" },
  receiptFooter: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 6 },
  printOptions: { flexDirection: "row", gap: 10 },
  printBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14 },
  printBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold" },
  shareBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14, borderWidth: 1 },
  shareBtnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
});
