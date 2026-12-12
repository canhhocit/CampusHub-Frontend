import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { axiosInstance } from '../../api/axios';
import type {
  KioskLockerInfo,
  KioskCompartmentInfo,
  KioskActionResponse,
  KioskSessionStatusResponse,
} from '../../types/kiosk';
import { BrandMark } from '../../components/common/BrandMark';
import {
  Unlock,
  KeyRound,
  PackageCheck,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  Building2,
  Delete,
  RotateCcw,
  Radio,
  Package,
  XCircle,
} from 'lucide-react';

type KioskMode = 'IDLE' | 'PICKUP' | 'DEPOSIT' | 'DOOR_OPEN' | 'SUCCESS';

export const LockerKiosk = () => {
  const [selectedLockerId, setSelectedLockerId] = useState<number | null>(null);
  const [activeMode, setActiveMode] = useState<KioskMode>('IDLE');
  const [pinCode, setPinCode] = useState<string>('');
  const [orderNumber, setOrderNumber] = useState<string>('');
  const [openSession, setOpenSession] = useState<KioskActionResponse | null>(null);
  const [actionResult, setActionResult] = useState<KioskActionResponse | null>(null);
  const [sensorItemDetected, setSensorItemDetected] = useState<boolean>(false);
  const [reopenNotice, setReopenNotice] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [countdown, setCountdown] = useState<number>(20);
  const [currentTime, setCurrentTime] = useState<string>('');

  // Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) +
          ' · ' +
          now.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch active lockers (handles Spring Page<LockerResponse> cleanly)
  const { data: lockers = [], isError: isLockersError } = useQuery<KioskLockerInfo[]>({
    queryKey: ['kiosk-lockers'],
    queryFn: () =>
      axiosInstance.get('/api/v1/kiosk/lockers').then((res) => {
        if (Array.isArray(res.data)) return res.data;
        if (Array.isArray(res.data?.content)) return res.data.content;
        return [];
      }),
  });

  // Set default locker
  useEffect(() => {
    if (lockers.length > 0 && selectedLockerId === null) {
      setSelectedLockerId(lockers[0].id);
    }
  }, [lockers, selectedLockerId]);

  // Fetch compartments for selected locker (auto-refresh every 5s to reflect hardware actions)
  const { data: compartments = [], refetch: refetchCompartments } = useQuery<KioskCompartmentInfo[]>({
    queryKey: ['kiosk-compartments', selectedLockerId],
    queryFn: () =>
      axiosInstance.get(`/api/v1/kiosk/lockers/${selectedLockerId}/compartments`).then((res) => {
        if (Array.isArray(res.data)) return res.data;
        if (Array.isArray(res.data?.content)) return res.data.content;
        return [];
      }),
    enabled: !!selectedLockerId,
    refetchInterval: 5000,
  });

  const handleReset = () => {
    setActiveMode('IDLE');
    setPinCode('');
    setOrderNumber('');
    setOpenSession(null);
    setActionResult(null);
    setReopenNotice('');
    setErrorMessage('');
    setCountdown(20);
  };

  // Auto return to IDLE countdown on SUCCESS
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (activeMode === 'SUCCESS' && countdown > 0) {
      timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    } else if (activeMode === 'SUCCESS' && countdown === 0) {
      handleReset();
    }
    return () => clearTimeout(timer);
  }, [activeMode, countdown]);

  // Poll session status while DOOR_OPEN so Webapp auto-completes when ESP32 hardware confirms
  useEffect(() => {
    if (activeMode !== 'DOOR_OPEN' || !selectedLockerId || !openSession?.sessionToken) {
      return;
    }

    const interval = setInterval(async () => {
      try {
        const res = await axiosInstance.get<KioskSessionStatusResponse>(
          `/api/v1/kiosk/lockers/${selectedLockerId}/sessions/${openSession.sessionToken}/status`
        );
        const data = res.data;
        if (data.state === 'COMPLETED') {
          setActionResult({
            success: true,
            actionType: data.actionType || openSession.actionType,
            lockerId: data.lockerId,
            lockerCode: openSession.lockerCode,
            lockerName: openSession.lockerName,
            compartmentId: data.compartmentId ?? openSession.compartmentId,
            compartmentCode: data.compartmentCode ?? openSession.compartmentCode,
            orderNumber: data.orderNumber ?? openSession.orderNumber,
            orderStatus: data.orderStatus ?? openSession.orderStatus,
            productTitle: data.productTitle ?? openSession.productTitle,
            doorState: 'CLOSED',
            sensorItemDetected: data.sensorItemDetected,
            message: data.message || 'Phần cứng đã xác nhận đóng cửa và hoàn tất giao dịch.',
            timestamp: data.timestamp,
          });
          setOpenSession(null);
          setActiveMode('SUCCESS');
          setCountdown(20);
          setErrorMessage('');
          refetchCompartments();
        } else if (data.state === 'CANCELLED' || data.state === 'EXPIRED') {
          handleReset();
          setErrorMessage(data.message || 'Phiên mở tủ đã được hủy hoặc hết hạn từ thiết bị.');
          refetchCompartments();
        }
      } catch {
        // Ignore transient polling errors
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [activeMode, selectedLockerId, openSession, refetchCompartments]);

  // Phase 1: Pickup Session (Unlock Latch by 6-digit PIN)
  const openPickupMutation = useMutation({
    mutationFn: (code: string) =>
      axiosInstance.post<KioskActionResponse>(
        `/api/v1/kiosk/lockers/${selectedLockerId}/sessions/pickup`,
        { pinCode: code }
      ),
    onSuccess: (res) => {
      setOpenSession(res.data);
      setSensorItemDetected(false);
      setReopenNotice('');
      setErrorMessage('');
      setActiveMode('DOOR_OPEN');
      refetchCompartments();
    },
    onError: (err: any) => {
      setErrorMessage(err.response?.data?.message || 'Mã PIN không đúng hoặc đơn hàng chưa sẵn sàng.');
    },
  });

  // Phase 1: Deposit / Rental Return Session (Unlock Latch by Order Number)
  const openDepositMutation = useMutation({
    mutationFn: (num: string) =>
      axiosInstance.post<KioskActionResponse>(
        `/api/v1/kiosk/lockers/${selectedLockerId}/sessions/deposit`,
        { orderNumber: num }
      ),
    onSuccess: (res) => {
      setOpenSession(res.data);
      setSensorItemDetected(true);
      setReopenNotice('');
      setErrorMessage('');
      setActiveMode('DOOR_OPEN');
      refetchCompartments();
    },
    onError: (err: any) => {
      setErrorMessage(err.response?.data?.message || 'Không tìm thấy đơn hàng chờ gửi/trả hoặc đơn không thuộc trạm tủ này.');
    },
  });

  // Phase 2: Confirm Sensor & Close Door
  const confirmSessionMutation = useMutation({
    mutationFn: () =>
      axiosInstance.post<KioskActionResponse>(
        `/api/v1/kiosk/lockers/${selectedLockerId}/sessions/${openSession?.sessionToken}/confirm`,
        { sensorItemDetected }
      ),
    onSuccess: (res) => {
      setActionResult(res.data);
      setOpenSession(null);
      setActiveMode('SUCCESS');
      setCountdown(20);
      setErrorMessage('');
      refetchCompartments();
    },
    onError: (err: any) => {
      setErrorMessage(err.response?.data?.message || 'Cảm biến ngăn tủ chưa hợp lệ để chốt phiên.');
    },
  });

  // Reopen Latch While Session Active
  const reopenSessionMutation = useMutation({
    mutationFn: () =>
      axiosInstance.post<KioskActionResponse>(
        `/api/v1/kiosk/lockers/${selectedLockerId}/sessions/${openSession?.sessionToken}/reopen`
      ),
    onSuccess: (res) => {
      setErrorMessage('');
      setReopenNotice(res.data.message || 'Đã gửi lệnh mở lại chốt ngăn tủ (Mô phỏng).');
    },
    onError: (err: any) => {
      setErrorMessage(err.response?.data?.message || 'Không thể mở lại ngăn tủ. Phiên có thể đã hết hạn.');
    },
  });

  // Cancel Session Safely Without Changing Order Status
  const cancelSessionMutation = useMutation({
    mutationFn: () =>
      axiosInstance.post<KioskActionResponse>(
        `/api/v1/kiosk/lockers/${selectedLockerId}/sessions/${openSession?.sessionToken}/cancel`
      ),
    onSuccess: () => {
      handleReset();
      refetchCompartments();
    },
    onError: () => {
      handleReset();
    },
  });

  const handleKeypadPress = (key: string) => {
    setErrorMessage('');
    if (key === 'BACK') {
      setPinCode((prev) => prev.slice(0, -1));
    } else if (key === 'CLEAR') {
      setPinCode('');
    } else if (pinCode.length < 6) {
      setPinCode((prev) => prev + key);
    }
  };

  const handlePickupSubmit = () => {
    if (!selectedLockerId) {
      setErrorMessage('Chưa chọn trạm tủ Smart Locker.');
      return;
    }
    if (pinCode.length < 6) {
      setErrorMessage('Vui lòng nhập đủ 6 chữ số mã PIN nhận hàng.');
      return;
    }
    openPickupMutation.mutate(pinCode);
  };

  const handleDepositSubmit = () => {
    if (!selectedLockerId) {
      setErrorMessage('Chưa chọn trạm tủ Smart Locker.');
      return;
    }
    if (!orderNumber.trim()) {
      setErrorMessage('Vui lòng nhập mã đơn hàng (Ví dụ: ORD-2026...).');
      return;
    }
    openDepositMutation.mutate(orderNumber.trim());
  };

  const currentLocker = lockers.find((l) => l.id === selectedLockerId);
  const isDepositSession =
    openSession?.actionType === 'SELLER_DEPOSIT' || openSession?.actionType === 'RETURN_DEPOSIT';

  const availableCount = compartments.filter((c) => c.status === 'AVAILABLE').length;
  const reservedCount = compartments.filter((c) => c.status === 'RESERVED').length;
  const occupiedCount = compartments.filter((c) => c.status === 'OCCUPIED').length;

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-slate-900 flex flex-col font-sans select-none overflow-x-hidden">
      {/* Persistent Simulation Disclaimer Banner */}
      <div className="bg-amber-50 border-b border-amber-200/80 py-2 px-4 text-center text-xs font-medium text-amber-900 flex items-center justify-center gap-2 flex-wrap">
        <span className="px-2 py-0.5 rounded-md bg-amber-100 text-[10px] font-mono font-bold border border-amber-300/70 text-amber-900 tracking-wider">
          MÔ PHỎNG PHẦN MỀM (SIMULATED)
        </span>
        <span>
          Màn hình Kiosk đang chạy mô phỏng 2 pha (Mở chốt → Cảm biến &amp; Đóng cửa), không điều khiển phần cứng thật.
        </span>
      </div>

      {/* Kiosk Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 px-4 sm:px-6 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/smart-locker"
              aria-label="Quay lại Tủ thông minh"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition shrink-0"
            >
              <ArrowLeft size={16} />
            </Link>
            <BrandMark size="sm" tone="dark" />
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-bold tracking-tight text-slate-900 flex items-center gap-2">
                <span>CampusHub</span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[10px] font-semibold tracking-wider">
                  LOCKER KIOSK
                </span>
              </h1>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5 truncate">
                <Building2 size={12} className="text-emerald-600 shrink-0" />
                <span className="truncate">
                  {currentLocker
                    ? `${currentLocker.name} (${currentLocker.location})`
                    : isLockersError
                      ? 'Không thể kết nối danh sách trạm tủ'
                      : 'Đang đồng bộ danh sách trạm tủ...'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-between sm:justify-end">
            <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 max-w-full">
              <span className="text-xs text-slate-500 font-medium shrink-0">Trạm tủ:</span>
              <select
                value={selectedLockerId || ''}
                onChange={(e) => {
                  setSelectedLockerId(Number(e.target.value));
                  handleReset();
                }}
                aria-label="Chọn trạm tủ mô phỏng"
                className="bg-transparent text-xs sm:text-sm font-semibold text-slate-900 focus:outline-hidden cursor-pointer truncate max-w-[220px] sm:max-w-[280px]"
              >
                {lockers.length === 0 ? (
                  <option value="">Chưa có trạm tủ khả dụng</option>
                ) : (
                  lockers.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} - {l.location}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="text-right hidden md:block">
              <div className="text-xs font-mono text-slate-900 font-semibold tabular-nums">{currentTime}</div>
              <div className="text-[11px] text-slate-500 flex items-center justify-end gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Thiết bị: Hoạt động (Mô phỏng)</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Kiosk Viewport */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-10 max-w-5xl mx-auto w-full">
        {/* MODE 1: IDLE WELCOME SCREEN */}
        {activeMode === 'IDLE' && (
          <div className="w-full max-w-3xl space-y-6">
            <div className="text-center space-y-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-mono font-semibold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Chạm để bắt đầu giao dịch
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight">
                Giao Nhận Smart Locker 24/7
              </h2>
              <p className="text-sm text-slate-500 max-w-xl mx-auto leading-relaxed">
                Gửi hàng, trả đồ thuê hoặc nhận sản phẩm bằng mã PIN 6 chữ số với xác nhận cảm biến ngăn tủ.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setActiveMode('PICKUP');
                  setErrorMessage('');
                }}
                className="group p-6 sm:p-7 rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-md hover:border-emerald-500 transition-all text-left flex flex-col justify-between min-h-[224px] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/80 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600 transition-colors">
                    <KeyRound size={24} />
                  </div>
                  <span className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200 text-slate-400 flex items-center justify-center group-hover:bg-emerald-50 group-hover:border-emerald-200 group-hover:text-emerald-700 transition-colors">
                    <ArrowRight size={16} />
                  </span>
                </div>
                <div className="pt-5">
                  <span className="text-[11px] font-mono font-semibold text-emerald-700 uppercase tracking-wider block mb-1">
                    Người mua / Chủ đồ nhận lại
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                    LẤY ĐỒ TỪ TỦ
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                    Nhập mã PIN 6 chữ số từ đơn hàng để mở chốt ngăn tủ và nhận đồ.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveMode('DEPOSIT');
                  setErrorMessage('');
                }}
                className="group p-6 sm:p-7 rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-md hover:border-indigo-500 transition-all text-left flex flex-col justify-between min-h-[224px] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200/80 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 transition-colors">
                    <PackageCheck size={24} />
                  </div>
                  <span className="w-9 h-9 rounded-full bg-slate-50 border border-slate-200 text-slate-400 flex items-center justify-center group-hover:bg-indigo-50 group-hover:border-indigo-200 group-hover:text-indigo-700 transition-colors">
                    <ArrowRight size={16} />
                  </span>
                </div>
                <div className="pt-5">
                  <span className="text-[11px] font-mono font-semibold text-indigo-700 uppercase tracking-wider block mb-1">
                    Người bán gửi hàng / Người thuê trả đồ
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                    GỬI ĐỒ VÀO TỦ
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                    Nhập mã đơn hàng đã cấp ngăn (gửi bán hoặc trả đồ thuê) để mở chốt ngăn tủ.
                  </p>
                </div>
              </button>
            </div>

            {/* Station Telemetry Summary Cards */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 px-3.5 py-2.5">
                <span className="text-[11px] text-slate-500 font-medium block">Tổng ngăn</span>
                <strong className="text-lg font-bold text-slate-900 tabular-nums mt-0.5 block">
                  {compartments.length}
                </strong>
              </div>
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 px-3.5 py-2.5">
                <span className="text-[11px] text-emerald-700 font-medium flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Ngăn trống
                </span>
                <strong className="text-lg font-bold text-emerald-800 tabular-nums mt-0.5 block">
                  {availableCount}
                </strong>
              </div>
              <div className="rounded-xl bg-sky-50/70 border border-sky-200/70 px-3.5 py-2.5">
                <span className="text-[11px] text-sky-700 font-medium flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-sky-500" />
                  Đã đặt chỗ
                </span>
                <strong className="text-lg font-bold text-sky-800 tabular-nums mt-0.5 block">
                  {reservedCount}
                </strong>
              </div>
              <div className="rounded-xl bg-amber-50/70 border border-amber-200/70 px-3.5 py-2.5">
                <span className="text-[11px] text-amber-800 font-medium flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  Đang chứa đồ
                </span>
                <strong className="text-lg font-bold text-amber-900 tabular-nums mt-0.5 block">
                  {occupiedCount}
                </strong>
              </div>
            </div>
          </div>
        )}

        {/* MODE 2: PICKUP TOUCH KEYPAD (PHASE 1) */}
        {activeMode === 'PICKUP' && (
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-xs space-y-6">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handleReset}
                className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 transition"
              >
                <ArrowLeft size={14} /> Quay lại
              </button>
              <span className="text-xs font-mono font-semibold text-emerald-700 uppercase tracking-wider">
                Pha 1 · Xác thực PIN
              </span>
            </div>

            <div className="text-center space-y-1">
              <h2 className="font-display text-2xl font-bold text-slate-900">Nhập Mã PIN Nhận Hàng</h2>
              <p className="text-xs text-slate-500">Hỗ trợ cả PIN người mua nhận hàng và PIN chủ đồ nhận lại đồ thuê</p>
            </div>

            {/* PIN Display */}
            <div className="flex justify-center gap-1.5 sm:gap-2.5 py-1">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <div
                  key={idx}
                  className={`w-10 h-12 sm:w-12 sm:h-14 rounded-xl border-2 flex items-center justify-center font-mono text-xl sm:text-2xl font-bold transition-all ${
                    pinCode[idx]
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-300'
                  }`}
                >
                  {pinCode[idx] || '•'}
                </div>
              ))}
            </div>

            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Touch Keypad */}
            <div className="grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLEAR', '0', 'BACK'].map((key) => {
                const isClear = key === 'CLEAR';
                const isBack = key === 'BACK';
                const ariaLabel = isBack ? 'Xóa một chữ số' : isClear ? 'Xóa toàn bộ mã PIN' : `Chữ số ${key}`;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleKeypadPress(key)}
                    aria-label={ariaLabel}
                    className={`h-16 rounded-xl font-bold text-xl flex items-center justify-center transition active:scale-95 ${
                      isClear || isBack
                        ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm border border-slate-200'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-900 border border-slate-200 font-mono shadow-2xs'
                    }`}
                  >
                    {isBack ? <Delete size={20} /> : isClear ? 'XÓA' : key}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handlePickupSubmit}
              disabled={pinCode.length < 6 || openPickupMutation.isPending}
              className="w-full h-14 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] shadow-xs"
            >
              {openPickupMutation.isPending ? (
                <span>Đang xác thực &amp; gửi lệnh mở chốt...</span>
              ) : (
                <>
                  <Unlock size={19} />
                  <span>XÁC NHẬN MỞ TỦ (MÔ PHỎNG)</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* MODE 3: DEPOSIT / RETURN DEPOSIT ORDER INPUT (PHASE 1) */}
        {activeMode === 'DEPOSIT' && (
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-xs space-y-6">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handleReset}
                className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 transition"
              >
                <ArrowLeft size={14} /> Quay lại
              </button>
              <span className="text-xs font-mono font-semibold text-indigo-700 uppercase tracking-wider">
                Pha 1 · Gửi / Trả đồ
              </span>
            </div>

            <div className="text-center space-y-1">
              <h2 className="font-display text-2xl font-bold text-slate-900">Nhập Mã Đơn Hàng</h2>
              <p className="text-xs text-slate-500">
                Hỗ trợ đơn bán chờ gửi (AWAITING_DEPOSIT) và đơn thuê chờ trả đồ (AWAITING_RETURN_DEPOSIT)
              </p>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                value={orderNumber}
                onChange={(e) => {
                  setOrderNumber(e.target.value);
                  setErrorMessage('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && orderNumber.trim()) {
                    handleDepositSubmit();
                  }
                }}
                placeholder="Ví dụ: ORD-2026..."
                className="w-full px-4 py-3.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-mono text-center text-lg placeholder:text-slate-400 focus:outline-hidden focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition"
              />

              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleDepositSubmit}
              disabled={!orderNumber.trim() || openDepositMutation.isPending}
              className="w-full h-14 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] shadow-xs"
            >
              {openDepositMutation.isPending ? (
                <span>Đang kiểm tra đơn &amp; mở ngăn...</span>
              ) : (
                <>
                  <Unlock size={19} />
                  <span>MỞ NGĂN GỬI ĐỒ (MÔ PHỎNG)</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* MODE 4: PHASE 2 — DOOR OPEN, HARDWARE SENSOR & CLOSE CONFIRMATION */}
        {activeMode === 'DOOR_OPEN' && openSession && (
          <div className="w-full max-w-2xl space-y-6">
            <div className="text-center space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300 text-xs font-mono font-semibold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                Pha 2 · Chốt Ngăn {openSession.compartmentCode} Đang Mở (Mô phỏng)
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                {isDepositSession
                  ? `Đặt hàng vào ngăn ${openSession.compartmentCode} rồi đóng cửa`
                  : `Lấy hàng từ ngăn ${openSession.compartmentCode} rồi đóng cửa`}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                Đơn <strong className="font-mono text-slate-900">{openSession.orderNumber}</strong>
                {openSession.productTitle ? ` · ${openSession.productTitle}` : ''}. Trạng thái đơn chỉ chốt sau khi đóng cửa &amp; cảm biến hợp lệ.
              </p>
            </div>

            {/* Interactive Hardware Sensor Simulator Panel */}
            <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <Radio size={15} className="text-emerald-600" />
                  <span>Cảm biến vật thể bên trong ngăn {openSession.compartmentCode} (Mô phỏng IR/Trọng lượng)</span>
                </div>
                <span
                  className={`text-[11px] font-mono px-2.5 py-0.5 rounded-md border self-start sm:self-auto font-semibold ${
                    sensorItemDetected
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {sensorItemDetected ? 'SENSOR: ITEM_PRESENT' : 'SENSOR: EMPTY'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSensorItemDetected(true);
                    setErrorMessage('');
                  }}
                  className={`p-3.5 rounded-xl border text-left transition flex items-center gap-3 ${
                    sensorItemDetected
                      ? 'border-emerald-600 bg-emerald-50/70 text-slate-900 ring-1 ring-emerald-600'
                      : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Package size={18} className={sensorItemDetected ? 'text-emerald-600' : 'text-slate-400'} />
                  <div>
                    <div className="text-xs font-semibold text-slate-900">Có vật phẩm trong ngăn</div>
                    <div className="text-[11px] text-slate-500">
                      {isDepositSession ? 'Hợp lệ để chốt gửi / trả đồ' : 'Sẽ cảnh báo quên lấy đồ'}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSensorItemDetected(false);
                    setErrorMessage('');
                  }}
                  className={`p-3.5 rounded-xl border text-left transition flex items-center gap-3 ${
                    !sensorItemDetected
                      ? 'border-emerald-600 bg-emerald-50/70 text-slate-900 ring-1 ring-emerald-600'
                      : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Unlock size={18} className={!sensorItemDetected ? 'text-emerald-600' : 'text-slate-400'} />
                  <div>
                    <div className="text-xs font-semibold text-slate-900">Ngăn tủ đang trống</div>
                    <div className="text-[11px] text-slate-500">
                      {!isDepositSession ? 'Hợp lệ để chốt đã nhận đồ' : 'Sẽ cảnh báo chưa đặt đồ vào ngăn'}
                    </div>
                  </div>
                </button>
              </div>

              {/* Visual Compartment Matrix */}
              <div className="pt-2 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Mặt tủ: {openSession.lockerName || openSession.lockerCode}</span>
                  <span className="font-mono font-semibold text-amber-700">Cửa ngăn {openSession.compartmentCode}: ĐANG MỞ</span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                  {compartments.map((comp) => {
                    const isTarget = comp.code === openSession.compartmentCode;
                    return (
                      <div
                        key={comp.id}
                        className={`h-16 rounded-xl flex flex-col items-center justify-center p-1.5 font-mono transition-all ${
                          isTarget
                            ? 'border-2 border-amber-500 bg-amber-50 text-amber-900 scale-[1.03] shadow-xs'
                            : comp.status === 'AVAILABLE'
                              ? 'border border-slate-200 bg-slate-50 text-slate-700'
                              : 'border border-slate-200/70 bg-slate-100 text-slate-400'
                        }`}
                      >
                        <div className="text-xs font-bold">{comp.code}</div>
                        <div className="text-[9px] uppercase font-sans mt-0.5">
                          {isTarget ? 'Đang mở' : comp.status === 'AVAILABLE' ? 'Trống' : 'Khóa'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {reopenNotice && (
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs flex items-center gap-2">
                <RotateCcw size={15} className="shrink-0" />
                <span>{reopenNotice}</span>
              </div>
            )}

            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Phase 2 Actions: Close & Confirm / Reopen / Cancel */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => confirmSessionMutation.mutate()}
                disabled={confirmSessionMutation.isPending}
                className="flex-1 h-14 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-40 active:scale-[0.98] shadow-xs"
              >
                <CheckCircle2 size={18} />
                <span>
                  {confirmSessionMutation.isPending
                    ? 'Đang xác nhận cảm biến...'
                    : 'ĐÓNG CỬA & XÁC NHẬN HOÀN TẤT (MÔ PHỎNG)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => reopenSessionMutation.mutate()}
                disabled={reopenSessionMutation.isPending}
                className="h-14 px-5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition"
              >
                <RotateCcw size={16} />
                <span>Mở lại ngăn</span>
              </button>

              <button
                type="button"
                onClick={() => cancelSessionMutation.mutate()}
                disabled={cancelSessionMutation.isPending}
                className="h-14 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition"
              >
                <XCircle size={16} />
                <span>Hủy</span>
              </button>
            </div>
          </div>
        )}

        {/* MODE 5: CONFIRMED SUCCESS */}
        {activeMode === 'SUCCESS' && actionResult && (
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
              <CheckCircle2 size={32} />
            </div>

            <div className="space-y-1.5">
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-mono font-semibold uppercase tracking-wider">
                Đã đóng cửa &amp; cập nhật hệ thống
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Hoàn tất thao tác ngăn {actionResult.compartmentCode}
              </h2>
              <p className="text-sm text-slate-600 max-w-lg mx-auto">
                {actionResult.message}
              </p>
            </div>

            <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl text-left grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-slate-500 block">Trạm tủ</span>
                <strong className="text-slate-900 mt-0.5 block truncate">
                  {actionResult.lockerName || actionResult.lockerCode}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Ngăn tủ</span>
                <strong className="text-emerald-700 font-mono mt-0.5 block">
                  {actionResult.compartmentCode}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Mã đơn</span>
                <strong className="text-slate-900 font-mono mt-0.5 block truncate">
                  {actionResult.orderNumber}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Trạng thái mới</span>
                <strong className="text-emerald-700 font-mono mt-0.5 block">
                  {actionResult.orderStatus || 'UPDATED'}
                </strong>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <button
                type="button"
                onClick={handleReset}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition active:scale-[0.98] shadow-xs"
              >
                <CheckCircle2 size={18} />
                <span>XÁC NHẬN HOÀN TẤT (MÔ PHỎNG)</span>
              </button>

              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <Clock size={14} className="text-slate-400" />
                <span>Tự động trở về màn hình chính sau <strong className="text-emerald-700 font-mono">{countdown}s</strong></span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
