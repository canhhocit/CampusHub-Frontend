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
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-[#111111] pb-0">
      <div className="grid grid-cols-3 w-full sm:flex sm:flex-wrap items-center -mb-px">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = location.pathname === tab.to;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={isActive ? 'page' : undefined}
              className={`shrink-0 inline-flex items-center justify-center gap-1 sm:gap-2 px-1 sm:px-3.5 min-h-11 rounded-none border-b-2 text-[13px] transition-colors ${
                isActive
                  ? 'border-[#111111] bg-white text-[#111111] font-semibold'
                  : 'border-transparent text-[#5C5B57] hover:text-[#111111] hover:bg-[#F2F1EC] font-medium'
              }`}
            >
              <Icon size={15} className={isActive ? 'text-[#0F6B52]' : 'text-[#8E8C86]'} />
              <span>{tab.label}</span>
              {Boolean(tab.badge && tab.badge > 0) && (
                <span
                  className={`flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-none font-mono text-[10px] font-bold leading-none tabular-nums ${
                    isActive ? 'bg-[#0F6B52] text-white' : 'bg-error-600 text-white'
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
        className="shrink-0 hidden lg:inline-flex items-center justify-center gap-1.5 px-3.5 py-2 mb-2 sm:mb-1.5 rounded-none text-[13px] font-semibold bg-[#0F6B52] hover:bg-[#0A5440] text-white transition-colors"
      >
        <Plus size={14} />
        <span>Đăng tin mới</span>
      </Link>
    </div>
  );
};
