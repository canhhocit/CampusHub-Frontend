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
    { to: '/profile', label: 'Hồ sơ', icon: User },
  ];

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-[#DDDDDD] pb-0">
      <div className="grid grid-cols-3 w-full sm:flex sm:flex-wrap items-center -mb-px gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = location.pathname === tab.to;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={isActive ? 'page' : undefined}
              className={`shrink-0 inline-flex items-center justify-center gap-1 sm:gap-2 px-1 sm:px-3.5 min-h-11 rounded-none border-b-2 text-[14px] transition-colors ${
                isActive
                  ? 'border-[#222222] text-[#222222] font-semibold'
                  : 'border-transparent text-[#6A6A6A] hover:text-[#222222] font-medium'
              }`}
            >
              <Icon size={16} className={isActive ? 'text-[#0F6B52]' : 'text-[#6A6A6A]'} />
              <span>{tab.label}</span>
              {Boolean(tab.badge && tab.badge > 0) && (
                <span
                  className={`flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full font-mono text-[10px] font-bold leading-none tabular-nums ${
                    isActive ? 'bg-[#0F6B52] text-white' : 'bg-[#B72E3C] text-white'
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
        className="shrink-0 hidden lg:inline-flex items-center justify-center gap-1.5 px-4 h-10 mb-2 sm:mb-1.5 rounded-lg text-[14px] font-medium bg-[#0F6B52] hover:bg-[#0A5440] text-white transition-colors"
      >
        <Plus size={15} />
        <span>Đăng tin mới</span>
      </Link>
    </div>
  );
};
