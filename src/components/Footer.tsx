import { Link } from 'react-router-dom';
import { BrandMark } from './common/BrandMark';
import { Lock, ShieldCheck, CreditCard, ArrowUpRight } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="vault-obsidian vault-grid-pattern text-slate-300 font-sans mt-auto border-t border-white/10">
      <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Editorial Column */}
          <div className="lg:col-span-5 space-y-5">
            <Link to="/" className="inline-flex items-center gap-3 group">
              <BrandMark size="md" tone="emerald" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display font-extrabold text-white text-lg tracking-tight">
                    CampusHub
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-[#D8FF4E] font-mono text-[9px] font-bold tracking-widest uppercase">
                    VAULT
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  DIGITAL COMMERCE &amp; SMART LOCKER INFRASTRUCTURE
                </span>
              </div>
            </Link>

            <p className="text-[13px] text-slate-400 leading-relaxed max-w-md">
              Nền tảng thương mại số thế hệ mới cho cộng đồng sinh viên. Mọi giao dịch mua bán và cho thuê đều được bảo vệ qua cơ chế ký quỹ PayOS và bàn giao tự động 24/7 tại trạm Smart Locker.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1 text-[11px] font-mono">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-emerald-300">
                <ShieldCheck size={13} />
                ESCROW 0% PHÍ
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-slate-200">
                <Lock size={13} className="text-[#D8FF4E]" />
                SMART LOCKER 24/7
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-slate-200">
                <CreditCard size={13} className="text-sky-400" />
                VIETQR PAYOS
              </span>
            </div>
          </div>

          {/* Platform Links */}
          <div className="lg:col-span-2 space-y-3.5">
            <h4 className="font-mono text-[11px] font-bold text-[#D8FF4E] uppercase tracking-widest">
              01 / Giao dịch
            </h4>
            <ul className="space-y-2.5 text-[13px]">
              <li>
                <Link to="/marketplace" className="text-slate-400 hover:text-white transition-colors">
                  Sàn thương mại
                </Link>
              </li>
              <li>
                <Link to="/marketplace?listingType=RENT" className="text-slate-400 hover:text-white transition-colors">
                  Thiết bị cho thuê
                </Link>
              </li>
              <li>
                <Link to="/marketplace/new" className="text-slate-400 hover:text-white transition-colors">
                  Đăng tin niêm yết
                </Link>
              </li>
              <li>
                <Link to="/smart-locker" className="inline-flex items-center gap-1 text-slate-300 hover:text-[#D8FF4E] transition-colors">
                  <span>Mô phỏng tủ 3D</span>
                  <ArrowUpRight size={13} />
                </Link>
              </li>
              <li>
                <Link to="/kiosk" className="text-slate-400 hover:text-white transition-colors">
                  Màn hình Kiosk tủ đồ
                </Link>
              </li>
            </ul>
          </div>

          {/* Support Links */}
          <div className="lg:col-span-2 space-y-3.5">
            <h4 className="font-mono text-[11px] font-bold text-[#D8FF4E] uppercase tracking-widest">
              02 / Hạ tầng
            </h4>
            <ul className="space-y-2.5 text-[13px]">
              <li>
                <Link to="/about-guide" className="text-slate-400 hover:text-white transition-colors">
                  Tổng quan nền tảng
                </Link>
              </li>
              <li>
                <Link to="/about-guide#how-it-works" className="text-slate-400 hover:text-white transition-colors">
                  Quy trình Smart Locker
                </Link>
              </li>
              <li>
                <Link to="/verify-identity" className="text-slate-400 hover:text-white transition-colors">
                  Xác thực CCCD eKYC
                </Link>
              </li>
              <li>
                <Link to="/about-guide#faq" className="text-slate-400 hover:text-white transition-colors">
                  Câu hỏi thường gặp
                </Link>
              </li>
            </ul>
          </div>

          {/* Trust & Protection Box */}
          <div className="lg:col-span-3 space-y-3.5">
            <h4 className="font-mono text-[11px] font-bold text-[#D8FF4E] uppercase tracking-widest">
              03 / Bảo vệ người mua
            </h4>
            <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5 text-xs text-slate-300">
              <div className="flex items-center gap-2 font-mono text-[10px] text-emerald-400 uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>Escrow Protection Active</span>
              </div>
              <p className="leading-relaxed text-slate-300">
                Tiền giao dịch được ký quỹ an toàn và chỉ giải ngân khi người mua xác nhận đã mở tủ nhận đúng hàng.
              </p>
              <p className="text-[11px] font-mono text-slate-400 pt-1 border-t border-white/10">
                SUPPORT: <span className="text-white">support@campushub.vn</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 bg-black/30 py-4">
        <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
          <span>CAMPUSHUB VAULT — STUDENT DIGITAL COMMERCE &amp; SMART LOCKER</span>
          <span>© 2026 CAMPUSHUB PLATFORM</span>
        </div>
      </div>
    </footer>
  );
};
