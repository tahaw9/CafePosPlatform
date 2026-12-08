import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trash2, Plus, Minus, Loader2, ShoppingBag, CheckCircle2, Clock } from 'lucide-react';
import { isAxiosError } from 'axios';
import { useCartStore } from '../../store/useCartStore';
import { useMenuStore } from '../../store/useMenuStore';
import toast from 'react-hot-toast';
import { getHub } from '../../lib/cafeHub';
import { createOrder } from '../../lib/orderService';
import { useCurrentTable } from './TableGate';

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

interface CartModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CartModal({ isOpen, onClose }: CartModalProps) {
  const items = useCartStore((state) => state.items);
  const removeItem = useCartStore((state) => state.removeItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const clearCart = useCartStore((state) => state.clearCart);
  const totalAmount = useCartStore((state) => state.totalAmount);
  const menuItems = useMenuStore((state) => state.items);
  const fetchMenu = useMenuStore((state) => state.fetchMenu);
  const table = useCurrentTable();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedOrderId, setSubmittedOrderId] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());

  useEffect(() => {
    if (!isOpen) {
      setSubmittedOrderId(null);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleCheckout = async () => {
    if (items.length === 0 || submittingRef.current || isSubmitting) return;

    // Pre-Dispatch Payload Validation:
    // Verify that every product with variants has an explicit valid productVariantId assigned
    for (const item of items) {
      const parentProduct = menuItems.find(p => p.id === item.menuItemId);
      if (parentProduct && parentProduct.variants && parentProduct.variants.length > 0) {
        if (!item.productVariantId) {
          toast.error(`نوع محصول "${item.name}" انتخاب نشده است. لطفاً آن را حذف و مجدداً انتخاب کنید.`);
          return;
        }
      }
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    
    try {
      // Construct backend request with variant references
      const orderPayload = {
        tableId: table.id,
        total: totalAmount(),
        status: 'pending',
        items: items.map(item => ({
          productId: item.menuItemId,
          productVariantId: item.productVariantId || null,
          productName: item.name,
          variantName: item.variantName || null,
          unitPrice: item.price,
          quantity: item.quantity,
          note: item.note || undefined
        }))
      };

      const createdOrderId = await createOrder(orderPayload, {
        idempotencyKey: idempotencyKeyRef.current,
      });

      // Notify backend about new order via shared lazy SignalR hub
      try {
        const hub = await getHub();
        await hub.invoke('NewOrder', table.id);
      } catch (hubErr) {
        console.error('Failed to broadcast NewOrder via SignalR:', hubErr);
      }

      idempotencyKeyRef.current = generateIdempotencyKey();
      clearCart();
      setSubmittedOrderId(createdOrderId ? String(createdOrderId) : 'confirmed');
      toast.success('سفارش شما با موفقیت ثبت شد!');
    } catch (error: unknown) {
      if (isAxiosError(error)) {
        if (!error.response) {
          toast.error('ثبت سفارش ناموفق بود، دوباره تلاش کنید');
        } else if (
          error.response.status === 400 ||
          error.response.status === 404 ||
          error.response.status === 409
        ) {
          idempotencyKeyRef.current = generateIdempotencyKey();
          toast.error('بعضی آیتم‌ها دیگر موجود نیستند');
          void fetchMenu();
        } else {
          const data = error.response.data as { title?: string; detail?: string } | undefined;
          const message = data?.detail || data?.title || 'ثبت سفارش ناموفق بود، دوباره تلاش کنید';
          toast.error(message);
        }
      } else {
        toast.error('ثبت سفارش ناموفق بود، دوباره تلاش کنید');
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0a221b]/80 backdrop-blur-sm"
          />
          
          <motion.div 
            role="dialog"
            aria-modal="true"
            aria-label="سبد خرید"
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="relative w-full max-w-md bg-[#0f3229] border border-[#8fa8a4]/30 rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden max-h-[90vh] shadow-2xl"
          >
            {/* Mobile Drag Affordance Pill */}
            <div className="w-12 h-1.5 bg-white/25 rounded-full mx-auto my-2.5 sm:hidden shrink-0" />

            {/* Header */}
            <div className="p-5 border-b border-[#8fa8a4]/20 flex justify-between items-center bg-[#0a221b]">
              <h2 className="text-xl font-bold text-cafe-text">سفارشات شما (میز {table.tableNumber})</h2>
              <button type="button" aria-label="بستن سبد خرید" onClick={onClose} className="p-2 bg-[#164237] text-cafe-item rounded-full active:scale-95 transition-transform">
                <X size={20} />
              </button>
            </div>

            {/* Items List / Success State */}
            <div className="p-5 flex-grow overflow-y-auto custom-scrollbar overscroll-contain">
              {submittedOrderId ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="w-16 h-16 rounded-full bg-green-500/15 border border-green-400/30 flex items-center justify-center mb-4">
                    <CheckCircle2 size={36} className="text-green-400" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-bold text-cafe-text mb-2">
                    سفارش شما با موفقیت ثبت شد!
                  </h3>
                  {submittedOrderId !== 'confirmed' && (
                    <p className="text-xs text-[#8fa8a4] mb-3 font-mono" dir="ltr">
                      #{submittedOrderId.slice(0, 8).toUpperCase()}
                    </p>
                  )}
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#164237] border border-cafe-accent/30 text-cafe-accent text-xs font-semibold mb-6">
                    <Clock size={14} aria-hidden="true" />
                    <span>در حال آماده‌سازی</span>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-3 rounded-xl bg-cafe-text text-[#0f3229] font-bold text-sm active:scale-[0.98] transition-transform cursor-pointer"
                  >
                    بازگشت به منو
                  </button>
                </div>
              ) : items.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-cafe-item">
                  <ShoppingBag size={48} className="opacity-40 mb-3" />
                  <p className="text-sm">سبد خرید شما خالی است</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3.5">
                  {items.map(item => (
                    <div key={item.cartItemId} className="bg-[#164237] p-4 rounded-2xl flex flex-col gap-2.5 border border-[#8fa8a4]/10 shadow-sm">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-cafe-text text-base">{item.name}</h4>
                          {item.variantName && (
                            <span className="text-xs text-cafe-accent font-semibold bg-[#0a221b] px-2 py-0.5 rounded-md inline-block mt-1 border border-cafe-accent/20">
                              نوع: {item.variantName}
                            </span>
                          )}
                          <span className="text-xs text-[#8fa8a4] block mt-1">
                            هر واحد: {item.price.toLocaleString('fa-IR')} تومان
                          </span>
                        </div>
                        <button 
                          type="button"
                          aria-label={`حذف ${item.name}`}
                          onClick={() => removeItem(item.cartItemId)}
                          className="text-red-400 p-2 hover:bg-red-400/10 rounded-full transition-colors active:scale-90"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                      
                      {item.note && (
                        <p className="text-xs text-[#8fa8a4] bg-[#0a221b] p-2 rounded-xl border border-[#8fa8a4]/10 italic">
                          یادداشت: {item.note}
                        </p>
                      )}

                      <div className="flex justify-between items-center mt-1 pt-2 border-t border-[#8fa8a4]/10">
                        <span className="font-bold text-cafe-item text-sm">
                          {(item.price * item.quantity).toLocaleString('fa-IR')} تومان
                        </span>
                        <div className="flex items-center gap-2.5 bg-[#0a221b] rounded-full px-2 py-1 border border-[#8fa8a4]/20">
                          <button 
                            type="button"
                            aria-label="کاهش تعداد"
                            onClick={() => updateQuantity(item.cartItemId, Math.max(1, item.quantity - 1))}
                            className="w-7 h-7 flex items-center justify-center text-cafe-item rounded-full active:scale-95"
                          >
                            <Minus size={15} />
                          </button>
                          <span className="text-cafe-text font-bold w-4 text-center text-sm">{item.quantity}</span>
                          <button 
                            type="button"
                            aria-label="افزایش تعداد"
                            onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                            className="w-7 h-7 flex items-center justify-center text-cafe-item rounded-full active:scale-95"
                          >
                            <Plus size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="p-5 border-t border-[#8fa8a4]/20 bg-[#0a221b] shrink-0">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-cafe-item font-medium text-sm">جمع کل سفارش:</span>
                  <span className="text-2xl font-bold text-cafe-text tracking-tight">
                    {totalAmount().toLocaleString('fa-IR')} <span className="text-sm font-normal">تومان</span>
                  </span>
                </div>
                <button 
                  type="button"
                  onClick={handleCheckout}
                  disabled={isSubmitting}
                  className={`w-full font-bold py-4 rounded-xl flex items-center justify-center transition-all ${
                    isSubmitting 
                      ? 'bg-[#164237] text-[#8fa8a4] cursor-not-allowed' 
                      : 'bg-cafe-text text-[#0f3229] active:scale-[0.98] shadow-lg shadow-black/20'
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={20} className="animate-spin ml-2" />
                      در حال ثبت سفارش...
                    </>
                  ) : (
                    'ثبت نهایی سفارش'
                  )}
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
