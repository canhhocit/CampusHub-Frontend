import { Link } from 'react-router-dom';
import type { Product } from '../types/marketplace';
import { ImageOff, ShieldCheck, MapPin, ArrowUpRight } from 'lucide-react';
import { getCategoryLabel } from '../utils/categoryLabel';

interface ProductCardProps {
  product: Product;
}

export const ProductCard = ({ product }: ProductCardProps) => {
  const isRentOnly = product.listingType === 'RENT';
  const primaryPrice = isRentOnly ? product.rentPricePerDay : product.price;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) return 'Vừa xong';
    if (diffInHours < 24) return `${diffInHours} giờ trước`;
    if (diffInHours < 48) return 'Hôm qua';
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  };

  return (
    <Link
      to={`/marketplace/${product.id}`}
      className="vault-card group relative flex h-full flex-col overflow-hidden rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600"
    >
      {/* Editorial Media Frame */}
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-[#EFECE5]">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            loading="lazy"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-1.5 p-4 text-center text-slate-500">
            <ImageOff size={22} className="text-slate-400" aria-hidden="true" />
            <span className="text-xs font-mono">NO MEDIA</span>
          </div>
        )}

        {/* Top-left Listing Type Pill */}
        {(product.listingType === 'BOTH' || product.listingType === 'RENT') && (
          <div className="absolute top-2.5 left-2.5 pointer-events-none">
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#0B0D10]/90 backdrop-blur-md px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#D8FF4E] ring-1 ring-white/10">
              {product.listingType === 'RENT' ? 'Cho thuê' : 'Bán & Cho thuê'}
            </span>
          </div>
        )}

        {/* Top-right Hover Quick Arrow */}
        <div className="absolute top-2.5 right-2.5 opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 pointer-events-none">
          <span className="w-7 h-7 rounded-lg bg-[#0B0D10] text-[#D8FF4E] flex items-center justify-center shadow-md">
            <ArrowUpRight size={14} strokeWidth={2.5} />
          </span>
        </div>

        {/* Bottom-left Smart Locker Station Overlay Tag */}
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1.5 pointer-events-none">
          <span className="inline-flex items-center gap-1 max-w-full rounded-md bg-[#0B0D10]/78 backdrop-blur-md px-2 py-0.5 text-[10px] font-mono text-white/95 truncate">
            <MapPin size={10} className="text-[#D8FF4E] shrink-0" />
            <span className="truncate">{product.locker?.name || 'Smart Locker KTX'}</span>
          </span>
        </div>

        {product.status === 'SOLD' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0B0D10]/65 backdrop-blur-[1px]">
            <span className="rounded-lg bg-[#0B0D10] border border-white/20 px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-widest text-white">
              Đã bán
            </span>
          </div>
        )}
        {product.status === 'HIDDEN' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0B0D10]/55 backdrop-blur-[1px]">
            <span className="rounded-lg bg-[#0B0D10] border border-white/20 px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-widest text-white">
              Tạm ẩn
            </span>
          </div>
        )}
      </div>

      {/* Editorial Commerce Metadata */}
      <div className="flex flex-1 flex-col justify-between gap-3 p-3.5 sm:p-4">
        <div className="space-y-2">
          {/* StockX-grade Price & Lot Row */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <span className="font-mono text-[15px] sm:text-base font-extrabold tabular-nums tracking-tight text-[#0B0D10]">
                  {primaryPrice == null ? 'Chưa cập nhật giá thuê' : formatPrice(primaryPrice)}
                </span>
                {isRentOnly && product.rentPricePerDay != null && (
                  <span className="font-mono text-[11px] text-slate-500">/ngày</span>
                )}
              </div>
              {product.listingType === 'BOTH' && product.rentPricePerDay != null && (
                <span className="inline-block mt-0.5 font-mono text-[11px] font-semibold tabular-nums text-accent-700">
                  Thuê {formatPrice(product.rentPricePerDay)}/ngày
                </span>
              )}
            </div>
            <span className="hidden sm:inline-block shrink-0 font-mono text-[10px] font-medium text-slate-400 pt-0.5">
              #{product.id}
            </span>
          </div>

          <h3 className="line-clamp-2 font-display text-[13px] sm:text-[14px] font-semibold leading-snug text-[#0B0D10] transition-colors group-hover:text-accent-700">
            {product.title}
          </h3>

          {product.category?.name && (
            <div className="flex items-center gap-1.5 pt-0.5">
              <span className="inline-block max-w-[120px] truncate rounded-md bg-[#F5F3EE] border border-[#E5E1D8] px-2 py-0.5 text-[10px] font-medium text-slate-600">
                {getCategoryLabel(product.category)}
              </span>
            </div>
          )}
        </div>

        {/* Seller & Timestamp Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-[#EFECE5] pt-2.5 text-xs text-slate-500">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#0B0D10] font-mono text-[10px] font-bold text-[#D8FF4E]">
              {product.owner?.fullName?.charAt(0) || product.owner?.username?.charAt(0) || 'U'}
            </div>
            <span className="truncate text-[12px] font-medium text-slate-700">
              {product.owner?.fullName || product.owner?.username || 'Sinh viên'}
            </span>
            {product.owner?.identityVerified && (
              <span title="Đã xác thực CCCD" className="text-emerald-600 shrink-0">
                <ShieldCheck size={13} />
              </span>
            )}
          </div>

          <div className="shrink-0 text-[11px] text-slate-500">
            {formatDate(product.createdAt)}
          </div>
        </div>
      </div>
    </Link>
  );
};
