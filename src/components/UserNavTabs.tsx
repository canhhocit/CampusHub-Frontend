import { Link, useLocation } from 'react-router-dom';
import { Package, Inbox, Send, Plus, Wallet, User, Tag } from 'lucide-react';
import { usePendingSellingOrdersCount } from '../hooks/usePendingSellingOrders';

export const UserNavTabs = () => {
  const location = useLocation();
  const { data: pendingData } = usePendingSellingOrdersCount();
  const pendingSellingCount = pendingData?.pendingCount || 0;

  const tabs = [
    { to: '/wallet', label: 'Ví của tôi', icon: Wallet },
    { to: '/orders/buying', label: 'Đơn mua', icon: Inbox },
    { to: '/orders/selling', label: 'Đơn bán', icon: Send, badge: pendingSellingCount },
    { to: '/offers', label: 'Trả giá', icon: Tag },
    { to: '/marketplace/my-listings', label: 'Tin đăng', icon: Package },
    { to: '/profile', label: 'Hồ sơ & Bảo mật', icon: User },
  ];

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl bg-white border border-[#E5E1D8] p-2 shadow-[var(--shadow-card)]">
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = location.pathname === tab.to;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-[13px] font-medium transition-all ${
                isActive
                  ? 'bg-[#0B0D10] text-white font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-[#0B0D10] hover:bg-[#F5F3EE]'
              }`}
            >
              <Icon size={15} className={isActive ? 'text-[#D8FF4E]' : 'text-slate-400'} />
              <span>{tab.label}</span>
              {Boolean(tab.badge && tab.badge > 0) && (
                <span
                  className={`flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold leading-none tabular-nums ${
                    isActive ? 'bg-[#D8FF4E] text-[#0B0D10]' : 'bg-rose-600 text-white'
                  }`}
                  title={`${tab.badge} đơn bán chờ xác nhận`}
                >
                  {tab.badge! > 99 ? '99+' : tab.badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>

      <Link
        to="/marketplace/new"
        className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-semibold bg-[#0B0D10] hover:bg-[#1E232B] text-white transition-colors"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#D8FF4E]" aria-hidden="true" />
        <Plus size={14} />
        <span>Đăng tin mới</span>
      </Link>
    </div>
  );
};
