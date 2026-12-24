import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, LockKeyhole, Package, RotateCcw, ScanLine } from 'lucide-react';
import { BrandMark } from '../../components/common/BrandMark';
import { useLockerSimulation } from '../../features/locker-simulation/hooks/useLockerSimulation';
import './locker-demo.css';

export const SmartLockerSimulator = () => {
  const sim = useLockerSimulation();
  const { demoOrder: order, activeActionType: action, openCompCode: open, activeDemoPin: pin } = sim;
  const done = order.status === 'COMPLETED';
  const deposit = sim.isDepositScreenRecommended;
  const returning = order.status === 'AWAITING_RETURN_DEPOSIT' || order.status === 'READY_FOR_RETURN_PICKUP';
  const role = order.isRental
    ? (deposit !== returning ? 'Chủ đồ' : 'Người thuê')
    : (deposit ? 'Người bán' : 'Người mua');
  const moved = deposit === sim.sensorHasItem;
  const move = deposit ? 'Đặt hàng vào ngăn' : 'Lấy hàng ra';
  const button = moved ? 'Đóng cửa ngăn ' + open : move;
  const interact = moved ? sim.handleDoorCloseAttempt : sim.handleToggleParcelInside;
  const step = (returning ? 2 : 0) + (deposit ? 1 : 2);
  const title = done ? (order.isRental ? 'Đã trả đồ cho chủ' : 'Đã nhận hàng')
    : open ? (moved ? 'Đóng cửa để hoàn tất' : move)
    : deposit ? (returning ? 'Trả đồ thuê' : 'Gửi hàng vào tủ')
    : (returning ? 'Nhận lại đồ thuê' : 'Nhận hàng từ tủ');
  const restart = () => sim.resetScenario(sim.scenario);

  return (
    <div className="locker-demo min-h-dvh bg-background text-primary">
      <header className="flex items-center justify-between gap-3 max-w-6xl mx-auto px-4 py-4 sm:px-8">
        <Link to="/" className="flex items-center gap-2 font-bold tracking-tight">
          <BrandMark size="sm" /> CampusHub
        </Link>
        <Link to="/marketplace" className="flex items-center gap-2 text-sm hover:underline">
          <ArrowLeft size={16} /> Về chợ
        </Link>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-10 sm:px-8 lg:pt-[6vh]">
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-14">
          <section aria-label="Tủ mô phỏng" className="demo-stage">
            <div className="demo-cabinet">
              <div className="demo-sign">
                <span>CampusHub</span>
                <span>{open ? 'Đang mở · ' + open : 'Tủ mô phỏng'}</span>
              </div>
              <div className="demo-doors">
                {sim.displayedCompartments.map(({code}) => {
                  const active = open === code;
                  const face = <span className="demo-face">{code}<i /></span>;
                  return (
                    <div key={code} className={active ? 'demo-cell is-open' : 'demo-cell'}>
                      {active && sim.sensorHasItem && <span className="demo-box" />}
                      {face}
                      {active && <button className="absolute inset-0" onClick={interact} aria-label={button + ' trên tủ'} />}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
          <section className="min-w-0">
            <div className="flex items-center justify-between gap-2 text-sm text-[#0F6B52]">
              <span className="font-semibold">{done ? 'Hoàn tất' : `Bước ${step}/${order.isRental ? 4 : 2} · ${role}`}</span>
              {!done && <button onClick={restart} className="inline-flex items-center gap-1.5 min-h-11 hover:underline"><RotateCcw size={15} /> Làm lại</button>}
            </div>
            <h1 aria-live="polite" className="text-2xl sm:text-3xl font-bold tracking-tight mt-1 mb-2">{title}</h1>
            <p className="text-sm text-[#625644] min-h-11">
              {done ? 'Cửa đã khóa, ngăn tủ đã trống. Bạn đã hoàn thành lượt thử.'
                : open ? (moved ? 'Bấm vào ngăn đang sáng hoặc nút bên dưới để khóa cửa.' :
                  `Ngăn ${open} đã mở. ${action === 'BUYER_PICKUP' ? 'Kiểm tra món đồ rồi lấy ra khỏi ngăn.' : 'Bấm vào ngăn đang sáng để thao tác.'}`)
                : deposit ? 'Ở tủ thật, bạn dùng mã đơn để mở ngăn. Thử ngay với đơn mẫu bên dưới.'
                : `Hàng đã được gửi. Bây giờ bạn là ${role.toLowerCase()}. Nhập PIN vừa nhận để mở tủ.`}
            </p>
            <div className="my-4 flex items-center gap-3 rounded-2xl bg-surface border border-border p-4">
              {done ? <Check size={24} /> : <Package size={24} className="shrink-0" />}
              <div className="min-w-0 text-sm font-semibold">{order.productTitle}
                {!open && deposit && <p className="text-xs mt-1 font-mono font-normal">{order.orderNumber}</p>}
              </div>
            </div>
            {done ? <Link className="demo-primary" to="/marketplace">Khám phá chợ <ArrowRight size={18}/></Link>
              : open ? <button className="demo-primary" onClick={interact}>{moved ? <LockKeyhole size={18}/> : <Package size={18}/>}{button}</button>
              : deposit ? <button className="demo-primary" onClick={() => sim.handleDepositSubmit(order.orderNumber)}><ScanLine size={20}/> Dùng mã đơn mở tủ</button>
              : <form onSubmit={event => { event.preventDefault(); sim.handlePickupSubmit(); }}>
                  <div className="flex items-center justify-between text-sm gap-2">
                    <label htmlFor="demo-pin">PIN nhận hàng</label>
                    <button type="button" className="text-[#0F6B52] underline min-h-11" onClick={() => {sim.setPinInput(pin || ''); sim.setErrorMsg('');}}>Điền mã {pin}</button>
                  </div>
                  <input id="demo-pin" className="w-full text-center tracking-[.5em] min-h-12 mb-3 rounded-xl bg-white border border-border"
                    autoComplete="off" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" required placeholder="••••••"
                    value={sim.pinInput} onChange={e => {sim.setPinInput(e.target.value.replace(/\D/g, '')); sim.setErrorMsg('');}} />
                  <button className="demo-primary" disabled={sim.pinInput.length !== 6}>Mở tủ bằng PIN</button>
                </form>}
            {sim.errorMsg && <p role="alert" className="text-red-800 mt-2 text-sm">{sim.errorMsg}</p>}
            <div className="mt-3 flex flex-wrap justify-center gap-x-5 text-sm text-[#65563f]">
              {done && <button className="min-h-11 underline" onClick={restart}>Thử lại</button>}
              {(done || (!open && step === 1)) && <button className="min-h-11 underline underline-offset-4" onClick={() => sim.resetScenario(order.isRental ? 'SALE_ESCROW' : 'RENTAL_CYCLE')}>
                {order.isRental ? 'Thử mua bán' : 'Thử thuê và trả đồ'}
              </button>}
            </div>
          </section>
        </div>
        <p className="mt-4 lg:mt-10 text-center text-xs text-[#6b5a45]">Chỉ mô phỏng, không tác động đến đơn hàng hay ví của bạn.</p>
      </main>
    </div>
  );
};
