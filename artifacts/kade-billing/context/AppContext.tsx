import AsyncStorage from "@react-native-async-storage/async-storage";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Alert, Platform } from "react-native";

export type Unit = "piece" | "kg" | "g" | "ml" | "L";
export type PrinterWidth = "58mm" | "80mm";

export interface Product {
  id: string;
  nameEn: string;
  nameSi: string;
  unit: Unit;
  price: number;
}

export interface CartItem {
  cartId: string;
  product: Product;
  quantity: number;   // in sellUnit
  sellUnit: Unit;     // unit used when selling (may differ from product.unit)
  lineTotal: number;  // pre-calculated total for this line
  customPrice?: number; // overrides entire lineTotal
}

export interface Bill {
  id: string;
  items: CartItem[];
  total: number;
  cash: number;
  change: number;
  timestamp: number;
}

export interface ShopDetails {
  name: string;
  phone: string;
  address: string;
  receiptMessage: string;
  printerWidth: PrinterWidth;
}

/** Convert quantity from sellUnit to product's base unit, return line total */
export function calcLineTotal(
  product: Product,
  quantity: number,
  sellUnit: Unit,
  customPrice?: number
): number {
  if (customPrice !== undefined) return customPrice;
  let qtyInBase = quantity;
  if (product.unit === "kg" && sellUnit === "g") qtyInBase = quantity / 1000;
  else if (product.unit === "g" && sellUnit === "kg") qtyInBase = quantity * 1000;
  else if (product.unit === "L" && sellUnit === "ml") qtyInBase = quantity / 1000;
  else if (product.unit === "ml" && sellUnit === "L") qtyInBase = quantity * 1000;
  return product.price * qtyInBase;
}

/** Returns the sell units available for a given base unit */
export function getSellUnits(baseUnit: Unit): Unit[] {
  if (baseUnit === "kg") return ["kg", "g"];
  if (baseUnit === "g") return ["g", "kg"];
  if (baseUnit === "L") return ["L", "ml"];
  if (baseUnit === "ml") return ["ml", "L"];
  return ["piece"];
}

interface AppContextValue {
  products: Product[];
  addProduct: (product: Omit<Product, "id">) => void;
  updateProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;

  cartItems: CartItem[];
  addToCart: (product: Product, quantity: number, sellUnit: Unit, customPrice?: number) => void;
  updateCartItem: (cartId: string, quantity: number, sellUnit: Unit, customPrice?: number) => void;
  removeFromCart: (cartId: string) => void;
  clearCart: () => void;
  cartTotal: number;

  bills: Bill[];
  saveBill: (cash: number) => Bill;
  clearBillHistory: () => void;

  shopDetails: ShopDetails;
  updateShopDetails: (details: ShopDetails) => void;

  exportData: () => Promise<void>;
  importData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const PRODUCTS_KEY = "kade_products";
const BILLS_KEY = "kade_bills";
const SHOP_KEY = "kade_shop";

const DEFAULT_SHOP: ShopDetails = {
  name: "KADE",
  phone: "",
  address: "",
  receiptMessage: "ස්තූතියි · Thank you",
  printerWidth: "80mm",
};

function genId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [shopDetails, setShopDetails] = useState<ShopDetails>(DEFAULT_SHOP);

  useEffect(() => {
    AsyncStorage.multiGet([PRODUCTS_KEY, BILLS_KEY, SHOP_KEY]).then((pairs) => {
      const productsRaw = pairs[0][1];
      const billsRaw = pairs[1][1];
      const shopRaw = pairs[2][1];
      if (productsRaw) setProducts(JSON.parse(productsRaw));
      if (billsRaw) setBills(JSON.parse(billsRaw));
      if (shopRaw) {
        const saved = JSON.parse(shopRaw);
        setShopDetails({ ...DEFAULT_SHOP, ...saved });
      }
    });
  }, []);

  const saveProducts = useCallback((updated: Product[]) => {
    setProducts(updated);
    AsyncStorage.setItem(PRODUCTS_KEY, JSON.stringify(updated));
  }, []);

  const saveBillsList = useCallback((updated: Bill[]) => {
    setBills(updated);
    AsyncStorage.setItem(BILLS_KEY, JSON.stringify(updated));
  }, []);

  const addProduct = useCallback(
    (product: Omit<Product, "id">) => {
      saveProducts([...products, { ...product, id: genId() }]);
    },
    [products, saveProducts]
  );

  const updateProduct = useCallback(
    (product: Product) => {
      saveProducts(products.map((p) => (p.id === product.id ? product : p)));
    },
    [products, saveProducts]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      saveProducts(products.filter((p) => p.id !== id));
    },
    [products, saveProducts]
  );

  const updateShopDetails = useCallback((details: ShopDetails) => {
    setShopDetails(details);
    AsyncStorage.setItem(SHOP_KEY, JSON.stringify(details));
  }, []);

  const cartTotal = cartItems.reduce((sum, item) => sum + item.lineTotal, 0);

  const addToCart = useCallback(
    (product: Product, quantity: number, sellUnit: Unit, customPrice?: number) => {
      const total = calcLineTotal(product, quantity, sellUnit, customPrice);
      // Same product + same sellUnit → merge quantities
      const existing = cartItems.find(
        (c) => c.product.id === product.id && c.sellUnit === sellUnit && c.customPrice === undefined && customPrice === undefined
      );
      if (existing) {
        setCartItems(
          cartItems.map((c) =>
            c.cartId === existing.cartId
              ? { ...c, quantity: c.quantity + quantity, lineTotal: c.lineTotal + total }
              : c
          )
        );
      } else {
        setCartItems([
          ...cartItems,
          { cartId: genId(), product, quantity, sellUnit, lineTotal: total, customPrice },
        ]);
      }
    },
    [cartItems]
  );

  const updateCartItem = useCallback(
    (cartId: string, quantity: number, sellUnit: Unit, customPrice?: number) => {
      setCartItems(
        cartItems.map((c) => {
          if (c.cartId !== cartId) return c;
          const total = calcLineTotal(c.product, quantity, sellUnit, customPrice);
          return { ...c, quantity, sellUnit, lineTotal: total, customPrice };
        })
      );
    },
    [cartItems]
  );

  const removeFromCart = useCallback(
    (cartId: string) => {
      setCartItems(cartItems.filter((c) => c.cartId !== cartId));
    },
    [cartItems]
  );

  const clearCart = useCallback(() => setCartItems([]), []);

  const saveBill = useCallback(
    (cash: number): Bill => {
      const bill: Bill = {
        id: genId(),
        items: cartItems,
        total: cartTotal,
        cash,
        change: cash - cartTotal,
        timestamp: Date.now(),
      };
      saveBillsList([bill, ...bills]);
      setCartItems([]);
      return bill;
    },
    [cartItems, cartTotal, bills, saveBillsList]
  );

  const clearBillHistory = useCallback(() => saveBillsList([]), [saveBillsList]);

  const exportData = useCallback(async () => {
    try {
      if (Platform.OS === "web") {
        Alert.alert("Export", "Export is only available on mobile devices.");
        return;
      }
      const data = JSON.stringify(
        { version: 2, products, bills, shopDetails, exportedAt: Date.now() },
        null,
        2
      );
      const path = (FileSystem.documentDirectory ?? "") + "kade-backup.json";
      await FileSystem.writeAsStringAsync(path, data);
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(path, {
          mimeType: "application/json",
          dialogTitle: "Export Kade Database",
          UTI: "public.json",
        });
      } else {
        Alert.alert("Exported", `Saved to: ${path}`);
      }
    } catch (e) {
      Alert.alert("Export Failed", String(e));
    }
  }, [products, bills, shopDetails]);

  const importData = useCallback(async () => {
    try {
      if (Platform.OS === "web") {
        Alert.alert("Import", "Import is only available on mobile devices.");
        return;
      }
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/json", "text/plain", "*/*"],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;

      const asset = result.assets[0];
      const content = await FileSystem.readAsStringAsync(asset.uri);
      const imported = JSON.parse(content);

      if (!imported.products || !Array.isArray(imported.products)) {
        Alert.alert("Invalid File", "This does not appear to be a valid Kade backup.");
        return;
      }

      const existingIds = new Set(products.map((p) => p.id));
      const newProducts = (imported.products as Product[]).filter((p) => !existingIds.has(p.id));
      saveProducts([...products, ...newProducts]);

      let newBillCount = 0;
      if (imported.bills && Array.isArray(imported.bills)) {
        const existingBillIds = new Set(bills.map((b) => b.id));
        const newBills = (imported.bills as Bill[]).filter((b) => !existingBillIds.has(b.id));
        newBillCount = newBills.length;
        saveBillsList([...bills, ...newBills].sort((a, b) => b.timestamp - a.timestamp));
      }

      if (
        imported.shopDetails &&
        shopDetails.name === DEFAULT_SHOP.name &&
        !shopDetails.phone &&
        !shopDetails.address
      ) {
        updateShopDetails({ ...DEFAULT_SHOP, ...imported.shopDetails });
      }

      Alert.alert(
        "Import Successful",
        `Added ${newProducts.length} new product(s) and ${newBillCount} new bill(s).`
      );
    } catch (e) {
      Alert.alert("Import Failed", "Could not read the selected file.\n" + String(e));
    }
  }, [products, bills, shopDetails, saveProducts, saveBillsList, updateShopDetails]);

  return (
    <AppContext.Provider
      value={{
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        cartItems,
        addToCart,
        updateCartItem,
        removeFromCart,
        clearCart,
        cartTotal,
        bills,
        saveBill,
        clearBillHistory,
        shopDetails,
        updateShopDetails,
        exportData,
        importData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
