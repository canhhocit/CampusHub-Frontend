import type { DemoOrderState, LockerActionType, ScenarioId, ScreenState } from '../../../types/locker/simulation';

export interface GuideContext {
  screen: ScreenState;
  order: DemoOrderState;
  openCompCode: string | null;
  activeActionType: LockerActionType | null;
  sensorHasItem: boolean;
  sensorWarning: boolean;
  sensorFaultObserved: boolean;
}

export interface GuideStep {
  id: string;
  title: string;
  explanation: string;
  expectedAction: string;
  isDone: (ctx: GuideContext) => boolean;
}

const depositStarted = (ctx: GuideContext) =>
  ctx.screen === 'DEPOSIT' ||
  ctx.screen === 'DOOR_OPEN' ||
  ctx.order.status !== 'AWAITING_DEPOSIT';

const sellerDoorOpen = (ctx: GuideContext) =>
  (ctx.screen === 'DOOR_OPEN' && ctx.activeActionType === 'SELLER_DEPOSIT') ||
  ctx.order.status !== 'AWAITING_DEPOSIT';

const itemPlacedForDeposit = (ctx: GuideContext) =>
  (ctx.screen === 'DOOR_OPEN' &&
    (ctx.activeActionType === 'SELLER_DEPOSIT' || ctx.activeActionType === 'RETURN_DEPOSIT') &&
    ctx.sensorHasItem) ||
  !['AWAITING_DEPOSIT', 'AWAITING_RETURN_DEPOSIT'].includes(ctx.order.status);

const pastDeposit = (ctx: GuideContext) => ctx.order.status !== 'AWAITING_DEPOSIT';

const buyerDoorOpen = (ctx: GuideContext) =>
  (ctx.screen === 'DOOR_OPEN' && ctx.activeActionType === 'BUYER_PICKUP') ||
  ctx.order.status === 'COMPLETED' ||
  ctx.order.status === 'AWAITING_RETURN_DEPOSIT' ||
  ctx.order.status === 'READY_FOR_RETURN_PICKUP';

const buyerRemoved = (ctx: GuideContext) =>
  (ctx.screen === 'DOOR_OPEN' && ctx.activeActionType === 'BUYER_PICKUP' && !ctx.sensorHasItem) ||
  ctx.order.status === 'COMPLETED' ||
  ctx.order.status === 'AWAITING_RETURN_DEPOSIT' ||
  ctx.order.status === 'READY_FOR_RETURN_PICKUP';

const returnDoorOpen = (ctx: GuideContext) =>
  (ctx.screen === 'DOOR_OPEN' && ctx.activeActionType === 'RETURN_DEPOSIT') ||
  ctx.order.status === 'READY_FOR_RETURN_PICKUP' ||
  ctx.order.status === 'COMPLETED';

const returnPlaced = (ctx: GuideContext) =>
  (ctx.screen === 'DOOR_OPEN' && ctx.activeActionType === 'RETURN_DEPOSIT' && ctx.sensorHasItem) ||
  ctx.order.status === 'READY_FOR_RETURN_PICKUP' ||
  ctx.order.status === 'COMPLETED';

const ownerDoorOpen = (ctx: GuideContext) =>
  (ctx.screen === 'DOOR_OPEN' && ctx.activeActionType === 'RETURN_PICKUP') || ctx.order.status === 'COMPLETED';

const ownerRemoved = (ctx: GuideContext) =>
  (ctx.screen === 'DOOR_OPEN' && ctx.activeActionType === 'RETURN_PICKUP' && !ctx.sensorHasItem) ||
  ctx.order.status === 'COMPLETED';

const saleEscrowSteps: GuideStep[] = [
  {
    id: 'sale-start',
    title: 'Người bán bắt đầu gửi hàng',
    explanation: 'Đơn mô phỏng đang chờ gửi. Người bán dùng mã đơn để mở ngăn đã được giữ chỗ.',
    expectedAction: 'Chọn Gửi hàng và nhập mã đơn demo.',
    isDone: depositStarted,
  },
  {
    id: 'sale-assign',
    title: 'Hệ thống chỉ định ngăn',
    explanation: 'Mã đơn đúng sẽ mở đúng ngăn A02. Đây là ngăn đã giữ chỗ cho đơn bán.',
    expectedAction: 'Xác nhận mở chốt. Cửa ngăn A02 phải mở.',
    isDone: sellerDoorOpen,
  },
  {
    id: 'sale-place',
    title: 'Đặt hàng và cảm biến nhận diện',
    explanation: 'Cửa mở khi ngăn còn trống. Cảm biến chỉ đổi trạng thái sau khi hàng được đặt vào.',
    expectedAction: 'Bấm đặt hàng vào ngăn A02 và xem cảm biến chuyển sang có hàng.',
    isDone: itemPlacedForDeposit,
  },
  {
    id: 'sale-close',
    title: 'Đóng cửa và tạo PIN',
    explanation: 'Đóng cửa khi cảm biến có hàng sẽ khóa ngăn, chuyển đơn sang chờ lấy và tạo PIN 6 số mô phỏng.',
    expectedAction: 'Đóng cửa ngăn A02.',
    isDone: pastDeposit,
  },
  {
    id: 'sale-pin',
    title: 'Người mua nhập PIN',
    explanation: 'PIN vừa tạo chỉ dùng trong demo. Người mua nhập đủ 6 số để mở ngăn đang có hàng.',
    expectedAction: 'Chuyển sang lấy hàng và nhập đúng PIN.',
    isDone: buyerDoorOpen,
  },
  {
    id: 'sale-remove',
    title: 'Lấy hàng ra khỏi ngăn',
    explanation: 'Cửa mở vì đang có hàng. Phải lấy hàng ra thì cảm biến mới báo trống.',
    expectedAction: 'Bấm lấy hàng khỏi ngăn A02.',
    isDone: buyerRemoved,
  },
  {
    id: 'sale-finish',
    title: 'Đóng cửa và kết thúc đơn mô phỏng',
    explanation:
      'Khi cảm biến trống, đóng cửa sẽ hoàn tất đơn. Dòng ký quỹ chỉ mô tả kịch bản, không phải tiền đã chuyển trên Backend.',
    expectedAction: 'Đóng cửa ngăn A02.',
    isDone: (ctx) => ctx.order.status === 'COMPLETED',
  },
];

const rentalSteps: GuideStep[] = [
  {
    id: 'rent-start',
    title: 'Chủ đồ gửi món thuê',
    explanation: 'Đơn thuê đang chờ gửi vào ngăn B02. Ngăn trả C01 chưa được giữ chỗ ở bước này.',
    expectedAction: 'Chọn Gửi hàng và nhập mã đơn thuê.',
    isDone: depositStarted,
  },
  {
    id: 'rent-place',
    title: 'Đặt món thuê vào ngăn',
    explanation: 'Cửa B02 mở và cảm biến đang trống. Đặt món vào trước khi đóng.',
    expectedAction: 'Mở chốt, đặt hàng vào ngăn B02.',
    isDone: (ctx) => sellerDoorOpen(ctx) && (itemPlacedForDeposit(ctx) || pastDeposit(ctx)),
  },
  {
    id: 'rent-pin',
    title: 'Đóng cửa và giao PIN cho người thuê',
    explanation: 'Đóng cửa hợp lệ chuyển đơn sang chờ lấy. PIN mô phỏng dùng cho lượt nhận đồ.',
    expectedAction: 'Đóng cửa ngăn B02.',
    isDone: pastDeposit,
  },
  {
    id: 'rent-collect',
    title: 'Người thuê nhận đồ',
    explanation: 'Nhập PIN để mở B02, lấy món ra, rồi đóng cửa khi cảm biến trống.',
    expectedAction: 'Nhập PIN, lấy hàng, đóng cửa.',
    isDone: (ctx) =>
      ctx.order.status === 'AWAITING_RETURN_DEPOSIT' ||
      ctx.order.status === 'READY_FOR_RETURN_PICKUP' ||
      ctx.order.status === 'COMPLETED',
  },
  {
    id: 'rent-reserved',
    title: 'Thuê đang diễn ra và ngăn trả được giữ',
    explanation:
      'Sau khi nhận đồ, đơn chuyển thẳng sang chờ trả. Ngăn B02 trống và ngăn C01 được giữ chỗ. Không có trạng thái thuê riêng trên màn hình.',
    expectedAction: 'Xem ngăn C01 đang được giữ chỗ, rồi mở bước trả đồ.',
    isDone: (ctx) => returnDoorOpen(ctx) || ctx.screen === 'DEPOSIT',
  },
  {
    id: 'rent-return-place',
    title: 'Trả đồ vào ngăn đã giữ',
    explanation: 'Người thuê nhập lại mã đơn. Cửa mở ở ngăn C01, không phải B02.',
    expectedAction: 'Gửi hàng bằng mã đơn, rồi đặt món vào ngăn C01.',
    isDone: returnPlaced,
  },
  {
    id: 'rent-return-close',
    title: 'Xác nhận trả và tạo PIN cho chủ đồ',
    explanation: 'Đóng cửa khi cảm biến có hàng. Đơn chuyển sang chờ chủ đồ lấy lại và có PIN trả.',
    expectedAction: 'Đóng cửa ngăn C01.',
    isDone: (ctx) => ctx.order.status === 'READY_FOR_RETURN_PICKUP' || ctx.order.status === 'COMPLETED',
  },
  {
    id: 'rent-owner',
    title: 'Chủ đồ lấy lại món thuê',
    explanation: 'Chủ đồ nhập PIN trả, lấy món ra khi cảm biến còn hàng, rồi đóng cửa khi ngăn trống.',
    expectedAction: 'Nhập PIN trả, lấy hàng khỏi C01 và đóng cửa.',
    isDone: (ctx) => ownerDoorOpen(ctx) && ownerRemoved(ctx) && ctx.order.status === 'COMPLETED',
  },
];

const sensorSteps: GuideStep[] = [
  {
    id: 'sensor-start',
    title: 'Mở ngăn gửi khi chưa có hàng',
    explanation: 'Kịch bản này dùng cùng đơn bán A02. Mục tiêu là thấy cảm biến chặn đóng cửa lúc ngăn trống.',
    expectedAction: 'Gửi hàng bằng mã đơn demo để mở ngăn A02.',
    isDone: (ctx) =>
      (sellerDoorOpen(ctx) && ctx.order.status === 'AWAITING_DEPOSIT') ||
      ctx.sensorFaultObserved ||
      pastDeposit(ctx),
  },
  {
    id: 'sensor-block',
    title: 'Đóng cửa bị chặn',
    explanation: 'Gửi hàng yêu cầu cảm biến phải thấy hàng. Đóng khi trống sẽ giữ cửa mở và ghi cảnh báo.',
    expectedAction: 'Bấm đóng cửa khi ngăn vẫn trống. Nếu đã đặt hàng, hãy lấy ra rồi đóng lại.',
    isDone: (ctx) => ctx.sensorFaultObserved,
  },
  {
    id: 'sensor-recover',
    title: 'Đặt hàng để cảm biến hồi phục',
    explanation: 'Sau cảnh báo, đặt hàng vào ngăn. Cảnh báo tắt khi cảm biến thấy hàng.',
    expectedAction: 'Đặt hàng vào ngăn A02.',
    isDone: (ctx) =>
      ctx.sensorFaultObserved &&
      ((ctx.sensorHasItem && ctx.order.status === 'AWAITING_DEPOSIT') || pastDeposit(ctx)),
  },
  {
    id: 'sensor-continue',
    title: 'Đóng cửa và tiếp tục gửi hàng',
    explanation: 'Khi cảm biến có hàng, đóng cửa được chấp nhận. Đơn chuyển sang chờ lấy như kịch bản mua bán.',
    expectedAction: 'Đóng cửa ngăn A02.',
    isDone: pastDeposit,
  },
];

export const guidedScenarios: Record<ScenarioId, GuideStep[]> = {
  SALE_ESCROW: saleEscrowSteps,
  RENTAL_CYCLE: rentalSteps,
  SENSOR_ERROR: sensorSteps,
};
