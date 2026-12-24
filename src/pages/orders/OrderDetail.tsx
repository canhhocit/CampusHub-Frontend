import { QRCodeSVG } from 'qrcode.react';
import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { axiosInstance } from '../../api/axios';
import { getMediaUrl } from '../../api/cloudinary';
import { useAuth } from '../../contexts/AuthContext';
import type { OrderDetail as OrderDetailType, OrderStatus, PaymentResponse, OfflineOtpResponse } from '../../types/order';
import {
  Lock,
  KeyRound,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Package,
  MapPin,
  ImageOff,
  X,
  Radio,
  RotateCcw,
  CreditCard,
  QrCode,
  ShieldCheck,
  ExternalLink,
  RefreshCw,
  Zap,
  CheckCircle,
  Star,
  ShieldAlert,
} from 'lucide-react';

const purchaseStepConfig: { key: OrderStatus; label: string; desc: string }[] = [
  { key: 'PENDING_SELLER', label: '1. Đặt mua', desc: 'Chờ người bán duyệt' },
  { key: 'AWAITING_DEPOSIT', label: '2. Cấp tủ đồ', desc: 'Chờ gửi vào tủ' },
  { key: 'READY_FOR_PICKUP', label: '3. Nhận đồ', desc: 'Nhập PIN tại tủ' },
  { key: 'COMPLETED', label: '4. Hoàn tất', desc: 'Giao dịch thành công' },
];

const rentalStepConfig: { key: OrderStatus; label: string; desc: string }[] = [
  { key: 'PENDING_SELLER', label: '1. Đặt thuê', desc: 'Chờ duyệt' },
  { key: 'READY_FOR_PICKUP', label: '2. Nhận đồ', desc: 'Nhập PIN tại tủ' },
  { key: 'RENTING', label: '3. Đang thuê', desc: 'Tính từ lúc lấy đồ' },
  { key: 'AWAITING_RETURN_DEPOSIT', label: '4. Trả đồ', desc: 'Gửi lại vào tủ' },
  { key: 'COMPLETED', label: '5. Hoàn tất', desc: 'Chủ đồ kiểm tra và quyết toán' },
];

import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ReviewModal } from '../../components/review/ReviewModal';
import { CaseEvidence, RentalInspection } from '../../components/dispute/CaseEvidence';
import { DisputeModal } from '../../components/dispute/DisputeModal';
import { AnimatedSendButton } from '../../components/common/AnimatedSendButton';
import type { ReviewResponse } from '../../types/review';
import type { DisputeResponse } from '../../types/dispute';
import { getOrderDisputes } from '../../api/disputes';
import { canCreateOrderDispute } from '../../utils/dispute';
import { OrderMessagePanel } from '../../components/orders/OrderMessagePanel';


export const OrderDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Pickup terminal keypad state
  const [pickupCodeInput, setPickupCodeInput] = useState('');
  const [pickupErrorMessage, setPickupErrorMessage] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [offlineOtp, setOfflineOtp] = useState<OfflineOtpResponse | null>(null);
  const [offlineOtpError, setOfflineOtpError] = useState<string | null>(null);
  const [offlineCountdown, setOfflineCountdown] = useState<number>(0);
  const [offlineOtpCopied, setOfflineOtpCopied] = useState(false);

  // Payment states
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'PAYOS' | 'MOCK'>('PAYOS');
  // Review & Dispute Modal States
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isDisputeModalOpen, setIsDisputeModalOpen] = useState(false);

  // Review query
  const { data: orderReview, refetch: refetchReview } = useQuery<ReviewResponse | null>({
    queryKey: ['order-review', id],
    queryFn: () => axiosInstance.get(`/api/v1/orders/${id}/reviews`).then((res) => res.data).catch(() => null),
    enabled: !!id,
  });

  // Dispute query
  const { data: orderDisputes, isPending: disputesPending, isError: disputesError, isSuccess: disputesLoaded, refetch: refetchDispute } = useQuery<DisputeResponse[]>({
    queryKey: ['order-dispute', id],
    queryFn: () => getOrderDisputes(id!),
    enabled: !!id,
  });

  const [isCheckingPayment, setIsCheckingPayment] = useState(false);
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null);

  useEffect(() => {
    if (offlineCountdown <= 0) return;
    const timer = setInterval(() => {
      setOfflineCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [offlineCountdown]);

  const offlineOtpMutation = useMutation({
    mutationFn: () => axiosInstance.post<OfflineOtpResponse>(`/api/v1/orders/${id}/offline-otp`).then((res) => res.data),
    onSuccess: (data) => {
      setOfflineOtp(data);
      setOfflineCountdown(data.ttlSeconds);
      setOfflineOtpError(null);
      setOfflineOtpCopied(false);
    },
    onError: (err: any) => {
      setOfflineOtpError(err.response?.data?.message || 'Không thể tạo mã Offline OTP cho đơn hàng này.');
    },
  });

  // Accessible Modal & Confirm Dialog states
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [dialogNotice, setDialogNotice] = useState<{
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

  // Fetch Order Details with dynamic polling when waiting for PayOS Webhook
  const { data: order, isLoading, isError, error } = useQuery<OrderDetailType>({
    queryKey: ['order-detail', id],
    queryFn: () => axiosInstance.get(`/api/v1/orders/${id}`).then((res) => res.data),
    enabled: !!id,
    refetchInterval: (query) => {
      const currentOrder = query.state.data as OrderDetailType | undefined;
      // Tự động polling mỗi 3 giây nếu đơn chưa thanh toán và đã tạo mã PayOS để webhook cập nhật ngay lập tức
      if (currentOrder && currentOrder.paymentStatus === 'UNPAID' && !['CANCELLED', 'REJECTED', 'EXPIRED'].includes(currentOrder.status) && currentOrder.paymentMethod === 'PAYOS') {
        return 3000;
      }
      return false;
    },
  });

  const { data: paymentStatusInfo } = useQuery<PaymentResponse>({
    queryKey: ['order-payment-status', id],
    queryFn: () => axiosInstance.get(`/api/v1/orders/${id}/payment-status`).then((res) => res.data),
    enabled: Boolean(id && order && order.paymentStatus === 'UNPAID'),
  });
  const isSimulationAllowed = paymentStatusInfo?.simulationAllowed ?? Boolean(import.meta.env.DEV);

  const demoPayment = paymentStatusInfo?.checkoutUrl?.includes('simulated_payos=true');
  const qrPayload = demoPayment ? null : paymentStatusInfo?.qrCode;
  const checkoutUrl = demoPayment ? null : paymentStatusInfo?.checkoutUrl;

  // Pickup Mutation
  const pickupMutation = useMutation({
    mutationFn: (code: string) =>
      axiosInstance.post(`/api/v1/orders/${id}/pickup`, { pickupCode: code }),
    onSuccess: () => {
      for (const key of ['product', 'products', 'my-products', 'lockers', 'locker', 'active-lockers-dropdown', 'order-detail', 'buying-orders', 'selling-orders', 'selling-pending-count', 'admin-dashboard-stats']) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      setPickupErrorMessage('');
      queryClient.invalidateQueries({ queryKey: ['order-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['buying-orders'] });
    },
    onError: (err: any) => {
      queryClient.invalidateQueries({ queryKey: ['order-detail', id] });
      setPickupErrorMessage(err.response?.data?.message || 'Mã nhận hàng không chính xác');
    },
  });

  // Deposit Mutation
  const depositMutation = useMutation({
    mutationFn: () => axiosInstance.post(`/api/v1/orders/${id}/deposit`),
    onSuccess: () => {
      for (const key of ['product', 'products', 'my-products', 'lockers', 'locker', 'active-lockers-dropdown', 'order-detail', 'buying-orders', 'selling-orders', 'selling-pending-count', 'admin-dashboard-stats']) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      queryClient.invalidateQueries({ queryKey: ['order-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['selling-orders'] });
    },
    onError: (err: any) => {
      setDialogNotice({
        isOpen: true,
        title: 'Lỗi gửi hàng',
        message: err.response?.data?.message || 'Không thể thực hiện gửi hàng',
        variant: 'danger',
      });
    },
  });

  // Cancel Mutation
  const cancelMutation = useMutation({
    mutationFn: () => axiosInstance.post(`/api/v1/orders/${id}/cancel`),
    onSuccess: () => {
      for (const key of ['product', 'products', 'my-products', 'lockers', 'locker', 'active-lockers-dropdown', 'order-detail', 'buying-orders', 'selling-orders', 'selling-pending-count', 'admin-dashboard-stats']) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      queryClient.invalidateQueries({ queryKey: ['order-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['buying-orders'] });
      setConfirmCancelOpen(false);
    },
    onError: (err: any) => {
      setConfirmCancelOpen(false);
      setDialogNotice({
        isOpen: true,
        title: 'Lỗi hủy đơn',
        message: err.response?.data?.message || 'Không thể hủy đơn',
        variant: 'danger',
      });
    },
  });

  // Rental Return Modal State
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [selectedReturnLockerId, setSelectedReturnLockerId] = useState('');

  // Fetch active lockers for return dropdown
  const { data: activeLockers } = useQuery<{ id: number; name: string; location: string }[]>({
    queryKey: ['active-lockers-dropdown'],
    queryFn: () =>
      axiosInstance
        .get('/api/v1/lockers', { params: { status: 'ACTIVE', size: 50 } })
        .then((res) => res.data.content || []),
    enabled: isReturnModalOpen,
  });

  // Initiate Return Mutation (Buyer reserves return locker)
  const initiateReturnMutation = useMutation({
    mutationFn: (lockerId: number) =>
      axiosInstance.post(`/api/v1/orders/${id}/initiate-return`, { lockerId }),
    onSuccess: () => {
      for (const key of ['product', 'products', 'my-products', 'lockers', 'locker', 'active-lockers-dropdown', 'order-detail', 'buying-orders', 'selling-orders', 'selling-pending-count', 'admin-dashboard-stats']) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      setIsReturnModalOpen(false);
      setSelectedReturnLockerId('');
      queryClient.invalidateQueries({ queryKey: ['order-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['buying-orders'] });
    },
    onError: (err: any) => {
      setDialogNotice({
        isOpen: true,
        title: 'Lỗi chọn tủ trả đồ',
        message: err.response?.data?.message || 'Không thể chọn tủ để trả đồ',
        variant: 'danger',
      });
    },
  });

  // Deposit Return Mutation (Buyer deposits item back into locker)
  const depositReturnMutation = useMutation({
    mutationFn: () => axiosInstance.post(`/api/v1/orders/${id}/deposit-return`),
    onSuccess: () => {
      for (const key of ['product', 'products', 'my-products', 'lockers', 'locker', 'active-lockers-dropdown', 'order-detail', 'buying-orders', 'selling-orders', 'selling-pending-count', 'admin-dashboard-stats']) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      queryClient.invalidateQueries({ queryKey: ['order-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['buying-orders'] });
    },
    onError: (err: any) => {
      setDialogNotice({
        isOpen: true,
        title: 'Lỗi xác nhận gửi trả',
        message: err.response?.data?.message || 'Không thể xác nhận gửi trả đồ',
        variant: 'danger',
      });
    },
  });

  // Pickup Return Mutation (Seller retrieves item and completes order)
  const pickupReturnMutation = useMutation({
    mutationFn: (code: string) =>
      axiosInstance.post(`/api/v1/orders/${id}/pickup-return`, { pickupCode: code }),
    onSuccess: () => {
      for (const key of ['product', 'products', 'my-products', 'lockers', 'locker', 'active-lockers-dropdown', 'order-detail', 'buying-orders', 'selling-orders', 'selling-pending-count', 'admin-dashboard-stats']) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      setPickupErrorMessage('');
      queryClient.invalidateQueries({ queryKey: ['order-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['selling-orders'] });
    },
    onError: (err: any) => {
      queryClient.invalidateQueries({ queryKey: ['order-detail', id] });
      setPickupErrorMessage(err.response?.data?.message || 'Mã nhận lại đồ không chính xác');
    },
  });

  // Pay Order Mutation (Supports MOCK and PAYOS)
  const payMutation = useMutation({
    mutationFn: (paymentMethod: 'MOCK' | 'PAYOS') =>
      axiosInstance.post(`/api/v1/orders/${id}/pay`, { paymentMethod }).then((res) => res.data),
    onSuccess: (data) => {
      queryClient.setQueryData(['order-payment-status', String(data.orderId)], data);
      queryClient.invalidateQueries({ queryKey: ['order-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['buying-orders'] });
      if (data.message) {
        setPaymentNotice(data.message);
      }
    },
    onError: (err: any) => {
      setDialogNotice({
        isOpen: true,
        title: 'Lỗi thanh toán',
        message: err.response?.data?.message || 'Không thể khởi tạo thanh toán',
        variant: 'danger',
      });
    },
  });

  // Simulate PayOS Webhook Success (Local testing demo)
  const simulatePayOSSuccessMutation = useMutation({
    mutationFn: () =>
      axiosInstance.post(`/api/v1/orders/${id}/pay/simulate-success`).then((res) => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['buying-orders'] });
      setPaymentNotice('Đã giả lập quét mã PayOS thành công! Đơn hàng đã chuyển sang trạng thái ĐÃ KÝ QUỸ.');
    },
    onError: (err: any) => {
      setDialogNotice({
        isOpen: true,
        title: 'Lỗi giả lập',
        message: err.response?.data?.message || 'Lỗi khi kích hoạt giả lập PayOS',
        variant: 'danger',
      });
    },
  });

  // Manual payment status check button
  const handleManualCheckPayment = async () => {
    setIsCheckingPayment(true);
    try {
      const res = await axiosInstance.get(`/api/v1/orders/${id}/payment-status`);
      queryClient.invalidateQueries({ queryKey: ['order-detail', id] });
      if (res.data.paymentStatus === 'PAID') {
        setPaymentNotice('Thanh toán thành công! Tiền cọc/tiền hàng đã được giữ an toàn trong ví Escrow.');
      } else {
        setDialogNotice({
          isOpen: true,
          title: 'Trạng thái thanh toán',
          message: 'Giao dịch chưa hoàn tất hoặc tiền chưa vào tài khoản. Vui lòng thử lại sau vài giây.',
          variant: 'warning',
        });
      }
    } catch {
      setDialogNotice({
        isOpen: true,
        title: 'Lỗi kiểm tra',
        message: 'Không thể kiểm tra trạng thái thanh toán lúc này. Vui lòng thử lại sau.',
        variant: 'danger',
      });
    } finally {
      setIsCheckingPayment(false);
    }
  };

  const isBuyer = Boolean(order && user && order.buyerUsername === user.username);
  const isSeller = Boolean(order && user && order.sellerUsername === user.username);
  const isAdmin = Boolean(user && (user.role === 'ROLE_ADMIN' || user.role === 'ADMIN'));
  const isPrivileged = isSeller || isAdmin;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const getStepStatus = (stepKey: OrderStatus) => {
    if (!order) return 'upcoming';
    if (order.status === 'CANCELLED' || order.status === 'REJECTED' || order.status === 'EXPIRED') {
      return 'cancelled';
    }

    if (order.status === 'COMPLETED') return 'completed';

    const orderSteps: OrderStatus[] = order.orderType === 'RENTAL'
      ? ['PENDING_SELLER', 'READY_FOR_PICKUP', 'RENTING', 'AWAITING_RETURN_DEPOSIT', 'COMPLETED']
      : ['PENDING_SELLER', 'AWAITING_DEPOSIT', 'READY_FOR_PICKUP', 'COMPLETED'];

    const currentIndex = orderSteps.indexOf(order.status);
    const stepIndex = orderSteps.indexOf(stepKey);

    if (currentIndex > stepIndex) return 'completed';
    if (currentIndex === stepIndex) return 'current';
    return 'upcoming';
  };

  const handleKeypadPress = (val: string) => {
    if (pickupCodeInput.length < 6) {
      setPickupCodeInput((prev) => prev + val);
    }
  };

  const handleKeypadClear = () => {
    setPickupCodeInput('');
    setPickupErrorMessage('');
  };

  const handleCopyCode = () => {
    if (order?.pickupCode) {
      navigator.clipboard.writeText(order.pickupCode);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-24 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-slate-900 border-t-transparent" />
        <p className="mt-3 text-xs text-[#5C5B57] font-medium">Đang tải chi tiết đơn hàng...</p>
      </div>
    );
  }

  if (isError || !order) {
    const errorStatus = (error as any)?.response?.status;
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-none border border-[#D8D6D0] text-center space-y-4">
        <div className="w-12 h-12 rounded-none bg-[#F2F1EC] text-[#5C5B57] mx-auto flex items-center justify-center">
          <AlertTriangle size={24} />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#111111]">
            {errorStatus === 403 ? 'Không có quyền truy cập' : 'Không tìm thấy đơn hàng'}
          </h2>
          <p className="text-xs text-[#5C5B57] mt-1 leading-relaxed">
            {errorStatus === 403
              ? 'Bạn không phải là người mua hoặc người bán của đơn hàng này.'
              : 'Đơn hàng không tồn tại hoặc đã bị xóa khỏi hệ thống.'}
          </p>
        </div>
        <button
          onClick={() => navigate(-1)}
          className="px-5 py-2.5 bg-[#111111] text-white rounded-none text-xs font-medium hover:bg-[#2A2A2A] transition"
        >
          Quay lại
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-6 sm:py-8 font-sans">
      <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <p role="status" className="rounded-none border border-[#D8D6D0] bg-white p-3 text-xs text-[#5C5B57]">
          Chế độ mô phỏng Smart Locker: thao tác gửi và nhận hàng chưa điều khiển thiết bị vật lý.
        </p>

        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs text-[#5C5B57]">
          <Link to="/" className="hover:text-[#111111] font-medium transition">
            Trang chủ
          </Link>
          <span>/</span>
          <Link
            to={isSeller ? '/orders/selling' : '/orders/buying'}
            className="hover:text-[#111111] font-medium transition"
          >
            {isSeller ? 'Đơn bán' : 'Đơn mua'}
          </Link>
          <span>/</span>
          <span className="text-[#111111] font-mono font-semibold">{order.orderNumber}</span>
        </nav>

        {/* Header Info Banner */}
        <div className="bg-white rounded-none border border-[#D8D6D0] p-6 shadow-[var(--shadow-card)] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold text-[#111111] tracking-tight">
                  Chi tiết đơn hàng
                </h1>
                <span className="font-mono text-xs bg-[#F2F1EC] text-[#111111] border border-[#D8D6D0] px-2.5 py-1 rounded-none font-semibold">
                  {order.orderNumber}
                </span>
              </div>
              <p className="text-xs font-mono text-[#5C5B57] mt-1">
                Khởi tạo lúc: {formatDate(order.createdAt)} · Phiên giao dịch #{order.id}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-none text-xs font-medium border border-[#D8D6D0] bg-[#FAFAF8] text-slate-700">
                {order.orderType === 'RENTAL' ? `Đơn thuê (${order.rentalDurationDays} ngày)` : 'Đơn mua đứt'}
              </span>

              {/* Escrow Payment Badge */}
              {order.paymentStatus === 'PAID' ? (
                <span className="px-2.5 py-1 rounded-none text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-[#0F6B52]" />
                  Đã thanh toán ({order.paymentMethod === 'PAYOS' ? 'VietQR PayOS' : 'Giả lập'})
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-none text-xs font-medium bg-[#F2F1EC] text-slate-700 border border-[#D8D6D0] flex items-center gap-1.5">
                  <Clock size={13} className="text-[#5C5B57]" />
                  {order.paymentStatus === 'REFUNDED' ? 'Đã hoàn tiền' : 'Chờ thanh toán'}
                </span>
              )}

              {order.status === 'EXPIRED' && (
                <span className="px-2.5 py-1 rounded-none text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                  <AlertTriangle size={13} /> Quá hạn nhận đồ
                </span>
              )}
              {order.status === 'CANCELLED' && (
                <span className="px-2.5 py-1 rounded-none text-xs font-medium bg-[#F2F1EC] text-[#5C5B57] border border-[#D8D6D0] flex items-center gap-1">
                  <XCircle size={13} /> Đã hủy đơn
                </span>
              )}
              {order.status === 'REJECTED' && (
                <span className="px-2.5 py-1 rounded-none text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1">
                  <XCircle size={13} /> Người bán từ chối
                </span>
              )}
              {order.status === 'COMPLETED' && (
                <span className="px-2.5 py-1 rounded-none text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 size={13} /> Hoàn tất giao dịch
                </span>
              )}
              {order.status === 'READY_FOR_PICKUP' && (
                <span className="px-2.5 py-1 rounded-none text-xs font-medium bg-[#111111] text-white flex items-center gap-1">
                  <Lock size={13} /> Đang ở tủ chờ nhận
                </span>
              )}
              {order.status === 'AWAITING_DEPOSIT' && (
                <span className="px-2.5 py-1 rounded-none text-xs font-medium bg-[#F2F1EC] text-[#111111] border border-[#D8D6D0] flex items-center gap-1">
                  <Package size={13} /> Chờ người bán gửi tủ
                </span>
              )}
              {order.status === 'PENDING_SELLER' && (
                <span className="px-2.5 py-1 rounded-none text-xs font-medium bg-[#F2F1EC] text-slate-700 border border-[#D8D6D0] flex items-center gap-1">
                  <Clock size={13} /> Chờ xác nhận
                </span>
              )}
              {order.status === 'RENTING' && (
                <span className="px-2.5 py-1 rounded-none text-xs font-medium bg-[#F2F1EC] text-[#111111] border border-[#D8D6D0] flex items-center gap-1">
                  <Clock size={13} /> Đang trong hạn thuê
                </span>
              )}
              {order.status === 'AWAITING_RETURN_DEPOSIT' && (
                <span className="px-2.5 py-1 rounded-none text-xs font-medium bg-[#F2F1EC] text-[#111111] border border-[#D8D6D0] flex items-center gap-1">
                  <Package size={13} /> Chờ gửi trả vào tủ
                </span>
              )}
              {order.status === 'READY_FOR_RETURN_PICKUP' && (
                <span className="px-2.5 py-1 rounded-none text-xs font-medium bg-[#111111] text-white flex items-center gap-1">
                  <Lock size={13} /> Đồ đã trả về tủ
                </span>
              )}
            </div>
          </div>

          {/* Stepper / Timeline */}
          {order.status !== 'CANCELLED' && order.status !== 'REJECTED' && order.status !== 'EXPIRED' ? (
            <div className="pt-6 border-t border-slate-100 space-y-3">
              {/* Mobile Current Step Summary Banner */}
              {(() => {
                const steps = order.orderType === 'RENTAL' ? rentalStepConfig : purchaseStepConfig;
                const orderSteps: OrderStatus[] = order.orderType === 'RENTAL'
                  ? ['PENDING_SELLER', 'READY_FOR_PICKUP', 'RENTING', 'AWAITING_RETURN_DEPOSIT', 'COMPLETED']
                  : ['PENDING_SELLER', 'AWAITING_DEPOSIT', 'READY_FOR_PICKUP', 'COMPLETED'];
                const activeIdx = order.status === 'COMPLETED' ? steps.length - 1 : Math.max(0, orderSteps.indexOf(order.status));
                const activeStep = steps[activeIdx] || steps[0];

                return (
                  <div className="sm:hidden p-3 rounded-none bg-[#FAFAF8] border border-[#D8D6D0] flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-none bg-[#111111] text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {activeIdx + 1}
                      </span>
                      <div>
                        <span className="font-bold text-[#111111] block leading-tight">
                          {activeStep.label}
                        </span>
                        <span className="text-[11px] text-[#5C5B57]">{activeStep.desc}</span>
                      </div>
                    </div>
                    <span className="text-[10px] text-[#5C5B57] font-semibold px-2 py-0.5 rounded-none bg-white border border-[#D8D6D0] shrink-0">
                      Bước {activeIdx + 1}/{steps.length}
                    </span>
                  </div>
                );
              })()}

              {/* Smooth Horizontal Track with Connecting Lines */}
              <div className="overflow-x-auto no-scrollbar py-2">
                <div className="flex items-start min-w-[500px] sm:min-w-0 justify-between relative px-2">
                  {(order.orderType === 'RENTAL' ? rentalStepConfig : purchaseStepConfig).map((s, idx, arr) => {
                    const status = getStepStatus(s.key);
                    const isLast = idx === arr.length - 1;
                    return (
                      <div key={s.key} className="flex-1 flex flex-col items-center text-center relative group">
                        {/* Connecting Line between steps */}
                        {!isLast && (
                          <div
                            className={`absolute top-4 left-1/2 w-full h-0.5 -z-0 transition-colors ${
 status === 'completed' ? 'bg-[#111111]' : 'bg-slate-200'
 }`}
                          />
                        )}

                        {/* Step Circle Node */}
                        <div
                          className={`w-8 h-8 rounded-none flex items-center justify-center font-semibold text-xs mb-2 relative z-10 transition-all ${
 status === 'completed'
 ? 'bg-[#111111] text-white '
 : status === 'current'
 ? 'border-2 border-slate-900 text-[#111111] bg-white ring-4 ring-slate-100 '
 : 'bg-[#F2F1EC] text-slate-400 border border-[#D8D6D0]'
 }`}
                        >
                          {status === 'completed' ? <Check size={14} /> : idx + 1}
                        </div>

                        {/* Step Label & Subtitle */}
                        <span
                          className={`text-xs ${
 status === 'current'
 ? 'font-bold text-[#111111]'
 : status === 'completed'
 ? 'font-medium text-[#111111]'
 : 'text-slate-400'
 }`}
                        >
                          {s.label}
                        </span>
                        <span className="text-[11px] text-[#5C5B57] mt-0.5 max-w-[110px] sm:max-w-none">{s.desc}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : order.status === 'EXPIRED' ? (
            <div className="p-4 rounded-none bg-[#FAFAF8] border border-[#D8D6D0] text-[#111111] text-xs flex items-start gap-2.5">
              <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold">Đơn hàng đã hết hạn nhận hàng:</strong>
                <span>
                  Mã PIN 6 số đã hết hiệu lực bảo mật. Kiện hàng hiện vẫn được lưu giữ an toàn bên trong ngăn tủ và chờ ban quản trị kiểm tra xử lý thu hồi trước khi giải phóng tủ.
                </span>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-none bg-[#FAFAF8] border border-[#D8D6D0] text-[#111111] text-xs flex items-start gap-2.5">
              <XCircle size={16} className="text-[#5C5B57] shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold">Giao dịch đã kết thúc:</strong>
                <span>
                  {order.rejectionReason ||
                    (order.status === 'CANCELLED'
                      ? 'Người mua đã chủ động hủy đơn hàng.'
                      : 'Người bán từ chối tiếp nhận giao dịch này.')}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* 2-Column Layout (Action-first on Mobile: Right column has order-1, Left column has order-2) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Product & Transaction Snapshot (order-2 on mobile, lg:order-1 on desktop) */}
          <div className="order-2 lg:order-1 lg:col-span-7 space-y-6">
            {/* Product Card */}
            <div className="bg-white rounded-none border border-[#D8D6D0] p-6 space-y-4">
              <h2 className="text-xs font-semibold text-[#5C5B57] uppercase tracking-wider">
                Sản phẩm giao dịch
              </h2>

              <div className="flex gap-4 items-center">
                {order.productImageUrl ? (
                  <img
                    src={getMediaUrl(order.productImageUrl)}
                    alt={order.productTitle}
                    className="w-20 h-20 object-cover rounded-none border border-[#D8D6D0] shrink-0"
                  />
                ) : (
                  <div className="w-20 h-20 bg-[#F2F1EC] rounded-none border border-[#D8D6D0] flex items-center justify-center text-slate-400 shrink-0">
                    <ImageOff size={24} />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/marketplace/${order.productId}`}
                    className="text-base font-semibold text-[#111111] hover:text-[#5C5B57] transition block truncate"
                  >
                    {order.productTitle}
                  </Link>
                  <div className="text-xl font-bold text-[#111111] mt-1">
                    {formatPrice(order.priceSnapshot)}
                  </div>
                  <span className="text-[11px] text-[#5C5B57] block mt-0.5">
                    Giá niêm yết tại thời điểm tạo đơn (Snapshot bảo lưu)
                  </span>
                </div>
              </div>

              {/* Rental Breakdown Card */}
              {order.orderType === 'RENTAL' && (
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#111111] uppercase tracking-wider flex items-center gap-1.5">
                      <Clock size={14} className="text-[#5C5B57]" /> Gói thuê qua Smart Locker
                    </span>
                    <span className="px-2 py-0.5 rounded-none text-[11px] font-medium bg-[#F2F1EC] text-slate-700 border border-[#D8D6D0]">
                      {order.rentalDurationDays} ngày thuê
                    </span>
                  </div>

                  {isBuyer ? (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-3 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] space-y-1">
                        <span className="text-[#5C5B57] block">Đơn giá thuê theo ngày</span>
                        <strong className="text-[#111111] font-bold block text-sm">
                          {order.rentalDurationDays && order.rentalDurationDays > 0
                            ? formatPrice(Math.round((order.priceSnapshot || 0) / order.rentalDurationDays))
                            : formatPrice(order.priceSnapshot || 0)}
                          /ngày
                        </strong>
                      </div>
                      <div className="p-3 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] space-y-1">
                        <span className="text-[#5C5B57] block">Tiền cọc bảo đảm</span>
                        <strong className="text-[#111111] font-bold block text-sm">
                          {formatPrice(order.depositAmount || 0)}
                        </strong>
                        <span className="text-[10px] text-[#0F6B52] font-medium block">
                          Hoàn trả 100% khi trả đồ đúng hạn
                        </span>
                      </div>
                      <div className="p-3 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] space-y-1">
                        <span className="text-[#5C5B57] block">Tổng tiền thuê ({order.rentalDurationDays} ngày)</span>
                        <strong className="text-[#111111] font-bold block text-sm">
                          {formatPrice(order.priceSnapshot || 0)}
                        </strong>
                      </div>
                      <div className="p-3 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] space-y-1">
                        <span className="text-[#5C5B57] block">Tổng thanh toán ký quỹ</span>
                        <strong className="text-[#111111] font-bold block text-sm">
                          {formatPrice(order.totalAmount || ((order.priceSnapshot || 0) + (order.depositAmount || 0)))}
                        </strong>
                        <span className="text-[10px] text-[#5C5B57] block">
                          Tiền thuê + cọc bảo đảm
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-3 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] space-y-1">
                        <span className="text-[#5C5B57] block">Tổng tiền thuê ({order.rentalDurationDays} ngày)</span>
                        <strong className="text-[#111111] font-bold block text-sm">
                          {formatPrice(order.priceSnapshot || 0)}
                        </strong>
                      </div>
                      <div className="p-3 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] space-y-1">
                        <span className="text-[#5C5B57] block">Tiền cọc khách ký quỹ</span>
                        <strong className="text-[#111111] font-bold block text-sm">
                          {formatPrice(order.depositAmount || 0)}
                        </strong>
                        <span className="text-[10px] text-[#5C5B57] block">
                          CampusHub bảo lưu, hoàn trả khách khi xong
                        </span>
                      </div>
                      <div className="p-3 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] space-y-1">
                        <span className="text-[#5C5B57] block">Phí dịch vụ nền tảng</span>
                        <strong className="text-slate-700 font-medium block">
                          {formatPrice(order.platformFee || 0)}
                        </strong>
                      </div>
                      <div className="p-3 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] space-y-1">
                        <span className="text-[#5C5B57] block">Thực nhận người cho thuê</span>
                        <strong className="text-[#111111] font-bold block text-sm">
                          {formatPrice((order.sellerPayout || 0) + (order.compensation || 0))}
                        </strong>
                        <span className="text-[10px] text-[#0F6B52] font-medium block">
                          Cộng vào ví khi hoàn tất
                        </span>
                      </div>
                    </div>
                  )}

                  {(order.pickedUpAt || order.dueReturnAt) && (
                    <div className="p-3 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] text-xs space-y-1 text-slate-700">
                      {order.pickedUpAt && (
                        <div>
                          Thời điểm nhận đồ & kích hoạt:{' '}
                          <strong className="font-semibold text-[#111111]">{formatDate(order.pickedUpAt)}</strong>
                        </div>
                      )}
                      {order.dueReturnAt && (
                        <div>
                          Hạn chót hoàn trả vào tủ:{' '}
                          <strong className="font-semibold text-[#111111]">{formatDate(order.dueReturnAt)}</strong>
                        </div>
                      )}
                    </div>
                  )}

                  {order.returnLockerName && (
                    <div className="p-3 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] text-xs text-[#111111] flex justify-between items-center">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider block text-[#5C5B57]">
                          Tủ Locker hoàn trả
                        </span>
                        <strong className="block text-sm text-[#111111]">{order.returnLockerName}</strong>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] text-[#5C5B57] block">Ngăn tủ</span>
                        <span className="text-base font-bold font-mono text-[#111111]">
                          {order.returnCompartmentCode || 'Đang cấp'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Seller Financial Settlement for Purchase */}
              {isPrivileged && order.orderType === 'PURCHASE' && (
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <span className="text-xs font-semibold text-[#111111] uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-[#5C5B57]" /> Quyết toán người bán
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-3 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] space-y-1">
                      <span className="text-[#5C5B57] block">Phí dịch vụ nền tảng</span>
                      <strong className="text-slate-700 font-medium block">
                        {formatPrice(order.platformFee || 0)}
                      </strong>
                    </div>
                    <div className="p-3 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] space-y-1">
                      <span className="text-[#5C5B57] block">Thực nhận người bán</span>
                      <strong className="text-[#111111] font-bold block text-sm">
                        {formatPrice(order.sellerPayout || 0)}
                      </strong>
                      <span className="text-[10px] text-[#0F6B52] font-medium block">
                        Cộng vào ví khi người mua nhận hàng
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Counterparties */}
              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3 rounded-none bg-[#FAFAF8] border border-[#D8D6D0] min-w-0">
                  <span className="text-[11px] text-slate-400 block">Người bán</span>
                  <strong className="text-[#111111] font-semibold block truncate">{order.sellerFullName}</strong>
                  <span className="text-[#5C5B57] font-mono text-[11px] block truncate">@{order.sellerUsername}</span>
                </div>
                <div className="p-3 rounded-none bg-[#FAFAF8] border border-[#D8D6D0] min-w-0">
                  <span className="text-[11px] text-slate-400 block">Người mua</span>
                  <strong className="text-[#111111] font-semibold block truncate">{order.buyerFullName}</strong>
                  <span className="text-[#5C5B57] font-mono text-[11px] block truncate">@{order.buyerUsername}</span>
                </div>
              </div>
            </div>

            {/* Smart Locker Location & Station Details */}
            <div className="bg-white rounded-none border border-[#D8D6D0] p-6 space-y-4">
              <h2 className="text-xs font-semibold text-[#5C5B57] uppercase tracking-wider flex items-center gap-1.5">
                <MapPin size={14} className="text-[#5C5B57]" />
                Địa điểm Smart Locker
              </h2>

              {order.lockerName ? (
                <div className="space-y-3">
                  <div className="p-4 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] space-y-1">
                    <div className="text-sm font-semibold text-[#111111]">{order.lockerName}</div>
                    <div className="text-xs text-[#5C5B57]">{order.lockerLocation}</div>
                    <div className="text-[11px] font-mono text-slate-400 pt-0.5">
                      Mã trạm tủ: {order.lockerCode}
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-[#FAFAF8] border border-[#D8D6D0] rounded-none">
                    <div>
                      <span className="text-[11px] font-semibold text-[#5C5B57] uppercase tracking-wider block">
                        Ngăn tủ chỉ định
                      </span>
                      <span className="text-xl font-bold text-[#111111] font-mono">
                        {order.compartmentCode || 'Đang cấp'}
                      </span>
                    </div>
                    <div className="w-10 h-10 rounded-none bg-white border border-[#D8D6D0] flex items-center justify-center text-slate-700">
                      <Lock size={18} />
                    </div>
                  </div>

                  {(order.depositWeightKg != null || order.pickupWeightKg != null || order.returnWeightKg != null) && (
                    <div className="p-3.5 bg-[#FAFAF8] border border-[#D8D6D0] text-xs space-y-1">
                      <span className="text-[11px] font-semibold text-[#5C5B57] uppercase tracking-wider block">
                        Trọng lượng cảm biến HX711
                      </span>
                      <div className="flex flex-wrap gap-3 font-mono text-[#111111]">
                        {order.depositWeightKg != null && <span>Gửi: {order.depositWeightKg.toFixed(2)} kg</span>}
                        {order.pickupWeightKg != null && <span>Nhận: {order.pickupWeightKg.toFixed(2)} kg</span>}
                        {order.returnWeightKg != null && <span>Trả: {order.returnWeightKg.toFixed(2)} kg</span>}
                      </div>
                    </div>
                  )}

                  {order.weightAnomalyFlagged && (
                    <div className="p-3.5 bg-red-50 border border-red-300 text-red-800 text-xs flex items-start gap-2">
                      <AlertTriangle size={16} className="shrink-0 mt-0.5 text-red-600" />
                      <div>
                        <div className="font-bold">Cảnh báo bất thường trọng lượng</div>
                        <div>{order.weightAnomalyReason || 'Trọng lượng đo được lệch so với lúc gửi đồ.'}</div>
                      </div>
                    </div>
                  )}

                  {['AWAITING_DEPOSIT', 'READY_FOR_PICKUP', 'AWAITING_RETURN_DEPOSIT', 'READY_FOR_RETURN_PICKUP'].includes(order.status) && (
                    <div className="p-4 bg-slate-900 text-white border border-slate-700 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                            Mã mở tủ Offline (khi tủ mất mạng)
                          </div>
                          <div className="text-[11px] text-slate-300">
                            Dùng trên bàn phím trạm tủ (phím [#]) nếu tủ không có Wi-Fi.
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => offlineOtpMutation.mutate()}
                          disabled={offlineOtpMutation.isPending}
                          className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold shrink-0 disabled:opacity-50"
                        >
                          {offlineOtpMutation.isPending ? 'Đang tạo...' : 'Lấy mã Offline OTP'}
                        </button>
                      </div>

                      {offlineOtpError && (
                        <div className="text-xs text-red-300 bg-red-950/60 border border-red-500/40 p-2">
                          {offlineOtpError}
                        </div>
                      )}

                      {offlineOtp && (
                        <div className="bg-slate-950 border border-amber-400/50 p-3 text-center space-y-2">
                          <div className="flex items-center justify-center gap-3">
                            <span className="text-2xl font-mono font-extrabold tracking-widest text-amber-300 select-all">
                              {offlineOtp.code}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(offlineOtp.code);
                                setOfflineOtpCopied(true);
                              }}
                              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs inline-flex items-center gap-1"
                            >
                              {offlineOtpCopied ? <Check size={12} /> : <Copy size={12} />}
                              {offlineOtpCopied ? 'Đã chép' : 'Chép'}
                            </button>
                          </div>
                          <div className="text-[11px] text-slate-300">
                            Ngăn <strong>{offlineOtp.compartmentCode}</strong> • Còn hiệu lực:{' '}
                            <strong className="text-amber-300">{offlineCountdown}s</strong>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-8 text-center bg-[#FAFAF8] rounded-none text-slate-400 text-xs">
                  Ngăn tủ sẽ được tự động phân bổ ngay sau khi người bán xác nhận đơn hàng.
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Keypad Terminal, Actions & Secret PIN (order-1 on mobile, lg:order-2 on desktop) */}
          <div className="order-1 lg:order-2 lg:col-span-5 space-y-6">
            {/* ESCROW & PAYMENT CARD */}
            {order.paymentStatus === 'PAID' ? (
              <div className="bg-white rounded-none border border-[#D8D6D0] p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-none bg-[#111111] text-white flex items-center justify-center shrink-0">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C5B57] block">
                      Ký quỹ bảo chứng (Escrow)
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-[#111111]">
                      Tiền cọc & tiền hàng đã được giữ an toàn
                    </h3>
                  </div>
                </div>

                <div className="p-4 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] text-xs space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="text-[#5C5B57]">Tổng tiền ký quỹ:</span>
                    <strong className="text-base font-bold text-[#111111]">
                      {formatPrice(order.totalAmount || (order.priceSnapshot + (order.depositAmount || 0)))}
                    </strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#5C5B57]">Phương thức:</span>
                    <span className="font-semibold text-[#111111]">
                      {order.paymentMethod === 'PAYOS' ? 'VietQR (Cổng PayOS)' : 'Thanh toán giả lập (Demo)'}
                    </span>
                  </div>
                  {order.paymentPaidAt && (
                    <div className="flex justify-between items-center">
                      <span className="text-[#5C5B57]">Thời điểm thanh toán:</span>
                      <span className="text-slate-700">{formatDate(order.paymentPaidAt)}</span>
                    </div>
                  )}
                  {order.payosOrderCode && (
                    <div className="flex justify-between items-center">
                      <span className="text-[#5C5B57]">Mã đơn PayOS:</span>
                      <span className="font-mono text-slate-700">{order.payosOrderCode}</span>
                    </div>
                  )}
                </div>

                <div className="text-[11px] text-[#5C5B57] bg-[#FAFAF8] p-3 rounded-none border border-[#D8D6D0] flex items-start gap-2.5">
                  <CheckCircle size={15} className="text-[#5C5B57] shrink-0 mt-0.5" />
                  <span>
                    Khoản tiền đang được giữ trong quỹ bảo chứng của CampusHub và chỉ giải ngân cho người bán sau khi đơn hàng hoàn tất đúng quy trình.
                  </span>
                </div>
              </div>
            ) : order.paymentStatus === 'REFUNDED' ? (
              <p className="text-sm">Đã hoàn tiền vào ví người mua.</p>
            ) : ['CANCELLED', 'REJECTED', 'EXPIRED'].includes(order.status) ? (
              <p className="text-sm">Đơn đã đóng. Không chuyển tiền cho đơn này.</p>
            ) : isBuyer ? (
              <div className="bg-white rounded-none border border-[#D8D6D0] p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-none bg-[#F2F1EC] text-slate-700 flex items-center justify-center shrink-0">
                      <CreditCard size={20} />
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C5B57] block">
                        Ký quỹ thanh toán (Escrow)
                      </span>
                      <h3 className="text-sm sm:text-base font-bold text-[#111111]">
                        Thanh toán cọc / tiền hàng
                      </h3>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-400 block">Cần thanh toán</span>
                    <span className="text-base sm:text-lg font-bold text-[#111111]">
                      {formatPrice(order.totalAmount || (order.priceSnapshot + (order.depositAmount || 0)))}
                    </span>
                  </div>
                </div>

                {paymentNotice && (
                  <div className="p-3 bg-[#F2F1EC] border border-[#D8D6D0] rounded-none text-xs text-slate-700 flex items-center justify-between">
                    <span>{paymentNotice}</span>
                    <button onClick={() => setPaymentNotice(null)} className="text-slate-400 hover:text-slate-700">
                      <X size={14} />
                    </button>
                  </div>
                )}

                {/* 2-Stream Selector Tabs */}
                {isSimulationAllowed ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-1 bg-[#F2F1EC] rounded-none">
                    <button
                      type="button"
                      onClick={() => setSelectedPaymentMethod('PAYOS')}
                      className={`py-2 px-3 rounded-none text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
 selectedPaymentMethod === 'PAYOS'
 ? 'bg-white text-[#111111] '
 : 'text-[#5C5B57] hover:text-[#111111]'
 }`}
                    >
                      <QrCode size={14} /> Quét VietQR (PayOS)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPaymentMethod('MOCK')}
                      className={`py-2 px-3 rounded-none text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
 selectedPaymentMethod === 'MOCK'
 ? 'bg-white text-[#111111] '
 : 'text-[#5C5B57] hover:text-[#111111]'
 }`}
                    >
                      <Zap size={14} /> Giả lập tức thì
                    </button>
                  </div>
                ) : (
                  <div className="p-2.5 bg-[#F2F1EC] rounded-none text-xs font-semibold text-[#111111] flex items-center justify-center gap-1.5">
                    <QrCode size={14} /> Thanh toán VietQR qua cổng PayOS
                  </div>
                )}

                {/* Stream 1: VietQR PayOS */}
                {selectedPaymentMethod === 'PAYOS' && (
                  <div className="space-y-4 pt-1">
                    {qrPayload || checkoutUrl || demoPayment ? (
                      <div className="text-center space-y-3 bg-[#FAFAF8] p-4 rounded-none border border-[#D8D6D0]">
                        {qrPayload && (
                          <div className="relative inline-block">
                            <QRCodeSVG value={qrPayload} size={208} marginSize={4}
                              title="VietQR PayOS" className="mx-auto max-w-full h-auto" />
                            <div className="text-[11px] font-medium text-[#5C5B57] mt-2 flex items-center justify-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 inline-block" />
                              Quét bằng ứng dụng ngân hàng bất kỳ
                            </div>
                          </div>
                        )}

                        <div className="text-xs text-[#5C5B57] space-y-1.5 text-left bg-white p-3.5 rounded-none border border-[#D8D6D0]">
                          <div className="flex justify-between">
                            <span className="text-[#5C5B57]">Số tiền:</span>
                            <strong className="text-[#111111] font-bold">
                              {formatPrice(order.totalAmount || (order.priceSnapshot + (order.depositAmount || 0)))}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C5B57]">Mã đơn PayOS:</span>
                            <span className="font-mono text-[#111111] font-medium">{paymentStatusInfo?.payosOrderCode}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-100">
                            {demoPayment ? 'Đang mô phỏng. Không chuyển tiền thật.' : 'Trạng thái sẽ cập nhật khi PayOS xác nhận thanh toán.'}
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          {checkoutUrl && (
                            <a
                              href={checkoutUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 py-2.5 px-3 bg-[#111111] hover:bg-[#2A2A2A] text-white font-medium rounded-none text-xs transition flex items-center justify-center gap-1.5"
                            >
                              <ExternalLink size={14} /> Mở cổng thanh toán PayOS
                            </a>
                          )}
                          <button
                            type="button"
                            disabled={isCheckingPayment}
                            onClick={handleManualCheckPayment}
                            className="py-2.5 px-4 bg-white hover:bg-[#FAFAF8] text-slate-700 font-medium border border-[#D8D6D0] rounded-none text-xs transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                          >
                            <RefreshCw size={13} className={isCheckingPayment ? 'animate-spin' : ''} />
                            Kiểm tra kết quả
                          </button>
                        </div>

                        {/* Demo helper button when running locally */}
                        {isSimulationAllowed && (
                          <div className="pt-2 border-t border-[#D8D6D0]">
                            <button
                              type="button"
                              disabled={simulatePayOSSuccessMutation.isPending}
                              onClick={() => simulatePayOSSuccessMutation.mutate()}
                              className="w-full py-2 bg-white hover:bg-[#F2F1EC] text-slate-700 border border-[#D8D6D0] font-medium rounded-none text-xs transition flex items-center justify-center gap-1.5"
                            >
                              <CheckCircle2 size={13} className="text-[#5C5B57]" />
                              {simulatePayOSSuccessMutation.isPending ? 'Đang kích hoạt...' : 'Mô phỏng thanh toán thành công (Test Webhook)'}
                            </button>
                            <span className="text-[10px] text-slate-400 block mt-1">
                              Dành cho kiểm thử cục bộ khi chưa cấu hình Webhook public domain
                            </span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-xs text-[#5C5B57] leading-relaxed">
                          Tạo mã VietQR và quét bằng ứng dụng ngân hàng để thanh toán đơn hàng.
                        </p>
                        <button
                          type="button"
                          disabled={payMutation.isPending}
                          onClick={() => payMutation.mutate('PAYOS')}
                          className="w-full py-3 bg-[#111111] hover:bg-[#2A2A2A] text-white font-medium rounded-none text-xs sm:text-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          {payMutation.isPending ? (
                            <span>Đang kết nối PayOS...</span>
                          ) : (
                            <>
                              <QrCode size={16} /> Tạo mã thanh toán VietQR (PayOS)
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Stream 2: Mock Simulated Payment */}
                {isSimulationAllowed && selectedPaymentMethod === 'MOCK' && (
                  <div className="space-y-4 pt-1">
                    <div className="p-3.5 bg-[#FAFAF8] border border-[#D8D6D0] rounded-none text-xs text-[#5C5B57] space-y-1">
                      <strong className="block font-semibold text-[#111111]">Chế độ giả lập (Demo Testing):</strong>
                      <span>
                        Hệ thống sẽ ngay lập tức ghi nhận đơn hàng đã thanh toán và chuyển trạng thái tiền cọc vào quỹ ký quỹ mà không cần chuyển khoản thực tế.
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={payMutation.isPending}
                      onClick={() => payMutation.mutate('MOCK')}
                      className="w-full py-3 bg-[#111111] hover:bg-[#2A2A2A] text-white font-medium rounded-none text-xs sm:text-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {payMutation.isPending ? (
                        <span>Đang xử lý giả lập...</span>
                      ) : (
                        <>
                          <CheckCircle2 size={16} /> Xác nhận thanh toán ngay (Giả lập)
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            ) : isSeller ? (
              <div className="bg-[#FAFAF8] rounded-none border border-[#D8D6D0] p-5 text-xs text-[#5C5B57] space-y-2">
                <div className="flex items-center gap-2 font-semibold text-[#111111] text-sm">
                  <Clock size={16} className="text-[#5C5B57]" />
                  Chờ người mua ký quỹ thanh toán
                </div>
                <p className="leading-relaxed">
                  Người mua đang thực hiện thanh toán tiền cọc/tiền hàng vào quỹ bảo chứng CampusHub. Bạn sẽ nhận được thông báo để gửi đồ vào tủ ngay khi tiền được bảo đảm an toàn.
                </p>
              </div>
            ) : null}

            {/* Buyer Pickup Terminal Flow */}
            {order.status === 'READY_FOR_PICKUP' && (
              <div className="bg-[#111111] text-white rounded-none p-6 border border-slate-800 space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Radio size={16} className="text-slate-400" />
                    <span className="text-xs uppercase font-semibold tracking-wider text-slate-300">
                      Smart Locker Terminal
                    </span>
                    <span className="px-1.5 py-0.5 text-[9px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-none">
                      MÔ PHỎNG
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 text-[10px] font-semibold bg-white/10 text-slate-200 border border-white/15 rounded-none">
                    SẴN SÀNG LẤY ĐỒ
                  </span>
                </div>

                {/* Smart Locker Pickup Hero Pass */}
                {isBuyer && order.pickupCode && (
                  <div className="bg-slate-950/90 rounded-none p-5 border-2 border-emerald-500/50 text-center space-y-3">
                    {/* Header Info */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-400 font-bold uppercase tracking-wider pb-2 border-b border-emerald-500/20">
                      <div className="flex items-center gap-1.5 truncate">
                        <Lock size={14} className="text-emerald-400 shrink-0" />
                        <span className="truncate">
                          {order.lockerName ? `${order.lockerName.toUpperCase()} • NGĂN ${order.compartmentCode || 'CHỈ ĐỊNH'}` : 'THẺ NHẬN ĐỒ SMART LOCKER'}
                        </span>
                      </div>
                      {order.pickupDeadline && (
                        <span className="text-[10px] text-slate-400 font-normal shrink-0">
                          Hạn chót: {formatDate(order.pickupDeadline)}
                        </span>
                      )}
                    </div>

                    {/* PIN Hero Display */}
                    <div className="py-1">
                      <span className="text-[11px] text-slate-400 font-medium uppercase tracking-wider block mb-1">
                        Mã PIN lấy đồ bảo mật
                      </span>
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        <span className="text-4xl font-mono tracking-widest font-extrabold text-emerald-400 select-all">
                          {order.pickupCode}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyCode}
                          className="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-none text-xs font-semibold transition flex items-center gap-1.5 min-h-[38px] active:scale-95"
                          title="Sao chép mã PIN"
                          aria-label="Sao chép mã PIN"
                        >
                          {isCopied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                          <span>{isCopied ? 'Đã sao chép' : 'Sao chép'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Instructions */}
                    <div className="bg-white/5 rounded-none p-2.5 text-[11px] text-slate-300 flex items-center justify-center gap-2 border border-white/5">
                      <KeyRound size={13} className="text-emerald-400 shrink-0" />
                      <span>Đến trước màn hình trạm tủ, chọn <strong>"Lấy đồ"</strong> và nhập mã PIN 6 số này.</span>
                    </div>
                  </div>
                )}

                {/* Keypad Touch Screen Simulator */}
                <div className="bg-black/30 rounded-none p-4 border border-white/10 space-y-4">
                  <div className="text-center space-y-1.5">
                    <span className="text-[11px] text-slate-400">
                      Màn hình cảm ứng trạm tủ Locker
                    </span>
                    <div className="bg-slate-950 border border-slate-700/60 rounded-none p-3 font-mono text-center">
                      <span className="text-2xl font-bold tracking-widest text-white">
                        {pickupCodeInput || '------'}
                      </span>
                    </div>
                    {pickupErrorMessage && (
                      <div className="text-xs text-rose-400 font-medium flex items-center justify-center gap-1 pt-1">
                        <AlertTriangle size={13} /> {pickupErrorMessage}
                      </div>
                    )}
                  </div>

                  {/* Buttons */}
                  <div className="grid grid-cols-3 gap-2 max-w-[220px] mx-auto">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                      <button
                        key={digit}
                        type="button"
                        onClick={() => handleKeypadPress(digit)}
                        className="py-2.5 bg-white/10 hover:bg-white/15 active:bg-white/25 rounded-none font-mono text-base font-semibold transition text-white"
                        aria-label={`Phím số ${digit}`}
                      >
                        {digit}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handleKeypadClear}
                      className="py-2.5 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white rounded-none text-xs font-medium transition"
                      aria-label="Xóa mã PIN đã nhập"
                    >
                      Xóa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleKeypadPress('0')}
                      className="py-2.5 bg-white/10 hover:bg-white/15 rounded-none font-mono text-base font-semibold text-white transition"
                      aria-label="Phím số 0"
                    >
                      0
                    </button>
                    <button
                      type="button"
                      disabled={pickupCodeInput.length !== 6 || pickupMutation.isPending}
                      onClick={() => pickupMutation.mutate(pickupCodeInput)}
                      className="py-2.5 bg-white text-[#111111] hover:bg-[#F2F1EC] rounded-none text-xs font-semibold disabled:opacity-30 transition"
                      aria-label="Xác nhận mở tủ bằng mã PIN"
                    >
                      {pickupMutation.isPending ? '...' : 'OK'}
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={pickupCodeInput.length !== 6 || pickupMutation.isPending}
                    onClick={() => pickupMutation.mutate(pickupCodeInput)}
                    className="w-full py-3 bg-white text-[#111111] hover:bg-[#F2F1EC] font-semibold rounded-none transition text-xs sm:text-sm disabled:opacity-30 flex items-center justify-center gap-2"
                    aria-label="Xác nhận mở tủ lấy hàng"
                  >
                    {pickupMutation.isPending ? (
                      <span>Đang mở chốt khóa ngăn tủ...</span>
                    ) : (
                      <>
                        <KeyRound size={16} /> Xác nhận mở ngăn tủ lấy hàng
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Rental Active: Renting Period State */}
            {order.status === 'RENTING' && (
              <div className="bg-white rounded-none border border-[#D8D6D0] p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-none bg-[#F2F1EC] text-slate-700 flex items-center justify-center shrink-0">
                    <Clock size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#111111]">Đang trong thời gian thuê</h3>
                    <p className="text-xs text-[#5C5B57]">
                      Gói thuê {order.rentalDurationDays} ngày • Hạn trả:{' '}
                      <strong className="text-[#111111] font-semibold">{formatDate(order.dueReturnAt)}</strong>
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] text-xs space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[#5C5B57]">Bắt đầu tính thời hạn:</span>
                    <strong className="text-[#111111] font-medium">{formatDate(order.pickedUpAt)}</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#5C5B57]">Hạn chót hoàn trả:</span>
                    <strong className="text-[#111111] font-bold">{formatDate(order.dueReturnAt)}</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#5C5B57]">Tiền cọc bảo đảm:</span>
                    <strong className="text-[#111111] font-bold">{formatPrice(order.depositAmount || 0)}</strong>
                  </div>
                </div>

                {isBuyer ? (
                  <div className="space-y-3">
                    <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-none text-xs space-y-1">
                      <div className="font-semibold text-amber-900 flex items-center gap-1.5">
                        <Clock size={14} className="text-amber-700 shrink-0" />
                        Trả trước thời hạn &amp; địa điểm trạm tủ
                      </div>
                      <p className="text-amber-800 leading-relaxed text-[11px]">
                        Bạn có thể hoàn trả đồ thuê bất cứ lúc nào trước hạn chót. Theo quy định, đồ thuê phải gửi trả về đúng trạm tủ ban đầu (<strong>{order.lockerName || 'Trạm Smart Locker ban đầu'}</strong>). Hệ thống sẽ tự động cấp một ngăn trống tại trạm này khi bạn xác nhận.
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        if (order.lockerId) {
                          setSelectedReturnLockerId(String(order.lockerId));
                        }
                        setIsReturnModalOpen(true);
                      }}
                      className="w-full py-3 bg-[#111111] hover:bg-[#2A2A2A] text-white font-medium rounded-none text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <RotateCcw size={16} /> Hoàn trả đồ thuê (Trả trước hạn / Đúng hạn)
                    </button>
                  </div>
                ) : (
                  <div className="p-3 bg-[#FAFAF8] rounded-none text-xs text-[#5C5B57] text-center space-y-1">
                    <p className="font-medium text-[#111111]">Người thuê đang sử dụng sản phẩm</p>
                    <p className="text-[11px] text-[#5C5B57]">
                      Sản phẩm sẽ được gửi trả về đúng trạm tủ ban đầu (<strong>{order.lockerName || 'Smart Locker'}</strong>). Bạn sẽ nhận được mã PIN lấy lại đồ ngay sau khi người thuê hoàn tất gửi tủ.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Buyer Deposit Return Item Into Locker */}
            {order.status === 'AWAITING_RETURN_DEPOSIT' && (
              <div className="bg-white rounded-none border border-[#D8D6D0] p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-none bg-[#F2F1EC] text-slate-700 flex items-center justify-center shrink-0">
                    <RotateCcw size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#111111]">Gửi trả đồ vào Smart Locker</h3>
                    <p className="text-xs text-[#5C5B57]">
                      Vui lòng mang đồ tới trạm tủ đã chỉ định để trả
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] text-xs space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-[#5C5B57]">Trạm tủ trả đồ:</span>
                    <strong className="text-[#111111] font-semibold">{order.returnLockerName}</strong>
                  </div>
                  {order.returnLockerLocation && (
                    <div className="text-[#5C5B57] text-[11px]">{order.returnLockerLocation}</div>
                  )}
                  <div className="flex justify-between items-center pt-1.5 border-t border-[#D8D6D0]">
                    <span className="text-[#5C5B57] font-medium">Ngăn tủ chỉ định:</span>
                    <strong className="text-[#111111] font-mono text-base font-bold">
                      {order.returnCompartmentCode}
                    </strong>
                  </div>
                </div>

                {isBuyer ? (
                  <button
                    disabled={depositReturnMutation.isPending}
                    onClick={() => depositReturnMutation.mutate()}
                    className="w-full py-3 bg-[#111111] hover:bg-[#2A2A2A] text-white font-medium rounded-none text-xs sm:text-sm transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {depositReturnMutation.isPending ? (
                      <span>Đang mở tủ và xác nhận trả đồ...</span>
                    ) : (
                      <>
                        <Lock size={15} /> Xác nhận đã đặt đồ vào ngăn {order.returnCompartmentCode}
                      </>
                    )}
                  </button>
                ) : (
                  <div className="p-3 bg-[#FAFAF8] rounded-none text-xs text-[#5C5B57] text-center">
                    Người thuê đã chỉ định trạm tủ và đang thực hiện gửi đồ trả lại ngăn tủ.
                  </div>
                )}
              </div>
            )}

            {/* Seller Return Pickup Terminal Flow */}
            {order.status === 'READY_FOR_RETURN_PICKUP' && (
              <div className="bg-[#111111] text-white rounded-none p-6 border border-slate-800 space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Radio size={16} className="text-slate-400" />
                    <span className="text-xs uppercase font-semibold tracking-wider text-slate-300">
                      Locker Return Terminal
                    </span>
                    <span className="px-1.5 py-0.5 text-[9px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-none">
                      MÔ PHỎNG
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 text-[10px] font-semibold bg-white/10 text-slate-200 border border-white/15 rounded-none">
                    SẴN SÀNG NHẬN LẠI ĐỒ
                  </span>
                </div>

                {/* Smart Locker Return Pickup Hero Pass for Seller */}
                {isSeller && (order.pickupCode || order.returnPickupCode) && (
                  <div className="bg-slate-950/90 rounded-none p-5 border-2 border-emerald-500/50 text-center space-y-3">
                    {/* Header Info */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-400 font-bold uppercase tracking-wider pb-2 border-b border-emerald-500/20">
                      <div className="flex items-center gap-1.5 truncate">
                        <Lock size={14} className="text-emerald-400 shrink-0" />
                        <span className="truncate">
                          {order.returnLockerName ? `${order.returnLockerName.toUpperCase()} • NGĂN ${order.returnCompartmentCode || 'CHỈ ĐỊNH'}` : 'THẺ NHẬN LẠI ĐỒ'}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-normal shrink-0">
                        Đồ đã được hoàn trả
                      </span>
                    </div>

                    {/* PIN Hero Display */}
                    <div className="py-1">
                      <span className="text-[11px] text-slate-400 font-medium uppercase tracking-wider block mb-1">
                        Mã PIN lấy lại đồ (6 chữ số)
                      </span>
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        <span className="text-4xl font-mono tracking-widest font-extrabold text-emerald-400 select-all">
                          {order.pickupCode || order.returnPickupCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const code = order.pickupCode || order.returnPickupCode;
                            if (code) {
                              navigator.clipboard.writeText(code);
                              setIsCopied(true);
                              setTimeout(() => setIsCopied(false), 2000);
                            }
                          }}
                          className="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-none text-xs font-semibold transition flex items-center gap-1.5 min-h-[38px] active:scale-95"
                          title="Sao chép mã PIN"
                          aria-label="Sao chép mã PIN"
                        >
                          {isCopied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                          <span>{isCopied ? 'Đã sao chép' : 'Sao chép'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Instructions */}
                    <div className="bg-white/5 rounded-none p-2.5 text-[11px] text-slate-300 flex items-center justify-center gap-2 border border-white/5">
                      <KeyRound size={13} className="text-emerald-400 shrink-0" />
                      <span>Đến trước màn hình trạm tủ, chọn <strong>"Lấy đồ"</strong> và nhập mã PIN 6 số này để nhận lại sản phẩm.</span>
                    </div>
                  </div>
                )}

                {/* Buyer waiting notice */}
                {isBuyer && (
                  <div className="p-4 bg-white/5 rounded-none border border-white/10 text-center space-y-2 text-xs">
                    <p className="text-slate-200 font-semibold">
                      Bạn đã hoàn trả đồ vào ngăn {order.returnCompartmentCode} tại tủ {order.returnLockerName}!
                    </p>
                    <p className="text-slate-400">
                      Chờ chủ đồ nhận lại và kiểm tra. Thời gian chờ nhận không tính vào hạn trả của bạn.
                    </p>
                  </div>
                )}

                {/* Keypad Touch Screen Simulator for Seller */}
                {isSeller && (
                  <div className="bg-black/30 rounded-none p-4 border border-white/10 space-y-4">
                    <div className="text-center space-y-1.5">
                      <span className="text-[11px] text-slate-400">
                        Màn hình cảm ứng tại trạm {order.returnLockerName}
                      </span>
                      <div className="bg-slate-950 border border-slate-700/60 rounded-none p-3 font-mono text-center">
                        <span className="text-2xl font-bold tracking-widest text-white">
                          {pickupCodeInput || '------'}
                        </span>
                      </div>
                      {pickupErrorMessage && (
                        <div className="text-xs text-rose-400 font-medium flex items-center justify-center gap-1 pt-1">
                          <AlertTriangle size={13} /> {pickupErrorMessage}
                        </div>
                      )}
                    </div>

                    {/* Keypad Buttons */}
                    <div className="grid grid-cols-3 gap-2 max-w-[220px] mx-auto">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                        <button
                          key={digit}
                          type="button"
                          onClick={() => handleKeypadPress(digit)}
                          className="py-2.5 bg-white/10 hover:bg-white/15 active:bg-white/25 rounded-none font-mono text-base font-semibold transition text-white"
                          aria-label={`Phím số ${digit}`}
                        >
                          {digit}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={handleKeypadClear}
                        className="py-2.5 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white rounded-none text-xs font-medium transition"
                        aria-label="Xóa mã PIN đã nhập"
                      >
                        Xóa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleKeypadPress('0')}
                        className="py-2.5 bg-white/10 hover:bg-white/15 rounded-none font-mono text-base font-semibold text-white transition"
                        aria-label="Phím số 0"
                      >
                        0
                      </button>
                      <button
                        type="button"
                        disabled={pickupCodeInput.length !== 6 || pickupReturnMutation.isPending}
                        onClick={() => pickupReturnMutation.mutate(pickupCodeInput)}
                        className="py-2.5 bg-white text-[#111111] hover:bg-[#F2F1EC] rounded-none text-xs font-semibold disabled:opacity-30 transition"
                        aria-label="Xác nhận mở tủ bằng mã PIN"
                      >
                        {pickupReturnMutation.isPending ? '...' : 'OK'}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={pickupCodeInput.length !== 6 || pickupReturnMutation.isPending}
                      onClick={() => pickupReturnMutation.mutate(pickupCodeInput)}
                      className="w-full py-3 bg-white text-[#111111] hover:bg-[#F2F1EC] font-semibold rounded-none transition text-xs sm:text-sm disabled:opacity-30 flex items-center justify-center gap-2"
                      aria-label="Xác nhận mở ngăn nhận lại đồ & hoàn tất đơn"
                    >
                      {pickupReturnMutation.isPending ? (
                        <span>Đang kích hoạt chốt khóa mở ngăn...</span>
                      ) : (
                        <>
                          <KeyRound size={16} /> Mở ngăn nhận lại đồ & hoàn tất đơn
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Seller Deposit Item Action */}
            {order.status === 'AWAITING_DEPOSIT' && isSeller && (
              <div className="bg-white rounded-none border border-[#D8D6D0] p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-none bg-[#F2F1EC] text-slate-700 flex items-center justify-center shrink-0">
                    <Package size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#111111]">Gửi hàng vào tủ</h3>
                    <p className="text-xs text-[#5C5B57]">
                      Người mua đang đợi bạn đặt hàng vào tủ locker
                    </p>
                  </div>
                </div>

                <div className="p-3.5 bg-[#FAFAF8] rounded-none border border-[#D8D6D0] text-xs space-y-1">
                  <div>
                    Tủ đồ: <strong className="text-[#111111]">{order.lockerName}</strong>
                  </div>
                  <div>
                    Ngăn phân bổ:{' '}
                    <strong className="text-[#111111] font-bold">{order.compartmentCode}</strong>
                  </div>
                </div>

                <AnimatedSendButton
                  type="button"
                  disabled={depositMutation.isPending}
                  onClick={() => depositMutation.mutate()}
                  isPending={depositMutation.isPending}
                  isSuccess={depositMutation.isSuccess}
                  defaultText={`Xác nhận đã đặt đồ vào ngăn ${order.compartmentCode}`}
                  loadingText="Đang mở tủ và xác nhận cảm biến..."
                  successText="Đã khóa tủ & hoàn tất gửi đồ!"
                  icon={Lock}
                  variant="slate"
                  className="w-full py-3 text-xs sm:text-sm font-semibold rounded-none"
                />
              </div>
            )}

            {/* Buyer Cancel if still PENDING_SELLER */}
            {order.status === 'PENDING_SELLER' && isBuyer && (
              <div className="bg-white rounded-none border border-[#D8D6D0] p-6 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-[#111111]">Hủy đơn đặt mua</h3>
                  <p className="text-xs text-[#5C5B57] mt-0.5">
                    Đơn hàng đang chờ người bán xác nhận. Bạn có thể chủ động hủy nếu đổi ý.
                  </p>
                </div>
                <button
                  disabled={cancelMutation.isPending}
                  onClick={() => setConfirmCancelOpen(true)}
                  className="w-full py-2.5 border border-[#D8D6D0] text-slate-700 hover:bg-[#FAFAF8] rounded-none text-xs font-medium transition disabled:opacity-50"
                >
                  {cancelMutation.isPending ? 'Đang hủy...' : 'Hủy đơn hàng'}
                </button>
              </div>
            )}

            {(isBuyer || isSeller) && (
              <OrderMessagePanel
                key={order.id}
                orderId={order.id}
                isActive={!['COMPLETED', 'CANCELLED', 'REJECTED', 'EXPIRED'].includes(order.status)}
              />
            )}

            {order.orderType === 'RENTAL' && order.paymentStatus === 'PAID' && (
              <RentalInspection order={order} isSeller={isSeller}
                blocked={!disputesLoaded || !!orderDisputes?.some(item => item.status === 'OPEN')} />
            )}
            {disputesPending && (
              <p role="status" className="text-xs text-[#5C5B57]">Đang tải khiếu nại...</p>
            )}
            {disputesError && (
              <div role="alert" className="text-xs text-rose-700 space-y-2">
                <p>Không thể tải khiếu nại. Vui lòng thử lại trước khi gửi khiếu nại mới.</p>
                <button onClick={() => refetchDispute()} className="underline font-medium">Thử lại</button>
              </div>
            )}

            {/* Preserve resolved history as well as the active dispute. */}
            {orderDisputes?.map((orderDispute) => (
              <div key={orderDispute.id} className="bg-rose-50/70 border border-rose-200 rounded-none p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                    <ShieldAlert size={14} />
                    Khiếu nại đơn hàng
                  </span>
                  <span className="px-2 py-0.5 rounded-none text-[11px] font-bold bg-white text-rose-700 border border-rose-200">
                    {orderDispute.statusDescription}
                  </span>
                </div>
                <p className="text-xs text-rose-900 font-medium">{orderDispute.description}</p>
                <CaseEvidence dispute={orderDispute} />
                {orderDispute.adminNote && (
                  <div className="text-[11px] text-[#5C5B57] bg-white/80 p-2 rounded-none border border-rose-100">
                    <strong>Phán quyết Admin:</strong> {orderDispute.adminNote}
                  </div>
                )}
              </div>
            ))}

            {/* Completed State Celebration Card */}
            {order.status === 'COMPLETED' && (
              <div className="bg-[#FAFAF8] border border-[#D8D6D0] rounded-none p-6 text-center space-y-4">
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-none bg-emerald-50 text-[#0F6B52] border border-emerald-200 mx-auto flex items-center justify-center">
                    <CheckCircle2 size={20} />
                  </div>
                  <h3 className="text-base font-bold text-[#111111]">Giao dịch thành công</h3>
                  <p className="text-xs text-[#5C5B57] leading-relaxed">
                    Hàng hóa đã được lấy thành công vào lúc {formatDate(order.pickedUpAt)}. Ngăn tủ đã được giải phóng trở lại trạng thái sẵn sàng.
                  </p>
                </div>

                {/* Buyer Review Section */}
                {orderReview ? (
                  <div className="p-3 bg-white rounded-none border border-[#D8D6D0] text-left space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#111111]">Đánh giá của bạn:</span>
                      <div className="flex text-amber-400">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            size={14}
                            className={s <= orderReview.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}
                          />
                        ))}
                      </div>
                    </div>
                    {orderReview.comment && (
                      <p className="text-xs text-[#5C5B57] italic">"{orderReview.comment}"</p>
                    )}
                  </div>
                ) : isBuyer ? (
                  <button
                    onClick={() => setIsReviewModalOpen(true)}
                    className="w-full py-2.5 px-4 bg-[#0F6B52] hover:bg-[#0A5440] text-white text-xs font-bold rounded-none flex items-center justify-center gap-1.5 transition"
                  >
                    <Star size={14} className="fill-white" />
                    Đánh giá người bán
                  </button>
                ) : null}
              </div>
            )}

            {/* Dispute Report Button for Buyer */}
            {order.paymentStatus === 'PAID' && canCreateOrderDispute(isBuyer || isSeller, order.status, disputesLoaded ? orderDisputes : undefined) && (
              <button
                onClick={() => setIsDisputeModalOpen(true)}
                className="w-full py-2 px-3 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-none text-xs font-medium flex items-center justify-center gap-1.5 transition"
              >
                <ShieldAlert size={14} />
                Báo cáo sự cố / Khiếu nại đơn này
              </button>
            )}

            {/* Expired State Warning Card */}
            {order.status === 'EXPIRED' && (
              <div className="bg-[#FAFAF8] border border-[#D8D6D0] rounded-none p-6 text-center space-y-2">
                <div className="w-10 h-10 rounded-none bg-amber-50 text-amber-700 border border-amber-200 mx-auto flex items-center justify-center">
                  <AlertTriangle size={20} />
                </div>
                <h3 className="text-base font-bold text-[#111111]">Mã nhận đồ đã quá hạn</h3>
                <p className="text-xs text-[#5C5B57] leading-relaxed">
                  Thời hạn nhận đồ tại trạm tủ đã kết thúc. Vui lòng liên hệ ban quản trị để được hỗ trợ kiểm tra và nhận lại kiện hàng.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Return Locker Selection Modal */}
      {isReturnModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-none max-w-lg w-full p-6 shadow-dialog border border-[#D8D6D0] space-y-5 animate-in fade-in duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-none bg-[#F2F1EC] text-slate-700 flex items-center justify-center">
                  <RotateCcw size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-[#111111] text-sm sm:text-base">Hoàn trả đồ thuê về Smart Locker</h3>
                  <p className="text-xs text-[#5C5B57]">Trả trước hạn hoặc đúng hạn về đúng trạm tủ ban đầu</p>
                </div>
              </div>
              <button
                onClick={() => setIsReturnModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-[#5C5B57] rounded-none hover:bg-[#F2F1EC] transition"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3.5">
              <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-none text-xs text-blue-900 space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-blue-600 shrink-0" />
                  Quy định hoàn trả tại trạm tủ ban đầu
                </div>
                <p className="text-blue-800 leading-relaxed text-[11px]">
                  Để đảm bảo thuận tiện cho người cho thuê đến nhận lại tài sản, đồ thuê <strong>bắt buộc phải được gửi trả về đúng trạm tủ ban đầu</strong>. Hệ thống sẽ tự động quét và phân bổ một ngăn tủ còn trống tại trạm này (có thể khác ô ngăn ban đầu nhưng đảm bảo đúng địa điểm).
                </p>
              </div>

              {order.lockerName || order.lockerId ? (
                <div className="p-4 rounded-none border border-[#D8D6D0] bg-[#FAFAF8] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#5C5B57] uppercase tracking-wider">
                      Trạm tủ chỉ định hoàn trả
                    </span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-none bg-emerald-100 text-emerald-800">
                      Đúng địa điểm ban đầu
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin size={16} className="text-rose-500 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-sm text-[#111111] block">{order.lockerName || 'Trạm Smart Locker ban đầu'}</strong>
                      {order.lockerLocation && (
                        <p className="text-xs text-[#5C5B57] mt-0.5">{order.lockerLocation}</p>
                      )}
                    </div>
                  </div>
                  <div className="pt-2 border-t border-[#D8D6D0] flex items-center justify-between text-xs text-[#5C5B57]">
                    <span>Phân bổ ngăn tủ:</span>
                    <span className="font-medium text-[#111111]">Tự động chọn 1 ô trống ngẫu nhiên tại trạm</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Chọn trạm Smart Locker khả dụng:
                  </label>
                  {activeLockers && activeLockers.length > 0 ? (
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {activeLockers.map((locker) => (
                        <label
                          key={locker.id}
                          className={`flex items-start gap-3 p-3 rounded-none border cursor-pointer transition ${
 selectedReturnLockerId === String(locker.id)
 ? 'border-slate-900 bg-[#FAFAF8] '
 : 'border-[#D8D6D0] hover:border-[#D8D6D0] bg-white'
 }`}
                        >
                          <input
                            type="radio"
                            name="returnLocker"
                            value={locker.id}
                            checked={selectedReturnLockerId === String(locker.id)}
                            onChange={(e) => setSelectedReturnLockerId(e.target.value)}
                            className="mt-1 accent-slate-900"
                          />
                          <div className="flex-1 text-xs">
                            <strong className="text-[#111111] font-semibold block">{locker.name}</strong>
                            <span className="text-[#5C5B57] mt-0.5 block">{locker.location}</span>
                          </div>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 text-center text-xs text-slate-400 bg-[#FAFAF8] rounded-none">
                      Đang tìm các trạm tủ Smart Locker khả dụng...
                    </div>
                  )}
                </div>
              )}

              <div className="text-[11px] text-[#5C5B57] italic">
                * Sau khi nhấn xác nhận, vui lòng mang đồ tới trạm tủ để đặt vào ngăn được chỉ định. Tiền cọc được xử lý sau khi chủ đồ kiểm tra hoặc hết hạn kiểm tra và không còn khiếu nại.
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsReturnModalOpen(false)}
                className="flex-1 py-2.5 px-4 bg-[#F2F1EC] hover:bg-slate-200 text-slate-700 rounded-none text-xs font-medium transition cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={(!order.lockerId && !selectedReturnLockerId) || initiateReturnMutation.isPending}
                onClick={() => {
                  const targetLockerId = order.lockerId || (selectedReturnLockerId ? Number(selectedReturnLockerId) : undefined);
                  if (targetLockerId) {
                    initiateReturnMutation.mutate(targetLockerId);
                  }
                }}
                className="flex-1 py-2.5 px-4 bg-[#111111] hover:bg-[#2A2A2A] text-white rounded-none text-xs font-medium transition disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {initiateReturnMutation.isPending ? 'Đang cấp ngăn tủ...' : 'Xác nhận giữ ngăn tại trạm này'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Accessible Cancellation Dialog */}
      <ConfirmDialog
        isOpen={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        onConfirm={() => {
          setConfirmCancelOpen(false);
          cancelMutation.mutate();
        }}
        title="Xác nhận hủy đơn hàng"
        message="Bạn có chắc chắn muốn hủy đơn đặt mua này? Hành động này sẽ cập nhật trạng thái đơn sang ĐÃ HỦY."
        confirmText="Xác nhận hủy"
        cancelText="Đóng"
        variant="danger"
        isLoading={cancelMutation.isPending}
      />

      {/* Accessible Notice Dialog for errors & warnings */}
      <ConfirmDialog
        isOpen={dialogNotice.isOpen}
        onClose={() => setDialogNotice((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={() => setDialogNotice((prev) => ({ ...prev, isOpen: false }))}
        title={dialogNotice.title}
        message={dialogNotice.message}
        confirmText="Đã hiểu"
        cancelText="Đóng"
        variant={dialogNotice.variant}
      />

      {/* Review Modal */}
      {id && (
        <ReviewModal
          orderId={Number(id)}
          isOpen={isReviewModalOpen}
          onClose={() => setIsReviewModalOpen(false)}
          onSuccess={() => refetchReview()}
        />
      )}

      {/* Dispute Modal */}
      {id && (
        <DisputeModal
          orderId={Number(id)}
          isOpen={isDisputeModalOpen}
          onClose={() => setIsDisputeModalOpen(false)}
          onSuccess={() => refetchDispute()}
        />
      )}
    </div>
  );
};
