import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { axiosInstance } from '../../api/axios';
import { getMediaUrl } from '../../api/cloudinary';
import type { Order, OrderStatus } from '../../types/order';
import type { PageResponse } from '../../types/marketplace';
import type { Locker } from '../../types/locker';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Send,
  Package,
  MapPin,
  Lock,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  ImageOff,
  ArrowRight,
  Plus,
  Radio,
} from 'lucide-react';
import { UserNavTabs } from '../../components/UserNavTabs';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Modal } from '../../components/common/Modal';

const statusConfig: Record<
  OrderStatus,
  { label: string; bg: string; text: string; border: string; icon: any }
> = {
  PENDING_SELLER: {
    label: 'Chờ bạn xác nhận',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200 font-bold',
    icon: Clock,
  },
  AWAITING_DEPOSIT: {
    label: 'Cần gửi hàng vào tủ',
    bg: 'bg-slate-100',
    text: 'text-slate-800',
    border: 'border-slate-200 font-semibold',
    icon: Package,
  },
  READY_FOR_PICKUP: {
    label: 'Đang chờ người mua lấy',
    bg: 'bg-slate-100',
    text: 'text-slate-800',
    border: 'border-slate-200',
    icon: Lock,
  },
  COMPLETED: {
    label: 'Giao dịch thành công',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    icon: CheckCircle2,
  },
  CANCELLED: {
    label: 'Người mua đã hủy',
    bg: 'bg-slate-50',
    text: 'text-slate-500',
    border: 'border-slate-200',
    icon: XCircle,
  },
  REJECTED: {
    label: 'Bạn đã từ chối',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    icon: XCircle,
  },
  EXPIRED: {
    label: 'Quá hạn nhận (Chờ xử lý)',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    icon: AlertTriangle,
  },
  RENTING: {
    label: 'Khách đang thuê đồ',
    bg: 'bg-slate-100',
    text: 'text-slate-800',
    border: 'border-slate-200 font-semibold',
    icon: Clock,
  },
  AWAITING_RETURN_DEPOSIT: {
    label: 'Khách đang gửi trả đồ',
    bg: 'bg-slate-100',
    text: 'text-slate-800',
    border: 'border-slate-200',
    icon: Package,
  },
  READY_FOR_RETURN_PICKUP: {
    label: 'Cần ra tủ lấy lại đồ',
    bg: 'bg-slate-100',
    text: 'text-slate-800',
    border: 'border-slate-200 font-semibold',
    icon: Lock,
  },
};

export const SellingOrders = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parseInt(searchParams.get('page') || '0', 10);
  const [filterGroup, setFilterGroup] = useState<'ALL' | 'PENDING' | 'DEPOSIT' | 'DONE'>('ALL');
  const queryClient = useQueryClient();

  // Modals state
  const [acceptModalOrder, setAcceptModalOrder] = useState<Order | null>(null);
  const [selectedLockerId, setSelectedLockerId] = useState<number | ''>('');
  const [rejectModalOrder, setRejectModalOrder] = useState<Order | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [depositModalOrder, setDepositModalOrder] = useState<Order | null>(null);

  // Accessible Notice Dialog state
  const [actionNotice, setActionNotice] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant: 'primary' | 'warning' | 'danger';
  }>({
    isOpen: false,
    title: '',
    message: '',
    variant: 'primary',
  });

  // Fetch selling orders
  const { data: pageData, isLoading, isError, refetch } = useQuery<PageResponse<Order>>({
    queryKey: ['selling-orders', page],
    queryFn: () =>
      axiosInstance
        .get('/api/v1/orders/selling', { params: { page, size: 10 } })
        .then((res) => res.data),
  });

  // Fetch active lockers for selection
  const {
    data: activeLockers,
    isLoading: isLockersLoading,
    isError: isLockersError,
    refetch: refetchLockers,
  } = useQuery<Locker[]>({
    queryKey: ['active-lockers-dropdown'],
    queryFn: () =>
      axiosInstance
        .get('/api/v1/lockers', { params: { status: 'ACTIVE', size: 50 } })
        .then((res) => res.data.content || []),
    enabled: !!acceptModalOrder,
  });

  // Mutations
  const acceptMutation = useMutation({
    mutationFn: ({ id, lockerId }: { id: number; lockerId?: number | null }) =>
      axiosInstance.post(`/api/v1/orders/${id}/accept`, { lockerId: lockerId || null }),
    onSuccess: () => {
      for (const key of ['product', 'products', 'my-products', 'lockers', 'locker', 'active-lockers-dropdown', 'order-detail', 'buying-orders', 'selling-orders', 'selling-pending-count', 'admin-dashboard-stats']) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      queryClient.invalidateQueries({ queryKey: ['selling-orders'] });
      setAcceptModalOrder(null);
      setSelectedLockerId('');
    },
    onError: (err: any) => {
      setActionNotice({
        isOpen: true,
        title: 'Không thể chấp nhận đơn',
        message: err.response?.data?.message || 'Có lỗi xảy ra khi xác nhận đơn hàng.',
        variant: 'danger',
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) =>
      axiosInstance.post(`/api/v1/orders/${id}/reject`, { reason }),
    onSuccess: () => {
      for (const key of ['product', 'products', 'my-products', 'lockers', 'locker', 'active-lockers-dropdown', 'order-detail', 'buying-orders', 'selling-orders', 'selling-pending-count', 'admin-dashboard-stats']) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      queryClient.invalidateQueries({ queryKey: ['selling-orders'] });
      setRejectModalOrder(null);
      setRejectReason('');
    },
    onError: (err: any) => {
      setActionNotice({
        isOpen: true,
        title: 'Không thể từ chối đơn',
        message: err.response?.data?.message || 'Có lỗi xảy ra khi từ chối đơn hàng.',
        variant: 'danger',
      });
    },
  });

  const depositMutation = useMutation({
    mutationFn: (id: number) => axiosInstance.post(`/api/v1/orders/${id}/deposit`),
    onSuccess: () => {
      for (const key of ['product', 'products', 'my-products', 'lockers', 'locker', 'active-lockers-dropdown', 'order-detail', 'buying-orders', 'selling-orders', 'selling-pending-count', 'admin-dashboard-stats']) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      queryClient.invalidateQueries({ queryKey: ['selling-orders'] });
      setDepositModalOrder(null);
    },
    onError: (err: any) => {
      setActionNotice({
        isOpen: true,
        title: 'Thao tác gửi hàng thất bại',
        message: err.response?.data?.message || 'Không thể ghi nhận trạng thái gửi hàng vào tủ.',
        variant: 'danger',
      });
    },
  });

  const filteredOrders = useMemo(() => {
    if (!pageData?.content) return [];
    if (filterGroup === 'ALL') return pageData.content;
    if (filterGroup === 'PENDING') {
      return pageData.content.filter((o) => o.status === 'PENDING_SELLER');
    }
    if (filterGroup === 'DEPOSIT') {
      return pageData.content.filter(
        (o) => o.status === 'AWAITING_DEPOSIT' || o.status === 'AWAITING_RETURN_DEPOSIT'
      );
    }
    if (filterGroup === 'DONE') {
      return pageData.content.filter(
        (o) =>
          o.status === 'READY_FOR_PICKUP' ||
          o.status === 'RENTING' ||
          o.status === 'READY_FOR_RETURN_PICKUP' ||
          o.status === 'COMPLETED' ||
          o.status === 'CANCELLED' ||
          o.status === 'REJECTED' ||
          o.status === 'EXPIRED'
      );
    }
    return pageData.content;
  }, [pageData?.content, filterGroup]);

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
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-accent-700 block mb-1">
              SELLER FULFILLMENT · SMART LOCKER
            </span>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#0B0D10] tracking-tight">
              Đơn bán của tôi
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Xác nhận đơn đặt mua từ sinh viên khác và gửi sản phẩm vào tủ Smart Locker
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 bg-white border border-[#E5E1D8] p-1 rounded-xl text-xs font-medium overflow-x-auto shadow-[var(--shadow-card)]">
            <button
              onClick={() => setFilterGroup('ALL')}
              className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                filterGroup === 'ALL'
                  ? 'bg-[#0B0D10] text-white font-semibold'
                  : 'text-slate-600 hover:text-[#0B0D10]'
              }`}
            >
              Tất cả ({pageData?.content?.length || 0})
            </button>
            <button
              onClick={() => setFilterGroup('PENDING')}
              className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                filterGroup === 'PENDING'
                  ? 'bg-[#0B0D10] text-white font-semibold'
                  : 'text-slate-600 hover:text-[#0B0D10]'
              }`}
            >
              Cần xác nhận
            </button>
            <button
              onClick={() => setFilterGroup('DEPOSIT')}
              className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                filterGroup === 'DEPOSIT'
                  ? 'bg-[#0B0D10] text-white font-semibold'
                  : 'text-slate-600 hover:text-[#0B0D10]'
              }`}
            >
              Cần gửi tủ đồ
            </button>
            <button
              onClick={() => setFilterGroup('DONE')}
              className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                filterGroup === 'DONE'
                  ? 'bg-[#0B0D10] text-white font-semibold'
                  : 'text-slate-600 hover:text-[#0B0D10]'
              }`}
            >
              Đang chờ lấy / Đã xong
            </button>
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="bg-white rounded-lg border border-slate-200 p-16 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-slate-900 border-t-transparent" />
            <p className="mt-3 text-xs text-slate-500 font-medium">Đang tải danh sách đơn bán...</p>
          </div>
        ) : isError ? (
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-3 shadow-2xs">
            <AlertTriangle size={24} className="mx-auto text-slate-500" />
            <p className="text-xs sm:text-sm text-slate-700 font-medium">
              Không thể tải danh sách đơn bán lúc này.
            </p>
            <button
              onClick={() => refetch()}
              className="px-4 py-2 bg-slate-900 text-white rounded-md text-xs font-medium hover:bg-slate-800 transition"
            >
              Thử lại
            </button>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-lg border border-slate-200 p-12 text-center space-y-4 shadow-2xs">
            <div className="w-12 h-12 rounded-lg bg-slate-100 text-slate-600 mx-auto flex items-center justify-center">
              <Send size={24} />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                Chưa có đơn bán nào trong danh mục này
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
                Khi có sinh viên đặt mua các sản phẩm bạn đang đăng bán, đơn hàng sẽ hiển thị tại đây để bạn phân bổ ngăn tủ locker.
              </p>
            </div>
            <Link
              to="/marketplace/new"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-md text-xs font-medium transition shadow-2xs"
            >
              <Plus size={15} /> Đăng thêm sản phẩm mới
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
                  className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs hover:shadow-xs transition-shadow"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-md">
                        {order.orderNumber}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatDate(order.createdAt)}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs border ${cfg.bg} ${cfg.text} ${cfg.border}`}
                    >
                      <StatusIcon size={13} />
                      {cfg.label}
                    </span>
                  </div>

                  <div className="py-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                    {/* Product Details (5 cols) */}
                    <div className="md:col-span-5 flex items-center gap-3.5">
                      {order.productImageUrl ? (
                        <img
                          src={getMediaUrl(order.productImageUrl)}
                          alt={order.productTitle}
                          className="w-16 h-16 object-cover rounded-xl border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-16 bg-slate-100 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                          <ImageOff size={20} />
                        </div>
                      )}
                      <div className="min-w-0">
                        <Link
                          to={`/marketplace/${order.productId}`}
                          className="font-bold text-slate-900 hover:text-slate-600 transition text-sm line-clamp-1 block"
                        >
                          {order.productTitle}
                        </Link>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          Người mua: <span className="font-medium text-slate-700">{order.buyerFullName}</span> (@{order.buyerUsername})
                        </p>
                        <p className="text-sm font-bold text-slate-900 mt-1">
                          {formatPrice(
                            order.orderType === 'RENTAL' && order.totalAmount != null
                              ? order.totalAmount
                              : order.priceSnapshot
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Locker & Compartment (4 cols) */}
                    <div className="md:col-span-4 text-xs space-y-1">
                      {order.lockerName ? (
                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                          <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                            <MapPin size={13} className="text-slate-400" />
                            {order.lockerName}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {order.lockerLocation}
                          </div>
                          {order.compartmentCode && (
                            <div className="mt-1.5 font-mono text-xs font-bold text-slate-900 flex items-center gap-1.5 pt-1.5 border-t border-slate-200/60">
                              <Lock size={12} className="text-slate-400" />
                              Ngăn tủ: {order.compartmentCode}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-slate-400 italic text-[11px]">
                          Chưa phân bổ tủ đồ
                        </div>
                      )}
                    </div>

                    {/* Action buttons (3 cols) */}
                    <div className="md:col-span-3 flex flex-wrap md:justify-end gap-2 items-center">
                      {order.status === 'PENDING_SELLER' && (
                        <>
                          <button
                            onClick={() => setAcceptModalOrder(order)}
                            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-xl shadow-2xs transition"
                          >
                            Chấp nhận đơn
                          </button>
                          <button
                            onClick={() => setRejectModalOrder(order)}
                            className="px-3 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded-xl transition"
                          >
                            Từ chối
                          </button>
                        </>
                      )}

                      {order.status === 'AWAITING_DEPOSIT' && (
                        order.paymentStatus && order.paymentStatus !== 'PAID' ? (
                          <span
                            className="px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold rounded-xl"
                            title="Người mua chưa hoàn tất thanh toán ký quỹ Escrow"
                          >
                            Chờ người mua ký quỹ
                          </span>
                        ) : (
                          <button
                            onClick={() => setDepositModalOrder(order)}
                            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-xl shadow-2xs transition flex items-center gap-1.5"
                          >
                            <Package size={13} /> Gửi hàng vào tủ
                          </button>
                        )
                      )}

                      <Link
                        to={`/orders/${order.id}`}
                        className="px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium rounded-xl transition flex items-center gap-1"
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
              <div className="flex justify-between items-center bg-white p-4 rounded-lg border border-slate-200 shadow-2xs text-xs">
                <button
                  disabled={page <= 0}
                  onClick={() => setSearchParams({ page: (page - 1).toString() })}
                  className="px-3.5 py-1.5 border border-slate-300 rounded-md text-slate-700 font-bold hover:bg-slate-50 disabled:opacity-40 transition"
                >
                  Trang trước
                </button>
                <span className="text-slate-600 font-medium">
                  Trang {page + 1} / {pageData.totalPages}
                </span>
                <button
                  disabled={page >= pageData.totalPages - 1}
                  onClick={() => setSearchParams({ page: (page + 1).toString() })}
                  className="px-3.5 py-1.5 border border-slate-300 rounded-md text-slate-700 font-bold hover:bg-slate-50 disabled:opacity-40 transition"
                >
                  Trang sau
                </button>
              </div>
            )}
          </div>
        )}

        {/* Modal: Accept Order */}
        <Modal
          isOpen={!!acceptModalOrder}
          onClose={() => setAcceptModalOrder(null)}
          title="Chấp nhận đơn hàng"
          maxWidth="lg"
        >
          {acceptModalOrder && (
            <div>
              <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                Bạn đang xác nhận đơn cho sản phẩm:{' '}
                <strong className="text-slate-900">{acceptModalOrder.productTitle}</strong>.
                Hệ thống sẽ giữ ngăn tủ sẵn sàng để bạn đến gửi hàng.
              </p>

              <div className="mb-6 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 block">
                    Chọn trạm tủ gửi hàng
                  </label>
                  <span className="text-[11px] text-slate-500">
                    {isLockersLoading
                      ? 'Đang tải trạm tủ...'
                      : isLockersError
                        ? 'Lỗi tải trạm tủ'
                        : `${activeLockers?.length || 0} trạm đang hoạt động`}
                  </span>
                </div>

                <div role="radiogroup" aria-label="Chọn trạm tủ gửi hàng" className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {/* Default Auto Option */}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selectedLockerId === ''}
                    onClick={() => setSelectedLockerId('')}
                    className={`w-full text-left p-3 rounded-xl border text-xs cursor-pointer transition flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                      selectedLockerId === ''
                        ? 'border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-600'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-slate-900">Tự động phân bổ ngăn trống</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Hệ thống tự động chọn ngăn trống phù hợp nhất tại trạm gần người mua
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 shrink-0">
                      Khuyến nghị
                    </span>
                  </button>

                  {isLockersLoading ? (
                    <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-500 text-center">
                      Đang tải danh sách trạm Smart Locker...
                    </div>
                  ) : isLockersError ? (
                    <div className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-xs text-rose-700 flex items-center justify-between gap-2">
                      <span>Không thể tải danh sách trạm tủ.</span>
                      <button
                        type="button"
                        onClick={() => refetchLockers()}
                        className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 font-semibold hover:bg-rose-100 transition shrink-0"
                      >
                        Thử lại
                      </button>
                    </div>
                  ) : (
                    activeLockers?.map((l) => {
                      const available = l.availableCompartments ?? 0;
                      const total = l.totalCompartments ?? 0;
                      const isFull = available === 0;
                      const isSelected = selectedLockerId === l.id;

                      return (
                        <button
                          key={l.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          disabled={isFull}
                          onClick={() => {
                            if (!isFull) setSelectedLockerId(l.id);
                          }}
                          className={`w-full text-left p-3 rounded-xl border text-xs transition flex items-center justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                            isFull
                              ? 'opacity-50 cursor-not-allowed bg-slate-50 border-slate-200'
                              : isSelected
                              ? 'border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-600 cursor-pointer'
                              : 'border-slate-200 hover:bg-slate-50 cursor-pointer'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-900 truncate">{l.name}</span>
                              <span className="font-mono text-[10px] text-slate-500">({l.code})</span>
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                              <MapPin size={11} className="text-emerald-600 shrink-0" />
                              <span className="truncate">{l.location}</span>
                            </div>
                          </div>

                          <div className="shrink-0 text-right">
                            {isFull ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                Hết ngăn (0/{total})
                              </span>
                            ) : (
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                available <= 2
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}>
                                {available}/{total} ngăn trống
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                <p className="text-[11px] text-slate-400">
                  {selectedLockerId === ''
                    ? 'Bạn đang để hệ thống tự động chỉ định ngăn tủ trống khi gửi đồ.'
                    : 'Đã chọn trạm tủ cụ thể. Chỉ những trạm còn ngăn trống mới có thể chọn.'}
                </p>
              </div>

              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setAcceptModalOrder(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-medium text-slate-700 transition"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={acceptMutation.isPending}
                  onClick={() =>
                    acceptMutation.mutate({
                      id: acceptModalOrder.id,
                      lockerId: selectedLockerId ? Number(selectedLockerId) : null,
                    })
                  }
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-medium disabled:opacity-50 transition shadow-2xs"
                >
                  {acceptMutation.isPending ? 'Đang cấp ngăn...' : 'Xác nhận cấp tủ đồ'}
                </button>
              </div>
            </div>
          )}
        </Modal>

        {/* Modal: Reject Order */}
        <Modal
          isOpen={!!rejectModalOrder}
          onClose={() => setRejectModalOrder(null)}
          title="Từ chối đơn hàng"
          maxWidth="md"
        >
          {rejectModalOrder && (
            <div>
              <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                Vui lòng cung cấp lý do bạn không thể bàn giao món đồ này cho người mua:
              </p>

              <div className="mb-6 space-y-1">
                <label htmlFor="reject-order-reason" className="text-xs font-bold text-slate-700 block">
                  Lý do từ chối
                </label>
                <textarea
                  id="reject-order-reason"
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Ví dụ: Đồ đã bị hỏng, tôi bận việc đột xuất không đến trường hôm nay..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setRejectModalOrder(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={rejectMutation.isPending}
                  onClick={() =>
                    rejectMutation.mutate({
                      id: rejectModalOrder.id,
                      reason: rejectReason,
                    })
                  }
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold disabled:opacity-50 transition"
                >
                  {rejectMutation.isPending ? 'Đang từ chối...' : 'Xác nhận từ chối'}
                </button>
              </div>
            </div>
          )}
        </Modal>

        {/* Modal: Smart Locker Deposit Simulator */}
        <Modal
          isOpen={!!depositModalOrder}
          onClose={() => setDepositModalOrder(null)}
          title="Bàn giao Smart Locker IoT"
          description="Mô phỏng thao tác đặt đồ vào ngăn tủ vật lý"
          maxWidth="md"
        >
          {depositModalOrder && (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 shrink-0">
                  <Radio size={22} />
                </div>
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded-md">
                  MÔ PHỎNG
                </span>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2 mb-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Tủ đồ:</span>
                  <span className="font-bold text-slate-900">{depositModalOrder.lockerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Vị trí:</span>
                  <span className="font-medium text-slate-700">{depositModalOrder.lockerLocation}</span>
                </div>
                <div className="flex justify-between items-center pt-1.5 border-t border-slate-200">
                  <span className="text-slate-500 font-medium">Ngăn tủ được mở:</span>
                  <span className="font-mono text-sm font-bold text-slate-900 bg-slate-200/80 px-2.5 py-0.5 rounded-lg">
                    {depositModalOrder.compartmentCode}
                  </span>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl mb-6 text-xs text-slate-700 space-y-1">
                <div className="font-semibold flex items-center gap-1.5 text-slate-900">
                  <AlertTriangle size={13} className="text-slate-500" /> Quy trình phần cứng:
                </div>
                <ol className="list-decimal list-inside space-y-0.5 text-[11px] text-slate-600">
                  <li>Lệnh mở chốt điện tử ngăn {depositModalOrder.compartmentCode}</li>
                  <li>Người bán đặt sản phẩm vào bên trong ngăn tủ</li>
                  <li>Cảm biến xác nhận hàng và đóng chốt an toàn</li>
                  <li>Hệ thống mã hóa và cấp mã PIN 6 số cho người mua</li>
                </ol>
              </div>

              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setDepositModalOrder(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-medium text-slate-700 transition"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={depositMutation.isPending}
                  onClick={() => depositMutation.mutate(depositModalOrder.id)}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-medium disabled:opacity-50 transition flex items-center gap-1.5 shadow-2xs"
                >
                  {depositMutation.isPending ? (
                    'Đang xử lý...'
                  ) : (
                    <>
                      <Lock size={13} /> Xác nhận đã đặt đồ vào ngăn
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </Modal>

        {/* Accessible Notice Dialog */}
        <ConfirmDialog
          isOpen={actionNotice.isOpen}
          onClose={() => setActionNotice((prev) => ({ ...prev, isOpen: false }))}
          onConfirm={() => setActionNotice((prev) => ({ ...prev, isOpen: false }))}
          title={actionNotice.title}
          message={actionNotice.message}
          confirmText="Đã hiểu"
          cancelText="Đóng"
          variant={actionNotice.variant}
        />
      </div>
    </div>
  );
};
