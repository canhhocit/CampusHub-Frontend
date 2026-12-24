import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, LockKeyhole, LockKeyholeOpen, Package } from 'lucide-react';
import { BrandMark } from '../../components/common/BrandMark';
import { createInitialDemoCompartments } from '../../features/locker-simulation/demoState';
import './locker-demo.css';

const compartments = createInitialDemoCompartments('SALE_ESCROW');
const demoPin = '123456';

export const SmartLockerSimulator = () => {
  const [selected, setSelected] = useState('A02');
  const [occupied, setOccupied] = useState(() =>
    new Set(compartments.filter(cell => cell.status === 'OCCUPIED').map(cell => cell.code))
  );
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const hasItem = occupied.has(selected);
  const moveLabel = hasItem ? 'Lấy đồ ra' : 'Đặt đồ vào';

  const toggleItem = () => {
    setOccupied(previous => {
      const next = new Set(previous);
      if (next.has(selected)) next.delete(selected);
      else next.add(selected);
      return next;
    });
  };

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
      <main className="mx-auto max-w-5xl px-4 pb-8 sm:px-8 lg:pt-[6vh]">
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-14">
          <section aria-label="Chọn ngăn tủ" className="demo-stage">
            <div className="demo-cabinet">
              <div className="demo-sign">
                <span>CampusHub</span>
                <span>Tủ mô phỏng</span>
              </div>
              <div className="demo-doors">
                {compartments.map(({ code, status }) => {
                  const active = selected === code;
                  const unavailable = status === 'MAINTENANCE';
                  const state = unavailable ? 'Bảo trì' : occupied.has(code) ? 'Có đồ' : 'Trống';
                  return (
                    <button
                      key={code}
                      type="button"
                      className={active && open ? 'demo-cell is-open' : 'demo-cell'}
                      disabled={unavailable || (open && !active)}
                      aria-label={active && open ? moveLabel : `Ngăn ${code} · ${state}`}
                      aria-pressed={active}
                      onClick={() => {
                        if (open) return toggleItem();
                        setSelected(code);
                        setPin('');
                        setError(false);
                      }}
                    >
                      {active && open && hasItem && <span className="demo-box" />}
                      <span className="demo-face">
                        {code}<i />
                        {unavailable ? <span>×</span> : occupied.has(code) && <Package size={14} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
          <section className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" aria-live="polite">
              Ngăn {selected} · {hasItem ? 'Có đồ' : 'Trống'}
            </h1>
            <p className="mt-2 mb-5 text-sm text-[#625644]">
              {open ? 'Cửa đang mở. Đóng cửa để khóa ngăn.' : 'Chọn ngăn trên tủ, sau đó nhập PIN để mở.'}
            </p>
            {open ? (
              <div className="grid gap-3">
                <button className="demo-primary" onClick={toggleItem}>
                  <Package size={18} /> {moveLabel}
                </button>
                <button className="demo-close" onClick={() => setOpen(false)}>
                  <LockKeyhole size={18} /> Đóng cửa
                </button>
              </div>
            ) : (
              <form onSubmit={event => {
                event.preventDefault();
                setError(pin !== demoPin);
                setOpen(pin === demoPin);
                setPin('');
              }}>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="demo-pin">Mã PIN</label>
                  <button type="button" className="text-[#0F6B52] underline min-h-11"
                    onClick={() => { setPin(demoPin); setError(false); }}>
                    Điền PIN mẫu {demoPin}
                  </button>
                </div>
                <input id="demo-pin" className="w-full text-center tracking-[.5em] min-h-12 mb-3 rounded-xl bg-white border border-border"
                  autoComplete="off" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" required placeholder="••••••"
                  aria-invalid={error} value={pin} onChange={event => {
                    setPin(event.target.value.replace(/\D/g, ''));
                    setError(false);
                  }} />
                {error && <p role="alert" className="mb-3 text-red-800 text-sm">PIN chưa đúng. Hãy thử lại với mã mẫu.</p>}
                <button className="demo-primary" disabled={pin.length !== 6}>
                  <LockKeyholeOpen size={18} /> Mở tủ
                </button>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};
