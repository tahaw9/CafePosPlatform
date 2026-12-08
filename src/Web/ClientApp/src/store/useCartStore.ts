import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import toast from 'react-hot-toast';
import type { MenuItem } from './useMenuStore';

export interface OrderItem {
  cartItemId: string; // Composite unique key: `${menuItemId}_${productVariantId || 'default'}_${normalizedNote}`
  menuItemId: string;
  productVariantId?: string;
  variantName?: string;
  quantity: number;
  note: string;
  price: number;
  name: string;
}

export function buildCartItemId(
  menuItemId: string,
  productVariantId: string | undefined,
  note: string
): string {
  const normalizedNote = note.trim();
  return `${menuItemId}_${productVariantId || 'default'}_${normalizedNote}`;
}

export interface ReconcileResult {
  removedCount: number;
  updatedCount: number;
}

interface CartState {
  tableNumber: number | null;
  items: OrderItem[];
  bindTable: (tableNumber: number) => void;
  addItem: (item: Omit<OrderItem, 'cartItemId'> & { cartItemId?: string }) => void;
  removeItem: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  reconcile: (products: MenuItem[]) => ReconcileResult;
  clearCart: () => void;
  totalAmount: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      tableNumber: null,
      items: [],
      bindTable: (tableNumber) =>
        set((state) => {
          if (state.tableNumber === tableNumber) {
            return state;
          }
          return { tableNumber, items: [] };
        }),
      addItem: (item) =>
        set((state) => {
          const normalizedNote = item.note.trim();
          const cartItemId =
            item.cartItemId ||
            buildCartItemId(item.menuItemId, item.productVariantId, normalizedNote);
          const existingIndex = state.items.findIndex((i) => i.cartItemId === cartItemId);
          if (existingIndex > -1) {
            const updated = [...state.items];
            updated[existingIndex] = {
              ...updated[existingIndex],
              quantity: updated[existingIndex].quantity + item.quantity,
            };
            return { items: updated };
          }
          return {
            items: [...state.items, { ...item, note: normalizedNote, cartItemId }],
          };
        }),
      removeItem: (cartItemId) =>
        set((state) => ({
          items: state.items.filter((i) => i.cartItemId !== cartItemId),
        })),
      updateQuantity: (cartItemId, quantity) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.cartItemId === cartItemId ? { ...i, quantity } : i
          ),
        })),
      reconcile: (products) => {
        const currentItems = get().items;
        if (currentItems.length === 0) {
          return { removedCount: 0, updatedCount: 0 };
        }

        const productMap = new Map<string, MenuItem>(
          products.map((product) => [product.id, product])
        );

        let removedCount = 0;
        let updatedCount = 0;
        const nextItems: OrderItem[] = [];

        for (const cartItem of currentItems) {
          const product = productMap.get(cartItem.menuItemId);
          if (!product || !product.isAvailable) {
            removedCount += 1;
            continue;
          }

          const hasVariants = Boolean(product.variants && product.variants.length > 0);

          if (hasVariants) {
            if (!cartItem.productVariantId) {
              removedCount += 1;
              continue;
            }
            const variant = product.variants?.find(
              (v) => v.id === cartItem.productVariantId
            );
            if (!variant || !variant.isAvailable) {
              removedCount += 1;
              continue;
            }

            if (
              cartItem.price !== variant.price ||
              cartItem.name !== product.name ||
              cartItem.variantName !== variant.name
            ) {
              updatedCount += 1;
              nextItems.push({
                ...cartItem,
                price: variant.price,
                name: product.name,
                variantName: variant.name,
              });
            } else {
              nextItems.push(cartItem);
            }
          } else {
            if (cartItem.productVariantId) {
              removedCount += 1;
              continue;
            }

            if (cartItem.price !== product.price || cartItem.name !== product.name) {
              updatedCount += 1;
              nextItems.push({
                ...cartItem,
                price: product.price,
                name: product.name,
              });
            } else {
              nextItems.push(cartItem);
            }
          }
        }

        if (removedCount > 0 || updatedCount > 0) {
          set({ items: nextItems });
        }

        if (removedCount > 0) {
          toast.error('بعضی آیتم‌ها از منو حذف شده‌اند', {
            id: 'cart-reconcile-removed',
          });
        }

        return { removedCount, updatedCount };
      },
      clearCart: () => set({ items: [] }),
      totalAmount: () =>
        get().items.reduce((total, item) => total + item.price * item.quantity, 0),
    }),
    {
      name: 'cafe-pos-cart',
      version: 1,
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({
        tableNumber: state.tableNumber,
        items: state.items,
      }),
    }
  )
);
