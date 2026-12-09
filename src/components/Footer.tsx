import { Link } from 'react-router-dom';
import { BrandMark } from './common/BrandMark';
import { Lock, ShieldCheck, CreditCard } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-white border-t border-[#111111] text-[#5C5B57] font-sans mt-auto">
      <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8">
          {/* Brand */}
          <div className="lg:col-span-5 space-y-3.5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandMark size="sm" tone="dark" />
              <span className="font-display font-bold text-[#111111] text-base tracking-tight uppercase">
                CampusHub
              </span>
            </Link>

            <p className="text-xs sm:text-[13px] text-[#5C5B57] leading-relaxed max-w-md">
              Chợ sinh viên &amp; cho thuê đồ dùng học tập. Mọi giao dịch đều được bảo vệ ký quỹ qua PayOS và nhận đồ chủ động 24/7 tại hệ thống Smart Locker.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-[11px] uppercase tracking-wider text-[#111111]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={13} className="text-[#0F6B52]" />
                Ký quỹ 0% phí
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock size={13} className="text-[#0F6B52]" />
                Smart Locker 24/7
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CreditCard size={13} className="text-[#0F6B52]" />
                VietQR PayOS
              </span>
            </div>
          </div>

          {/* Marketplace Links */}
          <div className="lg:col-span-2 space-y-2.5">
            <h4 className="font-mono text-[11px] font-semibold text-[#111111] uppercase tracking-[0.08em]">
              01 / Giao dịch
            </h4>
            <ul className="space-y-2 text-[13px]">
              <li>
                <Link to="/marketplace" className="text-[#5C5B57] hover:text-[#111111] transition-colors">
                  Chợ sinh viên
                </Link>
              </li>
              <li>
                <Link to="/marketplace?listingType=RENT" className="text-[#5C5B57] hover:text-[#111111] transition-colors">
                  Đồ cho thuê
                </Link>
              </li>
              <li>
                <Link to="/marketplace/new" className="text-[#5C5B57] hover:text-[#111111] transition-colors">
                  Đăng tin bán
                </Link>
              </li>
              <li>
                <Link to="/smart-locker" className="text-[#5C5B57] hover:text-[#111111] transition-colors">
                  Mô phỏng tủ 3D
                </Link>
              </li>
              <li>
                <Link to="/kiosk" className="text-[#5C5B57] hover:text-[#111111] transition-colors">
                  Kiosk tủ đồ
                </Link>
              </li>
            </ul>
          </div>

          {/* Guide Links */}
          <div className="lg:col-span-2 space-y-2.5">
            <h4 className="font-mono text-[11px] font-semibold text-[#111111] uppercase tracking-[0.08em]">
              02 / Hướng dẫn
            </h4>
            <ul className="space-y-2 text-[13px]">
              <li>
                <Link to="/about-guide" className="text-[#5C5B57] hover:text-[#111111] transition-colors">
                  Tổng quan nền tảng
                </Link>
              </li>
              <li>
                <Link to="/about-guide#how-it-works" className="text-[#5C5B57] hover:text-[#111111] transition-colors">
                  Quy trình Smart Locker
                </Link>
              </li>
              <li>
                <Link to="/verify-identity" className="text-[#5C5B57] hover:text-[#111111] transition-colors">
                  Xác thực CCCD eKYC
                </Link>
              </li>
              <li>
                <Link to="/about-guide#faq" className="text-[#5C5B57] hover:text-[#111111] transition-colors">
                  Câu hỏi thường gặp
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div className="lg:col-span-3 space-y-2.5">
            <h4 className="font-mono text-[11px] font-semibold text-[#111111] uppercase tracking-[0.08em]">
              03 / Bảo vệ người mua
            </h4>
            <div className="p-3.5 rounded-none bg-[#FAFAF8] border border-[#D8D6D0] space-y-2 text-xs text-[#5C5B57]">
              <p className="leading-relaxed">
                Tiền được giữ an toàn cho đến khi người mua mở tủ nhận đúng hàng.
              </p>
              <p className="text-[11px] font-mono text-[#111111] pt-1.5 border-t border-[#D8D6D0]">
                support@campushub.vn
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[#D8D6D0] bg-[#FAFAF8] py-3.5">
        <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 font-mono text-[11px] text-[#5C5B57]">
          <span>CAMPUSHUB — P2P MARKETPLACE &amp; SMART LOCKER</span>
          <span>© 2026 CAMPUSHUB</span>
        </div>
      </div>
    </footer>
  );
};
