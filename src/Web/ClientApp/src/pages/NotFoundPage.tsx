import React from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen min-h-[100dvh] w-full bg-cafe-bg text-cafe-text flex items-center justify-center p-6 selection:bg-cafe-accent selection:text-[#0f3229]">
      <div className="w-full max-w-sm rounded-3xl bg-[#164237]/60 border border-cafe-accent/20 p-8 text-center shadow-2xl backdrop-blur-sm flex flex-col items-center">
        <div className="w-20 h-20 rounded-2xl bg-[#0a221b] border border-cafe-accent/30 flex items-center justify-center mb-6 shadow-inner">
          <Compass size={40} strokeWidth={1.5} className="text-cafe-accent" aria-hidden="true" />
        </div>

        <p className="text-sm font-bold text-cafe-accent tracking-widest mb-1">۴۰۴</p>

        <h1 className="text-xl font-bold text-cafe-text mb-3">
          صفحه مورد نظر یافت نشد
        </h1>

        <p className="text-sm text-[#8fa8a4] leading-relaxed mb-6">
          آدرس وارد شده معتبر نیست. برای مشاهده منو، کد QR روی میز خود را اسکن کنید.
        </p>

        <Link
          to="/"
          replace
          className="px-5 py-2.5 bg-[#0a221b] hover:bg-cafe-accent hover:text-[#0f3229] border border-cafe-accent/30 rounded-xl text-cafe-text text-sm font-semibold transition-all active:scale-95 shadow-md"
        >
          بازگشت به صفحه اصلی
        </Link>
      </div>
    </div>
  );
}
