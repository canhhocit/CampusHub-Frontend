import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { usePendingSellingOrdersCount } from '../hooks/usePendingSellingOrders';
import { NotificationBell } from './NotificationBell';
import { BrandMark } from './common/BrandMark';
import {
  ShoppingBag,
  Package,
  Inbox,
  Send,
  Plus,
  ShieldAlert,
  CheckCircle2,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  Search,
  BookOpen,
  Wallet,
  User,
  ChevronDown,
  Tag,
} from 'lucide-react';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    if (userMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [userMenuOpen]);

  useEffect(() => {
    if (mobileMenuOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  const { data: pendingData } = usePendingSellingOrdersCount();
  const pendingSellingCount = pendingData?.pendingCount || 0;

  const isAdmin = user?.role === 'ROLE_ADMIN' || user?.role === 'ADMIN';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (navSearch.trim()) {
      navigate(`/marketplace?search=${encodeURIComponent(navSearch.trim())}`);
    } else {
      navigate('/marketplace');
    }
  };

  const navLinks = [
    { to: '/marketplace', label: 'Khám phá', icon: ShoppingBag },
    { to: '/smart-locker', label: 'Tủ 3D', icon: Package },
    { to: '/orders/buying', label: 'Đơn mua', icon: Inbox, authOnly: true },
    {
      to: '/orders/selling',
      label: 'Đơn bán',
      icon: Send,
      authOnly: true,
      badge: pendingSellingCount,
    },
    { to: '/wallet', label: 'Ví tiền', icon: Wallet, authOnly: true },
    { to: '/marketplace/my-listings', label: 'Tin đăng', icon: Package, authOnly: true },
    { to: '/about-guide', label: 'Hướng dẫn', icon: BookOpen },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 font-sans">
      <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-15 gap-3 lg:gap-4">
          {/* Left: Brand & Primary Navigation */}
          <div className="flex items-center gap-5 xl:gap-7 shrink-0">
            <Link
              to={isAdmin ? '/admin/dashboard' : '/'}
              className="flex items-center gap-2.5 shrink-0"
            >
              <BrandMark size="md" tone="dark" />
              <span className="font-bold text-[#111315] text-[17px] tracking-tight">
                CampusHub
              </span>
            </Link>

            <nav className="hidden lg:flex items-center gap-1" aria-label="Điều hướng chính">
              {navLinks.map((link) => {
                if (link.authOnly && !isAuthenticated) return null;
                const isActive =
                  link.to === '/marketplace'
                    ? location.pathname === '/' ||
                      location.pathname === '/marketplace' ||
                      /^\/marketplace\/\d+$/.test(location.pathname)
                    : location.pathname === link.to ||
                      (link.to !== '/' && location.pathname.startsWith(`${link.to}/`));
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative inline-flex items-center gap-1.5 px-2.5 py-2 text-[13px] transition-colors border-b-2 ${
                      isActive
                        ? 'border-[#0f7a59] text-[#111315] font-semibold'
                        : 'border-transparent text-slate-600 hover:text-[#111315] font-medium'
                    }`}
                  >
                    <span>{link.label}</span>
                    {Boolean(link.badge && link.badge > 0) && (
                      <span
                        className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded text-[10px] font-bold leading-none bg-rose-600 text-white tabular-nums"
                        title={`${link.badge} đơn bán chờ bạn xác nhận`}
                      >
                        {link.badge! > 99 ? '99+' : link.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Center Global Search */}
          <form
            onSubmit={handleGlobalSearch}
            className="hidden md:flex flex-1 min-w-40 max-w-md items-center"
          >
            <div className="flex w-full items-center bg-[#f8f9fa] hover:border-slate-400 focus-within:bg-white focus-within:border-[#111315] border border-slate-300 rounded overflow-hidden transition-colors">
              <div className="pl-3 text-slate-400 shrink-0" aria-hidden="true">
                <Search size={15} />
              </div>
              <input
                type="search"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Tìm giáo trình, máy tính, đồ ký túc xá..."
                aria-label="Tìm kiếm sản phẩm"
                className="w-full px-2.5 py-1.5 text-[13px] bg-transparent border-none text-[#111315] focus:outline-none placeholder:text-slate-400 min-w-0"
              />
              {navSearch && (
                <button
                  type="button"
                  onClick={() => setNavSearch('')}
                  className="p-1.5 text-slate-400 hover:text-[#111315]"
                  aria-label="Xóa từ khóa tìm kiếm"
                >
                  <X size={13} />
                </button>
              )}
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-white hover:bg-[#111315] border-l border-slate-300 shrink-0 transition-colors"
              >
                Tìm
              </button>
            </div>
          </form>

          {/* Right Action Cluster (Desktop >= 1024px) */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            {isAdmin && (
              <Link
                to="/admin/dashboard"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold text-[#111315] bg-slate-100 hover:bg-slate-200 border border-slate-300 transition shrink-0 min-h-[36px]"
              >
                <LayoutDashboard size={14} />
                <span>Quản trị</span>
              </Link>
            )}

            <Link
              to={isAuthenticated ? '/marketplace/new' : '/login'}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded text-[13px] font-semibold bg-[#0f7a59] hover:bg-[#0b674b] text-white shrink-0 transition-colors min-h-[36px]"
            >
              <Plus size={14} strokeWidth={2.5} />
              <span>Đăng bán</span>
            </Link>

            {isAuthenticated && <NotificationBell />}

            {isAuthenticated ? (
              <div className="relative pl-2 ml-0.5 border-l border-slate-200 shrink-0" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="true"
                  aria-label="Menu tài khoản cá nhân"
                  className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded hover:bg-slate-100 transition min-h-[44px]"
                >
                  <div className="w-7 h-7 rounded bg-[#111315] text-white font-semibold flex items-center justify-center text-xs shrink-0">
                    {user?.fullName?.charAt(0) || user?.username?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <span className="text-[13px] font-medium text-[#111315] max-w-[110px] truncate text-left">
                    {user?.fullName || user?.username}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`text-slate-400 transition-transform duration-150 ${userMenuOpen ? 'rotate-180 text-[#111315]' : ''}`}
                  />
                </button>

                {userMenuOpen && (
                  <div
                    className="absolute right-0 mt-1.5 w-64 bg-white rounded-md shadow-lg border border-slate-200 py-1.5 z-50"
                    role="menu"
                    aria-orientation="vertical"
                    aria-label="Tùy chọn tài khoản"
                  >
                    <div className="px-3.5 py-2.5 border-b border-slate-100">
                      <p className="text-[13px] font-semibold text-[#111315] truncate">
                        {user?.fullName || user?.username}
                      </p>
                      <p className="text-xs font-mono text-slate-500 truncate mt-0.5">
                        {user?.email}
                      </p>
                      {user?.identityVerified ? (
                        <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 size={12} className="text-emerald-600 shrink-0" />
                          <span>Đã xác thực CCCD</span>
                        </div>
                      ) : (
                        <Link
                          to="/verify-identity"
                          onClick={() => setUserMenuOpen(false)}
                          className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 transition"
                        >
                          <ShieldAlert size={12} className="text-amber-600 shrink-0" />
                          <span>Chưa xác thực CCCD</span>
                        </Link>
                      )}
                    </div>

                    <div className="py-1">
                      <Link
                        to="/dashboard"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:text-[#111315] hover:bg-slate-50 transition"
                        role="menuitem"
                      >
                        <LayoutDashboard size={15} className="text-slate-400" />
                        <span>Tổng quan tài khoản</span>
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:text-[#111315] hover:bg-slate-50 transition"
                        role="menuitem"
                      >
                        <User size={15} className="text-slate-400" />
                        <span>Hồ sơ cá nhân &amp; CCCD</span>
                      </Link>
                      <Link
                        to="/wallet"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:text-[#111315] hover:bg-slate-50 transition"
                        role="menuitem"
                      >
                        <Wallet size={15} className="text-slate-400" />
                        <span>Ví tiền &amp; Lịch sử</span>
                      </Link>
                      <Link
                        to="/orders/buying"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:text-[#111315] hover:bg-slate-50 transition"
                        role="menuitem"
                      >
                        <Inbox size={15} className="text-slate-400" />
                        <span>Đơn mua của tôi</span>
                      </Link>
                      <Link
                        to="/offers"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:text-[#111315] hover:bg-slate-50 transition"
                        role="menuitem"
                      >
                        <Tag size={15} className="text-slate-400" />
                        <span>Đề nghị giá</span>
                      </Link>
                      <Link
                        to="/orders/selling"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center justify-between px-3.5 py-2 text-[13px] font-medium text-slate-700 hover:text-[#111315] hover:bg-slate-50 transition"
                        role="menuitem"
                      >
                        <div className="flex items-center gap-2.5">
                          <Send size={15} className="text-slate-400" />
                          <span>Đơn bán &amp; Giao tủ</span>
                        </div>
                        {Boolean(pendingSellingCount > 0) && (
                          <span className="flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded bg-rose-600 text-white text-[10px] font-bold tabular-nums">
                            {pendingSellingCount > 99 ? '99+' : pendingSellingCount}
                          </span>
                        )}
                      </Link>
                    </div>

                    <div className="border-t border-slate-100 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          handleLogout();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-rose-600 hover:bg-rose-50 transition min-h-[44px] text-left"
                        role="menuitem"
                      >
                        <LogOut size={15} className="shrink-0" />
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
                <Link
                  to="/login"
                  className="px-3 py-1.5 text-[13px] font-medium text-slate-700 hover:text-[#111315] min-h-[36px] flex items-center transition"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-1.5 text-[13px] font-semibold text-white bg-[#111315] hover:bg-slate-800 rounded min-h-[36px] flex items-center transition"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>

          {/* Mobile & Tablet Hamburger Cluster (Viewport < 1024px) */}
          <div className="lg:hidden flex items-center gap-1.5 sm:gap-2">
            {isAuthenticated && <NotificationBell />}
            <Link
              to={isAuthenticated ? '/marketplace/new' : '/login'}
              className="px-3 py-2 bg-[#0f7a59] hover:bg-[#0b674b] text-white rounded text-xs font-semibold flex items-center gap-1 shrink-0 min-h-[40px] transition"
            >
              <Plus size={14} />
              <span className="hidden sm:inline">Đăng bán</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="p-2 text-[#111315] hover:bg-slate-100 rounded shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center transition"
              aria-label={mobileMenuOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <aside
            className="relative w-full max-w-xs sm:max-w-sm bg-white h-dvh shadow-xl flex flex-col z-10 overflow-y-auto overscroll-contain border-l border-slate-200"
            role="dialog"
            aria-modal="true"
            aria-label="Menu điều hướng di động"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 shrink-0">
              <div className="flex items-center gap-2.5">
                <BrandMark size="sm" tone="dark" />
                <div>
                  <span className="font-bold text-[#111315] text-sm tracking-tight leading-none block">
                    CampusHub
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Chợ sinh viên &amp; Smart Locker
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-500 hover:text-[#111315] hover:bg-slate-100 rounded min-h-[44px] min-w-[44px] flex items-center justify-center transition"
                aria-label="Đóng menu"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-4 space-y-4 flex-1 overflow-y-auto scrollable-region">
              <form onSubmit={handleGlobalSearch} className="flex items-center">
                <div className="flex w-full items-center bg-[#f8f9fa] border border-slate-300 focus-within:bg-white focus-within:border-[#111315] rounded overflow-hidden transition">
                  <div className="pl-3 text-slate-400 shrink-0" aria-hidden="true">
                    <Search size={15} />
                  </div>
                  <input
                    type="search"
                    value={navSearch}
                    onChange={(e) => setNavSearch(e.target.value)}
                    placeholder="Tìm sản phẩm, giáo trình..."
                    className="w-full px-2.5 py-2 text-xs bg-transparent border-none focus:outline-none placeholder:text-slate-400 min-w-0"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 bg-[#111315] hover:bg-slate-800 text-white text-xs font-semibold shrink-0 transition min-h-[44px]"
                  >
                    Tìm
                  </button>
                </div>
              </form>

              <nav className="space-y-1" aria-label="Menu di động">
                {navLinks.map((link) => {
                  if (link.authOnly && !isAuthenticated) return null;
                  const Icon = link.icon;
                  const isActive =
                    link.to === '/marketplace'
                      ? location.pathname === '/' ||
                        location.pathname === '/marketplace' ||
                        /^\/marketplace\/\d+$/.test(location.pathname)
                      : location.pathname === link.to ||
                        (link.to !== '/' && location.pathname.startsWith(`${link.to}/`));
                  return (
                    <Link
                      key={link.to}
                      to={link.to}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center justify-between px-3 py-2.5 rounded text-sm font-medium transition min-h-[44px] ${
                        isActive
                          ? 'bg-slate-100 text-[#111315] font-semibold border-l-2 border-[#0f7a59]'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon size={17} className={isActive ? 'text-[#0f7a59]' : 'text-slate-400'} />
                        <span>{link.label}</span>
                      </div>
                      {Boolean(link.badge && link.badge > 0) && (
                        <span
                          className="flex items-center justify-center min-w-5 h-5 px-1.5 rounded bg-rose-600 text-white text-xs font-bold leading-none tabular-nums"
                          title={`${link.badge} đơn bán chờ xác nhận`}
                        >
                          {link.badge! > 99 ? '99+' : link.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}

                {isAuthenticated && (
                  <Link
                    to="/offers"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded text-sm font-medium text-slate-700 hover:bg-slate-50 transition min-h-[44px]"
                  >
                    <Tag size={17} className="text-slate-400" />
                    <span>Đề nghị giá</span>
                  </Link>
                )}

                <Link
                  to={isAuthenticated ? '/marketplace/new' : '/login'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded text-sm font-semibold text-white bg-[#0f7a59] hover:bg-[#0b674b] transition min-h-[44px] mt-2"
                >
                  <Plus size={17} />
                  <span>Đăng tin bán sản phẩm</span>
                </Link>

                {isAdmin && (
                  <Link
                    to="/admin/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded text-sm font-semibold text-white bg-[#111315] hover:bg-slate-800 transition min-h-[44px] mt-2"
                  >
                    <LayoutDashboard size={17} />
                    <span>Cổng Quản trị Admin</span>
                  </Link>
                )}

                {isAuthenticated && !isAdmin && (
                  <div className="pt-2">
                    {user?.identityVerified ? (
                      <div className="flex items-center gap-2 px-3 py-2 rounded text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                        <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                        <span>Tài khoản đã xác thực CCCD</span>
                      </div>
                    ) : (
                      <Link
                        to="/verify-identity"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2.5 rounded text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition min-h-[44px]"
                      >
                        <ShieldAlert size={15} className="text-amber-600 shrink-0" />
                        <span>Xác minh CCCD để mở toàn quyền</span>
                      </Link>
                    )}
                  </div>
                )}
              </nav>
            </div>

            <div className="p-4 border-t border-slate-200 bg-[#f8f9fa] shrink-0">
              {isAuthenticated ? (
                <div className="space-y-3">
                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 hover:opacity-85 transition min-h-[44px]"
                  >
                    <div className="w-8 h-8 rounded bg-[#111315] text-white font-semibold flex items-center justify-center text-xs shrink-0">
                      {user?.fullName?.charAt(0) || user?.username?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="text-xs min-w-0 flex-1">
                      <strong className="block text-[#111315] truncate">{user?.fullName || user?.username}</strong>
                      <span className="text-slate-500 truncate block text-[11px] font-mono">{user?.email}</span>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full py-2.5 px-3 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px] transition"
                  >
                    <LogOut size={16} />
                    <span>Đăng xuất tài khoản</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 text-center text-xs font-semibold text-slate-700 border border-slate-300 rounded hover:bg-slate-100 min-h-[44px] flex items-center justify-center transition"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="py-2.5 text-center text-xs font-semibold text-white bg-[#111315] hover:bg-slate-800 rounded min-h-[44px] flex items-center justify-center transition"
                  >
                    Đăng ký
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </header>
  );
};
