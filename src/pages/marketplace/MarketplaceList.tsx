import { useState, useEffect, lazy, Suspense, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { axiosInstance } from '../../api/axios';
import type { PageResponse, Product, Category } from '../../types/marketplace';
import type { Locker } from '../../types/locker';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  MapPin,
  X,
  ArrowUpDown,
  ShieldCheck,
  Lock,
  Box,
  LayoutGrid,
} from 'lucide-react';
import { ProductCard } from '../../components/ProductCard';
import { ProductCardSkeleton } from '../../components/common/Skeleton';
import { EmptyState } from '../../components/common/EmptyState';
import { SavedSearchPanel } from '../../components/SavedSearchPanel';
import { getCategoryLabel } from '../../utils/categoryLabel';

const CurvedGallery3D = lazy(() =>
  import('../../components/marketplace/CurvedGallery3D').then((m) => ({
    default: m.CurvedGallery3D,
  }))
);

export const MarketplaceList = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const viewMode = searchParams.get('view') === 'gallery' ? 'gallery' : 'list';

  const handleViewChange = useCallback(
    (mode: 'list' | 'gallery') => {
      setSearchParams((prev) => {
        if (mode === 'gallery') prev.set('view', 'gallery');
        else prev.delete('view');
        return prev;
      });
    },
    [setSearchParams]
  );

  const handleCloseGallery = useCallback(() => handleViewChange('list'), [handleViewChange]);
  const handleOpenGalleryProduct = useCallback(
    (product: Product) => navigate(`/marketplace/${product.id}`),
    [navigate]
  );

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

  const { data: categories } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => axiosInstance.get('/api/v1/categories').then((res) => res.data),
  });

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
      {/* Editorial Catalog Masthead */}
      <section className="border-b border-[#DFD3BE] bg-[#FAF5EB]">
        <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-0 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-7 space-y-1.5">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#0F6B52] font-semibold">
                  <ShieldCheck size={13} /> Ký quỹ PayOS 0đ
                </span>
                <span className="text-[#DFD3BE]" aria-hidden="true">·</span>
                <Link
                  to="/smart-locker"
                  className="inline-flex items-center gap-1.5 text-[#5C4F3E] hover:text-[#2C241B] transition-colors"
                >
                  <Lock size={12} /> {lockers.length > 0 ? `${lockers.length} điểm Smart Locker` : 'Smart Locker 24/7'}
                </Link>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#2C241B]">
                Chợ sinh viên CampusHub
              </h1>
              <p className="font-serif-editorial italic text-sm sm:text-[15px] text-[#514537] max-w-2xl">
                Mua bán &amp; cho thuê đồ dùng học tập trong khuôn viên trường — kiểm tra hàng tại tủ trước khi giải ngân.
              </p>
            </div>

            {/* Listing Type Segmented Control */}
            <div className="lg:col-span-5 flex lg:justify-end">
              <div className="inline-flex max-w-full flex-wrap items-center rounded-full border border-[#DFD3BE] bg-[#F5EFE2] p-1">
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
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      listingType === opt.value
                        ? 'bg-[#2C241B] text-[#FAF5EB] font-semibold'
                        : 'text-[#5C4F3E] hover:text-[#2C241B]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mobile Search Bar */}
          <form onSubmit={handleSearchSubmit} className="md:hidden">
            <div className="relative flex items-center overflow-hidden rounded-full border border-[#DFD3BE] bg-[#F5EFE2] focus-within:bg-[#FAF5EB] focus-within:border-[#2C241B]">
              <Search size={15} className="ml-3.5 text-[#7A6A55] shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm giáo trình, máy tính Casio, đồ KTX..."
                aria-label="Tìm kiếm sản phẩm"
                className="w-full min-w-0 bg-transparent px-2.5 py-2 text-sm text-[#2C241B] placeholder:text-[#7A6A55] focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="p-2 text-[#7A6A55] hover:text-[#2C241B]"
                  aria-label="Xóa từ khóa"
                >
                  <X size={15} />
                </button>
              )}
              <button
                type="submit"
                className="min-h-11 shrink-0 bg-[#2C241B] px-4 text-xs font-semibold text-[#FAF5EB] transition-colors hover:bg-[#423629]"
              >
                Tìm
              </button>
            </div>
          </form>

          {/* Horizontal Category Index Tabs */}
          {categories && categories.length > 0 && (
            <div className="h-scroller items-center gap-0 border-t border-[#DFD3BE] no-scrollbar -mb-px">
              <button
                type="button"
                onClick={() => handleCategorySelect('')}
                className={`px-3.5 py-3 text-[13px] border-b-2 shrink-0 transition-colors ${
                  !categoryId
                    ? 'border-[#2C241B] text-[#2C241B] font-semibold bg-[#F5EFE2]'
                    : 'border-transparent text-[#5C4F3E] hover:text-[#2C241B] hover:border-[#D5C7AE] font-medium'
                }`}
              >
                <span className="font-mono text-[10px] text-[#7A6A55] mr-1.5">00</span>
                Tất cả danh mục
              </button>
              {categories.map((cat, idx) => {
                const isSelected = categoryId === cat.id.toString();
                const num = String(idx + 1).padStart(2, '0');
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategorySelect(cat.id.toString())}
                    className={`px-3.5 py-3 text-[13px] border-b-2 shrink-0 transition-colors ${
                      isSelected
                        ? 'border-[#2C241B] text-[#2C241B] font-semibold bg-[#F5EFE2]'
                        : 'border-transparent text-[#5C4F3E] hover:text-[#2C241B] hover:border-[#D5C7AE] font-medium'
                    }`}
                  >
                    <span className="font-mono text-[10px] text-[#8E8C86] mr-1.5">{num}</span>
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Sticky Filter Rail */}
            <aside
              className={`${
                mobileFilterOpen ? 'block' : 'hidden'
              } lg:sticky lg:top-20 lg:col-span-3 lg:block space-y-5 rounded-none border border-[#111111] bg-white p-4`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#D8D6D0]">
                <h2 className="font-mono text-[11px] font-bold text-[#111111] uppercase tracking-[0.08em] flex items-center gap-2">
                  <SlidersHorizontal size={13} className="text-[#0F6B52]" />
                  Bộ lọc tìm kiếm
                </h2>
                <div className="flex items-center gap-2">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#0F6B52] hover:text-[#111111]"
                    >
                      <RotateCcw size={12} /> Đặt lại
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMobileFilterOpen(false)}
                    className="lg:hidden text-[#5C5B57] hover:text-[#111111] p-1 rounded-none hover:bg-[#F2F1EC]"
                    aria-label="Đóng bộ lọc"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Filter 1: Smart Locker Station */}
              <div className="space-y-2.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5C5B57] flex items-center gap-1.5">
                  <MapPin size={12} className="text-[#0F6B52]" />
                  01 / Điểm tủ Smart Locker
                </span>

                {lockers.length > 4 && (
                  <div className="relative">
                    <input
                      type="text"
                      value={lockerSearchTerm}
                      onChange={(e) => setLockerSearchTerm(e.target.value)}
                      placeholder="Tìm trạm tủ..."
                      className="w-full pl-8 pr-7 py-1.5 text-xs border border-[#D8D6D0] rounded-none bg-[#FAFAF8] focus:bg-white focus:outline-none focus:border-[#111111]"
                      aria-label="Tìm kiếm trạm tủ locker"
                    />
                    <Search size={13} className="absolute left-2.5 top-2 text-[#8E8C86]" />
                    {lockerSearchTerm && (
                      <button
                        type="button"
                        onClick={() => setLockerSearchTerm('')}
                        className="absolute right-2 top-2 text-[#8E8C86] hover:text-[#111111]"
                        aria-label="Xóa tìm kiếm trạm tủ"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                )}

                <div className="max-h-52 overflow-y-auto pr-1 space-y-1 text-xs scrollbar-thin scrollable-region">
                  <button
                    type="button"
                    onClick={() => handleLockerSelect('')}
                    className={`w-full text-left px-2.5 py-2 rounded-none flex items-center justify-between transition-colors ${
                      !lockerId
                        ? 'bg-[#111111] text-white font-semibold'
                        : 'text-[#5C5B57] hover:bg-[#F2F1EC] hover:text-[#111111]'
                    }`}
                  >
                    <span>Tất cả trạm tủ</span>
                  </button>

                  {filteredLockers.length === 0 ? (
                    <p className="text-[11px] text-[#8E8C86] py-3 text-center">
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
                          className={`w-full text-left px-2.5 py-2 rounded-none transition-colors ${
                            isSelected
                              ? 'bg-[#111111] text-white font-semibold'
                              : 'text-[#5C5B57] hover:bg-[#F2F1EC] hover:text-[#111111]'
                          }`}
                        >
                          <div className="truncate">{lk.name}</div>
                          {lk.location && (
                            <p
                              className={`text-[11px] truncate mt-0.5 ${
                                isSelected ? 'text-[#D8D6D0]' : 'text-[#8E8C86]'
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
              <div className="pt-4 border-t border-[#D8D6D0] space-y-2.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5C5B57] block">
                  02 / Khoảng giá (VND)
                </span>

                <form onSubmit={handleApplyPriceFilter} className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min="0"
                      step="10000"
                      placeholder="Từ"
                      value={priceMinInput}
                      onChange={(e) => setPriceMinInput(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-[#D8D6D0] rounded-none text-xs font-mono tabular-nums bg-[#FAFAF8] focus:bg-white focus:outline-none focus:border-[#111111]"
                    />
                    <input
                      type="number"
                      min="0"
                      step="10000"
                      placeholder="Đến"
                      value={priceMaxInput}
                      onChange={(e) => setPriceMaxInput(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-[#D8D6D0] rounded-none text-xs font-mono tabular-nums bg-[#FAFAF8] focus:bg-white focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 bg-[#111111] hover:bg-[#2A2A2A] text-white rounded-none font-mono text-[11px] uppercase tracking-wider font-semibold transition"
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
                      className={`w-full text-left px-2.5 py-1.5 rounded-none font-mono text-[11px] transition-colors ${
                        preset.active
                          ? 'bg-[#ECF6F2] text-[#0A5440] font-semibold border border-[#0F6B52]'
                          : 'text-[#5C5B57] hover:bg-[#F2F1EC] hover:text-[#111111]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Popular Keywords */}
              <div className="pt-4 border-t border-[#D8D6D0] space-y-2.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5C5B57] block">
                  03 / Từ khóa phổ biến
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
                      className={`px-2.5 py-1 rounded-none text-[11px] font-medium transition-colors border ${
                        search === kw
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-[#FAFAF8] hover:bg-[#F2F1EC] text-[#111111] border-[#D8D6D0]'
                      }`}
                    >
                      {kw}
                    </button>
                  ))}
                </div>
              </div>
            </aside>

            {/* Right Column: Sort Bar & Product Grid */}
            <div className="lg:col-span-9 space-y-4">
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-none bg-white border border-[#D8D6D0]">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
                    className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] bg-white border border-[#111111] rounded-none text-xs font-semibold text-[#111111] hover:bg-[#F2F1EC]"
                  >
                    <SlidersHorizontal size={13} />
                    <span>Bộ lọc</span>
                    {hasActiveFilters && <span className="w-1.5 h-1.5 rounded-full bg-[#0F6B52]" />}
                  </button>
                  <p className="font-mono text-xs text-[#5C5B57] uppercase tracking-wider">
                    Hiển thị{' '}
                    <strong className="font-bold text-[#111111] tabular-nums">
                      {productsPage?.totalElements || 0}
                    </strong>{' '}
                    sản phẩm
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {/* GALLERY | LIST Toggle */}
                  <div
                    className="inline-flex items-center p-0.5 rounded-full border border-[#D8D6D0] bg-[#FAFAF8]"
                    role="group"
                    aria-label="Chế độ hiển thị"
                  >
                    <button
                      type="button"
                      onClick={() => handleViewChange('list')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono text-[10px] uppercase tracking-wider font-semibold transition cursor-pointer ${
                        viewMode === 'list'
                          ? 'bg-[#111111] text-white'
                          : 'text-[#5C5B57] hover:text-[#111111]'
                      }`}
                    >
                      <LayoutGrid size={11} />
                      <span>List</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleViewChange('gallery')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono text-[10px] uppercase tracking-wider font-semibold transition cursor-pointer ${
                        viewMode === 'gallery'
                          ? 'bg-[#2C2933] text-[#F2ECE2]'
                          : 'text-[#5C5B57] hover:text-[#111111]'
                      }`}
                    >
                      <Box size={11} />
                      <span>Gallery 3D</span>
                    </button>
                  </div>

                  <ArrowUpDown size={13} className="text-[#8E8C86] hidden sm:block" />
                  <select
                    aria-label="Sắp xếp sản phẩm"
                    value={`${sort}-${direction}`}
                    onChange={(e) => {
                      const [s, d] = e.target.value.split('-');
                      handleSortChange(s, d);
                    }}
                    className="px-3 py-1.5 rounded-none border border-[#D8D6D0] bg-white text-xs font-medium text-[#111111] hover:border-[#111111] focus:outline-none focus:border-[#111111] cursor-pointer"
                  >
                    <option value="createdAt-desc">Mới đăng nhất</option>
                    <option value="price-asc">Giá: Thấp đến cao</option>
                    <option value="price-desc">Giá: Cao đến thấp</option>
                  </select>
                </div>
              </div>

              {/* Active Filters Row */}
              {hasActiveFilters && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {search && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none bg-white border border-[#111111] text-[#111111] font-medium">
                      Từ khóa: &ldquo;{search}&rdquo;
                      <button type="button" onClick={handleClearSearch} className="text-[#8E8C86] hover:text-error-600" aria-label="Xóa bộ lọc từ khóa">
                        <X size={12} />
                      </button>
                    </span>
                  )}
                  {activeCategory && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none bg-white border border-[#111111] text-[#111111] font-medium">
                      {getCategoryLabel(activeCategory)}
                      <button type="button" onClick={() => handleCategorySelect('')} className="text-[#8E8C86] hover:text-error-600" aria-label="Xóa bộ lọc danh mục">
                        <X size={12} />
                      </button>
                    </span>
                  )}
                  {activeLocker && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none bg-white border border-[#111111] text-[#111111] font-medium">
                      Tủ: {activeLocker.name}
                      <button type="button" onClick={() => handleLockerSelect('')} className="text-[#8E8C86] hover:text-error-600" aria-label="Xóa bộ lọc trạm tủ">
                        <X size={12} />
                      </button>
                    </span>
                  )}
                  {listingType && (
                    <span className="inline-flex items-center gap-1.5 rounded-none border border-[#111111] bg-white px-2.5 py-1 text-[#111111] font-medium">
                      {listingType === 'SALE' ? 'Mua đứt' : listingType === 'RENT' ? 'Cho thuê' : 'Bán & thuê'}
                      <button type="button" onClick={() => handleListingTypeSelect('')} className="text-[#8E8C86] hover:text-error-600" aria-label="Xóa bộ lọc loại tin">
                        <X size={12} />
                      </button>
                    </span>
                  )}
                  {(minPrice || maxPrice) && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none bg-white border border-[#111111] text-[#111111] font-medium font-mono tabular-nums">
                      {minPrice && maxPrice
                        ? `${Number(minPrice).toLocaleString()}đ – ${Number(maxPrice).toLocaleString()}đ`
                        : minPrice
                          ? `>= ${Number(minPrice).toLocaleString()}đ`
                          : `<= ${Number(maxPrice).toLocaleString()}đ`}
                      <button type="button" onClick={() => handleQuickPrice(undefined, undefined)} className="text-[#8E8C86] hover:text-error-600" aria-label="Xóa bộ lọc khoảng giá">
                        <X size={12} />
                      </button>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="font-mono text-[11px] uppercase tracking-wider text-[#0F6B52] hover:text-[#111111] font-semibold ml-1"
                  >
                    Xóa tất cả
                  </button>
                </div>
              )}

              {/* Product Grid */}
              <div>
                {isLoading ? (
                  <div className="marketplace-grid">
                    {Array.from({ length: 12 }).map((_, idx) => (
                      <ProductCardSkeleton key={idx} />
                    ))}
                  </div>
                ) : isError ? (
                  <div className="bg-[#FAF5EB] border border-error-600 rounded-xl p-10 text-center space-y-3">
                    <p className="text-error-700 font-semibold text-sm">
                      Không thể tải danh sách sản phẩm lúc này.
                    </p>
                    <button
                      type="button"
                      onClick={() => refetch()}
                      className="px-5 h-10 bg-[#2C241B] text-[#FAF5EB] rounded-full text-xs font-semibold hover:bg-[#423629] inline-flex items-center justify-center transition"
                    >
                      Thử lại
                    </button>
                  </div>
                ) : productsPage?.content.length === 0 ? (
                  <EmptyState
                    icon={<Search size={20} className="text-[#5C5B57]" />}
                    title="Không tìm thấy sản phẩm phù hợp"
                    description="Hãy thử nới lỏng khoảng giá, chọn trạm tủ khác hoặc xóa bớt bộ lọc đang áp dụng."
                    action={
                      hasActiveFilters
                        ? { label: 'Xóa toàn bộ bộ lọc', onClick: handleResetFilters }
                        : undefined
                    }
                  />
                ) : (
                  <div className="marketplace-grid">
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
                    className="px-3.5 h-9 border border-[#DFD3BE] rounded-full font-mono text-xs font-medium bg-[#FAF5EB] text-[#2C241B] hover:border-[#2C241B] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center transition"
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
                          className={`min-w-9 h-9 px-2 rounded-full text-xs font-semibold font-mono tabular-nums inline-flex items-center justify-center transition ${
                            page === idx
                              ? 'bg-[#2C241B] text-[#FAF5EB] border border-[#2C241B]'
                              : 'bg-[#FAF5EB] border border-[#DFD3BE] text-[#2C241B] hover:border-[#2C241B]'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    }
                    if (idx === 1 && page > 2) {
                      return <span key={idx} className="text-[#7A6A55] text-xs px-1">...</span>;
                    }
                    if (idx === productsPage.totalPages - 2 && page < productsPage.totalPages - 3) {
                      return <span key={idx} className="text-[#7A6A55] text-xs px-1">...</span>;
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
                    className="px-3.5 h-9 border border-[#DFD3BE] rounded-full font-mono text-xs font-medium bg-[#FAF5EB] text-[#2C241B] hover:border-[#2C241B] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center transition"
                  >
                    Sau
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {viewMode === 'gallery' && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 bg-[#2C2933] text-[#F2ECE2] flex items-center justify-center font-mono text-xs uppercase tracking-widest">
              Đang mở không gian 3D…
            </div>
          }
        >
          <CurvedGallery3D
            products={productsPage?.content || []}
            onClose={handleCloseGallery}
            onOpenProduct={handleOpenGalleryProduct}
          />
        </Suspense>
      )}
    </div>
  );
};
