import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { axiosInstance } from '../../../api/axios';
import { useAuth } from '../../../contexts/AuthContext';
import type { KioskActionResponse, KioskCompartmentInfo, KioskLockerInfo } from '../../../types/kiosk';
import type {
  ActiveUserOrderSummary,
  LockerActionType,
  ScenarioId,
  ScreenState,
  SimCompartment,
  SimMode,
  SuccessInfo,
  TelemetryEntry,
  TelemetryTag,
} from '../../../types/locker/simulation';
import { lockerSound } from '../../../utils/lockerSound';
import {
  createInitialDemoCompartments,
  createInitialDemoOrder,
  formatNowMs,
  inferSize,
  scenarioLabel,
} from '../demoState';

type ApiError = { response?: { data?: { message?: string } } };

const readError = (err: ApiError, fallback: string) => err.response?.data?.message || fallback;

export const useLockerSimulation = () => {
  const { isAuthenticated } = useAuth();

  const [simMode, setSimMode] = useState<SimMode>('DEMO');
  const [scenario, setScenario] = useState<ScenarioId>('SALE_ESCROW');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [screen, setScreen] = useState<ScreenState>('IDLE');
  const [orderInput, setOrderInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [openCompCode, setOpenCompCode] = useState<string | null>(null);
  const [activeActionType, setActiveActionType] = useState<LockerActionType | null>(null);
  const [sensorHasItem, setSensorHasItem] = useState(false);
  const [sensorWarning, setSensorWarning] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successInfo, setSuccessInfo] = useState<SuccessInfo | null>(null);
  const [copiedPin, setCopiedPin] = useState(false);
  const [demoCompartments, setDemoCompartments] = useState<SimCompartment[]>(() =>
    createInitialDemoCompartments('SALE_ESCROW')
  );
  const [demoOrder, setDemoOrder] = useState(() => createInitialDemoOrder('SALE_ESCROW'));
  const [selectedLockerId, setSelectedLockerId] = useState<number | null>(null);
  const [liveSession, setLiveSession] = useState<KioskActionResponse | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryEntry[]>([
    {
      id: 1,
      time: formatNowMs(),
      tag: 'SOLENOID',
      text: 'Bộ điều khiển SL12 khởi tạo thành công. 12 ngăn tủ sẵn sàng.',
      simulated: true,
    },
  ]);

  const simModeRef = useRef(simMode);
  simModeRef.current = simMode;

  const pushLog = useCallback((tag: TelemetryTag, text: string) => {
    const simulated = simModeRef.current === 'DEMO';
    setTelemetry((prev) =>
      [{ id: Date.now() + Math.random(), time: formatNowMs(), tag, text, simulated }, ...prev].slice(0, 24)
    );
  }, []);

  useEffect(() => {
    lockerSound.enabled = soundEnabled;
  }, [soundEnabled]);

  const { data: liveLockers = [], isLoading: lockersLoading, isError: lockersError } = useQuery<KioskLockerInfo[]>({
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

  const {
    data: liveRawCompartments = [],
    refetch: refetchLiveCompartments,
    isLoading: compartmentsLoading,
    isError: compartmentsError,
  } = useQuery<KioskCompartmentInfo[]>({
    queryKey: ['sim-kiosk-compartments', selectedLockerId],
    queryFn: () =>
      axiosInstance.get(`/api/v1/kiosk/lockers/${selectedLockerId}/compartments`).then((res) => {
        if (Array.isArray(res.data)) return res.data;
        if (Array.isArray(res.data?.content)) return res.data.content;
        return [];
      }),
    enabled: simMode === 'LIVE' && !!selectedLockerId,
  });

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
    pushLog('API', `Nạp kịch bản mô phỏng: ${scenarioLabel(targetScenario)}.`);
  };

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
    pushLog(
      'API',
      nextMode === 'LIVE'
        ? 'Chuyển sang dữ liệu Backend. Các ngăn bên dưới lấy từ API kiosk.'
        : 'Chuyển sang chế độ mô phỏng. Trạng thái ngăn không ghi vào Backend.'
    );
  };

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
      setActiveActionType(data.actionType === 'RETURN_DEPOSIT' ? 'RETURN_DEPOSIT' : 'SELLER_DEPOSIT');
      setSensorHasItem(false);
      setSensorWarning(false);
      setErrorMsg('');
      setScreen('DOOR_OPEN');
      lockerSound.playLatchUnlock();
      pushLog('API', `POST /sessions/deposit thành công (${data.orderNumber}).`);
      pushLog('SOLENOID', `Mở chốt ngăn ${data.compartmentCode}. Cửa đang mở.`);
    },
    onError: (err: ApiError) => {
      lockerSound.playErrorBuzz();
      const msg = readError(err, 'Không tìm thấy đơn chờ gửi tại trạm tủ này.');
      setErrorMsg(msg);
      pushLog('WARN', `Từ chối gửi hàng: ${msg}`);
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
      setActiveActionType(data.actionType === 'RETURN_PICKUP' ? 'RETURN_PICKUP' : 'BUYER_PICKUP');
      setSensorHasItem(true);
      setSensorWarning(false);
      setErrorMsg('');
      setScreen('DOOR_OPEN');
      lockerSound.playLatchUnlock();
      pushLog('API', `POST /sessions/pickup thành công (${data.orderNumber}).`);
      pushLog('SOLENOID', `Mở chốt ngăn ${data.compartmentCode}. Cửa đang mở.`);
    },
    onError: (err: ApiError) => {
      lockerSound.playErrorBuzz();
      const msg = readError(err, 'Mã PIN không hợp lệ hoặc đơn không thuộc tủ này.');
      setErrorMsg(msg);
      pushLog('WARN', `Từ chối PIN: ${msg}`);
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
        title: `Đã đóng cửa và chốt ngăn ${data.compartmentCode}`,
        detail: data.message,
        compartmentCode: data.compartmentCode || '',
        orderNumber: data.orderNumber || '',
        newStatus: data.orderStatus || 'UPDATED',
      });
      setScreen('SUCCESS');
      refetchLiveCompartments();
      pushLog('REED', `Cửa ngăn ${data.compartmentCode} đã đóng. Cảm biến phiên: ${sensorHasItem ? 'có hàng' : 'trống'}.`);
      pushLog('API', `POST /sessions/confirm thành công. Trạng thái đơn: ${data.orderStatus}.`);
    },
    onError: (err: ApiError) => {
      lockerSound.playErrorBuzz();
      setSensorWarning(true);
      const msg = readError(err, 'Cảm biến không hợp lệ để đóng cửa và chốt phiên.');
      setErrorMsg(msg);
      pushLog('WARN', `Không đóng được cửa: ${msg}`);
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
      pushLog('SOLENOID', `Mở lại chốt ngăn ${res.data.compartmentCode}.`);
    },
    onError: (err: ApiError) => {
      lockerSound.playErrorBuzz();
      setErrorMsg(readError(err, 'Phiên mở tủ đã hết hạn.'));
    },
  });

  const liveCancelMutation = useMutation({
    mutationFn: () =>
      axiosInstance.post<KioskActionResponse>(
        `/api/v1/kiosk/lockers/${selectedLockerId}/sessions/${liveSession?.sessionToken}/cancel`
      ),
    onSuccess: () => {
      lockerSound.playDoorClose();
      pushLog('REED', 'Đã hủy phiên. Cửa đóng lại.');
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

  const handleDepositSubmit = (orderNumber = orderInput) => {
    const code = orderNumber.trim().toUpperCase();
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

    if (code !== demoOrder.orderNumber) {
      lockerSound.playErrorBuzz();
      setErrorMsg(`Không tìm thấy đơn ${code}. Hãy dùng mã ${demoOrder.orderNumber}.`);
      pushLog('WARN', `Không tìm thấy đơn ${code}.`);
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
      pushLog('SOLENOID', `Mở chốt ngăn ${demoOrder.compartmentCode} để người bán gửi hàng.`);
      pushLog('SENSOR', `Cảm biến ngăn ${demoOrder.compartmentCode} đang trống.`);
    } else if (demoOrder.status === 'AWAITING_RETURN_DEPOSIT' && demoOrder.returnCompartmentCode) {
      setOpenCompCode(demoOrder.returnCompartmentCode);
      setActiveActionType('RETURN_DEPOSIT');
      setSensorHasItem(false);
      setSensorWarning(false);
      setErrorMsg('');
      setScreen('DOOR_OPEN');
      lockerSound.playLatchUnlock();
      pushLog('SOLENOID', `Mở chốt ngăn ${demoOrder.returnCompartmentCode} để trả đồ thuê.`);
    } else {
      lockerSound.playErrorBuzz();
      setErrorMsg(`Đơn ${code} đang ở trạng thái ${demoOrder.status}, không thể gửi đồ.`);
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

    if (demoOrder.status === 'READY_FOR_PICKUP' && demoOrder.pickupPin === pinInput) {
      setOpenCompCode(demoOrder.compartmentCode);
      setActiveActionType('BUYER_PICKUP');
      setSensorHasItem(true);
      setSensorWarning(false);
      setErrorMsg('');
      setScreen('DOOR_OPEN');
      lockerSound.playLatchUnlock();
      pushLog('SOLENOID', `PIN hợp lệ. Mở ngăn ${demoOrder.compartmentCode} để người mua lấy hàng.`);
      pushLog('SENSOR', `Cảm biến ngăn ${demoOrder.compartmentCode} đang có hàng.`);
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
      pushLog('SOLENOID', `PIN trả đồ hợp lệ. Mở ngăn ${demoOrder.returnCompartmentCode}.`);
    } else {
      lockerSound.playErrorBuzz();
      setErrorMsg('Mã PIN không chính xác hoặc ngăn tủ chưa sẵn sàng nhận hàng.');
      pushLog('WARN', 'PIN không khớp.');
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
        ? `Cảm biến ngăn ${openCompCode} phát hiện hàng (${demoOrder.isRental ? '790g' : '420g'}).`
        : `Cảm biến ngăn ${openCompCode} báo ngăn trống.`
    );
  };

  const handleDoorCloseAttempt = () => {
    if (!openCompCode || !activeActionType) return;

    if (simMode === 'LIVE') {
      liveConfirmMutation.mutate();
      return;
    }

    const isDeposit = activeActionType === 'SELLER_DEPOSIT' || activeActionType === 'RETURN_DEPOSIT';

    if (isDeposit && !sensorHasItem) {
      lockerSound.playErrorBuzz();
      setSensorWarning(true);
      const warnText =
        'Cảm biến hồng ngoại báo ngăn đang trống. Chốt giữ cửa mở. Hãy đặt hàng vào ngăn trước khi đóng.';
      setErrorMsg(warnText);
      pushLog('WARN', `Chặn đóng cửa ngăn ${openCompCode}: cảm biến trống khi gửi hàng.`);
      return;
    }

    if (!isDeposit && sensorHasItem) {
      lockerSound.playErrorBuzz();
      setSensorWarning(true);
      const warnText = 'Cảm biến vẫn thấy hàng trong ngăn. Hãy lấy hàng ra trước khi đóng cửa.';
      setErrorMsg(warnText);
      pushLog('WARN', `Chặn đóng cửa ngăn ${openCompCode}: còn hàng khi lấy đồ.`);
      return;
    }

    lockerSound.playDoorClose();
    setTimeout(() => lockerSound.playSuccessChime(), 160);
    pushLog('REED', `Cửa ngăn ${openCompCode} đã đóng và khóa.`);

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
      pushLog('ESCROW', `Đơn ${demoOrder.orderNumber} chuyển sang chờ lấy hàng. Đã tạo PIN mô phỏng.`);
      setSuccessInfo({
        title: `Đã gửi hàng vào ngăn ${targetCode}`,
        detail:
          'Cảm biến mô phỏng xác nhận hàng nằm trong tủ. PIN 6 số bên dưới chỉ tồn tại trong kịch bản demo, không gửi sang Backend.',
        compartmentCode: targetCode,
        orderNumber: demoOrder.orderNumber,
        newStatus: 'READY_FOR_PICKUP',
        generatedPin: randomPin,
      });
    } else if (activeActionType === 'BUYER_PICKUP') {
      if (demoOrder.isRental) {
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
          escrowStatus: 'Mô phỏng: đang thuê, giữ cọc 500.000đ',
        }));
        pushLog('ESCROW', `Người thuê đã nhận đồ. Ngăn trả ${demoOrder.returnCompartmentCode} được giữ chỗ.`);
        setSuccessInfo({
          title: `Người thuê đã nhận đồ từ ngăn ${targetCode}`,
          detail: `Ngăn ${targetCode} trở lại trống. Bước trả đồ dùng ngăn ${demoOrder.returnCompartmentCode}. Trạng thái đơn là chờ trả đồ, chưa kết thúc thuê.`,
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
          escrowStatus: 'Mô phỏng: trình bày giải ngân 350.000đ. Không có giao dịch ví thật.',
        }));
        pushLog('ESCROW', `Đơn ${demoOrder.orderNumber} hoàn tất trong mô phỏng. Không chuyển tiền thật.`);
        setSuccessInfo({
          title: 'Nhận hàng xong và đơn mô phỏng đã hoàn tất',
          detail: `Ngăn ${targetCode} đã trống. Dòng ký quỹ chỉ mô tả kịch bản demo, không phải tiền đã chuyển trên Backend.`,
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
      pushLog('ESCROW', `Đã trả đồ vào ngăn ${targetCode}. PIN mô phỏng dành cho chủ đồ.`);
      setSuccessInfo({
        title: `Đã trả đồ thuê vào ngăn ${targetCode}`,
        detail: 'Hệ thống mô phỏng ghi nhận đồ đã trả và tạo PIN 6 số để chủ đồ lấy lại.',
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
        escrowStatus: 'Mô phỏng: hoàn cọc 500.000đ và trả phí thuê. Không có giao dịch ví thật.',
      }));
      pushLog('ESCROW', 'Chu kỳ thuê mô phỏng đã hoàn tất. Không hoàn tiền trên Backend.');
      setSuccessInfo({
        title: 'Chủ đồ đã nhận lại đồ',
        detail: `Ngăn ${targetCode} đã trống. Phần hoàn cọc và phí thuê chỉ được trình bày trong kịch bản mô phỏng.`,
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
    pushLog('SOLENOID', `Mở lại chốt ngăn ${openCompCode}. Cửa vẫn mở.`);
  };

  const handleCancelOpenDoor = () => {
    if (simMode === 'LIVE') {
      liveCancelMutation.mutate();
      return;
    }
    lockerSound.playDoorClose();
    pushLog('REED', `Người dùng hủy phiên tại ngăn ${openCompCode}.`);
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

  const selectLiveLocker = (lockerId: number) => {
    setSelectedLockerId(lockerId);
    setScreen('IDLE');
    setOpenCompCode(null);
    setLiveSession(null);
  };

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
        : demoOrder.status === 'AWAITING_RETURN_DEPOSIT' || demoOrder.status === 'READY_FOR_RETURN_PICKUP'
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

  return {
    isAuthenticated,
    simMode,
    scenario,
    soundEnabled,
    setSoundEnabled,
    screen,
    setScreen,
    orderInput,
    setOrderInput,
    pinInput,
    setPinInput,
    openCompCode,
    activeActionType,
    sensorHasItem,
    sensorWarning,
    errorMsg,
    setErrorMsg,
    successInfo,
    setSuccessInfo,
    copiedPin,
    setCopiedPin,
    demoOrder,
    telemetry,
    pushLog,
    liveLockers,
    lockersLoading,
    lockersError,
    compartmentsLoading,
    compartmentsError,
    selectedLockerId,
    selectLiveLocker,
    liveDepositCandidates,
    livePickupCandidates,
    displayedCompartments,
    currentLiveLocker,
    highlightedDemoCode,
    isDepositScreenRecommended,
    isPickupScreenRecommended,
    activeDemoPin,
    resetScenario,
    handleSwitchMode,
    handleDepositSubmit,
    handlePickupSubmit,
    handleToggleParcelInside,
    handleDoorCloseAttempt,
    handleReopenLatch,
    handleCancelOpenDoor,
    handleKeyPress,
    liveOpenDepositPending: liveOpenDepositMutation.isPending,
    liveOpenPickupPending: liveOpenPickupMutation.isPending,
    liveConfirmPending: liveConfirmMutation.isPending,
    liveReopenPending: liveReopenMutation.isPending,
    liveCancelPending: liveCancelMutation.isPending,
  };
};

export type LockerSimulation = ReturnType<typeof useLockerSimulation>;
