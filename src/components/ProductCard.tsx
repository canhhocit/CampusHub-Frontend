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
      className="group relative flex h-full flex-col overflow-hidden rounded-surface border border-border bg-surface shadow-[var(--shadow-card)] transition-colors duration-150 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600"
    >
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-background">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
            loading="lazy"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-1.5 p-4 text-center text-slate-500">
            <ImageOff size={22} className="text-slate-400" aria-hidden="true" />
            <span className="text-xs">Chưa có hình ảnh</span>
          </div>
        )}

        {(product.listingType === 'BOTH' || product.listingType === 'RENT') && (
          <div className="absolute top-2.5 left-2.5 pointer-events-none">
            <span className="rounded-control bg-primary/90 px-2 py-1 text-[11px] font-medium text-white">
              {product.listingType === 'RENT' ? 'Cho thuê' : 'Bán & Cho thuê'}
            </span>
          </div>
        )}

        {product.status === 'SOLD' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/55">
            <span className="rounded-control bg-primary px-3 py-1.5 text-xs font-semibold text-white">
              Đã bán
            </span>
          </div>
        )}
        {product.status === 'HIDDEN' && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/45">
            <span className="rounded-control bg-primary px-3 py-1.5 text-xs font-semibold text-white">
              Tạm ẩn
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-[15px] font-semibold tabular-nums tracking-tight text-primary sm:text-base">
              {primaryPrice == null ? 'Chưa cập nhật giá thuê' : formatPrice(primaryPrice)}
            </span>
            {isRentOnly && product.rentPricePerDay != null && (
              <span className="text-xs text-slate-500">/ ngày</span>
            )}
            {product.listingType === 'BOTH' && product.rentPricePerDay != null && (
              <span className="text-xs font-medium tabular-nums text-accent-700">
                Thuê {formatPrice(product.rentPricePerDay)}/ngày
              </span>
            )}
          </div>

          <h3 className="line-clamp-2 text-[13px] font-medium leading-snug text-slate-800 transition-colors group-hover:text-accent-700 sm:text-sm">
            {product.title}
          </h3>

          <div className="flex items-center gap-1.5 truncate pt-0.5 text-xs text-slate-500">
            <MapPin size={12} className="text-slate-400 shrink-0" />
            <span className="truncate">{product.locker?.name || 'Smart Locker KTX'}</span>
            {product.category?.name && (
              <>
                <span className="text-slate-300">·</span>
                <span className="max-w-[120px] truncate text-slate-500">{getCategoryLabel(product.category)}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5 text-xs text-slate-500">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-background text-[10px] font-semibold text-slate-700">
              {product.owner?.fullName?.charAt(0) || product.owner?.username?.charAt(0) || 'U'}
            </div>
            <span className="truncate font-medium text-slate-600">
              {product.owner?.fullName || product.owner?.username || 'Sinh viên'}
            </span>
            {product.owner?.identityVerified && (
              <span title="Đã xác thực CCCD" className="text-emerald-600 shrink-0">
                <ShieldCheck size={13} />
              </span>
            )}
          </div>

          <div className="shrink-0 text-[11px] text-slate-500">
            <span>{formatDate(product.createdAt)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
};
