import React, { useEffect, useRef, useState } from 'react';
import { Bell, Check, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { getHub } from '../../lib/cafeHub';
import { useCurrentTable } from './TableGate';

export default function CallWaiterFAB() {
  const table = useCurrentTable();
  const [isSending, setIsSending] = useState(false);
  const [isOnCooldown, setIsOnCooldown] = useState(false);
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (cooldownTimerRef.current !== null) {
        clearTimeout(cooldownTimerRef.current);
        cooldownTimerRef.current = null;
      }
    };
  }, []);

  const handleCall = async () => {
    if (isSending || isOnCooldown) return;

    setIsSending(true);

    try {
      const hub = await getHub();
      // Invoke the 'RequestWaiter' method on CafeHub.cs
      await hub.invoke('RequestWaiter', table.id);
      if (!mountedRef.current) return;

      toast.success(`گارسون برای میز ${table.tableNumber} فراخوانی شد`);
      setIsOnCooldown(true);

      if (cooldownTimerRef.current !== null) {
        clearTimeout(cooldownTimerRef.current);
      }
      cooldownTimerRef.current = setTimeout(() => {
        cooldownTimerRef.current = null;
        setIsOnCooldown(false);
      }, 5000);
    } catch (error) {
      console.error('Error invoking RequestWaiter:', error);
      toast.error('خطا در فراخوانی گارسون. لطفاً دوباره تلاش کنید.');
    } finally {
      if (mountedRef.current) {
        setIsSending(false);
      }
    }
  };

  const isDisabled = isSending || isOnCooldown;

  return (
    <button
      type="button"
      aria-label="فراخوانی گارسون"
      title="فراخوانی گارسون"
      onClick={handleCall}
      disabled={isDisabled}
      className={`fixed bottom-24 left-6 z-40 shadow-xl p-4 rounded-full flex items-center justify-center transition-all ${
        isOnCooldown
          ? 'bg-green-600 text-white cursor-default'
          : isSending
            ? 'bg-[#164237] border-2 border-cafe-accent/50 text-cafe-accent cursor-wait'
            : 'bg-transparent border-2 border-cafe-accent text-cafe-text hover:bg-cafe-accent hover:text-[#0f3229]'
      }`}
    >
      {isOnCooldown ? (
        <Check size={24} strokeWidth={2} />
      ) : isSending ? (
        <Loader2 size={24} strokeWidth={2} className="animate-spin" />
      ) : (
        <Bell size={24} strokeWidth={2} />
      )}
    </button>
  );
}
