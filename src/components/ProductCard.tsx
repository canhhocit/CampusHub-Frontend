import { Link } from 'react-router-dom';
import type { Product } from '../types/marketplace';
import { ImageOff, ShieldCheck, MapPin } from 'lucide-react';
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
      className="product-card-container group block h-full rounded-md focus-visible:outline-none"
    >
      <article className="market-card flex h-full flex-col overflow-hidden">
        {/* Media Region */}
        <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-slate-100 border-b border-slate-100">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.title}
              className="block h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02]"
              loading="lazy"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-1 p-4 text-center text-slate-400">
              <ImageOff size={20} aria-hidden="true" />
              <span className="text-[11px]">Chưa có ảnh</span>
            </div>
          )}

          {(product.listingType === 'BOTH' || product.listingType === 'RENT') && (
            <div className="absolute top-2 left-2 pointer-events-none">
              <span className="inline-block rounded bg-[#111315]/90 px-2 py-0.5 text-[11px] font-medium text-white">
                {product.listingType === 'RENT' ? 'Cho thuê' : 'Bán & Cho thuê'}
              </span>
            </div>
          )}

          {product.status === 'SOLD' && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60">
              <span className="rounded bg-[#111315] px-2.5 py-1 text-xs font-semibold text-white">
                Đã bán
              </span>
            </div>
          )}
          {product.status === 'HIDDEN' && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50">
              <span className="rounded bg-[#111315] px-2.5 py-1 text-xs font-semibold text-white">
                Tạm ẩn
              </span>
            </div>
          )}
        </div>

        {/* Content Region */}
        <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <span className="text-[15px] font-bold tabular-nums tracking-tight text-[#111315]">
                {primaryPrice == null ? 'Chưa cập nhật giá thuê' : formatPrice(primaryPrice)}
              </span>
              {isRentOnly && product.rentPricePerDay != null && (
                <span className="text-xs text-slate-500">/ ngày</span>
              )}
              {product.listingType === 'BOTH' && product.rentPricePerDay != null && (
                <span className="text-[11px] font-medium tabular-nums text-[#0f7a59]">
                  Thuê {formatPrice(product.rentPricePerDay)}/ngày
                </span>
              )}
            </div>

            <h3 className="line-clamp-2 text-[13px] font-medium leading-snug text-slate-800 transition-colors group-hover:text-[#0f7a59] sm:text-sm">
              {product.title}
            </h3>

            <div className="flex items-center gap-1.5 truncate pt-0.5 text-xs text-slate-500">
              <MapPin size={12} className="text-slate-400 shrink-0" aria-hidden="true" />
              <span className="truncate">{product.locker?.name || 'Smart Locker KTX'}</span>
              {product.category?.name && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="max-w-[120px] truncate text-slate-500">
                    {getCategoryLabel(product.category)}
                  </span>
                </>
              )}
            </div>
          </div>

          <footer className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs text-slate-500">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-700">
                {product.owner?.fullName?.charAt(0) || product.owner?.username?.charAt(0) || 'U'}
              </div>
              <span className="truncate text-[12px] font-medium text-slate-600">
                {product.owner?.fullName || product.owner?.username || 'Sinh viên'}
              </span>
              {product.owner?.identityVerified && (
                <span title="Đã xác thực CCCD" className="text-[#0f7a59] shrink-0">
                  <ShieldCheck size={13} />
                </span>
              )}
            </div>

            <div className="shrink-0 text-[11px] text-slate-500">
              {formatDate(product.createdAt)}
            </div>
          </footer>
        </div>
      </article>
    </Link>
  );
};
