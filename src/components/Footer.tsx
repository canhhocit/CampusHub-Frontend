import { Link } from 'react-router-dom';
import { BrandMark } from './common/BrandMark';
import { Lock, ShieldCheck, CreditCard } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-white text-slate-600 font-sans mt-auto border-t border-slate-200">
      <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-5 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandMark size="md" tone="dark" />
              <div>
                <span className="font-display font-bold text-slate-900 text-base tracking-tight block">
                  CampusHub
                </span>
                <span className="text-xs text-slate-500 block">
                  Chợ sinh viên &amp; Smart Locker 24/7
                </span>
              </div>
            </Link>

            <p className="text-sm text-slate-600 leading-relaxed max-w-md">
              Nền tảng mua bán và cho thuê đồ dùng sinh viên P2P. Giao dịch được bảo vệ qua ký quỹ PayOS và bàn giao tự động tại các trạm tủ Smart Locker trong khuôn viên trường.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-100 text-slate-700 font-medium">
                <ShieldCheck size={13} className="text-teal-700" />
                Ký quỹ 0% phí
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-100 text-slate-700 font-medium">
                <Lock size={13} className="text-slate-700" />
                Smart Locker 24/7
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-100 text-slate-700 font-medium">
                <CreditCard size={13} className="text-slate-700" />
                VietQR PayOS
              </span>
            </div>
          </div>

          {/* Platform Links */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Giao dịch
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/marketplace" className="text-slate-600 hover:text-slate-900 transition-colors">
                  Sàn thương mại
                </Link>
              </li>
              <li>
                <Link to="/marketplace?listingType=RENT" className="text-slate-600 hover:text-slate-900 transition-colors">
                  Thiết bị cho thuê
                </Link>
              </li>
              <li>
                <Link to="/marketplace/new" className="text-slate-600 hover:text-slate-900 transition-colors">
                  Đăng tin mới
                </Link>
              </li>
              <li>
                <Link to="/smart-locker" className="text-slate-600 hover:text-slate-900 transition-colors">
                  Mô phỏng tủ 3D
                </Link>
              </li>
              <li>
                <Link to="/kiosk" className="text-slate-600 hover:text-slate-900 transition-colors">
                  Màn hình Kiosk
                </Link>
              </li>
            </ul>
          </div>

          {/* Support Links */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Hỗ trợ
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/about-guide" className="text-slate-600 hover:text-slate-900 transition-colors">
                  Tổng quan nền tảng
                </Link>
              </li>
              <li>
                <Link to="/about-guide#how-it-works" className="text-slate-600 hover:text-slate-900 transition-colors">
                  Quy trình Smart Locker
                </Link>
              </li>
              <li>
                <Link to="/verify-identity" className="text-slate-600 hover:text-slate-900 transition-colors">
                  Xác thực CCCD eKYC
                </Link>
              </li>
              <li>
                <Link to="/about-guide#faq" className="text-slate-600 hover:text-slate-900 transition-colors">
                  Câu hỏi thường gặp
                </Link>
              </li>
            </ul>
          </div>

          {/* Trust & Protection Box */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Bảo vệ người mua
            </h4>
            <div className="p-4 rounded-md bg-slate-50 border border-slate-200 space-y-2 text-xs text-slate-600">
              <div className="font-semibold text-teal-700">
                Cơ chế ký quỹ an toàn
              </div>
              <p className="leading-relaxed">
                Tiền giao dịch được giữ hộ an toàn và chỉ giải ngân khi người mua xác nhận đã mở tủ nhận đúng hàng.
              </p>
              <p className="text-xs text-slate-500 pt-2 border-t border-slate-200">
                Hỗ trợ: <span className="font-medium text-slate-900">support@campushub.vn</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 bg-slate-50 py-3.5">
        <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>CampusHub — Nền tảng thương mại sinh viên &amp; Smart Locker</span>
          <span>© 2026 CampusHub</span>
        </div>
      </div>
    </footer>
  );
};
