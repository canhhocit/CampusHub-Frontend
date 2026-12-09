import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { axiosInstance } from '../../api/axios';
import { getMediaUrl } from '../../api/cloudinary';
import type { Order, OrderStatus } from '../../types/order';
import type { PageResponse } from '../../types/marketplace';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Inbox,
  Package,
  MapPin,
  Lock,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  ImageOff,
  ArrowRight,
  ShoppingBag,
} from 'lucide-react';
import { UserNavTabs } from '../../components/UserNavTabs';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

const statusConfig: Record<
  OrderStatus,
  { label: string; bg: string; text: string; border: string; icon: any }
> = {
  PENDING_SELLER: {
    label: 'Chờ người bán xác nhận',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    icon: Clock,
  },
  AWAITING_DEPOSIT: {
    label: 'Chờ gửi vào tủ đồ',
    bg: 'bg-blue-50',
    text: 'text-blue-800',
    border: 'border-blue-200',
    icon: Package,
  },
  READY_FOR_PICKUP: {
    label: 'Sẵn sàng nhận hàng',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-300 font-bold',
    icon: Lock,
  },
  COMPLETED: {
    label: 'Đã hoàn tất',
    bg: 'bg-slate-50',
    text: 'text-slate-700',
    border: 'border-slate-200',
    icon: CheckCircle2,
  },
  CANCELLED: {
    label: 'Đã hủy',
    bg: 'bg-slate-50',
    text: 'text-slate-500',
    border: 'border-slate-200',
    icon: XCircle,
  },
  REJECTED: {
    label: 'Người bán từ chối',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    icon: XCircle,
  },
  EXPIRED: {
    label: 'Quá hạn nhận hàng',
    bg: 'bg-orange-50',
    text: 'text-orange-800',
    border: 'border-orange-200',
    icon: AlertTriangle,
  },
  RENTING: {
    label: 'Đang thuê đồ',
    bg: 'bg-slate-100',
    text: 'text-slate-800',
    border: 'border-slate-200 font-semibold',
    icon: Clock,
  },
  AWAITING_RETURN_DEPOSIT: {
    label: 'Chờ gửi trả vào tủ đồ',
    bg: 'bg-slate-100',
    text: 'text-slate-800',
    border: 'border-slate-200',
    icon: Package,
  },
  READY_FOR_RETURN_PICKUP: {
    label: 'Chủ đồ chờ nhận lại',
    bg: 'bg-slate-100',
    text: 'text-slate-800',
    border: 'border-slate-200',
    icon: Lock,
  },
};


export const BuyingOrders = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parseInt(searchParams.get('page') || '0', 10);
  const [filterGroup, setFilterGroup] = useState<'ALL' | 'ACTIVE' | 'READY' | 'DONE'>('ALL');
  const queryClient = useQueryClient();

  // Cancel Confirmation State
  const [cancelTarget, setCancelTarget] = useState<{ id: number; title: string } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data: pageData, isLoading, isError, refetch } = useQuery<PageResponse<Order>>({
    queryKey: ['buying-orders', page],
    queryFn: () =>
      axiosInstance
        .get('/api/v1/orders/buying', { params: { page, size: 10 } })
        .then((res) => res.data),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => axiosInstance.post(`/api/v1/orders/${id}/cancel`),
    onSuccess: () => {
      for (const key of ['product', 'products', 'my-products', 'lockers', 'locker', 'active-lockers-dropdown', 'order-detail', 'buying-orders', 'selling-orders', 'admin-dashboard-stats']) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      queryClient.invalidateQueries({ queryKey: ['buying-orders'] });
      setCancelTarget(null);
    },
    onError: (err: any) => {
      setCancelTarget(null);
      setActionError(err.response?.data?.message || 'Không thể hủy đơn hàng');
    },
  });

  const handleConfirmCancel = () => {
    if (!cancelTarget) return;
    cancelMutation.mutate(cancelTarget.id);
  };

  const rawOrders = pageData?.content || [];
  const filteredOrders = rawOrders.filter((o) => {
    if (filterGroup === 'ACTIVE') {
      return (
        o.status === 'PENDING_SELLER' ||
        o.status === 'AWAITING_DEPOSIT' ||
        o.status === 'RENTING' ||
        o.status === 'AWAITING_RETURN_DEPOSIT'
      );
    }
    if (filterGroup === 'READY') {
      return o.status === 'READY_FOR_PICKUP' || o.status === 'READY_FOR_RETURN_PICKUP';
    }
    if (filterGroup === 'DONE') {
      return o.status === 'COMPLETED' || o.status === 'CANCELLED' || o.status === 'REJECTED' || o.status === 'EXPIRED';
    }
    return true;
  });

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-background py-6 sm:py-8 font-sans">
      <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Unified Hub Navigation Tabs */}
        <UserNavTabs />

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#111111] tracking-tight">
              Đơn mua của tôi
            </h1>
            <p className="text-xs sm:text-sm text-[#5C5B57] mt-0.5">
              Theo dõi tiến độ ký quỹ và lấy mã PIN mở tủ Smart Locker
            </p>
          </div>

          {/* Quick Filter Tabs */}
          <div className="flex items-center gap-0.5 bg-white border border-[#D8D6D0] p-0.5 rounded-none text-xs font-medium overflow-x-auto">
            <button
              onClick={() => setFilterGroup('ALL')}
              className={`px-3 py-1.5 rounded-none transition whitespace-nowrap ${
 filterGroup === 'ALL'
 ? 'bg-[#111111] text-white font-semibold'
 : 'text-[#5C5B57] hover:text-[#111111]'
 }`}
            >
              Tất cả ({pageData?.content?.length || 0})
            </button>
            <button
              onClick={() => setFilterGroup('ACTIVE')}
              className={`px-3 py-1.5 rounded-none transition whitespace-nowrap ${
 filterGroup === 'ACTIVE'
 ? 'bg-[#111111] text-white font-semibold'
 : 'text-[#5C5B57] hover:text-[#111111]'
 }`}
            >
              Đang chờ gửi
            </button>
            <button
              onClick={() => setFilterGroup('READY')}
              className={`px-3 py-1.5 rounded-none transition whitespace-nowrap ${
 filterGroup === 'READY'
 ? 'bg-[#111111] text-white font-semibold'
 : 'text-[#5C5B57] hover:text-[#111111]'
 }`}
            >
              Sẵn sàng lấy
            </button>
            <button
              onClick={() => setFilterGroup('DONE')}
              className={`px-3 py-1.5 rounded-none transition whitespace-nowrap ${
 filterGroup === 'DONE'
 ? 'bg-[#111111] text-white font-semibold'
 : 'text-[#5C5B57] hover:text-[#111111]'
 }`}
            >
              Lịch sử / Đã đóng
            </button>
          </div>
        </div>

        {/* Main Orders Content */}
        {isLoading ? (
          <div className="bg-white rounded-none border border-[#D8D6D0] p-16 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-slate-900 border-t-transparent" />
            <p className="mt-3 text-xs text-[#5C5B57] font-medium">Đang tải danh sách đơn mua...</p>
          </div>
        ) : isError ? (
          <div className="bg-white border border-[#D8D6D0] rounded-none p-8 text-center space-y-3">
            <AlertTriangle size={24} className="mx-auto text-[#5C5B57]" />
            <p className="text-xs sm:text-sm text-slate-700 font-medium">
              Không thể tải danh sách đơn mua lúc này.
            </p>
            <button
              onClick={() => refetch()}
              className="px-4 py-2 bg-[#111111] text-white rounded-none text-xs font-medium hover:bg-[#2A2A2A] transition"
            >
              Thử lại
            </button>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-none border border-[#D8D6D0] p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-none bg-[#F2F1EC] text-[#5C5B57] mx-auto flex items-center justify-center">
              <Inbox size={24} />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#111111]">
                {filterGroup === 'ALL'
                  ? 'Bạn chưa có đơn đặt mua nào'
                  : 'Không có đơn hàng nào ở nhóm này'}
              </h3>
              <p className="text-xs sm:text-sm text-[#5C5B57] max-w-sm mx-auto">
                Khám phá Chợ đồ cũ sinh viên để tìm kiếm sách giáo trình, phụ kiện và đồ dùng học tập giá hời!
              </p>
            </div>
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#111111] hover:bg-[#2A2A2A] text-white rounded-none text-xs font-medium transition"
            >
              <ShoppingBag size={15} /> Khám phá Chợ ngay
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const cfg = statusConfig[order.status] || {
                label: order.status,
                bg: 'bg-slate-50',
                text: 'text-slate-700',
                border: 'border-slate-200',
                icon: Clock,
              };
              const StatusIcon = cfg.icon;

              return (
                <div
                  key={order.id}
                  className="bg-white border border-[#D8D6D0] rounded-none p-5 hover: transition-shadow"
                >
                  {/* Order Card Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#111111] bg-[#F2F1EC] px-2.5 py-1 rounded-none">
                        {order.orderNumber}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatDate(order.createdAt)}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-none text-xs border ${cfg.bg} ${cfg.text} ${cfg.border}`}
                    >
                      <StatusIcon size={13} />
                      {cfg.label}
                    </span>
                  </div>

                  {/* Order Details Body */}
                  <div className="py-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                    {/* Product Summary (5 cols) */}
                    <div className="md:col-span-5 flex items-center gap-3.5">
                      {order.productImageUrl ? (
                        <img
                          src={getMediaUrl(order.productImageUrl)}
                          alt={order.productTitle}
                          className="w-16 h-16 object-cover rounded-none border border-[#D8D6D0] shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-16 bg-[#F2F1EC] rounded-none border border-[#D8D6D0] flex items-center justify-center text-slate-400 shrink-0">
                          <ImageOff size={20} />
                        </div>
                      )}
                      <div className="min-w-0">
                        <Link
                          to={`/marketplace/${order.productId}`}
                          className="font-bold text-[#111111] hover:text-[#5C5B57] transition text-sm line-clamp-1 block"
                        >
                          {order.productTitle}
                        </Link>
                        <p className="text-xs text-[#5C5B57] mt-0.5 truncate">
                          Người bán: <span className="font-medium text-slate-700">{order.sellerFullName}</span> (@{order.sellerUsername})
                        </p>
                        <p className="text-sm font-bold text-[#111111] mt-1">
                          {formatPrice(
                            order.orderType === 'RENTAL' && order.totalAmount != null
                              ? order.totalAmount
                              : order.priceSnapshot
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Smart Locker Location & Compartment (4 cols) */}
                    <div className="md:col-span-4 text-xs space-y-1">
                      {order.lockerName ? (
                        <div className="bg-[#FAFAF8] p-3 rounded-none border border-[#D8D6D0]">
                          <div className="font-semibold text-[#111111] flex items-center gap-1.5">
                            <MapPin size={13} className="text-slate-400" />
                            {order.lockerName}
                          </div>
                          <div className="text-[11px] text-[#5C5B57] mt-0.5">
                            {order.lockerLocation}
                          </div>
                          {order.compartmentCode && (
                            <div className="mt-1.5 font-mono text-xs font-bold text-[#111111] flex items-center gap-1.5 pt-1.5 border-t border-[#D8D6D0]">
                              <Lock size={12} className="text-slate-400" />
                              Ngăn tủ: {order.compartmentCode}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-slate-400 italic text-[11px]">
                          Chờ người bán xác nhận để cấp ngăn tủ locker
                        </div>
                      )}
                    </div>

                    {/* Actions (3 cols) */}
                    <div className="md:col-span-3 flex flex-wrap md:justify-end gap-2 items-center">
                      {order.status === 'READY_FOR_PICKUP' && (
                        <Link
                          to={`/orders/${order.id}`}
                          className="px-3.5 py-2 bg-[#111111] hover:bg-[#2A2A2A] text-white text-xs font-medium rounded-none transition flex items-center gap-1.5"
                        >
                          <Lock size={13} /> Lấy đồ ngay
                        </Link>
                      )}

                      {order.status === 'PENDING_SELLER' && (
                        <button
                          onClick={() => setCancelTarget({ id: order.id, title: order.productTitle })}
                          disabled={cancelMutation.isPending}
                          className="px-3 py-2 border border-[#D8D6D0] text-slate-700 hover:bg-[#FAFAF8] text-xs font-medium rounded-none transition disabled:opacity-50"
                        >
                          Hủy đơn
                        </button>
                      )}

                      <Link
                        to={`/orders/${order.id}`}
                        className="px-3 py-2 bg-white hover:bg-[#FAFAF8] border border-[#D8D6D0] text-slate-700 text-xs font-medium rounded-none transition flex items-center gap-1"
                      >
                        Chi tiết <ArrowRight size={12} />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Pagination */}
            {pageData && pageData.totalPages > 1 && (
              <div className="flex justify-between items-center bg-white p-4 rounded-none border border-[#D8D6D0] text-xs">
                <button
                  disabled={page <= 0}
                  onClick={() => setSearchParams({ page: (page - 1).toString() })}
                  className="px-3.5 py-1.5 border border-[#D8D6D0] rounded-none text-slate-700 font-bold hover:bg-[#FAFAF8] disabled:opacity-40 transition"
                >
                  Trang trước
                </button>
                <span className="text-[#5C5B57] font-medium">
                  Trang {page + 1} / {pageData.totalPages}
                </span>
                <button
                  disabled={page >= pageData.totalPages - 1}
                  onClick={() => setSearchParams({ page: (page + 1).toString() })}
                  className="px-3.5 py-1.5 border border-[#D8D6D0] rounded-none text-slate-700 font-bold hover:bg-[#FAFAF8] disabled:opacity-40 transition"
                >
                  Trang sau
                </button>
              </div>
            )}
          </div>
        )}

        {/* Cancel Confirmation Dialog */}
        <ConfirmDialog
          isOpen={!!cancelTarget}
          onClose={() => setCancelTarget(null)}
          onConfirm={handleConfirmCancel}
          title="Xác nhận hủy đơn đặt mua"
          message={`Bạn có chắc chắn muốn hủy đơn mua món đồ "${cancelTarget?.title}"? Thao tác này sẽ hủy giao dịch hiện tại.`}
          confirmText="Xác nhận hủy đơn"
          cancelText="Giữ lại"
          variant="danger"
          isLoading={cancelMutation.isPending}
        />

        {/* Error Dialog */}
        {actionError && (
          <ConfirmDialog
            isOpen={!!actionError}
            onClose={() => setActionError(null)}
            onConfirm={() => setActionError(null)}
            title="Lỗi thao tác"
            message={actionError}
            confirmText="Đóng"
            cancelText=""
            variant="danger"
          />
        )}
      </div>
    </div>
  );
};
