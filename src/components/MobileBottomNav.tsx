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
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FAF5EB]/95 backdrop-blur-md border-t border-[#DFD3BE] px-1 select-none"
      style={{ paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom))' }}
    >
      <div className="flex items-stretch justify-around max-w-md mx-auto">
        <Link
          to="/marketplace"
          aria-current={isMarketplace ? 'page' : undefined}
          className={`flex flex-col items-center justify-center flex-1 py-2 border-t-2 transition-colors ${
            isMarketplace
              ? 'border-[#2C241B] text-[#2C241B] font-semibold'
              : 'border-transparent text-[#5C4F3E] hover:text-[#2C241B]'
          }`}
        >
          <ShoppingBag size={19} strokeWidth={isMarketplace ? 2.2 : 1.75} />
          <span className="font-mono text-[10px] mt-1">Khám phá</span>
        </Link>

        <Link
          to={isAuthenticated ? '/orders/buying' : '/login'}
          aria-current={isBuying ? 'page' : undefined}
          className={`flex flex-col items-center justify-center flex-1 py-2 border-t-2 transition-colors ${
            isBuying
              ? 'border-[#2C241B] text-[#2C241B] font-semibold'
              : 'border-transparent text-[#5C4F3E] hover:text-[#2C241B]'
          }`}
        >
          <Inbox size={19} strokeWidth={isBuying ? 2.2 : 1.75} />
          <span className="font-mono text-[10px] mt-1">Đơn mua</span>
        </Link>

        <Link
          to={isAuthenticated ? '/marketplace/new' : '/login'}
          className="flex flex-col items-center justify-center flex-1 py-1.5 group"
          aria-label="Đăng bán đồ cũ"
        >
          <div className="w-9 h-9 rounded-full bg-[#0F6B52] group-hover:bg-[#0A5440] text-white flex items-center justify-center transition-colors">
            <Plus size={18} strokeWidth={2.5} />
          </div>
          <span className="font-mono text-[10px] font-semibold text-[#2C241B] mt-0.5">Đăng bán</span>
        </Link>

        <Link
          to={isAuthenticated ? '/wallet' : '/login'}
          aria-current={isWallet ? 'page' : undefined}
          className={`flex flex-col items-center justify-center flex-1 py-2 border-t-2 transition-colors ${
            isWallet
              ? 'border-[#2C241B] text-[#2C241B] font-semibold'
              : 'border-transparent text-[#5C4F3E] hover:text-[#2C241B]'
          }`}
        >
          <Wallet size={19} strokeWidth={isWallet ? 2.2 : 1.75} />
          <span className="font-mono text-[10px] mt-1">Ví tiền</span>
        </Link>

        <Link
          to={isAuthenticated ? '/dashboard' : '/login'}
          aria-current={isAccount ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center flex-1 py-2 border-t-2 transition-colors ${
            isAccount
              ? 'border-[#2C241B] text-[#2C241B] font-semibold'
              : 'border-transparent text-[#5C4F3E] hover:text-[#2C241B]'
          }`}
        >
          <div className="relative">
            <User size={19} strokeWidth={isAccount ? 2.2 : 1.75} />
            {pendingSellingCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-none bg-error-600 text-white font-mono text-[9px] font-bold flex items-center justify-center tabular-nums">
                {pendingSellingCount > 9 ? '9+' : pendingSellingCount}
              </span>
            )}
          </div>
          <span className="font-mono text-[10px] mt-1">Tài khoản</span>
        </Link>
      </div>
    </nav>
  );
};
