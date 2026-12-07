import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { axiosInstance } from '../../api/axios';
import type { PageResponse, Product, Category } from '../../types/marketplace';
import type { Locker } from '../../types/locker';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  MapPin,
  X,
  ArrowUpDown,
  ArrowUpRight,
  ShieldCheck,
  Lock,
  Box,
  Plus,
} from 'lucide-react';
import { ProductCard } from '../../components/ProductCard';
import { ProductCardSkeleton } from '../../components/common/Skeleton';
import { EmptyState } from '../../components/common/EmptyState';
import { SavedSearchPanel } from '../../components/SavedSearchPanel';
import { getCategoryLabel } from '../../utils/categoryLabel';
import { useAuth } from '../../contexts/AuthContext';

export const MarketplaceList = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();

  // Query Params
  const rawPage = Number(searchParams.get('page') || 0);
  const page = Number.isSafeInteger(rawPage) && rawPage >= 0 ? rawPage : 0;
  const categoryId = searchParams.get('categoryId') || '';
  const search = searchParams.get('search') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const listingType = searchParams.get('listingType') || '';
  const lockerId = searchParams.get('lockerId') || '';
  const sort = searchParams.get('sort') || 'createdAt';
  const direction = searchParams.get('direction') || 'desc';

  // Local input states
  const [searchInput, setSearchInput] = useState(search);
  const [priceMinInput, setPriceMinInput] = useState(minPrice);
  const [priceMaxInput, setPriceMaxInput] = useState(maxPrice);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [lockerSearchTerm, setLockerSearchTerm] = useState('');

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    setPriceMinInput(minPrice);
    setPriceMaxInput(maxPrice);
  }, [minPrice, maxPrice]);

  // Fetch Categories
  const { data: categories } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => axiosInstance.get('/api/v1/categories').then((res) => res.data),
  });

  // Fetch Lockers
  const { data: lockersPage } = useQuery<PageResponse<Locker>>({
    queryKey: ['lockers-filter'],
    queryFn: () => axiosInstance.get('/api/v1/lockers?size=50').then((res) => res.data),
  });

  const lockers = lockersPage?.content || [];

  const filteredLockers = lockers.filter((lk) => {
    if (!lockerSearchTerm.trim()) return true;
    const term = lockerSearchTerm.toLowerCase();
    return (
      lk.name?.toLowerCase().includes(term) ||
      lk.location?.toLowerCase().includes(term)
    );
  });

  // Fetch public active products
  const { data: productsPage, isLoading, isError, refetch } = useQuery<PageResponse<Product>>({
    queryKey: ['products', page, categoryId, search, minPrice, maxPrice, listingType, lockerId, sort, direction],
    queryFn: () =>
      axiosInstance
        .get('/api/v1/products', {
          params: {
            page,
            size: 16,
            categoryId: categoryId || undefined,
            search: search || undefined,
            minPrice: minPrice || undefined,
            maxPrice: maxPrice || undefined,
            listingType: listingType || undefined,
            lockerId: lockerId || undefined,
            sort,
            direction,
          },
        })
        .then((res) => res.data),
  });

  // Handlers
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams((prev) => {
      if (searchInput.trim()) {
        prev.set('search', searchInput.trim());
      } else {
        prev.delete('search');
      }
      prev.set('page', '0');
      return prev;
    });
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setSearchParams((prev) => {
      prev.delete('search');
      prev.set('page', '0');
      return prev;
    });
  };

  const handleCategorySelect = (selectedId: string) => {
    setSearchParams((prev) => {
      if (selectedId) {
        prev.set('categoryId', selectedId);
      } else {
        prev.delete('categoryId');
      }
      prev.set('page', '0');
      return prev;
    });
  };

  const handleLockerSelect = (selectedLockerId: string) => {
    setSearchParams((prev) => {
      if (selectedLockerId) {
        prev.set('lockerId', selectedLockerId);
      } else {
        prev.delete('lockerId');
      }
      prev.set('page', '0');
      return prev;
    });
  };

  const handleListingTypeSelect = (type: string) => {
    setSearchParams((prev) => {
      if (type) {
        prev.set('listingType', type);
      } else {
        prev.delete('listingType');
      }
      prev.set('page', '0');
      return prev;
    });
  };

  const handleApplyPriceFilter = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSearchParams((prev) => {
      if (priceMinInput.trim()) {
        prev.set('minPrice', priceMinInput.trim());
      } else {
        prev.delete('minPrice');
      }
      if (priceMaxInput.trim()) {
        prev.set('maxPrice', priceMaxInput.trim());
      } else {
        prev.delete('maxPrice');
      }
      prev.set('page', '0');
      return prev;
    });
  };

  const handleQuickPrice = (min?: number, max?: number) => {
    setSearchParams((prev) => {
      if (min !== undefined) {
        prev.set('minPrice', min.toString());
        setPriceMinInput(min.toString());
      } else {
        prev.delete('minPrice');
        setPriceMinInput('');
      }

      if (max !== undefined) {
        prev.set('maxPrice', max.toString());
        setPriceMaxInput(max.toString());
      } else {
        prev.delete('maxPrice');
        setPriceMaxInput('');
      }

      prev.set('page', '0');
      return prev;
    });
  };

  const handleSortChange = (newSort: string, newDirection: string) => {
    setSearchParams((prev) => {
      prev.set('sort', newSort);
      prev.set('direction', newDirection);
      prev.set('page', '0');
      return prev;
    });
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setPriceMinInput('');
    setPriceMaxInput('');
    setSearchParams({});
  };

  const hasActiveFilters = Boolean(
    categoryId || search || minPrice || maxPrice || listingType || lockerId
  );

  const activeCategory = categories?.find((c) => c.id.toString() === categoryId);
  const activeLocker = lockers.find((l) => l.id.toString() === lockerId);
  const quickKeywords = ['Giáo trình', 'Casio', 'IELTS', 'Bàn phím', 'Tai nghe', 'Đèn bàn'];

  return (
    <div className="min-h-screen bg-background font-sans text-primary">
      {/* Obsidian Vault Bento Commerce Masthead */}
      <section className="border-b border-[#E5E1D8] bg-[#FAF8F4] vault-paper-grid">
        <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-4 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
            {/* Primary Obsidian Editorial Hero Card */}
            <div className="lg:col-span-8 vault-obsidian vault-grid-pattern rounded-2xl p-5 sm:p-6 lg:p-7 text-white flex flex-col justify-between gap-5 relative overflow-hidden">
              <div className="space-y-2.5 relative z-10">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-[#D8FF4E] font-semibold tracking-wider uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D8FF4E]" />
                    CAMPUSHUB VAULT
                  </span>
                  <span className="text-slate-400">
                    {lockers.length > 0 ? `${lockers.length} TRẠM LOCKER ĐANG HOẠT ĐỘNG` : 'HỆ THỐNG SMART LOCKER 24/7'}
                  </span>
                </div>

                <h1 className="font-display text-2xl sm:text-[28px] lg:text-[32px] font-extrabold tracking-tight leading-[1.15] text-white max-w-2xl">
                  Thương mại số sinh viên.{' '}
                  <span className="text-[#D8FF4E]">Ký quỹ an toàn, nhận tủ 24/7.</span>
                </h1>

                <p className="text-xs sm:text-[13px] text-slate-300/90 max-w-xl leading-relaxed">
                  Mua đứt hoặc thuê thiết bị học tập từ cộng đồng đã xác thực CCCD. Tiền chỉ giải ngân khi bạn mở ngăn tủ kiểm tra đúng hàng.
                </p>
              </div>

              {/* Listing Type Segmented Filter inside Hero */}
              <div className="flex flex-wrap items-center justify-between gap-3 relative z-10">
                <div className="inline-flex max-w-full flex-wrap items-center rounded-xl bg-white/[0.07] border border-white/10 p-1">
                  {[
                    { value: '', label: 'Tất cả' },
                    { value: 'SALE', label: 'Mua đứt' },
                    { value: 'RENT', label: 'Cho thuê' },
                    { value: 'BOTH', label: 'Bán & thuê' },
                  ].map((opt) => (
                    <button
                      key={opt.value || 'all'}
                      type="button"
                      onClick={() => handleListingTypeSelect(opt.value)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                        listingType === opt.value
                          ? 'bg-[#D8FF4E] text-[#0B0D10] shadow-xs'
                          : 'text-slate-300 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="hidden sm:flex items-center gap-3 font-mono text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <ShieldCheck size={13} />
                    Escrow 0₫
                  </span>
                  <span className="text-white/20">·</span>
                  <span>
                    <strong className="text-white tabular-nums">{productsPage?.totalElements ?? 0}</strong> tin niêm yết
                  </span>
                </div>
              </div>
            </div>

            {/* Right Dual Bento Cards */}
            <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
              {/* Interactive 3D Smart Locker Showcase Card */}
              <Link
                to="/smart-locker"
                className="group relative rounded-2xl bg-[#11151B] border border-[#0B0D10] p-4 sm:p-5 text-white overflow-hidden flex flex-col justify-between gap-3 hover:border-emerald-500/60 transition-all shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                    <Box size={13} />
                    DIGITAL TWIN 3D
                  </span>
                  <span className="w-7 h-7 rounded-lg bg-white/10 group-hover:bg-[#D8FF4E] group-hover:text-[#0B0D10] text-white flex items-center justify-center transition-colors">
                    <ArrowUpRight size={15} />
                  </span>
                </div>
                <div>
                  <h2 className="font-display text-sm sm:text-[15px] font-bold text-white leading-snug">
                    Trải nghiệm tủ Smart Locker 3D
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    Thử nhập mã PIN 6 số, mở khóa điện từ và nhận hàng mô phỏng trực quan ngay trên trình duyệt.
                  </p>
                </div>
              </Link>

              {/* Editorial Trust Metrics & Quick List Card */}
              <div className="rounded-2xl bg-white border border-[#E5E1D8] p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-[var(--shadow-card)]">
                <div className="grid grid-cols-3 gap-2 divide-x divide-[#EFECE5]">
                  <div>
                    <p className="font-mono text-base font-extrabold text-[#0B0D10] tabular-nums">0₫</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Phí ký quỹ</p>
                  </div>
                  <div className="pl-2.5">
                    <p className="font-mono text-base font-extrabold text-accent-700 tabular-nums">24/7</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Nhận mã PIN</p>
                  </div>
                  <div className="pl-2.5">
                    <p className="font-mono text-base font-extrabold text-[#0B0D10] tabular-nums">100%</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">Hoàn tiền lỗi</p>
                  </div>
                </div>
                <Link
                  to={isAuthenticated ? '/marketplace/new' : '/login'}
                  className="inline-flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#F5F3EE] hover:bg-[#0B0D10] hover:text-white text-[#0B0D10] text-xs font-semibold transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Plus size={14} />
                    Đăng tin bán hoặc cho thuê ngay
                  </span>
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>
          </div>

          {/* Mobile Search Bar (Navbar hides search on < md) */}
          <form onSubmit={handleSearchSubmit} className="md:hidden">
            <div className="relative flex items-center overflow-hidden rounded-xl border border-[#DDD7CC] bg-white transition-colors focus-within:border-[#0B0D10]">
              <Search size={15} className="ml-3 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm giáo trình, máy tính Casio, đồ KTX..."
                className="w-full min-w-0 bg-transparent px-2.5 py-2.5 text-sm text-primary placeholder:text-slate-500 focus:outline-hidden"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="p-2 text-slate-400 hover:text-slate-700"
                  aria-label="Xóa từ khóa"
                >
                  <X size={15} />
                </button>
              )}
              <button
                type="submit"
                className="min-h-11 shrink-0 bg-[#0B0D10] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1E232B]"
              >
                Tìm
              </button>
            </div>
          </form>

          {/* Horizontal Category Pill Rail */}
          {categories && categories.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
              <button
                type="button"
                onClick={() => handleCategorySelect('')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 transition-all border ${
                  !categoryId
                    ? 'bg-[#0B0D10] text-white border-[#0B0D10] shadow-xs'
                    : 'bg-white text-slate-700 border-[#E5E1D8] hover:border-[#0B0D10] hover:text-[#0B0D10]'
                }`}
              >
                {!categoryId && <span className="w-1.5 h-1.5 rounded-full bg-[#D8FF4E]" />}
                Tất cả danh mục
              </button>
              {categories.map((cat) => {
                const isSelected = categoryId === cat.id.toString();
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategorySelect(cat.id.toString())}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 transition-all border ${
                      isSelected
                        ? 'bg-[#0B0D10] text-white border-[#0B0D10] shadow-xs'
                        : 'bg-white text-slate-700 border-[#E5E1D8] hover:border-[#0B0D10] hover:text-[#0B0D10]'
                    }`}
                  >
                    {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#D8FF4E]" />}
                    {getCategoryLabel(cat)}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Main Storefront Content */}
      <div className="bg-background py-4 font-sans sm:py-6">
        <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <SavedSearchPanel categories={categories ?? []} lockers={lockers} />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sticky Editorial Filter Rail */}
            <aside
              className={`${
                mobileFilterOpen ? 'block' : 'hidden'
              } lg:sticky lg:top-28 lg:col-span-3 lg:block space-y-5 rounded-2xl border border-[#E5E1D8] bg-white p-5 shadow-[var(--shadow-card)]`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#EFECE5]">
                <h2 className="font-mono text-[11px] font-bold text-[#0B0D10] uppercase tracking-widest flex items-center gap-2">
                  <SlidersHorizontal size={13} className="text-accent-700" />
                  Bộ lọc sàn
                </h2>
                <div className="flex items-center gap-2">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent-700 hover:text-accent-900"
                    >
                      <RotateCcw size={12} /> Đặt lại
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMobileFilterOpen(false)}
                    className="lg:hidden text-slate-400 hover:text-[#0B0D10] p-1 rounded-md hover:bg-[#F5F3EE]"
                    aria-label="Đóng bộ lọc"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Filter 1: Smart Locker Station */}
              <div className="space-y-3">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                  <MapPin size={12} className="text-accent-700" />
                  01 / Điểm tủ Smart Locker
                </span>

                {lockers.length > 4 && (
                  <div className="relative">
                    <input
                      type="text"
                      value={lockerSearchTerm}
                      onChange={(e) => setLockerSearchTerm(e.target.value)}
                      placeholder="Tìm trạm tủ..."
                      className="w-full pl-8 pr-7 py-2 text-xs border border-[#E5E1D8] rounded-xl bg-[#FAF8F4] focus:bg-white focus:outline-hidden focus:border-[#0B0D10]"
                      aria-label="Tìm kiếm trạm tủ locker"
                    />
                    <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
                    {lockerSearchTerm && (
                      <button
                        type="button"
                        onClick={() => setLockerSearchTerm('')}
                        className="absolute right-2 top-2.5 text-slate-400 hover:text-[#0B0D10]"
                        aria-label="Xóa tìm kiếm trạm tủ"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                )}

                <div className="max-h-52 overflow-y-auto pr-1 space-y-1.5 text-xs scrollbar-thin">
                  <button
                    type="button"
                    onClick={() => handleLockerSelect('')}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between transition-colors ${
                      !lockerId
                        ? 'bg-[#0B0D10] text-white font-semibold'
                        : 'text-slate-600 hover:bg-[#F5F3EE] hover:text-[#0B0D10]'
                    }`}
                  >
                    <span>Tất cả trạm tủ</span>
                    {!lockerId && <span className="w-1.5 h-1.5 rounded-full bg-[#D8FF4E]" />}
                  </button>

                  {filteredLockers.length === 0 ? (
                    <p className="text-[11px] text-slate-400 py-3 text-center">
                      Không có trạm tủ phù hợp
                    </p>
                  ) : (
                    filteredLockers.map((lk) => {
                      const isSelected = lockerId === lk.id.toString();
                      return (
                        <button
                          type="button"
                          key={lk.id}
                          onClick={() => handleLockerSelect(lk.id.toString())}
                          className={`w-full text-left px-3 py-2 rounded-xl transition-colors ${
                            isSelected
                              ? 'bg-[#0B0D10] text-white font-semibold'
                              : 'text-slate-600 hover:bg-[#F5F3EE] hover:text-[#0B0D10]'
                          }`}
                        >
                          <div className="truncate flex items-center justify-between gap-2">
                            <span className="truncate">{lk.name}</span>
                            {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#D8FF4E] shrink-0" />}
                          </div>
                          {lk.location && (
                            <p
                              className={`text-[11px] truncate mt-0.5 ${
                                isSelected ? 'text-slate-300' : 'text-slate-400'
                              }`}
                            >
                              {lk.location}
                            </p>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Filter 2: Price Range */}
              <div className="pt-4 border-t border-[#EFECE5] space-y-3">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 block">
                  02 / Khoảng giá (VND)
                </span>

                <form onSubmit={handleApplyPriceFilter} className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min="0"
                      step="10000"
                      placeholder="Từ"
                      value={priceMinInput}
                      onChange={(e) => setPriceMinInput(e.target.value)}
                      className="w-full px-2.5 py-2 border border-[#E5E1D8] rounded-xl text-xs font-mono tabular-nums bg-[#FAF8F4] focus:bg-white focus:outline-hidden focus:border-[#0B0D10]"
                    />
                    <input
                      type="number"
                      min="0"
                      step="10000"
                      placeholder="Đến"
                      value={priceMaxInput}
                      onChange={(e) => setPriceMaxInput(e.target.value)}
                      className="w-full px-2.5 py-2 border border-[#E5E1D8] rounded-xl text-xs font-mono tabular-nums bg-[#FAF8F4] focus:bg-white focus:outline-hidden focus:border-[#0B0D10]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#0B0D10] hover:bg-[#1E232B] text-white rounded-xl text-xs font-semibold transition"
                  >
                    Áp dụng khoảng giá
                  </button>
                </form>

                <div className="space-y-1 pt-1 text-xs">
                  {[
                    { label: 'Dưới 100.000đ', min: undefined, max: 100000, active: minPrice === '' && maxPrice === '100000' },
                    { label: '100.000đ – 300.000đ', min: 100000, max: 300000, active: minPrice === '100000' && maxPrice === '300000' },
                    { label: '300.000đ – 500.000đ', min: 300000, max: 500000, active: minPrice === '300000' && maxPrice === '500000' },
                    { label: 'Trên 500.000đ', min: 500000, max: undefined, active: minPrice === '500000' && maxPrice === '' },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleQuickPrice(preset.min, preset.max)}
                      className={`w-full text-left px-3 py-1.5 rounded-xl font-mono text-[11px] transition-colors ${
                        preset.active
                          ? 'bg-accent-50 text-accent-700 font-bold border border-accent-100'
                          : 'text-slate-600 hover:bg-[#F5F3EE] hover:text-[#0B0D10]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Popular Keywords */}
              <div className="pt-4 border-t border-[#EFECE5] space-y-2.5">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 block">
                  03 / Từ khóa nổi bật
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {quickKeywords.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => {
                        setSearchInput(kw);
                        setSearchParams((prev) => {
                          prev.set('search', kw);
                          prev.set('page', '0');
                          return prev;
                        });
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors border ${
                        search === kw
                          ? 'bg-[#0B0D10] text-[#D8FF4E] border-[#0B0D10]'
                          : 'bg-[#FAF8F4] hover:bg-[#EFECE5] text-slate-700 border-[#E5E1D8]'
                      }`}
                    >
                      {kw}
                    </button>
                  ))}
                </div>
              </div>

              {/* Escrow Notice Footer inside Rail */}
              <div className="pt-4 border-t border-[#EFECE5]">
                <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#E5E1D8] flex items-start gap-2.5">
                  <Lock size={14} className="text-accent-700 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Mọi sản phẩm trên sàn đều giao nhận qua tủ khóa điện tử và bảo vệ thanh toán 100%.
                  </p>
                </div>
              </div>
            </aside>

            {/* Right Column: Sort Bar & Product Grid */}
            <div className="lg:col-span-9 space-y-4">
              {/* Editorial Catalog Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white border border-[#E5E1D8] shadow-[var(--shadow-card)]">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
                    className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] bg-[#0B0D10] text-white rounded-xl text-xs font-semibold"
                  >
                    <SlidersHorizontal size={13} />
                    <span>Bộ lọc</span>
                    {hasActiveFilters && <span className="w-1.5 h-1.5 rounded-full bg-[#D8FF4E]" />}
                  </button>
                  <p className="text-xs sm:text-[13px] text-slate-500">
                    Đang hiển thị{' '}
                    <strong className="font-bold text-[#0B0D10] font-mono tabular-nums">
                      {productsPage?.totalElements || 0}
                    </strong>{' '}
                    sản phẩm trên sàn
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <ArrowUpDown size={13} className="text-slate-400 hidden sm:block" />
                  <select
                    aria-label="Sắp xếp sản phẩm"
                    value={`${sort}-${direction}`}
                    onChange={(e) => {
                      const [s, d] = e.target.value.split('-');
                      handleSortChange(s, d);
                    }}
                    className="px-3 py-2 min-h-[44px] rounded-xl border border-[#E5E1D8] bg-[#FAF8F4] text-xs font-semibold text-[#0B0D10] hover:border-[#0B0D10] focus:outline-hidden focus:border-[#0B0D10] cursor-pointer"
                  >
                    <option value="createdAt-desc">Mới niêm yết nhất</option>
                    <option value="price-asc">Giá: Thấp đến cao</option>
                    <option value="price-desc">Giá: Cao đến thấp</option>
                  </select>
                </div>
              </div>

              {/* Quick Keyword Suggestions */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <span className="text-[11px] font-mono text-slate-400 shrink-0 mr-1">Gợi ý:</span>
                {quickKeywords.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => {
                      setSearchInput(kw);
                      setSearchParams((prev) => {
                        prev.set('search', kw);
                        prev.set('page', '0');
                        return prev;
                      });
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border shrink-0 transition-colors ${
                      search === kw
                        ? 'bg-[#0B0D10] text-[#D8FF4E] border-[#0B0D10]'
                        : 'bg-white text-slate-600 border-[#E5E1D8] hover:border-[#0B0D10] hover:text-[#0B0D10]'
                    }`}
                  >
                    {kw}
                  </button>
                ))}
              </div>

              {/* Active Filters Row */}
              {hasActiveFilters && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {search && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-[#E5E1D8] text-[#0B0D10] font-semibold">
                      Từ khóa: &ldquo;{search}&rdquo;
                      <button type="button" onClick={handleClearSearch} className="text-slate-400 hover:text-rose-600">
                        <X size={12} />
                      </button>
                    </span>
                  )}
                  {activeCategory && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-[#E5E1D8] text-[#0B0D10] font-semibold">
                      {getCategoryLabel(activeCategory)}
                      <button type="button" onClick={() => handleCategorySelect('')} className="text-slate-400 hover:text-rose-600">
                        <X size={12} />
                      </button>
                    </span>
                  )}
                  {activeLocker && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-[#E5E1D8] text-[#0B0D10] font-semibold">
                      Tủ: {activeLocker.name}
                      <button type="button" onClick={() => handleLockerSelect('')} className="text-slate-400 hover:text-rose-600">
                        <X size={12} />
                      </button>
                    </span>
                  )}
                  {listingType && (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E1D8] bg-white px-3 py-1 text-[#0B0D10] font-semibold">
                      {listingType === 'SALE' ? 'Mua đứt' : listingType === 'RENT' ? 'Cho thuê' : 'Bán & thuê'}
                      <button type="button" onClick={() => handleListingTypeSelect('')} className="text-slate-400 hover:text-rose-600">
                        <X size={12} />
                      </button>
                    </span>
                  )}
                  {(minPrice || maxPrice) && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-[#E5E1D8] text-[#0B0D10] font-semibold font-mono tabular-nums">
                      {minPrice && maxPrice
                        ? `${Number(minPrice).toLocaleString()}đ – ${Number(maxPrice).toLocaleString()}đ`
                        : minPrice
                          ? `>= ${Number(minPrice).toLocaleString()}đ`
                          : `<= ${Number(maxPrice).toLocaleString()}đ`}
                      <button type="button" onClick={() => handleQuickPrice(undefined, undefined)} className="text-slate-400 hover:text-rose-600">
                        <X size={12} />
                      </button>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="text-xs text-accent-700 hover:text-accent-900 font-bold ml-1"
                  >
                    Xóa tất cả
                  </button>
                </div>
              )}

              {/* Product Grid */}
              <div>
                {isLoading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
                    {Array.from({ length: 12 }).map((_, idx) => (
                      <ProductCardSkeleton key={idx} />
                    ))}
                  </div>
                ) : isError ? (
                  <div className="bg-white border border-rose-200 rounded-2xl p-10 text-center space-y-3">
                    <p className="text-rose-700 font-semibold text-sm">
                      Không thể tải danh sách sản phẩm lúc này.
                    </p>
                    <button
                      type="button"
                      onClick={() => refetch()}
                      className="px-4 py-2 bg-[#0B0D10] text-white rounded-xl text-xs font-semibold hover:bg-[#1E232B] transition"
                    >
                      Thử lại
                    </button>
                  </div>
                ) : productsPage?.content.length === 0 ? (
                  <EmptyState
                    icon={<Search size={20} className="text-slate-500" />}
                    title="Không tìm thấy sản phẩm phù hợp"
                    description="Hãy thử nới lỏng khoảng giá, chọn trạm tủ khác hoặc xóa bớt bộ lọc đang áp dụng."
                    action={
                      hasActiveFilters
                        ? { label: 'Xóa toàn bộ bộ lọc', onClick: handleResetFilters }
                        : undefined
                    }
                  />
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
                    {productsPage?.content.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                )}
              </div>

              {/* Pagination */}
              {productsPage && productsPage.totalPages > 1 && (
                <div className="flex items-center justify-center gap-1.5 pt-6">
                  <button
                    type="button"
                    disabled={page <= 0}
                    onClick={() =>
                      setSearchParams((prev) => {
                        prev.set('page', (page - 1).toString());
                        return prev;
                      })
                    }
                    className="px-3.5 py-2 min-h-[44px] border border-[#E5E1D8] rounded-xl text-xs font-semibold bg-white text-slate-700 hover:border-[#0B0D10] hover:text-[#0B0D10] disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    Trước
                  </button>

                  {Array.from({ length: productsPage.totalPages }).map((_, idx) => {
                    if (
                      idx === 0 ||
                      idx === productsPage.totalPages - 1 ||
                      Math.abs(idx - page) <= 1
                    ) {
                      return (
                        <button
                          type="button"
                          key={idx}
                          onClick={() =>
                            setSearchParams((prev) => {
                              prev.set('page', idx.toString());
                              return prev;
                            })
                          }
                          className={`min-w-[44px] min-h-[44px] rounded-xl text-xs font-bold font-mono tabular-nums transition ${
                            page === idx
                              ? 'bg-[#0B0D10] text-[#D8FF4E]'
                              : 'bg-white border border-[#E5E1D8] text-slate-700 hover:border-[#0B0D10]'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    }
                    if (idx === 1 && page > 2) {
                      return <span key={idx} className="text-slate-400 text-xs px-1">...</span>;
                    }
                    if (idx === productsPage.totalPages - 2 && page < productsPage.totalPages - 3) {
                      return <span key={idx} className="text-slate-400 text-xs px-1">...</span>;
                    }
                    return null;
                  })}

                  <button
                    type="button"
                    disabled={page >= productsPage.totalPages - 1}
                    onClick={() =>
                      setSearchParams((prev) => {
                        prev.set('page', (page + 1).toString());
                        return prev;
                      })
                    }
                    className="px-3.5 py-2 min-h-[44px] border border-[#E5E1D8] rounded-xl text-xs font-semibold bg-white text-slate-700 hover:border-[#0B0D10] hover:text-[#0B0D10] disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    Sau
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
