import { AlertCircle, Check, Copy, Delete, KeyRound, PackageCheck } from 'lucide-react';
import type { LockerSimulation } from '../../features/locker-simulation/hooks/useLockerSimulation';
import { orderStatusLabel } from '../../features/locker-simulation/statusLabel';
import { lockerSound } from '../../utils/lockerSound';

interface KioskTerminalProps {
  sim: LockerSimulation;
}

export const KioskTerminal = ({ sim }: KioskTerminalProps) => (
  <section className="rounded-xl border border-border bg-surface" aria-label="Màn hình điều khiển tủ">
    <div className="flex items-center justify-between border-b border-border px-4 py-3">
      <h2 className="text-sm font-semibold text-primary">Điều khiển</h2>
      <span className="text-xs text-primary/70">{orderStatusLabel(sim.screen)}</span>
    </div>
    <div className="p-4">
      {sim.simMode === 'LIVE' && (
        <div className="mb-4 space-y-2">
          <label htmlFor="live-locker" className="text-xs font-medium text-primary/70">
            Trạm tủ từ Backend
          </label>
          <select
            id="live-locker"
            value={sim.selectedLockerId ?? ''}
            onChange={(event) => sim.selectLiveLocker(Number(event.target.value))}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          >
            {sim.lockersLoading && <option value="">Đang tải trạm tủ...</option>}
            {sim.lockersError && <option value="">Không tải được danh sách trạm</option>}
            {!sim.lockersLoading && sim.liveLockers.length === 0 && <option value="">Không có trạm tủ</option>}
            {sim.liveLockers.map((locker) => (
              <option key={locker.id} value={locker.id}>
                {locker.name} · {locker.location}
              </option>
            ))}
          </select>
          {!sim.isAuthenticated && (
            <p className="text-xs text-warning-800">Đăng nhập để thấy đơn hàng thật của bạn. API kiosk vẫn dùng được nếu bạn nhập mã.</p>
          )}
        </div>
      )}

      {sim.screen === 'IDLE' && (
        <div className="space-y-3">
          <p className="text-sm text-primary/80">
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
            className={`flex w-full items-center gap-3 rounded-lg border px-3 py-3 text-left ${
              sim.isDepositScreenRecommended ? 'border-warning-700 bg-warning-50' : 'border-border bg-background'
            }`}
          >
            <PackageCheck size={18} aria-hidden="true" />
            <span>
              <span className="block text-sm font-semibold">Gửi hàng hoặc trả đồ</span>
              <span className="block text-xs text-primary/70">Nhập mã đơn để mở ngăn đã cấp</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              lockerSound.playKeyBeep(880);
              sim.setErrorMsg('');
              sim.setScreen('PICKUP');
            }}
            className={`flex w-full items-center gap-3 rounded-lg border px-3 py-3 text-left ${
              sim.isPickupScreenRecommended ? 'border-accent-600 bg-accent-50' : 'border-border bg-background'
            }`}
          >
            <KeyRound size={18} aria-hidden="true" />
            <span>
              <span className="block text-sm font-semibold">Lấy hàng bằng PIN</span>
              <span className="block text-xs text-primary/70">Sáu chữ số cho lượt nhận hoặc nhận lại đồ thuê</span>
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
          <button type="button" onClick={() => sim.setScreen('IDLE')} className="text-xs font-medium text-primary/70">
            Quay lại
          </button>
          <label htmlFor="order-code" className="block text-sm font-semibold">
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
            className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-sm"
          />
          {sim.simMode === 'DEMO' && (
            <button
              type="button"
              onClick={() => {
                lockerSound.playKeyBeep(960);
                sim.setOrderInput(sim.demoOrder.orderNumber);
                sim.setErrorMsg('');
              }}
              className="text-xs font-semibold text-accent-700"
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
                  className="rounded-md border border-border px-2 py-1 font-mono text-xs"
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
            className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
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
            className="text-xs font-medium text-primary/70"
          >
            Quay lại
          </button>
          <div className="grid grid-cols-6 gap-2" aria-label="PIN đã nhập">
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <div key={index} className="flex h-11 items-center justify-center rounded-md border border-border font-mono text-lg">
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
              className="text-xs font-semibold text-accent-700"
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
                    className="rounded-md border border-border px-2 py-1 font-mono text-xs"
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
                className="flex h-11 items-center justify-center rounded-md border border-border bg-background text-sm font-semibold"
              >
                {key === 'BACK' ? <Delete size={16} /> : key === 'CLEAR' ? 'Xóa' : key}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={sim.handlePickupSubmit}
            disabled={sim.pinInput.length < 6 || sim.liveOpenPickupPending}
            className="w-full rounded-md bg-accent-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
          >
            {sim.liveOpenPickupPending ? 'Đang kiểm tra PIN...' : 'Mở ngăn lấy hàng'}
          </button>
        </div>
      )}

      {sim.screen === 'DOOR_OPEN' && sim.openCompCode && (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-primary">Ngăn {sim.openCompCode} đang mở</p>
          <p className="text-sm text-primary/80">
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
            className="w-full rounded-md border border-border px-4 py-2.5 text-sm font-semibold"
          >
            {sim.sensorHasItem ? `Lấy hàng khỏi ngăn ${sim.openCompCode}` : `Đặt hàng vào ngăn ${sim.openCompCode}`}
          </button>
          <button
            type="button"
            onClick={sim.handleDoorCloseAttempt}
            disabled={sim.liveConfirmPending}
            className="w-full rounded-md bg-accent-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
          >
            {sim.liveConfirmPending ? 'Đang xác nhận...' : `Đóng cửa ngăn ${sim.openCompCode}`}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={sim.handleReopenLatch}
              disabled={sim.liveReopenPending}
              className="rounded-md border border-border px-3 py-2 text-xs font-semibold disabled:opacity-40"
            >
              Mở lại chốt
            </button>
            <button
              type="button"
              onClick={sim.handleCancelOpenDoor}
              disabled={sim.liveCancelPending}
              className="rounded-md border border-error-600 px-3 py-2 text-xs font-semibold text-error-700 disabled:opacity-40"
            >
              Hủy phiên
            </button>
          </div>
        </div>
      )}

      {sim.screen === 'SUCCESS' && sim.successInfo && (
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-primary">{sim.successInfo.title}</h3>
          <p className="text-sm text-primary/80">{sim.successInfo.detail}</p>
          <p className="text-xs text-primary/70">
            Đơn {sim.successInfo.orderNumber} · {orderStatusLabel(sim.successInfo.newStatus)}
          </p>
          {sim.successInfo.generatedPin && (
            <div className="rounded-lg border border-accent-600 bg-accent-50 p-3">
              <p className="text-xs text-accent-700">PIN mô phỏng</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="font-mono text-2xl font-semibold tracking-widest">{sim.successInfo.generatedPin}</span>
                <button
                  type="button"
                  aria-label="Sao chép PIN"
                  onClick={() => {
                    navigator.clipboard?.writeText(sim.successInfo?.generatedPin || '');
                    sim.setCopiedPin(true);
                    setTimeout(() => sim.setCopiedPin(false), 1500);
                  }}
                  className="rounded-md border border-border p-1.5"
                >
                  {sim.copiedPin ? <Check size={14} /> : <Copy size={14} />}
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
              className="w-full rounded-md bg-accent-700 px-4 py-2.5 text-sm font-semibold text-white"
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
              className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-white"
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
            className="w-full rounded-md border border-border px-4 py-2 text-sm font-semibold"
          >
            Về màn hình chính
          </button>
        </div>
      )}
    </div>
  </section>
);

const ErrorNote = ({ message }: { message: string }) => (
  <p className="flex items-start gap-2 rounded-md border border-error-600 bg-error-50 px-3 py-2 text-sm text-error-700" role="alert">
    <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
    {message}
  </p>
);
