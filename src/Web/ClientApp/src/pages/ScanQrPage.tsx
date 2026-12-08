import React from 'react';
import { QrCode } from 'lucide-react';

export default function ScanQrPage() {
  return (
    <div className="min-h-screen min-h-[100dvh] w-full bg-cafe-bg text-cafe-text flex items-center justify-center p-6 selection:bg-cafe-accent selection:text-[#0f3229]">
      <div className="w-full max-w-sm rounded-3xl bg-[#164237]/60 border border-cafe-accent/20 p-8 text-center shadow-2xl backdrop-blur-sm flex flex-col items-center">
        <div className="mb-6 text-cafe-text select-none">
          <span className="block font-black text-2xl tracking-tighter leading-none">THINK</span>
          <span className="block font-serif italic text-base leading-tight text-cafe-accent" style={{ fontFamily: 'cursive' }}>
            Coffee
          </span>
        </div>

        <div className="w-20 h-20 rounded-2xl bg-[#0a221b] border border-cafe-accent/30 flex items-center justify-center mb-6 shadow-inner">
          <QrCode size={40} strokeWidth={1.5} className="text-cafe-accent" aria-hidden="true" />
        </div>

        <h1 className="text-xl font-bold text-cafe-text mb-3">
          لطفاً QR روی میز خود را اسکن کنید.
        </h1>

        <p className="text-sm text-[#8fa8a4] leading-relaxed">
          برای مشاهده منو و ثبت سفارش، دوربین گوشی خود را روی کد QR قرار داده شده روی میز بگیرید.
        </p>
      </div>
    </div>
  );
}
