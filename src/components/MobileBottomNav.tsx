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
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 px-2 pt-1.5 select-none"
      style={{ paddingBottom: 'max(0.45rem, env(safe-area-inset-bottom))' }}
    >
      <div className="flex items-end justify-around max-w-md mx-auto">
        <Link
          to="/marketplace"
          aria-current={isMarketplace ? 'page' : undefined}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
            isMarketplace ? 'text-[#0f7a59] font-semibold' : 'text-slate-500 hover:text-[#111315]'
          }`}
        >
          <ShoppingBag size={20} strokeWidth={isMarketplace ? 2.2 : 1.75} />
          <span className="text-[10px] mt-1">Khám phá</span>
        </Link>

        <Link
          to={isAuthenticated ? '/orders/buying' : '/login'}
          aria-current={isBuying ? 'page' : undefined}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
            isBuying ? 'text-[#0f7a59] font-semibold' : 'text-slate-500 hover:text-[#111315]'
          }`}
        >
          <Inbox size={20} strokeWidth={isBuying ? 2.2 : 1.75} />
          <span className="text-[10px] mt-1">Đơn mua</span>
        </Link>

        <Link
          to={isAuthenticated ? '/marketplace/new' : '/login'}
          className="flex flex-col items-center justify-center flex-1 py-1 group"
          aria-label="Đăng bán đồ cũ"
        >
          <div className="w-9 h-9 rounded bg-[#0f7a59] group-hover:bg-[#0b674b] text-white flex items-center justify-center transition-colors">
            <Plus size={18} strokeWidth={2.5} />
          </div>
          <span className="text-[10px] font-semibold text-[#111315] mt-0.5">Đăng bán</span>
        </Link>

        <Link
          to={isAuthenticated ? '/wallet' : '/login'}
          aria-current={isWallet ? 'page' : undefined}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
            isWallet ? 'text-[#0f7a59] font-semibold' : 'text-slate-500 hover:text-[#111315]'
          }`}
        >
          <Wallet size={20} strokeWidth={isWallet ? 2.2 : 1.75} />
          <span className="text-[10px] mt-1">Ví tiền</span>
        </Link>

        <Link
          to={isAuthenticated ? '/dashboard' : '/login'}
          aria-current={isAccount ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
            isAccount ? 'text-[#0f7a59] font-semibold' : 'text-slate-500 hover:text-[#111315]'
          }`}
        >
          <div className="relative">
            <User size={20} strokeWidth={isAccount ? 2.2 : 1.75} />
            {pendingSellingCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white tabular-nums">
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
