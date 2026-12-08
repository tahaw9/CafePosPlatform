import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';

export default function TableNotFoundPage() {
  return (
    <div className="min-h-screen min-h-[100dvh] w-full bg-cafe-bg text-cafe-text flex items-center justify-center p-6 selection:bg-cafe-accent selection:text-[#0f3229]">
      <div className="w-full max-w-sm rounded-3xl bg-[#164237]/60 border border-cafe-accent/20 p-8 text-center shadow-2xl backdrop-blur-sm flex flex-col items-center">
        <div className="mb-6 text-cafe-text select-none">
          <span className="block font-black text-2xl tracking-tighter leading-none">THINK</span>
          <span className="block font-serif italic text-base leading-tight text-cafe-accent" style={{ fontFamily: 'cursive' }}>
            Coffee
          </span>
        </div>

        <div className="w-20 h-20 rounded-2xl bg-[#0a221b] border border-red-400/30 flex items-center justify-center mb-6 shadow-inner">
          <AlertCircle size={40} strokeWidth={1.5} className="text-red-400" aria-hidden="true" />
        </div>

        <h1 className="text-xl font-bold text-cafe-text mb-3">
          این میز در سیستم ثبت نشده است
        </h1>

        <p className="text-sm text-[#8fa8a4] leading-relaxed mb-6">
          لطفاً کد QR روی میز خود را مجدداً اسکن کنید یا از پرسنل کافه راهنمایی بگیرید.
        </p>

        <Link
          to="/"
          replace
          className="px-5 py-2.5 bg-[#0a221b] hover:bg-cafe-accent hover:text-[#0f3229] border border-cafe-accent/30 rounded-xl text-cafe-text text-sm font-semibold transition-all active:scale-95 shadow-md"
        >
          بازگشت
        </Link>
      </div>
    </div>
  );
}
