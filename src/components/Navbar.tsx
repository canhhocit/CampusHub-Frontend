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

  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  }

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
    { to: '/about-guide', label: 'Hướng dẫn', icon: BookOpen },
    { to: '/orders/buying', label: 'Đơn mua', icon: Inbox, authOnly: true },
    {
      to: '/orders/selling',
      label: 'Đơn bán',
      icon: Send,
      authOnly: true,
      badge: pendingSellingCount,
    },
    { to: '/wallet', label: 'Ví tiền', icon: Wallet, authOnly: true },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#DDDDDD] font-sans">
      <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-[72px] gap-3 lg:gap-4">
          {/* Left: Brand & Primary Navigation */}
          <div className="flex items-center gap-5 xl:gap-7 shrink-0">
            <Link
              to={isAdmin ? '/admin/dashboard' : '/'}
              className="flex items-center gap-2.5 shrink-0"
            >
              <BrandMark size="md" tone="dark" />
              <span className="font-display font-bold text-[#222222] text-[17px] tracking-tight">
                CampusHub
              </span>
            </Link>

            <nav className="hidden lg:flex items-center gap-1" aria-label="Điều hướng chính">
              {navLinks.map((link) => {
                if (link.authOnly && !isAuthenticated) return null;
                const secondary = link.to === '/wallet';
                if (isAdmin && secondary) return null;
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
                    className={`relative inline-flex items-center gap-1.5 px-2.5 py-2 text-[14px] whitespace-nowrap ${secondary ? 'max-xl:hidden' : ''} transition-colors border-b-2 ${
                      isActive
                        ? 'border-[#222222] text-[#222222] font-semibold'
                        : 'border-transparent text-[#6A6A6A] hover:text-[#222222] font-medium'
                    }`}
                  >
                    <span>{link.label}</span>
                    {Boolean(link.badge && link.badge > 0) && (
                      <span
                        className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full font-mono text-[10px] font-bold leading-none bg-[#B72E3C] text-white tabular-nums"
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

          {/* Center Global Search — Odyssey signature rounded.full pill */}
          <form
            onSubmit={handleGlobalSearch}
            className="hidden md:flex flex-1 min-w-0 max-w-xs lg:max-w-sm items-center"
          >
            <div className="flex w-full items-center bg-white border border-[#DDDDDD] hover:border-[#C1C1C1] focus-within:border-[#222222] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.06)] pl-4 pr-1.5 py-1 transition">
              <input
                type="search"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Tìm giáo trình, đồ điện tử..."
                aria-label="Tìm kiếm sản phẩm"
                className="w-full pr-2 py-1 text-[14px] bg-transparent border-none text-[#222222] focus:outline-none placeholder:text-[#6A6A6A] min-w-0"
              />
              {navSearch && (
                <button
                  type="button"
                  onClick={() => setNavSearch('')}
                  className="p-1.5 text-[#6A6A6A] hover:text-[#222222] rounded-full"
                  aria-label="Xóa từ khóa tìm kiếm"
                >
                  <X size={13} />
                </button>
              )}
              <button
                type="submit"
                aria-label="Tìm"
                className="w-8 h-8 rounded-full bg-[#0F6B52] hover:bg-[#0A5440] text-white inline-flex items-center justify-center shrink-0 transition-colors"
              >
                <Search size={14} strokeWidth={2.5} />
              </button>
            </div>
          </form>

          {/* Right Action Cluster (Desktop >= 1024px) */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            {isAdmin && (
              <Link
                to="/admin/dashboard"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 h-10 rounded-full text-[13px] font-medium text-[#222222] bg-white hover:bg-[#F7F7F7] border border-[#DDDDDD] transition shrink-0"
              >
                <LayoutDashboard size={14} />
                <span className="max-xl:sr-only">Quản trị</span>
              </Link>
            )}

            <Link
              to={isAuthenticated ? '/marketplace/new' : '/login'}
              className="inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-lg text-[14px] font-medium bg-[#0F6B52] hover:bg-[#0A5440] text-white shrink-0 transition-all active:scale-[0.98]"
            >
              <Plus size={15} strokeWidth={2.25} />
              <span>Đăng bán</span>
            </Link>

            {isAuthenticated && <NotificationBell />}

            {isAuthenticated ? (
              <div className="relative pl-2 ml-0.5 border-l border-[#DDDDDD] shrink-0" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="true"
                  aria-label="Menu tài khoản cá nhân"
                  className="inline-flex items-center gap-2 pl-1.5 pr-2.5 h-10 rounded-full border border-[#DDDDDD] hover:shadow-[0_2px_6px_rgba(0,0,0,0.08)] bg-white transition"
                >
                  <div className="w-7 h-7 rounded-full bg-[#222222] text-white font-semibold flex items-center justify-center text-xs shrink-0">
                    {user?.fullName?.charAt(0) || user?.username?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <span className="hidden xl:block text-[13px] font-medium text-[#222222] max-w-[110px] truncate text-left">
                    {user?.fullName || user?.username}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`text-[#6A6A6A] transition-transform duration-150 ${userMenuOpen ? 'rotate-180 text-[#222222]' : ''}`}
                  />
                </button>

                {userMenuOpen && (
                  <div
                    className="absolute right-0 mt-2 w-64 bg-white rounded-[14px] shadow-[0_16px_40px_rgba(0,0,0,0.14)] border border-[#DDDDDD] py-1.5 z-50 overflow-hidden"
                    role="menu"
                    aria-orientation="vertical"
                    aria-label="Tùy chọn tài khoản"
                  >
                    <div className="px-3.5 py-2.5 border-b border-[#DDDDDD] bg-[#F7F7F7]">
                      <p className="text-[13px] font-semibold text-[#222222] truncate">
                        {user?.fullName || user?.username}
                      </p>
                      <p className="text-xs text-[#6A6A6A] truncate mt-0.5">
                        {user?.email}
                      </p>
                      {user?.identityVerified ? (
                        <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EDF7ED] text-[#0F8309]">
                          <CheckCircle2 size={12} className="shrink-0" />
                          <span>Đã xác thực CCCD</span>
                        </div>
                      ) : (
                        <Link
                          to="/verify-identity"
                          onClick={() => setUserMenuOpen(false)}
                          className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FDF6E7] text-[#946200] hover:bg-[#F4DFB0] transition"
                        >
                          <ShieldAlert size={12} className="shrink-0" />
                          <span>Chưa xác thực CCCD</span>
                        </Link>
                      )}
                    </div>

                    <div className="py-1">
                      <Link
                        to="/dashboard"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-[#111111] hover:bg-[#FAFAF8] transition"
                        role="menuitem"
                      >
                        <LayoutDashboard size={15} className="text-[#5C5B57]" />
                        <span>Tổng quan tài khoản</span>
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-[#111111] hover:bg-[#FAFAF8] transition"
                        role="menuitem"
                      >
                        <User size={15} className="text-[#5C5B57]" />
                        <span>Hồ sơ cá nhân &amp; CCCD</span>
                      </Link>
                      <Link
                        to="/wallet"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-[#111111] hover:bg-[#FAFAF8] transition"
                        role="menuitem"
                      >
                        <Wallet size={15} className="text-[#5C5B57]" />
                        <span>Ví tiền &amp; Lịch sử</span>
                      </Link>
                      <Link
                        to="/orders/buying"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-[#111111] hover:bg-[#FAFAF8] transition"
                        role="menuitem"
                      >
                        <Inbox size={15} className="text-[#5C5B57]" />
                        <span>Đơn mua của tôi</span>
                      </Link>
                      <Link
                        to="/offers"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-[#111111] hover:bg-[#FAFAF8] transition"
                        role="menuitem"
                      >
                        <Tag size={15} className="text-[#5C5B57]" />
                        <span>Đề nghị giá</span>
                      </Link>
                      <Link
                        to="/orders/selling"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center justify-between px-3.5 py-2 text-[13px] font-medium text-[#111111] hover:bg-[#FAFAF8] transition"
                        role="menuitem"
                      >
                        <div className="flex items-center gap-2.5">
                          <Send size={15} className="text-[#5C5B57]" />
                          <span>Đơn bán &amp; Giao tủ</span>
                        </div>
                        {Boolean(pendingSellingCount > 0) && (
                          <span className="flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-none bg-error-600 text-white font-mono text-[10px] font-bold tabular-nums">
                            {pendingSellingCount > 99 ? '99+' : pendingSellingCount}
                          </span>
                        )}
                      </Link>
                      <Link
                        to="/marketplace/my-listings"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-[#111111] hover:bg-[#FAFAF8] transition"
                        role="menuitem"
                      >
                        <Package size={15} className="text-[#5C5B57]" />
                        <span>Tin đăng của tôi</span>
                      </Link>
                      <Link
                        to="/about-guide"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-[#111111] hover:bg-[#FAFAF8] transition"
                        role="menuitem"
                      >
                        <BookOpen size={15} className="text-[#5C5B57]" />
                        <span>Hướng dẫn sử dụng</span>
                      </Link>
                    </div>

                    <div className="border-t border-[#D5C7AE] pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          handleLogout();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-error-600 hover:bg-error-50 transition min-h-[44px] text-left"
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
              <div className="flex items-center gap-2 pl-2 border-l border-[#DFD3BE]">
                <Link
                  to="/login"
                  className="px-3.5 h-10 text-[13px] font-medium text-[#5C4F3E] hover:text-[#2C241B] rounded-full inline-flex items-center justify-center transition"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="px-4 h-10 text-[13px] font-semibold text-[#FAF5EB] bg-[#2C241B] hover:bg-[#423629] rounded-full inline-flex items-center justify-center transition"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>

          {/* Mobile & Tablet Hamburger Cluster */}
          <div className="lg:hidden flex items-center gap-2">
            {isAuthenticated && <NotificationBell />}
            <Link
              to={isAuthenticated ? '/marketplace/new' : '/login'}
              className="px-3.5 h-11 bg-[#0F6B52] hover:bg-[#0A5440] text-white rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 transition"
            >
              <Plus size={14} />
              <span className="hidden sm:inline">Đăng bán</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="text-[#2C241B] hover:bg-[#ECE3D0] rounded-full shrink-0 h-11 w-11 inline-flex items-center justify-center transition"
              aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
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
            className="fixed inset-0 bg-[#111111]/45 transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <aside
            className="relative w-full max-w-xs sm:max-w-sm bg-[#FAF5EB] h-dvh shadow-dialog flex flex-col z-10 overflow-y-auto overscroll-contain border-l border-[#2C241B]"
            role="dialog"
            aria-modal="true"
            aria-label="Menu điều hướng di động"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#2C241B] shrink-0">
              <div className="flex items-center gap-2.5">
                <BrandMark size="sm" tone="dark" />
                <div>
                  <span className="font-display font-bold text-[#2C241B] text-sm tracking-tight leading-none block uppercase">
                    CampusHub
                  </span>
                  <span className="font-mono text-[10px] text-[#5C4F3E] uppercase tracking-wider">
                    Chợ sinh viên &amp; Smart Locker
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-[#5C4F3E] hover:text-[#2C241B] hover:bg-[#ECE3D0] rounded-none min-h-[44px] min-w-[44px] flex items-center justify-center transition"
                aria-label="Đóng menu"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-4 space-y-4 flex-1 overflow-y-auto scrollable-region">
              <form onSubmit={handleGlobalSearch} className="flex items-center">
                <div className="flex w-full items-center bg-[#F5EFE2] border border-[#DFD3BE] focus-within:bg-[#FAF5EB] focus-within:border-[#2C241B] rounded-full overflow-hidden transition">
                  <div className="hidden xl:block pl-3.5 text-[#7A6A55] shrink-0" aria-hidden="true">
                    <Search size={15} />
                  </div>
                  <input
                    type="search"
                    value={navSearch}
                    onChange={(e) => setNavSearch(e.target.value)}
                    placeholder="Tìm sản phẩm, giáo trình..."
                    className="w-full px-2.5 py-2 text-xs bg-transparent border-none text-[#2C241B] focus:outline-none placeholder:text-[#7A6A55] min-w-0"
                  />
                  <button
                    type="submit"
                    className="px-4 h-11 bg-[#2C241B] hover:bg-[#423629] text-[#FAF5EB] text-xs font-semibold shrink-0 transition inline-flex items-center justify-center"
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
                      className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition min-h-[44px] ${
                        isActive
                          ? 'bg-[#ECE3D0] text-[#2C241B] font-semibold'
                          : 'text-[#2C241B] hover:bg-[#F5EFE2]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon size={17} className={isActive ? 'text-[#0F6B52]' : 'text-[#8E8C86]'} />
                        <span>{link.label}</span>
                      </div>
                      {Boolean(link.badge && link.badge > 0) && (
                        <span
                          className="flex items-center justify-center min-w-5 h-5 px-1.5 rounded-none bg-error-600 text-white font-mono text-xs font-bold leading-none tabular-nums"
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
                    className="flex items-center gap-3 px-3 py-2.5 rounded-none text-sm font-medium text-[#111111] hover:bg-[#FAFAF8] transition min-h-[44px]"
                  >
                    <Tag size={17} className="text-[#8E8C86]" />
                    <span>Đề nghị giá</span>
                  </Link>
                )}

                <Link
                  to={isAuthenticated ? '/marketplace/new' : '/login'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 px-4 h-11 rounded-full text-sm font-semibold text-white bg-[#0F6B52] hover:bg-[#0A5440] transition mt-2"
                >
                  <Plus size={17} />
                  <span>Đăng tin bán sản phẩm</span>
                </Link>

                {isAdmin && (
                  <Link
                    to="/admin/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 px-4 h-11 rounded-full text-sm font-semibold text-[#FAF5EB] bg-[#2C241B] hover:bg-[#423629] transition mt-2"
                  >
                    <LayoutDashboard size={17} />
                    <span>Cổng Quản trị Admin</span>
                  </Link>
                )}

                {isAuthenticated && !isAdmin && (
                  <div className="pt-2">
                    {user?.identityVerified ? (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-none text-xs font-medium bg-[#ECF6F2] text-[#0A5440] border border-[#0F6B52]">
                        <CheckCircle2 size={15} className="text-[#0F6B52] shrink-0" />
                        <span>Tài khoản đã xác thực CCCD</span>
                      </div>
                    ) : (
                      <Link
                        to="/verify-identity"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2.5 rounded-none text-xs font-medium bg-warning-50 text-warning-800 border border-warning-100 hover:bg-warning-100 transition min-h-[44px]"
                      >
                        <ShieldAlert size={15} className="text-warning-700 shrink-0" />
                        <span>Xác minh CCCD để mở toàn quyền</span>
                      </Link>
                    )}
                  </div>
                )}
              </nav>
            </div>

            <div className="p-4 border-t border-[#D8D6D0] bg-[#FAFAF8] shrink-0">
              {isAuthenticated ? (
                <div className="space-y-3">
                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 hover:opacity-85 transition min-h-[44px]"
                  >
                    <div className="w-8 h-8 rounded-none bg-[#111111] text-white font-mono font-semibold flex items-center justify-center text-xs shrink-0">
                      {user?.fullName?.charAt(0) || user?.username?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="text-xs min-w-0 flex-1">
                      <strong className="block text-[#111111] truncate">{user?.fullName || user?.username}</strong>
                      <span className="text-[#5C5B57] truncate block text-[11px] font-mono">{user?.email}</span>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full py-2.5 px-3 text-error-600 hover:bg-error-50 border border-error-100 rounded-none text-xs font-semibold flex items-center justify-center gap-2 min-h-[44px] transition"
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
                    className="h-11 text-center text-xs font-semibold text-[#2C241B] border border-[#DFD3BE] rounded-full hover:bg-[#ECE3D0] inline-flex items-center justify-center transition"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="h-11 text-center text-xs font-semibold text-[#FAF5EB] bg-[#2C241B] hover:bg-[#423629] rounded-full inline-flex items-center justify-center transition"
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
