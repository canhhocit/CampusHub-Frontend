import { Link } from 'react-router-dom';
import { ArrowLeft, Monitor, Volume2, VolumeX } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import type { SimMode } from '../../types/locker/simulation';

interface LockerHeaderProps {
  mode: SimMode;
  soundEnabled: boolean;
  onModeChange: (mode: SimMode) => void;
  onToggleSound: () => void;
}

export const LockerHeader = ({ mode, soundEnabled, onModeChange, onToggleSound }: LockerHeaderProps) => (
  <header className="sticky top-0 z-40 border-b border-border bg-surface">
    <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
      <div className="flex items-center gap-3">
        <Link
          to="/"
          aria-label="Quay lại trang chủ"
          className="rounded-md border border-border p-2 text-primary hover:bg-background"
        >
          <ArrowLeft size={16} />
        </Link>
        <BrandMark size="sm" tone="dark" />
        <div>
          <h1 className="text-sm font-semibold text-primary sm:text-base">Tủ thông minh</h1>
          <p className="text-xs text-primary/70">Bản sao vận hành 12 ngăn</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-border bg-background p-1" role="group" aria-label="Chế độ vận hành">
          <button
            type="button"
            onClick={() => onModeChange('DEMO')}
            aria-pressed={mode === 'DEMO'}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              mode === 'DEMO' ? 'bg-primary text-white' : 'text-primary/70'
            }`}
          >
            Mô phỏng
          </button>
          <button
            type="button"
            onClick={() => onModeChange('LIVE')}
            aria-pressed={mode === 'LIVE'}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              mode === 'LIVE' ? 'bg-primary text-white' : 'text-primary/70'
            }`}
          >
            Backend
          </button>
        </div>
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
          className="rounded-md border border-border p-2 text-primary hover:bg-background"
        >
          {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
        <Link
          to="/kiosk"
          className="hidden items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-medium text-primary hover:bg-background md:inline-flex"
        >
          <Monitor size={14} />
          Màn hình kiosk
        </Link>
      </div>
    </div>
  </header>
);
