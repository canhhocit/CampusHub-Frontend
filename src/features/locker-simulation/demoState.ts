import type { DemoOrderState, ScenarioId, SimCompartment } from '../../types/locker/simulation';

export const DEMO_STATION_NAME = 'Trạm Smart Locker KTX Khu A';
export const DEMO_STATION_LOCATION = 'Sảnh tầng 1 · SL-KTX-A01';

export const createInitialDemoCompartments = (scenario: ScenarioId): SimCompartment[] => [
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

export const createInitialDemoOrder = (scenario: ScenarioId): DemoOrderState => {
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
      escrowStatus: 'Mô phỏng: đang giữ 590.000đ (tiền thuê + cọc)',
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
    escrowStatus: 'Mô phỏng: đang giữ 350.000đ trong ký quỹ',
  };
};

export const scenarioLabel = (scenario: ScenarioId) => {
  if (scenario === 'RENTAL_CYCLE') return 'Thuê và trả đồ';
  if (scenario === 'SENSOR_ERROR') return 'Lỗi cảm biến';
  return 'Mua bán và ký quỹ';
};

export const formatNowMs = () => {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
};

export const inferSize = (idx: number): SimCompartment['size'] => {
  if (idx < 4) return 'S';
  if (idx < 8) return 'M';
  return 'L';
};
