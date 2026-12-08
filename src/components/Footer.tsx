import { Link } from 'react-router-dom';
import { BrandMark } from './common/BrandMark';
import { Lock, ShieldCheck, CreditCard } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-white border-t border-slate-200 text-slate-600 font-sans mt-auto">
      <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8">
          {/* Brand */}
          <div className="lg:col-span-5 space-y-3.5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandMark size="sm" tone="dark" />
              <span className="font-bold text-[#111315] text-base tracking-tight">
                CampusHub
              </span>
            </Link>

            <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed max-w-md">
              Chợ sinh viên &amp; cho thuê đồ dùng học tập. Mọi giao dịch đều được bảo vệ ký quỹ qua PayOS và nhận đồ chủ động 24/7 tại hệ thống Smart Locker.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-[#0f7a59]" />
                Ký quỹ 0% phí
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock size={14} className="text-[#0f7a59]" />
                Smart Locker 24/7
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CreditCard size={14} className="text-[#0f7a59]" />
                VietQR PayOS
              </span>
            </div>
          </div>

          {/* Marketplace Links */}
          <div className="lg:col-span-2 space-y-2.5">
            <h4 className="text-xs font-semibold text-[#111315] uppercase tracking-wider">
              Giao dịch
            </h4>
            <ul className="space-y-2 text-[13px]">
              <li>
                <Link to="/marketplace" className="text-slate-500 hover:text-[#111315] transition-colors">
                  Chợ sinh viên
                </Link>
              </li>
              <li>
                <Link to="/marketplace?listingType=RENT" className="text-slate-500 hover:text-[#111315] transition-colors">
                  Đồ cho thuê
                </Link>
              </li>
              <li>
                <Link to="/marketplace/new" className="text-slate-500 hover:text-[#111315] transition-colors">
                  Đăng tin bán
                </Link>
              </li>
              <li>
                <Link to="/smart-locker" className="text-slate-500 hover:text-[#111315] transition-colors">
                  Mô phỏng tủ 3D
                </Link>
              </li>
              <li>
                <Link to="/kiosk" className="text-slate-500 hover:text-[#111315] transition-colors">
                  Kiosk tủ đồ
                </Link>
              </li>
            </ul>
          </div>

          {/* Guide Links */}
          <div className="lg:col-span-2 space-y-2.5">
            <h4 className="text-xs font-semibold text-[#111315] uppercase tracking-wider">
              Hướng dẫn
            </h4>
            <ul className="space-y-2 text-[13px]">
              <li>
                <Link to="/about-guide" className="text-slate-500 hover:text-[#111315] transition-colors">
                  Tổng quan nền tảng
                </Link>
              </li>
              <li>
                <Link to="/about-guide#how-it-works" className="text-slate-500 hover:text-[#111315] transition-colors">
                  Quy trình Smart Locker
                </Link>
              </li>
              <li>
                <Link to="/verify-identity" className="text-slate-500 hover:text-[#111315] transition-colors">
                  Xác thực CCCD eKYC
                </Link>
              </li>
              <li>
                <Link to="/about-guide#faq" className="text-slate-500 hover:text-[#111315] transition-colors">
                  Câu hỏi thường gặp
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div className="lg:col-span-3 space-y-2.5">
            <h4 className="text-xs font-semibold text-[#111315] uppercase tracking-wider">
              Bảo vệ người mua
            </h4>
            <div className="p-3.5 rounded bg-[#f8f9fa] border border-slate-200 space-y-2 text-xs text-slate-600">
              <p className="leading-relaxed">
                Tiền được giữ an toàn cho đến khi người mua mở tủ nhận đúng hàng.
              </p>
              <p className="text-[11px] font-mono text-slate-500 pt-1 border-t border-slate-200">
                support@campushub.vn
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 bg-[#f8f9fa] py-3.5">
        <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>CampusHub — Nền tảng trao đổi đồ dùng học tập &amp; Smart Locker</span>
          <span>© 2026 CampusHub</span>
        </div>
      </div>
    </footer>
  );
};
