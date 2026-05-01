import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export type Unit = "piece" | "kg" | "g" | "ml" | "L";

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
  quantity: number;
  customPrice?: number;
}

export interface Bill {
  id: string;
  items: CartItem[];
  total: number;
  cash: number;
  change: number;
  timestamp: number;
}

interface AppContextValue {
  products: Product[];
  addProduct: (product: Omit<Product, "id">) => void;
  updateProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;

  cartItems: CartItem[];
  addToCart: (product: Product, quantity: number, customPrice?: number) => void;
  updateCartItem: (cartId: string, quantity: number, customPrice?: number) => void;
  removeFromCart: (cartId: string) => void;
  clearCart: () => void;
  cartTotal: number;

  bills: Bill[];
  saveBill: (cash: number) => Bill;
}

const AppContext = createContext<AppContextValue | null>(null);

const PRODUCTS_KEY = "kade_products";
const BILLS_KEY = "kade_bills";

function genId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(PRODUCTS_KEY).then((raw) => {
      if (raw) setProducts(JSON.parse(raw));
    });
    AsyncStorage.getItem(BILLS_KEY).then((raw) => {
      if (raw) setBills(JSON.parse(raw));
    });
  }, []);

  const saveProducts = useCallback((updated: Product[]) => {
    setProducts(updated);
    AsyncStorage.setItem(PRODUCTS_KEY, JSON.stringify(updated));
  }, []);

  const saveBills = useCallback((updated: Bill[]) => {
    setBills(updated);
    AsyncStorage.setItem(BILLS_KEY, JSON.stringify(updated));
  }, []);

  const addProduct = useCallback(
    (product: Omit<Product, "id">) => {
      const newProduct: Product = { ...product, id: genId() };
      saveProducts([...products, newProduct]);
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

  const cartTotal = cartItems.reduce((sum, item) => {
    const price = item.customPrice ?? item.product.price;
    return sum + price * item.quantity;
  }, 0);

  const addToCart = useCallback(
    (product: Product, quantity: number, customPrice?: number) => {
      const existing = cartItems.find((c) => c.product.id === product.id);
      if (existing) {
        setCartItems(
          cartItems.map((c) =>
            c.product.id === product.id
              ? { ...c, quantity: c.quantity + quantity, customPrice: customPrice ?? c.customPrice }
              : c
          )
        );
      } else {
        setCartItems([
          ...cartItems,
          { cartId: genId(), product, quantity, customPrice },
        ]);
      }
    },
    [cartItems]
  );

  const updateCartItem = useCallback(
    (cartId: string, quantity: number, customPrice?: number) => {
      setCartItems(
        cartItems.map((c) =>
          c.cartId === cartId ? { ...c, quantity, customPrice } : c
        )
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

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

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
      saveBills([bill, ...bills]);
      setCartItems([]);
      return bill;
    },
    [cartItems, cartTotal, bills, saveBills]
  );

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
