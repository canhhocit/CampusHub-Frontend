import { AlertCircle, Check, Copy, Delete, KeyRound, PackageCheck } from 'lucide-react';
import type { LockerSimulation } from '../../../features/locker-simulation/hooks/useLockerSimulation';
import { orderStatusLabel } from '../../../features/locker-simulation/statusLabel';
import { lockerSound } from '../../../utils/lockerSound';
import { colors } from './tokens';

interface KioskTerminalProps {
  sim: LockerSimulation;
}

export const KioskTerminal = ({ sim }: KioskTerminalProps) => (
  <section className="rounded-xl border bg-white" style={{ borderColor: colors.border }} aria-label="Màn hình điều khiển tủ">
    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
      <h2 className="text-sm font-semibold text-slate-900">Điều khiển</h2>
      <span className="text-xs text-slate-500">{orderStatusLabel(sim.screen)}</span>
    </div>
    <div className="p-4">
      {sim.simMode === 'LIVE' && (
        <div className="mb-4 space-y-2">
          <label htmlFor="live-locker" className="text-xs font-medium text-slate-600">
            Trạm tủ từ Backend
          </label>
          <select
            id="live-locker"
            value={sim.selectedLockerId ?? ''}
            onChange={(event) => sim.selectLiveLocker(Number(event.target.value))}
            className="w-full rounded-md border bg-white px-3 py-2 text-sm"
            style={{ borderColor: colors.border, color: colors.textPrimary }}
          >
            {sim.lockersLoading && <option value="" className="text-slate-500">Đang tải trạm tủ...</option>}
            {sim.lockersError && <option value="" className="text-slate-500">Không tải được danh sách trạm</option>}
            {!sim.lockersLoading && sim.liveLockers.length === 0 && <option value="" className="text-slate-500">Không có trạm tủ</option>}
            {sim.liveLockers.map((locker) => (
              <option key={locker.id} value={locker.id} className="text-slate-900">
                {locker.name} · {locker.location}
              </option>
            ))}
          </select>
          {!sim.isAuthenticated && (
            <p className="text-xs text-amber-700">
              Đăng nhập để thấy đơn hàng thật của bạn. API kiosk vẫn dùng được nếu bạn nhập mã.
            </p>
          )}
        </div>
      )}

      {sim.screen === 'IDLE' && (
        <div className="space-y-3">
          <p className="text-sm text-slate-700">
            {sim.simMode === 'DEMO' && sim.demoOrder.status === 'COMPLETED'
              ? 'Kịch bản đã xong. Chạy lại nếu muốn xem từ đầu.'
              : 'Chọn gửi hàng hoặc lấy hàng. Cửa chỉ mở sau khi mã đơn hoặc PIN hợp lệ.'}
          </p>
          <button
            type="button"
            onClick={() => {
              lockerSound.playKeyBeep(760);
              sim.setErrorMsg('');
              sim.setScreen('DEPOSIT');
            }}
            className={`flex w-full items-center gap-3 rounded-lg border px-3 py-3 text-left transition-colors ${
              sim.isDepositScreenRecommended
                ? 'border-amber-300 bg-amber-50 hover:bg-amber-100'
                : 'border-slate-300 bg-white hover:bg-slate-50'
            }`}
          >
            <PackageCheck size={18} className="text-slate-600" aria-hidden="true" />
            <span>
              <span className="block text-sm font-semibold text-slate-900">Gửi hàng hoặc trả đồ</span>
              <span className="block text-xs text-slate-600">Nhập mã đơn để mở ngăn đã cấp</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              lockerSound.playKeyBeep(880);
              sim.setErrorMsg('');
              sim.setScreen('PICKUP');
            }}
            className={`flex w-full items-center gap-3 rounded-lg border px-3 py-3 text-left transition-colors ${
              sim.isPickupScreenRecommended
                ? 'border-indigo-300 bg-indigo-50 hover:bg-indigo-100'
                : 'border-slate-300 bg-white hover:bg-slate-50'
            }`}
          >
            <KeyRound size={18} className="text-slate-600" aria-hidden="true" />
            <span>
              <span className="block text-sm font-semibold text-slate-900">Lấy hàng bằng PIN</span>
              <span className="block text-xs text-slate-600">Sáu chữ số cho lượt nhận hoặc nhận lại đồ thuê</span>
            </span>
          </button>
        </div>
      )}

      {sim.screen === 'DEPOSIT' && (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            sim.handleDepositSubmit();
          }}
        >
          <button
            type="button"
            onClick={() => sim.setScreen('IDLE')}
            className="text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            Quay lại
          </button>
          <label htmlFor="order-code" className="block text-sm font-semibold text-slate-900">
            Mã đơn hàng
          </label>
          <input
            id="order-code"
            value={sim.orderInput}
            onChange={(event) => {
              sim.setOrderInput(event.target.value);
              sim.setErrorMsg('');
            }}
            placeholder="ORD-..."
            className="w-full rounded-md border bg-white px-3 py-2 font-mono text-sm"
            style={{ borderColor: colors.border, color: colors.textPrimary }}
          />
          {sim.simMode === 'DEMO' && (
            <button
              type="button"
              onClick={() => {
                lockerSound.playKeyBeep(960);
                sim.setOrderInput(sim.demoOrder.orderNumber);
                sim.setErrorMsg('');
              }}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Điền mã mô phỏng {sim.demoOrder.orderNumber}
            </button>
          )}
          {sim.simMode === 'LIVE' && sim.liveDepositCandidates.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {sim.liveDepositCandidates.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => sim.setOrderInput(order.orderNumber)}
                  className="rounded-md border px-2 py-1 font-mono text-xs"
                  style={{ borderColor: colors.border, backgroundColor: colors.background }}
                >
                  {order.orderNumber}
                </button>
              ))}
            </div>
          )}
          {sim.errorMsg && <ErrorNote message={sim.errorMsg} />}
          <button
            type="submit"
            disabled={!sim.orderInput.trim() || sim.liveOpenDepositPending}
            className="w-full rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40 hover:bg-indigo-700 transition-colors"
          >
            {sim.liveOpenDepositPending ? 'Đang mở ngăn...' : 'Mở ngăn gửi hàng'}
          </button>
        </form>
      )}

      {sim.screen === 'PICKUP' && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => {
              sim.setErrorMsg('');
              sim.setPinInput('');
              sim.setScreen('IDLE');
            }}
            className="text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            Quay lại
          </button>
          <div
            className="grid grid-cols-6 gap-2"
            aria-label="PIN đã nhập"
          >
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <div
                key={index}
                className="flex h-11 items-center justify-center rounded-md border font-mono text-lg"
                style={{ borderColor: colors.border, backgroundColor: colors.background }}
              >
                {sim.pinInput[index] || '–'}
              </div>
            ))}
          </div>
          {sim.simMode === 'DEMO' && sim.activeDemoPin && (
            <button
              type="button"
              onClick={() => {
                lockerSound.playKeyBeep(960);
                sim.setPinInput(sim.activeDemoPin || '');
                sim.setErrorMsg('');
              }}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Điền PIN mô phỏng {sim.activeDemoPin}
            </button>
          )}
          {sim.simMode === 'LIVE' && sim.livePickupCandidates.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {sim.livePickupCandidates.map((order) => {
                const code = order.returnPickupCode || order.pickupCode || '';
                return (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => sim.setPinInput(code)}
                    className="rounded-md border px-2 py-1 font-mono text-xs"
                    style={{ borderColor: colors.border, backgroundColor: colors.background }}
                  >
                    {order.orderNumber}
                  </button>
                );
              })}
            </div>
          )}
          {sim.errorMsg && <ErrorNote message={sim.errorMsg} />}
          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLEAR', '0', 'BACK'].map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => sim.handleKeyPress(key)}
                aria-label={key === 'BACK' ? 'Xóa một số' : key === 'CLEAR' ? 'Xóa hết PIN' : `Số ${key}`}
                className="flex h-11 items-center justify-center rounded-md border bg-white text-sm font-semibold transition-colors hover:bg-slate-50"
                style={{ borderColor: colors.border }}
              >
                {key === 'BACK' ? <Delete size={16} className="text-slate-600" /> : key === 'CLEAR' ? 'Xóa' : key}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={sim.handlePickupSubmit}
            disabled={sim.pinInput.length < 6 || sim.liveOpenPickupPending}
            className="w-full rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40 hover:bg-indigo-700 transition-colors"
          >
            {sim.liveOpenPickupPending ? 'Đang kiểm tra PIN...' : 'Mở ngăn lấy hàng'}
          </button>
        </div>
      )}

      {sim.screen === 'DOOR_OPEN' && sim.openCompCode && (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-slate-900">Ngăn {sim.openCompCode} đang mở</p>
          <p className="text-sm text-slate-700">
            {sim.simMode === 'DEMO' ? 'Cảm biến mô phỏng: ' : 'Lựa chọn trong phiên: '}
            {sim.sensorHasItem ? 'có hàng' : 'trống'}.
            {sim.activeActionType === 'SELLER_DEPOSIT' || sim.activeActionType === 'RETURN_DEPOSIT'
              ? sim.sensorHasItem
                ? ' Có thể đóng cửa để chốt.'
                : ' Hãy đặt hàng vào trước.'
              : sim.sensorHasItem
                ? ' Hãy lấy hàng ra trước.'
                : ' Có thể đóng cửa để hoàn tất.'}
          </p>
          {sim.errorMsg && <ErrorNote message={sim.errorMsg} />}
          <button
            type="button"
            onClick={sim.handleToggleParcelInside}
            className="w-full rounded-md border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-slate-50"
            style={{ borderColor: colors.border, backgroundColor: colors.background }}
          >
            {sim.sensorHasItem
              ? `Lấy hàng khỏi ngăn ${sim.openCompCode}`
              : `Đặt hàng vào ngăn ${sim.openCompCode}`}
          </button>
          <button
            type="button"
            onClick={sim.handleDoorCloseAttempt}
            disabled={sim.liveConfirmPending}
            className="w-full rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40 hover:bg-indigo-700 transition-colors"
          >
            {sim.liveConfirmPending ? 'Đang xác nhận...' : `Đóng cửa ngăn ${sim.openCompCode}`}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={sim.handleReopenLatch}
              disabled={sim.liveReopenPending}
              className="rounded-md border px-3 py-2 text-xs font-semibold disabled:opacity-40 transition-colors hover:bg-slate-50"
              style={{ borderColor: colors.border, backgroundColor: colors.background }}
            >
              Mở lại chốt
            </button>
            <button
              type="button"
              onClick={sim.handleCancelOpenDoor}
              disabled={sim.liveCancelPending}
              className="rounded-md border px-3 py-2 text-xs font-semibold disabled:opacity-40 transition-colors hover:bg-slate-50"
              style={{ borderColor: colors.error, color: colors.error }}
            >
              Hủy phiên
            </button>
          </div>
        </div>
      )}

      {sim.screen === 'SUCCESS' && sim.successInfo && (
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900">{sim.successInfo.title}</h3>
          <p className="text-sm text-slate-700">{sim.successInfo.detail}</p>
          <p className="text-xs text-slate-500">
            Đơn {sim.successInfo.orderNumber} · {orderStatusLabel(sim.successInfo.newStatus)}
          </p>
          {sim.successInfo.generatedPin && (
            <div
              className="rounded-lg border p-3"
              style={{ border: `1px solid ${colors.accent}`, backgroundColor: '#EFF6FF' }}
            >
              <p className="text-xs text-indigo-700">PIN mô phỏng</p>
              <div className="mt-1 flex items-center gap-2">
                <span
                  className="font-mono text-2xl font-semibold tracking-widest text-slate-900"
                >
                  {sim.successInfo.generatedPin}
                </span>
                <button
                  type="button"
                  aria-label="Sao chép PIN"
                  onClick={() => {
                    navigator.clipboard?.writeText(sim.successInfo?.generatedPin || '');
                    sim.setCopiedPin(true);
                    setTimeout(() => sim.setCopiedPin(false), 1500);
                  }}
                  className="rounded-md border p-1.5 transition-colors hover:bg-slate-50"
                  style={{ borderColor: colors.border }}
                >
                  {sim.copiedPin ? (
                    <Check size={14} className="text-indigo-600" />
                  ) : (
                    <Copy size={14} className="text-slate-500" />
                  )}
                </button>
              </div>
            </div>
          )}
          {sim.simMode === 'DEMO' && sim.successInfo.generatedPin && (
            <button
              type="button"
              onClick={() => {
                sim.setPinInput(sim.successInfo?.generatedPin || '');
                sim.setSuccessInfo(null);
                sim.setScreen('PICKUP');
              }}
              className="w-full rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Nhập PIN này để lấy hàng
            </button>
          )}
          {sim.simMode === 'DEMO' && sim.successInfo.newStatus === 'AWAITING_RETURN_DEPOSIT' && (
            <button
              type="button"
              onClick={() => {
                sim.setOrderInput(sim.demoOrder.orderNumber);
                sim.setSuccessInfo(null);
                sim.setScreen('DEPOSIT');
              }}
              className="w-full rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Trả đồ vào ngăn {sim.demoOrder.returnCompartmentCode}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              sim.setSuccessInfo(null);
              sim.setScreen('IDLE');
            }}
            className="w-full rounded-md border px-4 py-2 text-sm font-semibold transition-colors hover:bg-slate-50"
            style={{ borderColor: colors.border, backgroundColor: colors.background }}
          >
            Về màn hình chính
          </button>
        </div>
      )}
    </div>
  </section>
);

const ErrorNote = ({ message }: { message: string }) => (
  <p
    className="flex items-start gap-2 rounded-md border px-3 py-2 text-sm"
    style={{ border: `1px solid ${colors.error}`, backgroundColor: '#FEF2F2', color: colors.error }}
    role="alert"
  >
    <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
    {message}
  </p>
);
