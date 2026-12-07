import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ShoppingBag, Inbox, Plus, Wallet, User } from 'lucide-react';
import { usePendingSellingOrdersCount } from '../hooks/usePendingSellingOrders';

export const MobileBottomNav = () => {
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { data: pendingData } = usePendingSellingOrdersCount();
  const pendingSellingCount = pendingData?.pendingCount || 0;

  const pathname = location.pathname;

  // Hide global bottom navigation on Product Detail pages so the sticky Buy/Rent CTA bar isn't overlapped on mobile
  if (/^\/marketplace\/\d+$/.test(pathname)) {
    return null;
  }

  const isMarketplace = pathname === '/' || pathname === '/marketplace';
  const isBuying = pathname.startsWith('/orders/buying');
  const isWallet = pathname.startsWith('/wallet');
  const isAccount = pathname.startsWith('/dashboard') || pathname.startsWith('/profile');

  return (
    <nav
      aria-label="Thanh điều hướng di động"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FAF8F4]/95 backdrop-blur-xl border-t border-[#E5E1D8] px-2 pt-1.5 select-none"
      style={{ paddingBottom: 'max(0.45rem, env(safe-area-inset-bottom))' }}
    >
      <div className="flex items-end justify-around max-w-md mx-auto">
        <Link
          to="/marketplace"
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
            isMarketplace ? 'text-[#0B0D10] font-bold' : 'text-slate-500 hover:text-[#0B0D10]'
          }`}
        >
          <ShoppingBag size={20} strokeWidth={isMarketplace ? 2.3 : 1.75} />
          <span className="text-[10px] mt-1">Khám phá</span>
        </Link>

        <Link
          to={isAuthenticated ? '/orders/buying' : '/login'}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
            isBuying ? 'text-[#0B0D10] font-bold' : 'text-slate-500 hover:text-[#0B0D10]'
          }`}
        >
          <Inbox size={20} strokeWidth={isBuying ? 2.3 : 1.75} />
          <span className="text-[10px] mt-1">Đơn mua</span>
        </Link>

        <Link
          to={isAuthenticated ? '/marketplace/new' : '/login'}
          className="flex flex-col items-center justify-center flex-1 -mt-4 group"
          aria-label="Đăng bán đồ cũ"
        >
          <div className="w-11 h-11 rounded-2xl bg-[#0B0D10] group-hover:bg-emerald-600 text-[#D8FF4E] group-hover:text-white shadow-lg shadow-black/25 flex items-center justify-center ring-4 ring-[#FAF8F4] transition-all active:scale-95">
            <Plus size={20} strokeWidth={2.6} />
          </div>
          <span className="text-[10px] font-bold text-[#0B0D10] mt-1">Đăng bán</span>
        </Link>

        <Link
          to={isAuthenticated ? '/wallet' : '/login'}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
            isWallet ? 'text-[#0B0D10] font-bold' : 'text-slate-500 hover:text-[#0B0D10]'
          }`}
        >
          <Wallet size={20} strokeWidth={isWallet ? 2.3 : 1.75} />
          <span className="text-[10px] mt-1">Ví tiền</span>
        </Link>

        <Link
          to={isAuthenticated ? '/dashboard' : '/login'}
          className={`relative flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
            isAccount ? 'text-[#0B0D10] font-bold' : 'text-slate-500 hover:text-[#0B0D10]'
          }`}
        >
          <div className="relative">
            <User size={20} strokeWidth={isAccount ? 2.3 : 1.75} />
            {pendingSellingCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-[#FAF8F4] tabular-nums">
                {pendingSellingCount > 9 ? '9+' : pendingSellingCount}
              </span>
            )}
          </div>
          <span className="text-[10px] mt-1">Tài khoản</span>
        </Link>
      </div>
    </nav>
  );
};
