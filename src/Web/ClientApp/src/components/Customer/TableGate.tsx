import React, { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { Loader2, RefreshCw, WifiOff } from 'lucide-react';
import { getTables, TableDto } from '../../lib/tableService';
import { useMenuStore } from '../../store/useMenuStore';
import { useCartStore } from '../../store/useCartStore';
import { parseTableNumber } from '../../utils/parseTableNumber';

const CurrentTableContext = createContext<TableDto | null>(null);

export function useCurrentTable(): TableDto {
  const table = useContext(CurrentTableContext);
  if (!table) {
    throw new Error('useCurrentTable must be used within a TableGate');
  }
  return table;
}

type GateState =
  | { status: 'loading' }
  | { status: 'ready'; table: TableDto }
  | { status: 'not_found' }
  | { status: 'error'; message: string };

interface TableGateProps {
  children: React.ReactNode;
}

export function TableGate({ children }: TableGateProps) {
  const { tableId } = useParams();
  const parsedTableNumber = parseTableNumber(tableId);

  const [state, setState] = useState<GateState>({ status: 'loading' });
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (parsedTableNumber === null) {
      return;
    }

    let cancelled = false;
    setState({ status: 'loading' });

    // Fire tables validation and menu fetch in parallel on the same render tick
    void useMenuStore.getState().fetchMenu();

    getTables()
      .then((tables) => {
        if (cancelled) return;
        const matched = tables.find((t) => t.tableNumber === parsedTableNumber);
        if (matched) {
          useCartStore.getState().bindTable(matched.tableNumber);
          setState({ status: 'ready', table: matched });
        } else {
          setState({ status: 'not_found' });
        }
      })
      .catch(() => {
        if (cancelled) return;
        setState({
          status: 'error',
          message: 'خطا در برقراری ارتباط با سرور. لطفاً اتصال اینترنت خود را بررسی کرده و دوباره تلاش کنید.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [parsedTableNumber, retryCount]);

  if (parsedTableNumber === null) {
    return <Navigate to="/" replace />;
  }

  if (state.status === 'not_found') {
    return <Navigate to="/table-not-found" replace />;
  }

  if (state.status === 'error') {
    return (
      <div className="min-h-screen min-h-[100dvh] w-full bg-cafe-bg text-cafe-text flex items-center justify-center p-6 selection:bg-cafe-accent selection:text-[#0f3229]">
        <div className="w-full max-w-sm rounded-3xl bg-[#164237]/60 border border-cafe-accent/20 p-8 text-center shadow-2xl backdrop-blur-sm flex flex-col items-center">
          <div className="w-20 h-20 rounded-2xl bg-[#0a221b] border border-red-400/30 flex items-center justify-center mb-6 shadow-inner">
            <WifiOff size={36} strokeWidth={1.5} className="text-red-400" aria-hidden="true" />
          </div>

          <h1 className="text-lg font-bold text-cafe-text mb-2">
            خطا در دریافت اطلاعات میز
          </h1>

          <p className="text-sm text-[#8fa8a4] leading-relaxed mb-6">
            {state.message}
          </p>

          <button
            type="button"
            onClick={() => setRetryCount((c) => c + 1)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-cafe-text text-[#0f3229] hover:opacity-95 rounded-xl text-sm font-bold transition-all active:scale-95 shadow-md cursor-pointer"
          >
            <RefreshCw size={16} />
            <span>تلاش مجدد</span>
          </button>
        </div>
      </div>
    );
  }

  if (state.status === 'loading' || state.table.tableNumber !== parsedTableNumber) {
    return (
      <div className="min-h-screen min-h-[100dvh] w-full bg-cafe-bg text-cafe-text flex flex-col items-center justify-center p-6 gap-4">
        <Loader2 size={36} className="animate-spin text-cafe-accent" aria-hidden="true" />
        <p className="text-sm text-[#8fa8a4]">در حال دریافت اطلاعات میز...</p>
      </div>
    );
  }

  return (
    <CurrentTableContext.Provider value={state.table}>
      {children}
    </CurrentTableContext.Provider>
  );
}

export default TableGate;
