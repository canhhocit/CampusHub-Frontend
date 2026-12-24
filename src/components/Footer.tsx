import { Link } from 'react-router-dom';
import { BrandMark } from './common/BrandMark';
import { Lock, ShieldCheck, CreditCard } from 'lucide-react';

interface FooterProps {
  variant?: 'light' | 'dark';
}

export const Footer = ({ variant = 'light' }: FooterProps) => {
  const isDark = variant === 'dark';

  const footerClass = isDark
    ? 'bg-[#0b0b0c] border-t border-white/10 text-[#9f9b93] font-sans mt-auto'
    : 'bg-[#FAF5EB] border-t border-[#DFD3BE] text-[#5C4F3E] font-sans mt-auto';
  const headingClass = isDark
    ? 'text-xs font-semibold text-[#f4f2ee]'
    : 'text-xs font-semibold text-[#2C241B]';
  const linkClass = isDark
    ? 'text-[#9f9b93] hover:text-[#6ee7b7] transition-colors'
    : 'text-[#5C4F3E] hover:text-[#2C241B] transition-colors';
  const brandTextClass = isDark
    ? 'font-display font-bold text-[#f4f2ee] text-base tracking-tight uppercase'
    : 'font-display font-bold text-[#2C241B] text-base tracking-tight uppercase';
  const quoteClass = isDark
    ? 'font-serif-editorial italic text-[15px] text-[#b8b5ad] leading-relaxed max-w-md'
    : 'font-serif-editorial italic text-[15px] text-[#514537] leading-relaxed max-w-md';
  const badgeRowClass = isDark
    ? 'flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-[#e5e2dc]'
    : 'flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-[#2C241B]';
  const iconClass = isDark ? 'text-[#6ee7b7]' : 'text-[#0F6B52]';
  const cardClass = isDark
    ? 'p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-2 text-xs text-[#b8b5ad]'
    : 'p-4 rounded-xl bg-[#F5EFE2] border border-[#DFD3BE] space-y-2 text-xs text-[#514537]';
  const cardEmailClass = isDark
    ? 'text-[11px] font-mono text-[#6ee7b7] pt-2 border-t border-dashed border-white/12'
    : 'text-[11px] font-mono text-[#2C241B] pt-2 border-t border-dashed border-[#DFD3BE]';
  const bottomBarClass = isDark
    ? 'border-t border-white/10 bg-[#080809] py-4'
    : 'border-t border-[#DFD3BE] bg-[#F5EFE2] py-4';
  const bottomTextClass = isDark
    ? 'w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#8a867f]'
    : 'w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5C4F3E]';

  return (
    <footer className={footerClass}>
      <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8">
          {/* Brand */}
          <div className="lg:col-span-5 space-y-3.5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandMark size="sm" tone={isDark ? 'light' : 'dark'} />
              <span className={brandTextClass}>CampusHub</span>
            </Link>

            <p className={quoteClass}>
              Chợ sinh viên &amp; cho thuê đồ dùng học tập. Mọi giao dịch đều được bảo vệ ký quỹ qua PayOS và nhận đồ chủ động 24/7 tại hệ thống Smart Locker.
            </p>

            <div className={badgeRowClass}>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={14} className={iconClass} />
                Ký quỹ 0% phí
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock size={14} className={iconClass} />
                Smart Locker 24/7
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CreditCard size={14} className={iconClass} />
                VietQR PayOS
              </span>
            </div>
          </div>

          {/* Marketplace Links */}
          <div className="lg:col-span-2 space-y-2.5">
            <h4 className={headingClass}>Giao dịch</h4>
            <ul className="space-y-2 text-[13px]">
              <li>
                <Link to="/marketplace" className={linkClass}>
                  Chợ sinh viên
                </Link>
              </li>
              <li>
                <Link to="/marketplace?listingType=RENT" className={linkClass}>
                  Đồ cho thuê
                </Link>
              </li>
              <li>
                <Link to="/marketplace/new" className={linkClass}>
                  Đăng tin bán
                </Link>
              </li>
              <li>
                <Link to="/smart-locker" className={linkClass}>
                  Thử gửi và nhận đồ
                </Link>
              </li>
              <li>
                <Link to="/kiosk" className={linkClass}>
                  Kiosk tủ đồ
                </Link>
              </li>
            </ul>
          </div>

          {/* Unified Guide Links -> /about-guide */}
          <div className="lg:col-span-2 space-y-2.5">
            <h4 className={headingClass}>Hướng dẫn</h4>
            <ul className="space-y-2 text-[13px]">
              <li>
                <Link to="/about-guide#overview" className={linkClass}>
                  Tổng quan nền tảng
                </Link>
              </li>
              <li>
                <Link to="/about-guide#how-it-works" className={linkClass}>
                  Quy trình Smart Locker
                </Link>
              </li>
              <li>
                <Link to="/about-guide#ekyc" className={linkClass}>
                  Xác thực CCCD eKYC
                </Link>
              </li>
              <li>
                <Link to="/about-guide#faq" className={linkClass}>
                  Câu hỏi thường gặp
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div className="lg:col-span-3 space-y-2.5">
            <h4 className={headingClass}>Bảo vệ người mua</h4>
            <div className={cardClass}>
              <p className="leading-relaxed">
                Tiền được giữ an toàn cho đến khi người mua mở tủ nhận đúng hàng.
              </p>
              <p className={cardEmailClass}>support@campushub.vn</p>
            </div>
          </div>
        </div>
      </div>

      <div className={bottomBarClass}>
        <div className={bottomTextClass}>
          <span>CampusHub — Chợ sinh viên &amp; Smart Locker</span>
          <span className="font-mono text-[11px]">© 2026 CampusHub</span>
        </div>
      </div>
    </footer>
  );
};
