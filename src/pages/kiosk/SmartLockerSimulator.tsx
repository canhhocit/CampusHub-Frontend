import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { axiosInstance } from '../../api/axios';
import { useAuth } from '../../contexts/AuthContext';
import type { KioskLockerInfo, KioskCompartmentInfo, KioskActionResponse } from '../../types/kiosk';
import { BrandMark } from '../../components/common/BrandMark';
import {
  PhysicalLockerCabinet,
  type SimCompartment,
} from '../../components/kiosk/PhysicalLockerCabinet';
import { lockerSound } from '../../utils/lockerSound';
import {
  Volume2,
  VolumeX,
  ArrowLeft,
  KeyRound,
  PackageCheck,
  Unlock,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Terminal,
  ShieldCheck,
  Sparkles,
  Server,
  Delete,
  Copy,
  Check,
  ArrowRight,
  RefreshCw,
  Monitor,
  XCircle,
} from 'lucide-react';

type SimMode = 'DEMO' | 'LIVE';
type ScenarioId = 'SALE_ESCROW' | 'RENTAL_CYCLE' | 'SENSOR_ERROR';
type ScreenState = 'IDLE' | 'DEPOSIT' | 'PICKUP' | 'DOOR_OPEN' | 'SUCCESS';

interface TelemetryEntry {
  id: number;
  time: string;
  tag: 'SOLENOID' | 'SENSOR' | 'REED' | 'API' | 'ESCROW' | 'WARN';
  text: string;
}

interface DemoOrderState {
  orderNumber: string;
  productTitle: string;
  priceVnd: number;
  depositVnd?: number;
  isRental: boolean;
  compartmentCode: string;
  returnCompartmentCode?: string;
  status:
    | 'AWAITING_DEPOSIT'
    | 'READY_FOR_PICKUP'
    | 'RENTING'
    | 'AWAITING_RETURN_DEPOSIT'
    | 'READY_FOR_RETURN_PICKUP'
    | 'COMPLETED';
  pickupPin: string | null;
  returnPin: string | null;
  escrowStatus: string;
}

interface ActiveUserOrderSummary {
  id: number;
  orderNumber: string;
  status: string;
  productTitle?: string;
  lockerId?: number;
  returnLockerId?: number;
  pickupCode?: string;
  returnPickupCode?: string;
}

const createInitialDemoCompartments = (scenario: ScenarioId): SimCompartment[] => [
  { id: 1, code: 'A01', size: 'S', status: 'AVAILABLE' },
  {
    id: 2,
    code: 'A02',
    size: 'S',
    status: scenario === 'SALE_ESCROW' || scenario === 'SENSOR_ERROR' ? 'RESERVED' : 'AVAILABLE',
    itemLabel: 'Casio fx-580VN X',
    weightGrams: 180,
  },
  { id: 3, code: 'A03', size: 'S', status: 'OCCUPIED', itemLabel: 'Giáo trình Giải tích', weightGrams: 540 },
  { id: 4, code: 'A04', size: 'S', status: 'AVAILABLE' },
  { id: 5, code: 'B01', size: 'M', status: 'AVAILABLE' },
  {
    id: 6,
    code: 'B02',
    size: 'M',
    status: scenario === 'RENTAL_CYCLE' ? 'RESERVED' : 'OCCUPIED',
    itemLabel: scenario === 'RENTAL_CYCLE' ? 'Keychron K2 Pro' : 'Tai nghe Sony WH',
    weightGrams: 790,
  },
  { id: 7, code: 'B03', size: 'M', status: 'AVAILABLE' },
  { id: 8, code: 'B04', size: 'M', status: 'AVAILABLE' },
  {
    id: 9,
    code: 'C01',
    size: 'L',
    status: 'AVAILABLE',
    itemLabel: 'Keychron K2 Pro',
    weightGrams: 790,
  },
  { id: 10, code: 'C02', size: 'L', status: 'OCCUPIED', itemLabel: 'Đèn bàn chống cận', weightGrams: 1120 },
  { id: 11, code: 'C03', size: 'L', status: 'AVAILABLE' },
  { id: 12, code: 'C04', size: 'L', status: 'MAINTENANCE' },
];

const createInitialDemoOrder = (scenario: ScenarioId): DemoOrderState => {
  if (scenario === 'RENTAL_CYCLE') {
    return {
      orderNumber: 'ORD-RENT-2026-02',
      productTitle: 'Bàn phím cơ Keychron K2 Pro (Thuê 3 ngày)',
      priceVnd: 90000,
      depositVnd: 500000,
      isRental: true,
      compartmentCode: 'B02',
      returnCompartmentCode: 'C01',
      status: 'AWAITING_DEPOSIT',
      pickupPin: null,
      returnPin: null,
      escrowStatus: 'Đang giữ 590.000đ (Tiền thuê + Cọc)',
    };
  }
  return {
    orderNumber: 'ORD-DEMO-2026-01',
    productTitle: 'Máy tính Casio fx-580VN X + Giáo trình',
    priceVnd: 350000,
    isRental: false,
    compartmentCode: 'A02',
    status: 'AWAITING_DEPOSIT',
    pickupPin: null,
    returnPin: null,
    escrowStatus: 'Đang giữ 350.000đ trong Escrow',
  };
};

const formatNowMs = () => {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
};

const inferSize = (idx: number): 'S' | 'M' | 'L' => {
  if (idx < 4) return 'S';
  if (idx < 8) return 'M';
  return 'L';
};

export const SmartLockerSimulator = () => {
  const { isAuthenticated } = useAuth();

  // Top-level mode & audio
  const [simMode, setSimMode] = useState<SimMode>('DEMO');
  const [scenario, setScenario] = useState<ScenarioId>('SALE_ESCROW');
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Touchscreen & door state
  const [screen, setScreen] = useState<ScreenState>('IDLE');
  const [orderInput, setOrderInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [openCompCode, setOpenCompCode] = useState<string | null>(null);
  const [activeActionType, setActiveActionType] = useState<
    'SELLER_DEPOSIT' | 'RETURN_DEPOSIT' | 'BUYER_PICKUP' | 'RETURN_PICKUP' | null
  >(null);
  const [sensorHasItem, setSensorHasItem] = useState(false);
  const [sensorWarning, setSensorWarning] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successInfo, setSuccessInfo] = useState<{
    title: string;
    detail: string;
    compartmentCode: string;
    orderNumber: string;
    newStatus: string;
    generatedPin?: string;
  } | null>(null);
  const [copiedPin, setCopiedPin] = useState(false);

  // Demo state
  const [demoCompartments, setDemoCompartments] = useState<SimCompartment[]>(() =>
    createInitialDemoCompartments('SALE_ESCROW')
  );
  const [demoOrder, setDemoOrder] = useState<DemoOrderState>(() =>
    createInitialDemoOrder('SALE_ESCROW')
  );

  // Live Backend state
  const [selectedLockerId, setSelectedLockerId] = useState<number | null>(null);
  const [liveSession, setLiveSession] = useState<KioskActionResponse | null>(null);

  // Hardware Telemetry log
  const [telemetry, setTelemetry] = useState<TelemetryEntry[]>([
    {
      id: 1,
      time: formatNowMs(),
      tag: 'SOLENOID',
      text: 'Bộ điều khiển SL12 khởi tạo thành công · 12 ngăn tủ sẵn sàng.',
    },
  ]);

  const pushLog = useCallback((tag: TelemetryEntry['tag'], text: string) => {
    setTelemetry((prev) => [{ id: Date.now() + Math.random(), time: formatNowMs(), tag, text }, ...prev].slice(0, 14));
  }, []);

  useEffect(() => {
    lockerSound.enabled = soundEnabled;
  }, [soundEnabled]);

  // Live Backend Queries
  const { data: liveLockers = [] } = useQuery<KioskLockerInfo[]>({
    queryKey: ['sim-kiosk-lockers'],
    queryFn: () =>
      axiosInstance.get('/api/v1/kiosk/lockers').then((res) => {
        if (Array.isArray(res.data)) return res.data;
        if (Array.isArray(res.data?.content)) return res.data.content;
        return [];
      }),
    enabled: simMode === 'LIVE',
  });

  useEffect(() => {
    if (simMode === 'LIVE' && liveLockers.length > 0 && selectedLockerId === null) {
      setSelectedLockerId(liveLockers[0].id);
    }
  }, [simMode, liveLockers, selectedLockerId]);

  const { data: liveRawCompartments = [], refetch: refetchLiveCompartments } = useQuery<
    KioskCompartmentInfo[]
  >({
    queryKey: ['sim-kiosk-compartments', selectedLockerId],
    queryFn: () =>
      axiosInstance.get(`/api/v1/kiosk/lockers/${selectedLockerId}/compartments`).then((res) => {
        if (Array.isArray(res.data)) return res.data;
        if (Array.isArray(res.data?.content)) return res.data.content;
        return [];
      }),
    enabled: simMode === 'LIVE' && !!selectedLockerId,
  });

  // Fetch user's real active orders for 1-click fill in LIVE mode
  const { data: mySellingOrders = [] } = useQuery<ActiveUserOrderSummary[]>({
    queryKey: ['sim-my-selling-orders'],
    queryFn: () =>
      axiosInstance
        .get('/api/v1/orders/selling?size=20')
        .then((res) => res.data?.content || [])
        .catch(() => []),
    enabled: simMode === 'LIVE' && isAuthenticated,
  });

  const { data: myBuyingOrders = [] } = useQuery<ActiveUserOrderSummary[]>({
    queryKey: ['sim-my-buying-orders'],
    queryFn: () =>
      axiosInstance
        .get('/api/v1/orders/buying?size=20')
        .then((res) => res.data?.content || [])
        .catch(() => []),
    enabled: simMode === 'LIVE' && isAuthenticated,
  });

  const liveDepositCandidates = [
    ...mySellingOrders.filter(
      (o) => o.status === 'AWAITING_DEPOSIT' && (!selectedLockerId || o.lockerId === selectedLockerId)
    ),
    ...myBuyingOrders.filter(
      (o) =>
        o.status === 'AWAITING_RETURN_DEPOSIT' &&
        (!selectedLockerId || o.returnLockerId === selectedLockerId || o.lockerId === selectedLockerId)
    ),
  ];

  const livePickupCandidates = [
    ...myBuyingOrders.filter(
      (o) =>
        o.status === 'READY_FOR_PICKUP' &&
        Boolean(o.pickupCode) &&
        (!selectedLockerId || o.lockerId === selectedLockerId)
    ),
    ...mySellingOrders.filter(
      (o) =>
        o.status === 'READY_FOR_RETURN_PICKUP' &&
        Boolean(o.returnPickupCode || o.pickupCode) &&
        (!selectedLockerId || o.returnLockerId === selectedLockerId || o.lockerId === selectedLockerId)
    ),
  ];

  // Reset Demo Scenario
  const resetScenario = (targetScenario: ScenarioId) => {
    setScenario(targetScenario);
    setDemoCompartments(createInitialDemoCompartments(targetScenario));
    setDemoOrder(createInitialDemoOrder(targetScenario));
    setScreen('IDLE');
    setOrderInput('');
    setPinInput('');
    setOpenCompCode(null);
    setActiveActionType(null);
    setSensorHasItem(false);
    setSensorWarning(false);
    setErrorMsg('');
    setSuccessInfo(null);
    pushLog(
      'API',
      `Nạp kịch bản: ${
        targetScenario === 'SALE_ESCROW'
          ? 'Mua bán Escrow (A02)'
          : targetScenario === 'RENTAL_CYCLE'
            ? 'Thuê & Trả đồ (B02 -> C01)'
            : 'Kiểm thử lỗi cảm biến IR (A02)'
      }`
    );
  };

  // Switch between DEMO and LIVE cleanly
  const handleSwitchMode = (nextMode: SimMode) => {
    setSimMode(nextMode);
    setScreen('IDLE');
    setOrderInput('');
    setPinInput('');
    setOpenCompCode(null);
    setActiveActionType(null);
    setLiveSession(null);
    setSensorHasItem(false);
    setSensorWarning(false);
    setErrorMsg('');
    setSuccessInfo(null);
    pushLog('API', nextMode === 'LIVE' ? 'Chuyển sang kết nối Backend Kiosk API thật.' : 'Chuyển sang chế độ Demo kịch bản chuẩn.');
  };

  // =========================================================================
  // LIVE BACKEND 2-PHASE MUTATIONS
  // =========================================================================

  const liveOpenDepositMutation = useMutation({
    mutationFn: (ordNum: string) =>
      axiosInstance.post<KioskActionResponse>(
        `/api/v1/kiosk/lockers/${selectedLockerId}/sessions/deposit`,
        { orderNumber: ordNum }
      ),
    onSuccess: (res) => {
      const data = res.data;
      setLiveSession(data);
      setOpenCompCode(data.compartmentCode || null);
      setActiveActionType(
        data.actionType === 'RETURN_DEPOSIT' ? 'RETURN_DEPOSIT' : 'SELLER_DEPOSIT'
      );
      setSensorHasItem(false); // Door starts empty until user places parcel!
      setSensorWarning(false);
      setErrorMsg('');
      setScreen('DOOR_OPEN');
      lockerSound.playLatchUnlock();
      pushLog('API', `POST /sessions/deposit -> 200 OK (${data.orderNumber})`);
      pushLog('SOLENOID', `UNLOCK latch comp=${data.compartmentCode} door=OPEN`);
    },
    onError: (err: any) => {
      lockerSound.playErrorBuzz();
      const msg = err.response?.data?.message || 'Không tìm thấy đơn chờ gửi tại trạm tủ này.';
      setErrorMsg(msg);
      pushLog('WARN', `Deposit rejected: ${msg}`);
    },
  });

  const liveOpenPickupMutation = useMutation({
    mutationFn: (pin: string) =>
      axiosInstance.post<KioskActionResponse>(
        `/api/v1/kiosk/lockers/${selectedLockerId}/sessions/pickup`,
        { pinCode: pin }
      ),
    onSuccess: (res) => {
      const data = res.data;
      setLiveSession(data);
      setOpenCompCode(data.compartmentCode || null);
      setActiveActionType(
        data.actionType === 'RETURN_PICKUP' ? 'RETURN_PICKUP' : 'BUYER_PICKUP'
      );
      setSensorHasItem(true); // Item is inside until buyer clicks to take it out!
      setSensorWarning(false);
      setErrorMsg('');
      setScreen('DOOR_OPEN');
      lockerSound.playLatchUnlock();
      pushLog('API', `POST /sessions/pickup -> 200 OK (${data.orderNumber})`);
      pushLog('SOLENOID', `UNLOCK latch comp=${data.compartmentCode} door=OPEN`);
    },
    onError: (err: any) => {
      lockerSound.playErrorBuzz();
      const msg = err.response?.data?.message || 'Mã PIN không hợp lệ hoặc đơn không thuộc tủ này.';
      setErrorMsg(msg);
      pushLog('WARN', `Pickup PIN rejected: ${msg}`);
    },
  });

  const liveConfirmMutation = useMutation({
    mutationFn: () =>
      axiosInstance.post<KioskActionResponse>(
        `/api/v1/kiosk/lockers/${selectedLockerId}/sessions/${liveSession?.sessionToken}/confirm`,
        { sensorItemDetected: sensorHasItem }
      ),
    onSuccess: (res) => {
      const data = res.data;
      lockerSound.playDoorClose();
      setTimeout(() => lockerSound.playSuccessChime(), 160);
      setOpenCompCode(null);
      setActiveActionType(null);
      setLiveSession(null);
      setSensorWarning(false);
      setErrorMsg('');
      setSuccessInfo({
        title: `Đã đóng cửa & chốt ngăn ${data.compartmentCode}`,
        detail: data.message,
        compartmentCode: data.compartmentCode || '',
        orderNumber: data.orderNumber || '',
        newStatus: data.orderStatus || 'UPDATED',
      });
      setScreen('SUCCESS');
      refetchLiveCompartments();
      pushLog('REED', `DOOR_CLOSED comp=${data.compartmentCode} sensor=${sensorHasItem ? 'ITEM_PRESENT' : 'EMPTY'}`);
      pushLog('API', `POST /sessions/confirm -> 200 OK status=${data.orderStatus}`);
    },
    onError: (err: any) => {
      lockerSound.playErrorBuzz();
      setSensorWarning(true);
      const msg = err.response?.data?.message || 'Cảm biến không hợp lệ để đóng cửa chốt phiên.';
      setErrorMsg(msg);
      pushLog('WARN', `Sensor blocked close: ${msg}`);
    },
  });

  const liveReopenMutation = useMutation({
    mutationFn: () =>
      axiosInstance.post<KioskActionResponse>(
        `/api/v1/kiosk/lockers/${selectedLockerId}/sessions/${liveSession?.sessionToken}/reopen`
      ),
    onSuccess: (res) => {
      lockerSound.playLatchUnlock();
      setSensorWarning(false);
      setErrorMsg('');
      pushLog('SOLENOID', `REOPEN latch comp=${res.data.compartmentCode}`);
    },
    onError: (err: any) => {
      lockerSound.playErrorBuzz();
      setErrorMsg(err.response?.data?.message || 'Phiên mở tủ đã hết hạn.');
    },
  });

  const liveCancelMutation = useMutation({
    mutationFn: () =>
      axiosInstance.post<KioskActionResponse>(
        `/api/v1/kiosk/lockers/${selectedLockerId}/sessions/${liveSession?.sessionToken}/cancel`
      ),
    onSuccess: () => {
      lockerSound.playDoorClose();
      pushLog('REED', `Session cancelled safely · door=CLOSED`);
      setOpenCompCode(null);
      setActiveActionType(null);
      setLiveSession(null);
      setSensorWarning(false);
      setErrorMsg('');
      setScreen('IDLE');
    },
    onError: () => {
      setOpenCompCode(null);
      setActiveActionType(null);
      setLiveSession(null);
      setScreen('IDLE');
    },
  });

  // =========================================================================
  // UNIFIED INTERACTION HANDLERS (DEMO & LIVE)
  // =========================================================================

  const handleDepositSubmit = () => {
    const code = orderInput.trim().toUpperCase();
    if (!code) {
      setErrorMsg('Vui lòng nhập mã đơn hàng.');
      lockerSound.playErrorBuzz();
      return;
    }

    if (simMode === 'LIVE') {
      if (!selectedLockerId) {
        setErrorMsg('Chưa chọn trạm tủ hoạt động.');
        return;
      }
      liveOpenDepositMutation.mutate(code);
      return;
    }

    // DEMO MODE validation
    if (code !== demoOrder.orderNumber) {
      lockerSound.playErrorBuzz();
      setErrorMsg(`Không tìm thấy đơn ${code}. Hãy dùng mã ${demoOrder.orderNumber}.`);
      pushLog('WARN', `Order lookup failed: ${code}`);
      return;
    }

    if (demoOrder.status === 'AWAITING_DEPOSIT') {
      setOpenCompCode(demoOrder.compartmentCode);
      setActiveActionType('SELLER_DEPOSIT');
      setSensorHasItem(false);
      setSensorWarning(false);
      setErrorMsg('');
      setScreen('DOOR_OPEN');
      lockerSound.playLatchUnlock();
      pushLog('SOLENOID', `UNLOCK latch comp=${demoOrder.compartmentCode} action=SELLER_DEPOSIT`);
      pushLog('SENSOR', `IR_BEAM comp=${demoOrder.compartmentCode} state=EMPTY weight=0g`);
    } else if (demoOrder.status === 'AWAITING_RETURN_DEPOSIT' && demoOrder.returnCompartmentCode) {
      setOpenCompCode(demoOrder.returnCompartmentCode);
      setActiveActionType('RETURN_DEPOSIT');
      setSensorHasItem(false);
      setSensorWarning(false);
      setErrorMsg('');
      setScreen('DOOR_OPEN');
      lockerSound.playLatchUnlock();
      pushLog('SOLENOID', `UNLOCK latch comp=${demoOrder.returnCompartmentCode} action=RETURN_DEPOSIT`);
    } else {
      lockerSound.playErrorBuzz();
      setErrorMsg(`Đơn ${code} hiện đang ở trạng thái ${demoOrder.status}, không thể gửi đồ.`);
    }
  };

  const handlePickupSubmit = () => {
    if (pinInput.length < 6) {
      setErrorMsg('Vui lòng nhập đủ 6 chữ số mã PIN.');
      lockerSound.playErrorBuzz();
      return;
    }

    if (simMode === 'LIVE') {
      if (!selectedLockerId) {
        setErrorMsg('Chưa chọn trạm tủ hoạt động.');
        return;
      }
      liveOpenPickupMutation.mutate(pinInput);
      return;
    }

    // DEMO MODE validation
    if (demoOrder.status === 'READY_FOR_PICKUP' && demoOrder.pickupPin === pinInput) {
      setOpenCompCode(demoOrder.compartmentCode);
      setActiveActionType('BUYER_PICKUP');
      setSensorHasItem(true);
      setSensorWarning(false);
      setErrorMsg('');
      setScreen('DOOR_OPEN');
      lockerSound.playLatchUnlock();
      pushLog('SOLENOID', `PIN_OK -> UNLOCK latch comp=${demoOrder.compartmentCode} action=BUYER_PICKUP`);
      pushLog('SENSOR', `IR_BEAM comp=${demoOrder.compartmentCode} state=ITEM_PRESENT`);
    } else if (
      demoOrder.status === 'READY_FOR_RETURN_PICKUP' &&
      demoOrder.returnPin === pinInput &&
      demoOrder.returnCompartmentCode
    ) {
      setOpenCompCode(demoOrder.returnCompartmentCode);
      setActiveActionType('RETURN_PICKUP');
      setSensorHasItem(true);
      setSensorWarning(false);
      setErrorMsg('');
      setScreen('DOOR_OPEN');
      lockerSound.playLatchUnlock();
      pushLog('SOLENOID', `RETURN_PIN_OK -> UNLOCK latch comp=${demoOrder.returnCompartmentCode}`);
    } else {
      lockerSound.playErrorBuzz();
      setErrorMsg('Mã PIN không chính xác hoặc ngăn tủ chưa sẵn sàng nhận hàng.');
      pushLog('WARN', `PIN mismatch at keypad: ******`);
    }
  };

  const handleToggleParcelInside = () => {
    if (!openCompCode) return;
    lockerSound.playParcelMove();
    const next = !sensorHasItem;
    setSensorHasItem(next);
    setSensorWarning(false);
    setErrorMsg('');
    pushLog(
      'SENSOR',
      next
        ? `IR_BEAM comp=${openCompCode} state=ITEM_PRESENT weight=${demoOrder.isRental ? '790g' : '420g'}`
        : `IR_BEAM comp=${openCompCode} state=EMPTY weight=0g`
    );
  };

  const handleDoorCloseAttempt = () => {
    if (!openCompCode || !activeActionType) return;

    if (simMode === 'LIVE') {
      liveConfirmMutation.mutate();
      return;
    }

    const isDeposit = activeActionType === 'SELLER_DEPOSIT' || activeActionType === 'RETURN_DEPOSIT';

    // Realistic Hardware Sensor Guard!
    if (isDeposit && !sensorHasItem) {
      lockerSound.playErrorBuzz();
      setSensorWarning(true);
      const warnText =
        'Cảm biến hồng ngoại báo NGĂN ĐANG TRỐNG! Chốt tự động giữ mở — vui lòng bấm đặt gói hàng vào ngăn trước khi đóng cửa.';
      setErrorMsg(warnText);
      pushLog('WARN', `CLOSE_BLOCKED comp=${openCompCode} reason=IR_EMPTY_ON_DEPOSIT`);
      return;
    }

    if (!isDeposit && sensorHasItem) {
      lockerSound.playErrorBuzz();
      setSensorWarning(true);
      const warnText =
        'Cảm biến phát hiện VẪN CÒN ĐỒ TRONG NGĂN! Vui lòng bấm lấy gói hàng ra trước khi đóng cửa để tránh bỏ quên.';
      setErrorMsg(warnText);
      pushLog('WARN', `CLOSE_BLOCKED comp=${openCompCode} reason=IR_OCCUPIED_ON_PICKUP`);
      return;
    }

    // Valid physical door close!
    lockerSound.playDoorClose();
    setTimeout(() => lockerSound.playSuccessChime(), 160);
    pushLog('REED', `DOOR_CLOSED & LOCKED comp=${openCompCode}`);

    const targetCode = openCompCode;
    const randomPin = String(Math.floor(100000 + Math.random() * 900000));

    if (activeActionType === 'SELLER_DEPOSIT') {
      setDemoCompartments((prev) =>
        prev.map((c) => (c.code === targetCode ? { ...c, status: 'OCCUPIED' } : c))
      );
      setDemoOrder((prev) => ({
        ...prev,
        status: 'READY_FOR_PICKUP',
        pickupPin: randomPin,
      }));
      pushLog('ESCROW', `Order ${demoOrder.orderNumber} -> READY_FOR_PICKUP · PIN generated`);
      setSuccessInfo({
        title: `Đã gửi hàng vào ngăn ${targetCode}`,
        detail: `Cảm biến xác nhận hàng đã nằm an toàn trong tủ. Hệ thống đã sinh mã PIN 6 chữ số gửi tới người mua.`,
        compartmentCode: targetCode,
        orderNumber: demoOrder.orderNumber,
        newStatus: 'READY_FOR_PICKUP',
        generatedPin: randomPin,
      });
    } else if (activeActionType === 'BUYER_PICKUP') {
      if (demoOrder.isRental) {
        // Rental moves to RENTING and immediately reserves return compartment C01 for demo smoothness
        setDemoCompartments((prev) =>
          prev.map((c) => {
            if (c.code === targetCode) return { ...c, status: 'AVAILABLE' };
            if (c.code === demoOrder.returnCompartmentCode) return { ...c, status: 'RESERVED' };
            return c;
          })
        );
        setDemoOrder((prev) => ({
          ...prev,
          status: 'AWAITING_RETURN_DEPOSIT',
          pickupPin: null,
          escrowStatus: 'Đang thuê · Cọc 500.000đ được giữ an toàn',
        }));
        pushLog('ESCROW', `Rental active -> Sẵn sàng trả đồ vào ngăn ${demoOrder.returnCompartmentCode}`);
        setSuccessInfo({
          title: `Người thuê đã nhận đồ từ ngăn ${targetCode}`,
          detail: `Ngăn ${targetCode} đã giải phóng về TRỐNG. Khi hết hạn thuê, người thuê nhập mã đơn để trả đồ vào ngăn ${demoOrder.returnCompartmentCode}.`,
          compartmentCode: targetCode,
          orderNumber: demoOrder.orderNumber,
          newStatus: 'AWAITING_RETURN_DEPOSIT',
        });
      } else {
        setDemoCompartments((prev) =>
          prev.map((c) => (c.code === targetCode ? { ...c, status: 'AVAILABLE' } : c))
        );
        setDemoOrder((prev) => ({
          ...prev,
          status: 'COMPLETED',
          pickupPin: null,
          escrowStatus: 'Đã giải ngân 350.000đ về ví Người bán',
        }));
        pushLog('ESCROW', `SETTLED +350,000 VND -> Seller Wallet · Order COMPLETED`);
        setSuccessInfo({
          title: `Nhận hàng thành công & Hoàn tất đơn`,
          detail: `Ngăn ${targetCode} đã trống và sẵn sàng cho giao dịch kế tiếp. Tiền ký quỹ Escrow đã giải ngân tự động về ví người bán.`,
          compartmentCode: targetCode,
          orderNumber: demoOrder.orderNumber,
          newStatus: 'COMPLETED',
        });
      }
    } else if (activeActionType === 'RETURN_DEPOSIT') {
      setDemoCompartments((prev) =>
        prev.map((c) => (c.code === targetCode ? { ...c, status: 'OCCUPIED' } : c))
      );
      setDemoOrder((prev) => ({
        ...prev,
        status: 'READY_FOR_RETURN_PICKUP',
        returnPin: randomPin,
      }));
      pushLog('ESCROW', `Return deposited at ${targetCode} -> PIN sent to Owner`);
      setSuccessInfo({
        title: `Đã trả đồ thuê vào ngăn ${targetCode}`,
        detail: `Hệ thống đã ghi nhận đồ thuê trả về tủ và gửi mã PIN 6 chữ số để chủ đồ đến nhận lại.`,
        compartmentCode: targetCode,
        orderNumber: demoOrder.orderNumber,
        newStatus: 'READY_FOR_RETURN_PICKUP',
        generatedPin: randomPin,
      });
    } else if (activeActionType === 'RETURN_PICKUP') {
      setDemoCompartments((prev) =>
        prev.map((c) => (c.code === targetCode ? { ...c, status: 'AVAILABLE' } : c))
      );
      setDemoOrder((prev) => ({
        ...prev,
        status: 'COMPLETED',
        returnPin: null,
        escrowStatus: 'Đã trả phí thuê + Hoàn 100% cọc 500.000đ',
      }));
      pushLog('ESCROW', `Rental COMPLETED · Refunded 500,000 VND deposit -> Renter Wallet`);
      setSuccessInfo({
        title: `Chủ đồ đã nhận lại đồ & Hoàn cọc 100%`,
        detail: `Ngăn ${targetCode} đã giải phóng. Hệ thống đã hoàn trả 500.000đ tiền cọc về ví người thuê và thanh toán phí thuê cho chủ đồ.`,
        compartmentCode: targetCode,
        orderNumber: demoOrder.orderNumber,
        newStatus: 'COMPLETED',
      });
    }

    setOpenCompCode(null);
    setActiveActionType(null);
    setSensorWarning(false);
    setErrorMsg('');
    setPinInput('');
    setOrderInput('');
    setScreen('SUCCESS');
  };

  const handleReopenLatch = () => {
    if (simMode === 'LIVE') {
      liveReopenMutation.mutate();
      return;
    }
    lockerSound.playLatchUnlock();
    setSensorWarning(false);
    setErrorMsg('');
    pushLog('SOLENOID', `REOPEN latch comp=${openCompCode} · Door remains open 30s`);
  };

  const handleCancelOpenDoor = () => {
    if (simMode === 'LIVE') {
      liveCancelMutation.mutate();
      return;
    }
    lockerSound.playDoorClose();
    pushLog('REED', `Session cancelled by user · comp=${openCompCode} reverted safely`);
    setOpenCompCode(null);
    setActiveActionType(null);
    setSensorWarning(false);
    setErrorMsg('');
    setScreen('IDLE');
  };

  const handleKeyPress = (key: string) => {
    lockerSound.playKeyBeep(key === 'BACK' || key === 'CLEAR' ? 540 : 880);
    setErrorMsg('');
    if (key === 'BACK') {
      setPinInput((p) => p.slice(0, -1));
    } else if (key === 'CLEAR') {
      setPinInput('');
    } else if (pinInput.length < 6) {
      setPinInput((p) => p + key);
    }
  };

  // Map Live Backend compartments to SimCompartment format
  const displayedCompartments: SimCompartment[] =
    simMode === 'DEMO'
      ? demoCompartments
      : liveRawCompartments.map((c, idx) => ({
          id: c.id,
          code: c.code,
          size: inferSize(idx),
          status: (c.status as SimCompartment['status']) || 'AVAILABLE',
        }));

  const currentLiveLocker = liveLockers.find((l) => l.id === selectedLockerId);

  const highlightedDemoCode =
    simMode === 'DEMO'
      ? demoOrder.status === 'AWAITING_DEPOSIT' || demoOrder.status === 'READY_FOR_PICKUP'
        ? demoOrder.compartmentCode
        : demoOrder.status === 'AWAITING_RETURN_DEPOSIT' ||
            demoOrder.status === 'READY_FOR_RETURN_PICKUP'
          ? demoOrder.returnCompartmentCode || null
          : null
      : null;

  const isDepositScreenRecommended =
    simMode === 'DEMO' &&
    (demoOrder.status === 'AWAITING_DEPOSIT' || demoOrder.status === 'AWAITING_RETURN_DEPOSIT');

  const isPickupScreenRecommended =
    simMode === 'DEMO' &&
    (demoOrder.status === 'READY_FOR_PICKUP' || demoOrder.status === 'READY_FOR_RETURN_PICKUP');

  const activeDemoPin =
    demoOrder.status === 'READY_FOR_PICKUP'
      ? demoOrder.pickupPin
      : demoOrder.status === 'READY_FOR_RETURN_PICKUP'
        ? demoOrder.returnPin
        : null;

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 flex flex-col font-sans">
      {/* Top Transparency & Mode Switcher Header */}
      <header className="bg-[#0b1120]/95 backdrop-blur-md border-b border-white/[0.08] sticky top-0 z-40">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-300 hover:text-white transition"
              title="Quay lại Chợ sinh viên"
              aria-label="Quay lại Chợ sinh viên"
            >
              <ArrowLeft size={16} />
            </Link>
            <BrandMark size="sm" tone="emerald" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display font-bold text-white text-sm sm:text-base tracking-tight">
                  Smart Locker Digital Twin
                </h1>
                <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] font-mono font-bold text-amber-300 tracking-wider">
                  MÔ PHỎNG TƯƠNG TÁC
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Trải nghiệm thực tế cơ chế chốt điện tử, cảm biến hồng ngoại &amp; giải ngân ký quỹ Escrow
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Mode Toggle: Guided Demo vs Live Backend */}
            <div className="inline-flex p-1 rounded-lg bg-white/[0.04] border border-white/10">
              <button
                type="button"
                onClick={() => handleSwitchMode('DEMO')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                  simMode === 'DEMO'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles size={13} />
                <span>Demo kịch bản</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('LIVE')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                  simMode === 'LIVE'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Server size={13} />
                <span>Backend thật</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-300 hover:text-white transition"
              title={soundEnabled ? 'Tắt âm thanh mô phỏng' : 'Bật âm thanh mô phỏng'}
              aria-label={soundEnabled ? 'Tắt âm thanh mô phỏng' : 'Bật âm thanh mô phỏng'}
            >
              {soundEnabled ? <Volume2 size={16} className="text-emerald-400" /> : <VolumeX size={16} />}
            </button>

            <Link
              to="/kiosk"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-slate-300 hover:text-white transition"
            >
              <Monitor size={14} />
              <span>Màn hình Kiosk thuần</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Top Scenario & Business Flow Bar */}
        {simMode === 'DEMO' ? (
          <div className="bg-[#0b1120] border border-white/[0.08] rounded-2xl p-4 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Scenario Picker */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mr-1">
                  Kịch bản demo:
                </span>
                {[
                  { id: 'SALE_ESCROW' as ScenarioId, label: '1. Mua bán Escrow' },
                  { id: 'RENTAL_CYCLE' as ScenarioId, label: '2. Thuê & Trả đồ' },
                  { id: 'SENSOR_ERROR' as ScenarioId, label: '3. Thử lỗi cảm biến' },
                ].map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => resetScenario(sc.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
                      scenario === sc.id
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                        : 'bg-white/[0.03] text-slate-400 border-white/10 hover:text-white hover:bg-white/[0.07]'
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>

              {/* Active Demo Order + Escrow Pill */}
              <div className="flex items-center gap-2.5 flex-wrap text-xs">
                <div className="px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 flex items-center gap-2">
                  <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                  <span className="text-slate-300">{demoOrder.escrowStatus}</span>
                </div>
                <button
                  type="button"
                  onClick={() => resetScenario(scenario)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-300 hover:text-white transition"
                >
                  <RefreshCw size={13} />
                  <span>Chạy lại</span>
                </button>
              </div>
            </div>

            {/* Live Order Business State Bar */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 pt-2 border-t border-white/[0.06] text-xs">
              <div
                className={`p-2.5 rounded-xl border ${
                  demoOrder.status === 'AWAITING_DEPOSIT'
                    ? 'bg-sky-500/10 border-sky-500/40 text-white'
                    : 'bg-white/[0.02] border-white/[0.06] text-slate-400'
                }`}
              >
                <div className="text-[10px] font-mono uppercase tracking-wider text-sky-400">
                  Bước 1 · Người bán
                </div>
                <div className="font-semibold mt-0.5 truncate">Gửi hàng vào ngăn {demoOrder.compartmentCode}</div>
              </div>

              <div
                className={`p-2.5 rounded-xl border ${
                  demoOrder.status === 'READY_FOR_PICKUP'
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-white'
                    : 'bg-white/[0.02] border-white/[0.06] text-slate-400'
                }`}
              >
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                  Bước 2 · Người mua
                </div>
                <div className="font-semibold mt-0.5 truncate">
                  {demoOrder.pickupPin ? `Nhập PIN ${demoOrder.pickupPin}` : 'Chờ sinh PIN 6 số'}
                </div>
              </div>

              <div
                className={`p-2.5 rounded-xl border ${
                  demoOrder.status === 'AWAITING_RETURN_DEPOSIT' ||
                  demoOrder.status === 'READY_FOR_RETURN_PICKUP'
                    ? 'bg-amber-500/10 border-amber-500/40 text-white'
                    : 'bg-white/[0.02] border-white/[0.06] text-slate-400'
                }`}
              >
                <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400">
                  {demoOrder.isRental ? 'Bước 3 · Trả đồ thuê' : 'Bước 3 · Cảm biến'}
                </div>
                <div className="font-semibold mt-0.5 truncate">
                  {demoOrder.isRental
                    ? demoOrder.returnPin
                      ? `Chủ đồ nhập PIN ${demoOrder.returnPin}`
                      : `Trả vào ngăn ${demoOrder.returnCompartmentCode}`
                    : 'Kiểm tra IR & Đóng chốt'}
                </div>
              </div>

              <div
                className={`p-2.5 rounded-xl border ${
                  demoOrder.status === 'COMPLETED'
                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                    : 'bg-white/[0.02] border-white/[0.06] text-slate-400'
                }`}
              >
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                  Bước 4 · Escrow
                </div>
                <div className="font-semibold mt-0.5 truncate">
                  {demoOrder.status === 'COMPLETED' ? 'Hoàn tất & Đã giải ngân' : 'Chờ chốt bàn giao'}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Live Backend Station Picker */
          <div className="bg-[#0b1120] border border-white/[0.08] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-live-pulse shrink-0" />
              <div>
                <div className="text-xs font-semibold text-white">
                  Kết nối trực tiếp API Backend (`/api/v1/kiosk/lockers/sessions/*`)
                </div>
                <p className="text-[11px] text-slate-400">
                  Thao tác mở cửa, xác nhận cảm biến và đóng cửa sẽ cập nhật trực tiếp trạng thái đơn hàng &amp; ví tiền thật.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-slate-400">Trạm tủ:</span>
              <select
                value={selectedLockerId || ''}
                onChange={(e) => {
                  setSelectedLockerId(Number(e.target.value));
                  setScreen('IDLE');
                  setOpenCompCode(null);
                  setLiveSession(null);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#111a30] border border-white/15 text-xs font-semibold text-emerald-300 focus:outline-hidden"
              >
                {liveLockers.length === 0 ? (
                  <option value="">Đang tải danh sách trạm...</option>
                ) : (
                  liveLockers.map((l) => (
                    <option key={l.id} value={l.id} className="bg-slate-900 text-white">
                      {l.name} ({l.location})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>
        )}

        {/* Main 2-Column Hardware + Touchscreen Workspace */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT: 3D Physical Smart Locker Cabinet */}
          <div className="xl:col-span-7 2xl:col-span-8">
            <PhysicalLockerCabinet
              stationName={
                simMode === 'DEMO'
                  ? 'Trạm Smart Locker KTX Khu A — Sảnh Tầng 1'
                  : currentLiveLocker?.name || 'Trạm Smart Locker'
              }
              stationLocation={
                simMode === 'DEMO'
                  ? 'Mã trạm: SL-KTX-A01 · 12 ngăn tự động (S / M / L)'
                  : currentLiveLocker?.location || 'Đang đồng bộ từ máy chủ...'
              }
              compartments={displayedCompartments}
              openCompartmentCode={openCompCode}
              activeSessionType={activeActionType}
              sensorHasItem={sensorHasItem}
              sensorWarning={sensorWarning}
              highlightedCode={highlightedDemoCode}
              onToggleParcelInside={handleToggleParcelInside}
              onDoorCloseAttempt={handleDoorCloseAttempt}
              onSelectCompartment={(comp) => {
                pushLog('SENSOR', `Inspect comp=${comp.code} size=${comp.size} status=${comp.status}`);
              }}
            />
          </div>

          {/* RIGHT: Embedded Capacitive Touchscreen + Hardware Telemetry */}
          <div className="xl:col-span-5 2xl:col-span-4 space-y-4">
            {/* Embedded Touchscreen Chassis */}
            <div className="bg-[#0b1120] rounded-2xl border-2 border-slate-700/80 shadow-2xl shadow-black/50 overflow-hidden">
              {/* Screen Bezel Top */}
              <div className="px-4 py-2.5 bg-[#070b14] border-b border-white/[0.08] flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-400">TOUCHSCREEN TERMINAL · 10.1&quot;</span>
                <span className="text-emerald-400 font-semibold">
                  {screen === 'DOOR_OPEN' ? 'STATE: DOOR_OPEN' : `STATE: ${screen}`}
                </span>
              </div>

              <div className="p-5 min-h-[420px] flex flex-col justify-between">
                {/* SCREEN: IDLE */}
                {screen === 'IDLE' && (
                  <div className="space-y-4 my-auto">
                    <div className="text-center space-y-1 pb-2">
                      <h2 className="font-display text-lg font-bold text-white">
                        Chọn thao tác trên màn hình tủ
                      </h2>
                      <p className="text-xs text-slate-400">
                        {simMode === 'DEMO' && demoOrder.status === 'COMPLETED'
                          ? 'Kịch bản đã hoàn tất. Bấm "Chạy lại" hoặc chọn kịch bản khác ở trên.'
                          : 'Bấm vào nút tương ứng bên dưới để kích hoạt chốt ngăn tủ.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          lockerSound.playKeyBeep(760);
                          setErrorMsg('');
                          setScreen('DEPOSIT');
                        }}
                        className={`p-4 rounded-xl border text-left transition flex items-center justify-between gap-3 group ${
                          isDepositScreenRecommended
                            ? 'bg-sky-500/15 border-sky-400/70 ring-2 ring-sky-400/20'
                            : 'bg-white/[0.03] border-white/10 hover:border-sky-400/50 hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-sky-500/20 text-sky-300 border border-sky-500/30 flex items-center justify-center shrink-0">
                            <PackageCheck size={22} />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-white flex items-center gap-2">
                              <span>Gửi hàng / Trả đồ thuê</span>
                              {isDepositScreenRecommended && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-500 text-slate-950 font-bold">
                                  TIẾP THEO
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                              Nhập mã đơn để mở ngăn đã cấp sẵn
                            </p>
                          </div>
                        </div>
                        <ArrowRight size={16} className="text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          lockerSound.playKeyBeep(880);
                          setErrorMsg('');
                          setScreen('PICKUP');
                        }}
                        className={`p-4 rounded-xl border text-left transition flex items-center justify-between gap-3 group ${
                          isPickupScreenRecommended
                            ? 'bg-emerald-500/15 border-emerald-400/70 ring-2 ring-emerald-400/20'
                            : 'bg-white/[0.03] border-white/10 hover:border-emerald-400/50 hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center justify-center shrink-0">
                            <KeyRound size={22} />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-white flex items-center gap-2">
                              <span>Lấy đồ bằng mã PIN 6 số</span>
                              {isPickupScreenRecommended && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 font-bold">
                                  TIẾP THEO
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                              Mở ngăn tủ nhận hàng hoặc nhận lại đồ thuê
                            </p>
                          </div>
                        </div>
                        <ArrowRight size={16} className="text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition" />
                      </button>
                    </div>

                    {scenario === 'SENSOR_ERROR' && simMode === 'DEMO' && demoOrder.status === 'AWAITING_DEPOSIT' && (
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 leading-relaxed">
                        <strong>Mẹo kiểm thử kịch bản 3:</strong> Mở ngăn <span className="font-mono font-bold">A02</span> rồi thử bấm <em>Đóng cửa</em> ngay khi chưa đặt hàng vào ngăn để xem cảm biến IR chặn đóng cửa như thế nào.
                      </div>
                    )}
                  </div>
                )}

                {/* SCREEN: DEPOSIT */}
                {screen === 'DEPOSIT' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg('');
                          setScreen('IDLE');
                        }}
                        className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                      >
                        <ArrowLeft size={14} /> Quay lại
                      </button>
                      <span className="text-[11px] font-mono font-semibold text-sky-400">
                        PHA 1 · GỬI / TRẢ ĐỒ
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-display text-lg font-bold text-white">Nhập mã đơn hàng</h3>
                      <p className="text-xs text-slate-400">
                        Hệ thống sẽ đối chiếu đơn tại trạm và bật chốt ngăn được chỉ định.
                      </p>
                    </div>

                    <input
                      type="text"
                      value={orderInput}
                      onChange={(e) => {
                        setOrderInput(e.target.value);
                        setErrorMsg('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleDepositSubmit();
                      }}
                      placeholder="ORD-2026..."
                      className="w-full px-4 py-3 rounded-xl bg-[#070b14] border border-white/15 focus:border-sky-400 text-center font-mono text-base text-white placeholder:text-slate-600 focus:outline-hidden"
                    />

                    {/* Quick-fill helpers for effortless demo */}
                    {simMode === 'DEMO' && (
                      <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-sky-500/10 border border-sky-500/25 text-xs">
                        <span className="text-sky-200 truncate">
                          Mã đơn demo: <strong className="font-mono text-white">{demoOrder.orderNumber}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            lockerSound.playKeyBeep(960);
                            setOrderInput(demoOrder.orderNumber);
                            setErrorMsg('');
                          }}
                          className="px-2.5 py-1 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-[11px] shrink-0 transition"
                        >
                          Điền nhanh
                        </button>
                      </div>
                    )}

                    {simMode === 'LIVE' && liveDepositCandidates.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-[11px] text-slate-400 block">
                          Đơn thật của bạn đang chờ gửi tại trạm này:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {liveDepositCandidates.map((o) => (
                            <button
                              key={o.id}
                              type="button"
                              onClick={() => {
                                lockerSound.playKeyBeep(960);
                                setOrderInput(o.orderNumber);
                                setErrorMsg('');
                              }}
                              className="px-2.5 py-1 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-200 font-mono text-[11px] transition"
                            >
                              {o.orderNumber}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {errorMsg && (
                      <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
                        <AlertCircle size={15} className="shrink-0 mt-0.5" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleDepositSubmit}
                      disabled={!orderInput.trim() || liveOpenDepositMutation.isPending}
                      className="w-full h-12 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-40"
                    >
                      <Unlock size={17} />
                      <span>
                        {liveOpenDepositMutation.isPending ? 'Đang mở chốt ngăn...' : 'Kích hoạt mở chốt ngăn'}
                      </span>
                    </button>
                  </div>
                )}

                {/* SCREEN: PICKUP KEYPAD */}
                {screen === 'PICKUP' && (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg('');
                          setPinInput('');
                          setScreen('IDLE');
                        }}
                        className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                      >
                        <ArrowLeft size={14} /> Quay lại
                      </button>
                      <span className="text-[11px] font-mono font-semibold text-emerald-400">
                        PHA 1 · NHẬP PIN 6 SỐ
                      </span>
                    </div>

                    {/* 6-digit PIN indicator */}
                    <div className="grid grid-cols-6 gap-2 py-1">
                      {[0, 1, 2, 3, 4, 5].map((i) => (
                        <div
                          key={i}
                          className={`h-12 rounded-lg border-2 flex items-center justify-center font-mono text-xl font-bold transition ${
                            pinInput[i]
                              ? 'border-emerald-500 bg-emerald-500/10 text-emerald-300'
                              : 'border-white/15 bg-[#070b14] text-slate-600'
                          }`}
                        >
                          {pinInput[i] || '•'}
                        </div>
                      ))}
                    </div>

                    {/* Quick-fill PIN chip in Demo or Live mode */}
                    {simMode === 'DEMO' && activeDemoPin && (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs">
                        <span className="text-emerald-200">
                          PIN hiện tại: <strong className="font-mono text-white tracking-widest">{activeDemoPin}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            lockerSound.playKeyBeep(960);
                            setPinInput(activeDemoPin);
                            setErrorMsg('');
                          }}
                          className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] transition"
                        >
                          Điền nhanh
                        </button>
                      </div>
                    )}

                    {simMode === 'LIVE' && livePickupCandidates.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {livePickupCandidates.map((o) => {
                          const code = o.returnPickupCode || o.pickupCode || '';
                          return (
                            <button
                              key={o.id}
                              type="button"
                              onClick={() => {
                                lockerSound.playKeyBeep(960);
                                setPinInput(code);
                                setErrorMsg('');
                              }}
                              className="px-2.5 py-1 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-200 font-mono text-[11px] transition"
                            >
                              {o.orderNumber} · PIN {code}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {errorMsg && (
                      <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
                        <AlertCircle size={14} className="shrink-0 mt-0.5" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    {/* Capacitive 3x4 Keypad */}
                    <div className="grid grid-cols-3 gap-2">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLEAR', '0', 'BACK'].map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => handleKeyPress(k)}
                          className={`h-11 rounded-lg font-bold text-base flex items-center justify-center transition active:scale-95 ${
                            k === 'CLEAR' || k === 'BACK'
                              ? 'bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 text-xs border border-white/10'
                              : 'bg-[#121c33] hover:bg-[#1a2747] text-white border border-white/10 font-mono'
                          }`}
                        >
                          {k === 'BACK' ? <Delete size={16} /> : k === 'CLEAR' ? 'XÓA' : k}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handlePickupSubmit}
                      disabled={pinInput.length < 6 || liveOpenPickupMutation.isPending}
                      className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-40"
                    >
                      <Unlock size={17} />
                      <span>
                        {liveOpenPickupMutation.isPending ? 'Đang xác thực PIN...' : 'Mở chốt ngăn lấy đồ'}
                      </span>
                    </button>
                  </div>
                )}

                {/* SCREEN: PHASE 2 — DOOR OPEN */}
                {screen === 'DOOR_OPEN' && openCompCode && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-amber-300">
                        <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                        CỬA NGĂN {openCompCode} ĐANG MỞ
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">PHA 2 · CẢM BIẾN</span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Trạng thái cửa:</span>
                        <span className="font-mono font-bold text-amber-300">REED_SWITCH: OPEN</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Cảm biến hồng ngoại:</span>
                        <span
                          className={`font-mono font-bold ${
                            sensorHasItem ? 'text-amber-300' : 'text-emerald-400'
                          }`}
                        >
                          {sensorHasItem ? 'ITEM_PRESENT' : 'EMPTY'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Hành động tiếp theo:</span>
                        <span className="text-white font-medium">
                          {activeActionType === 'SELLER_DEPOSIT' || activeActionType === 'RETURN_DEPOSIT'
                            ? sensorHasItem
                              ? 'Đóng cửa để chốt gửi'
                              : 'Đặt hàng vào ngăn'
                            : sensorHasItem
                              ? 'Lấy hàng ra khỏi ngăn'
                              : 'Đóng cửa để hoàn tất'}
                        </span>
                      </div>
                    </div>

                    {errorMsg && (
                      <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2">
                        <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-400" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={handleToggleParcelInside}
                        className="w-full h-11 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-white font-semibold text-xs sm:text-sm transition"
                      >
                        {sensorHasItem
                          ? `Lấy gói hàng ra khỏi ngăn ${openCompCode}`
                          : `Đặt gói hàng vào trong ngăn ${openCompCode}`}
                      </button>

                      <button
                        type="button"
                        onClick={handleDoorCloseAttempt}
                        disabled={liveConfirmMutation.isPending}
                        className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-40"
                      >
                        <CheckCircle2 size={17} />
                        <span>
                          {liveConfirmMutation.isPending
                            ? 'Đang xác nhận cảm biến...'
                            : `Đóng cửa ngăn ${openCompCode} & Chốt phiên`}
                        </span>
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={handleReopenLatch}
                          disabled={liveReopenMutation.isPending}
                          className="h-10 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs font-medium text-slate-300 flex items-center justify-center gap-1.5 transition"
                        >
                          <RotateCcw size={13} />
                          <span>Mở lại chốt</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelOpenDoor}
                          disabled={liveCancelMutation.isPending}
                          className="h-10 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-xs font-medium text-rose-300 flex items-center justify-center gap-1.5 transition"
                        >
                          <XCircle size={13} />
                          <span>Hủy phiên</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* SCREEN: SUCCESS RECEIPT */}
                {screen === 'SUCCESS' && successInfo && (
                  <div className="space-y-4 my-auto text-center">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
                      <CheckCircle2 size={26} />
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-display text-lg font-bold text-white">{successInfo.title}</h3>
                      <p className="text-xs text-slate-300 leading-relaxed">{successInfo.detail}</p>
                    </div>

                    {successInfo.generatedPin && (
                      <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-300 block">
                          Mã PIN 6 số vừa cấp cho người nhận
                        </span>
                        <div className="flex items-center justify-center gap-2.5">
                          <span className="font-mono text-2xl font-extrabold tracking-[0.25em] text-white">
                            {successInfo.generatedPin}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(successInfo.generatedPin!);
                              setCopiedPin(true);
                              setTimeout(() => setCopiedPin(false), 1500);
                            }}
                            className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 text-emerald-300 transition"
                            aria-label="Sao chép mã PIN"
                          >
                            {copiedPin ? <Check size={14} /> : <Copy size={14} />}
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col gap-2 pt-1">
                      {simMode === 'DEMO' && successInfo.generatedPin && (
                        <button
                          type="button"
                          onClick={() => {
                            setPinInput(successInfo.generatedPin!);
                            setSuccessInfo(null);
                            setScreen('PICKUP');
                          }}
                          className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition"
                        >
                          <KeyRound size={16} />
                          <span>Chuyển sang vai người nhận &amp; Nhập PIN ngay</span>
                        </button>
                      )}

                      {simMode === 'DEMO' && successInfo.newStatus === 'AWAITING_RETURN_DEPOSIT' && (
                        <button
                          type="button"
                          onClick={() => {
                            setOrderInput(demoOrder.orderNumber);
                            setSuccessInfo(null);
                            setScreen('DEPOSIT');
                          }}
                          className="w-full h-11 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition"
                        >
                          <PackageCheck size={16} />
                          <span>Tiếp tục bước Trả đồ thuê vào ngăn {demoOrder.returnCompartmentCode}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setSuccessInfo(null);
                          setScreen('IDLE');
                        }}
                        className="w-full h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-slate-200 transition"
                      >
                        Về màn hình chính
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Live IoT Hardware Telemetry Console */}
            <div className="bg-[#080d18] rounded-xl border border-white/[0.08] overflow-hidden">
              <div className="px-3.5 py-2 border-b border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Terminal size={12} className="text-emerald-400" />
                  HARDWARE TELEMETRY LOG
                </span>
                <span className="text-[10px] text-slate-500">{telemetry.length} events</span>
              </div>
              <div className="p-3 max-h-44 overflow-y-auto space-y-1.5 font-mono text-[11px]">
                {telemetry.map((entry) => (
                  <div key={entry.id} className="flex items-start gap-2 leading-snug">
                    <span className="text-slate-600 shrink-0">{entry.time}</span>
                    <span
                      className={`shrink-0 font-bold ${
                        entry.tag === 'WARN'
                          ? 'text-rose-400'
                          : entry.tag === 'ESCROW'
                            ? 'text-emerald-400'
                            : entry.tag === 'SOLENOID'
                              ? 'text-amber-300'
                              : entry.tag === 'SENSOR'
                                ? 'text-sky-400'
                                : 'text-slate-300'
                      }`}
                    >
                      [{entry.tag}]
                    </span>
                    <span className="text-slate-300 break-words">{entry.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
