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
      className="product-card-container group block h-full rounded-[10px] focus-visible:outline-none"
    >
      <article className="market-card flex h-full flex-col overflow-hidden">
        {/* Media Region */}
        <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-[#ECE3D0] border-b border-[#DFD3BE]">
          {product.imageUrl && product.imageUrl !== failedImage ? (
            <img
              src={product.imageUrl}
              onError={() => setFailedImage(product.imageUrl || undefined)}
              alt={product.title}
              className="block h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02]"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-1 p-4 text-center text-[#7A6A55]">
              <ImageOff size={20} aria-hidden="true" />
              <span className="font-mono text-[10px] uppercase tracking-wider">{product.imageUrl ? 'Ảnh không khả dụng' : 'Chưa có ảnh'}</span>
            </div>
          )}

          {(product.listingType === 'BOTH' || product.listingType === 'RENT') && (
            <div className="absolute top-2 left-2 pointer-events-none">
              <span className="inline-block rounded-full bg-[#2C241B]/90 backdrop-blur-sm px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FAF5EB]">
                {product.listingType === 'RENT' ? 'Cho thuê' : 'Bán & Thuê'}
              </span>
            </div>
          )}

          {product.status === 'SOLD' && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#2C241B]/65">
              <span className="rounded-none border border-[#FAF5EB] bg-[#2C241B] px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-[#FAF5EB]">
                Đã bán
              </span>
            </div>
          )}
          {product.status === 'HIDDEN' && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#2C241B]/55">
              <span className="rounded-none border border-[#FAF5EB] bg-[#2C241B] px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-[#FAF5EB]">
                Tạm ẩn
              </span>
            </div>
          )}
        </div>

        {/* Content Region */}
        <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <span className="font-mono text-[15px] font-bold tabular-nums tracking-tight text-[#2C241B]">
                {primaryPrice == null ? 'Chưa cập nhật giá thuê' : formatPrice(primaryPrice)}
              </span>
              {isRentOnly && product.rentPricePerDay != null && (
                <span className="font-mono text-[11px] text-[#5C4F3E]">/ngày</span>
              )}
              {product.listingType === 'BOTH' && product.rentPricePerDay != null && (
                <span className="font-mono text-[11px] font-medium tabular-nums text-[#0F6B52]">
                  · Thuê {formatPrice(product.rentPricePerDay)}/ng
                </span>
              )}
            </div>

            <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-[#2C241B] transition-colors group-hover:text-[#0F6B52] sm:text-sm">
              {product.title}
            </h3>

            <div className="flex items-center gap-1.5 truncate pt-0.5 text-xs text-[#5C4F3E]">
              <MapPin size={12} className="text-[#7A6A55] shrink-0" aria-hidden="true" />
              <span className="truncate">{product.locker?.name || 'Smart Locker KTX'}</span>
              {product.category?.name && (
                <>
                  <span className="text-[#D5C7AE]" aria-hidden="true">/</span>
                  <span className="max-w-[120px] truncate text-[#5C4F3E]">
                    {getCategoryLabel(product.category)}
                  </span>
                </>
              )}
            </div>
          </div>

          <footer className="flex items-center justify-between gap-2 border-t border-dashed border-[#DFD3BE] pt-2 text-xs text-[#5C4F3E]">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ECE3D0] border border-[#DFD3BE] font-mono text-[10px] font-bold text-[#2C241B]">
                {product.owner?.fullName?.charAt(0) || product.owner?.username?.charAt(0) || 'U'}
              </div>
              <span className="truncate text-[12px] font-medium text-[#2C241B]">
                {product.owner?.fullName || product.owner?.username || 'Sinh viên'}
              </span>
              {product.owner?.identityVerified && (
                <span title="Đã xác thực CCCD" className="text-[#0F6B52] shrink-0">
                  <ShieldCheck size={13} />
                </span>
              )}
            </div>

            <div className="shrink-0 font-mono text-[10px] text-[#8E8C86]">
              {formatDate(product.createdAt)}
            </div>
          </footer>
        </div>
      </article>
    </Link>
  );
};
