import { useCurrentMinute } from '../hooks/useCurrentMinute';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../types/marketplace';
import { ImageOff, ShieldCheck, MapPin } from 'lucide-react';
import { getCategoryLabel } from '../utils/categoryLabel';

const formatPrice = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format;

interface ProductCardProps {
  product: Product;
}

export const ProductCard = ({ product }: ProductCardProps) => {
  const [failedImage, setFailedImage] = useState<string>();
  const isRentOnly = product.listingType === 'RENT';
  const primaryPrice = isRentOnly ? product.rentPricePerDay : product.price;

  const now = useCurrentMinute();
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const diffInHours = Math.floor((now - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) return 'Vừa xong';
    if (diffInHours < 24) return `${diffInHours} giờ trước`;
    if (diffInHours < 48) return 'Hôm qua';
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  };

  return (
    <Link
      to={`/marketplace/${product.id}`}
      className="product-card-container group block h-full rounded-[14px] focus-visible:outline-none"
    >
      <article className="market-card flex h-full flex-col overflow-hidden">
        {/* Media Region — edge-to-edge photo plate (Odyssey style) */}
        <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-[#F7F7F7]">
          {product.imageUrl && product.imageUrl !== failedImage ? (
            <img
              src={product.imageUrl}
              onError={() => setFailedImage(product.imageUrl || undefined)}
              alt={product.title}
              className="block h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-1 p-4 text-center text-[#929292]">
              <ImageOff size={20} aria-hidden="true" />
              <span className="text-[11px] font-medium">{product.imageUrl ? 'Ảnh không khả dụng' : 'Chưa có ảnh'}</span>
            </div>
          )}

          {(product.listingType === 'BOTH' || product.listingType === 'RENT') && (
            <div className="absolute top-2.5 left-2.5 pointer-events-none">
              <span className="inline-block rounded-full bg-white/95 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-[#222222] shadow-[0_1px_4px_rgba(0,0,0,0.12)]">
                {product.listingType === 'RENT' ? 'Cho thuê' : 'Bán & Thuê'}
              </span>
            </div>
          )}

          {product.status === 'SOLD' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/55">
              <span className="rounded-full bg-white px-3.5 py-1 text-xs font-semibold text-[#222222]">
                Đã bán
              </span>
            </div>
          )}
          {product.status === 'HIDDEN' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/45">
              <span className="rounded-full bg-white px-3.5 py-1 text-xs font-semibold text-[#222222]">
                Tạm ẩn
              </span>
            </div>
          )}
        </div>

        {/* Content Region */}
        <div className="flex flex-1 flex-col justify-between gap-2.5 p-4">
          <div className="space-y-1.5">
            <h3 className="line-clamp-2 text-[14px] font-semibold leading-snug text-[#222222] transition-colors group-hover:text-[#0F6B52]">
              {product.title}
            </h3>

            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <span className="text-[15px] font-bold tabular-nums tracking-tight text-[#222222]">
                {primaryPrice == null ? 'Chưa cập nhật giá thuê' : formatPrice(primaryPrice)}
              </span>
              {isRentOnly && product.rentPricePerDay != null && (
                <span className="text-[12px] text-[#6A6A6A]">/ ngày</span>
              )}
              {product.listingType === 'BOTH' && product.rentPricePerDay != null && (
                <span className="text-[12px] font-medium tabular-nums text-[#6A6A6A]">
                  · Thuê {formatPrice(product.rentPricePerDay)}/ngày
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 truncate pt-0.5 text-[13px] text-[#6A6A6A]">
              <MapPin size={13} className="text-[#929292] shrink-0" aria-hidden="true" />
              <span className="truncate">{product.locker?.name || 'Smart Locker KTX'}</span>
              {product.category?.name && (
                <>
                  <span className="text-[#DDDDDD]" aria-hidden="true">·</span>
                  <span className="max-w-[120px] truncate text-[#6A6A6A]">
                    {getCategoryLabel(product.category)}
                  </span>
                </>
              )}
            </div>
          </div>

          <footer className="flex items-center justify-between gap-2 border-t border-[#DDDDDD] pt-2.5 text-xs text-[#6A6A6A]">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F7F7F7] border border-[#DDDDDD] text-[10px] font-semibold text-[#222222]">
                {product.owner?.fullName?.charAt(0) || product.owner?.username?.charAt(0) || 'U'}
              </div>
              <span className="truncate text-[12px] font-medium text-[#3F3F3F]">
                {product.owner?.fullName || product.owner?.username || 'Sinh viên'}
              </span>
              {product.owner?.identityVerified && (
                <span title="Đã xác thực CCCD" className="text-[#0F6B52] shrink-0">
                  <ShieldCheck size={13} />
                </span>
              )}
            </div>

            <div className="shrink-0 text-[11px] text-[#929292]">
              {formatDate(product.createdAt)}
            </div>
          </footer>
        </div>
      </article>
    </Link>
  );
};
