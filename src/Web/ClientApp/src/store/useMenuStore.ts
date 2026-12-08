import { create } from 'zustand';
import { 
  createProduct, 
  getProducts, 
  updateProduct, 
  changeProductAvailability, 
  deleteProduct 
} from '../lib/productService';
import {
  getCategories,
  createCategory as apiCreateCategory,
  updateCategory as apiUpdateCategory,
  deleteCategory as apiDeleteCategory,
  CategoryDto
} from '../lib/categoryService';
import toast from 'react-hot-toast';
import { extractErrorMessage } from '../lib/api';
import { useCartStore } from './useCartStore';

export interface ProductVariant {
  id?: string;
  productId?: string;
  name: string;
  price: number;
  isAvailable: boolean;
  displayOrder: number;
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  startingPrice?: number;
  image: string;
  isAvailable: boolean;
  category: string;
  description?: string;
  variants?: ProductVariant[];
}

export interface MenuCategory {
  id: string;
  name: string;
  icon: string;
  displayOrder: number;
  itemCount: number;
}

interface MenuState {
  items: MenuItem[];
  categories: MenuCategory[];
  isSubmitting: boolean;
  isLoading: boolean;
  hasLoaded: boolean;
  error: string | null;
  fetchMenu: () => Promise<void>;
  addItem: (item: Omit<MenuItem, 'id'> & { base64Image?: string }) => Promise<void>;
  updateItem: (id: string, item: Partial<Omit<MenuItem, 'id'>> & { base64Image?: string }) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  toggleItemAvailability: (id: string) => Promise<void>;
  createCategory: (data: { name: string; icon?: string; displayOrder?: number }) => Promise<void>;
  updateCategory: (id: string, data: { name: string; icon?: string; displayOrder: number }) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
}

let inFlightFetch: Promise<void> | null = null;

export const useMenuStore = create<MenuState>((set, get) => ({
  items: [],
  categories: [],
  isSubmitting: false,
  isLoading: false,
  hasLoaded: false,
  error: null,

  fetchMenu: async () => {
    if (inFlightFetch) {
      return inFlightFetch;
    }

    set({ isLoading: true, error: null });

    inFlightFetch = (async () => {
      try {
        const [backendCategories, backendProducts] = await Promise.all([
          getCategories(),
          getProducts()
        ]);

        const categories: MenuCategory[] = backendCategories
          .map((c: CategoryDto) => ({
            id: c.id,
            name: c.name,
            icon: c.icon || 'Coffee',
            displayOrder: c.displayOrder ?? 0,
            itemCount: c.itemCount ?? 0
          }))
          .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));

        const items: MenuItem[] = backendProducts.map(p => ({
          id: p.id,
          name: p.name,
          price: p.price,
          startingPrice: p.startingPrice,
          image: p.imageUrl || '',
          isAvailable: p.isAvailable,
          category: p.categoryId,
          description: p.description || undefined,
          variants: (p.variants || []).sort((a, b) => a.displayOrder - b.displayOrder)
        }));

        set({ categories, items, hasLoaded: true, error: null });
        useCartStore.getState().reconcile(items);
      } catch (error: unknown) {
        const message = extractErrorMessage(
          error,
          'خطا در دریافت اطلاعات منو. لطفاً اتصال اینترنت خود را بررسی کرده و دوباره تلاش کنید.'
        );
        set({ error: message });
        toast.error(message);
      } finally {
        inFlightFetch = null;
        set({ isLoading: false });
      }
    })();

    return inFlightFetch;
  },

  addItem: async (item) => {
    if (get().isSubmitting) return;
    set({ isSubmitting: true });

    try {
      await createProduct({
        name: item.name,
        price: item.price,
        base64Image: item.base64Image || '',
        isAvailable: item.isAvailable,
        description: item.description,
        categoryId: item.category,
        variants: item.variants ? item.variants.map((v, idx) => ({
          name: v.name,
          price: v.price,
          isAvailable: v.isAvailable,
          displayOrder: v.displayOrder ?? idx
        })) : undefined
      });

      await get().fetchMenu();
    } catch (error: unknown) {
      const message = extractErrorMessage(error, 'خطا در افزودن محصول', { includeGenericMessage: true });
      toast.error(message);
      throw error;
    } finally {
      set({ isSubmitting: false });
    }
  },

  updateItem: async (id, item) => {
    if (get().isSubmitting) return;
    set({ isSubmitting: true });

    try {
      const original = get().items.find(i => i.id === id);
      if (!original) throw new Error('محصول یافت نشد');

      const payload = {
        id,
        name: item.name !== undefined ? item.name : original.name,
        price: item.price !== undefined ? item.price : original.price,
        base64Image: item.base64Image,
        isAvailable: item.isAvailable !== undefined ? item.isAvailable : original.isAvailable,
        description: item.description !== undefined ? item.description : original.description,
        categoryId: item.category !== undefined ? item.category : original.category,
        variants: item.variants !== undefined ? item.variants.map((v, idx) => ({
          id: v.id || undefined,
          name: v.name,
          price: v.price,
          isAvailable: v.isAvailable,
          displayOrder: v.displayOrder ?? idx
        })) : undefined
      };

      await updateProduct(payload);

      await get().fetchMenu();
    } catch (error: unknown) {
      const message = extractErrorMessage(error, 'خطا در ویرایش محصول', { includeGenericMessage: true });
      toast.error(message);
      throw error;
    } finally {
      set({ isSubmitting: false });
    }
  },

  deleteItem: async (id) => {
    if (get().isSubmitting) return;
    set({ isSubmitting: true });

    try {
      const original = get().items.find(i => i.id === id);
      await deleteProduct(id);

      set((state) => ({
        items: state.items.filter((i) => i.id !== id),
        categories: original
          ? state.categories.map((c) =>
              c.id === original.category ? { ...c, itemCount: Math.max(0, c.itemCount - 1) } : c
            )
          : state.categories
      }));
    } catch (error: unknown) {
      const message = extractErrorMessage(error, 'خطا در حذف محصول', { includeGenericMessage: true });
      toast.error(message);
      throw error;
    } finally {
      set({ isSubmitting: false });
    }
  },

  toggleItemAvailability: async (id) => {
    try {
      await changeProductAvailability(id);

      set((state) => ({
        items: state.items.map((item) =>
          item.id === id ? { ...item, isAvailable: !item.isAvailable } : item
        ),
      }));
    } catch (error: unknown) {
      const message = extractErrorMessage(error, 'خطا در تغییر وضعیت موجودی محصول', { includeGenericMessage: true });
      toast.error(message);
      throw error;
    }
  },

  createCategory: async (data) => {
    if (get().isSubmitting) return;
    set({ isSubmitting: true });

    try {
      const created = await apiCreateCategory(data);
      const newCategory: MenuCategory = {
        id: created.id,
        name: created.name,
        icon: created.icon || 'Coffee',
        displayOrder: created.displayOrder ?? 0,
        itemCount: 0
      };

      set((state) => ({
        categories: [...state.categories, newCategory].sort(
          (a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name)
        )
      }));
    } catch (error: unknown) {
      const message = extractErrorMessage(error, 'خطا در افزودن دسته‌بندی', { includeGenericMessage: true });
      toast.error(message);
      throw error;
    } finally {
      set({ isSubmitting: false });
    }
  },

  updateCategory: async (id, data) => {
    if (get().isSubmitting) return;
    set({ isSubmitting: true });

    try {
      const updated = await apiUpdateCategory(id, data);

      set((state) => ({
        categories: state.categories
          .map((c) =>
            c.id === id
              ? {
                  ...c,
                  name: updated.name,
                  icon: updated.icon || c.icon,
                  displayOrder: updated.displayOrder
                }
              : c
          )
          .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name))
      }));
    } catch (error: unknown) {
      const message = extractErrorMessage(error, 'خطا در ویرایش دسته‌بندی', { includeGenericMessage: true });
      toast.error(message);
      throw error;
    } finally {
      set({ isSubmitting: false });
    }
  },

  deleteCategory: async (id) => {
    if (get().isSubmitting) return;
    set({ isSubmitting: true });

    try {
      await apiDeleteCategory(id);

      set((state) => ({
        categories: state.categories.filter((c) => c.id !== id)
      }));
    } catch (error: unknown) {
      const message = extractErrorMessage(error, 'خطا در حذف دسته‌بندی', { includeGenericMessage: true });
      toast.error(message);
      throw error;
    } finally {
      set({ isSubmitting: false });
    }
  },
}));
