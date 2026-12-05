import { Link } from 'react-router-dom';
import { ArrowLeft, Monitor, Volume2, VolumeX } from 'lucide-react';
import { BrandMark } from '../../common/BrandMark';
import type { SimMode } from '../../../types/locker/simulation';
import { colors } from './tokens';

interface SmartLockerHeaderProps {
  mode: SimMode;
  compartmentCount: number;
  soundEnabled: boolean;
  onModeChange: (mode: SimMode) => void;
  onToggleSound: () => void;
}

export const SmartLockerHeader = ({
  mode,
  compartmentCount,
  soundEnabled,
  onModeChange,
  onToggleSound,
}: SmartLockerHeaderProps) => (
  <header className="sticky top-0 z-40 border-b bg-white">
    <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
      <div className="flex items-center gap-3">
        <Link
          to="/"
          aria-label="Quay lại trang chủ"
          className="rounded-md border p-2 hover:bg-slate-50"
          style={{ borderColor: colors.border }}
        >
          <ArrowLeft size={16} className="text-slate-600" />
        </Link>
        <BrandMark size="sm" tone="dark" />
        <div>
          <h1 className="text-base font-semibold text-slate-900">Tủ thông minh</h1>
          <p className="text-sm text-slate-500">
            {mode === 'DEMO'
              ? `Bản sao vận hành ${compartmentCount} ngăn`
              : `Dữ liệu thật · ${compartmentCount} ngăn`}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div
          className="inline-flex rounded-lg p-1"
          role="group"
          aria-label="Chế độ vận hành"
          style={{ border: `1px solid ${colors.border}`, backgroundColor: colors.background }}
        >
          <button
            type="button"
            onClick={() => onModeChange('DEMO')}
            aria-pressed={mode === 'DEMO'}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'DEMO' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mô phỏng
          </button>
          <button
            type="button"
            onClick={() => onModeChange('LIVE')}
            aria-pressed={mode === 'LIVE'}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'LIVE' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Dữ liệu thật
          </button>
        </div>
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
          className="rounded-md border p-2 hover:bg-slate-50"
          style={{ borderColor: colors.border, color: colors.textPrimary }}
        >
          {soundEnabled ? <Volume2 size={16} className="text-slate-700" /> : <VolumeX size={16} className="text-slate-500" />}
        </button>
        <Link
          to="/kiosk"
          className="hidden items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium hover:bg-slate-50 md:inline-flex"
          style={{ borderColor: colors.border, color: colors.textPrimary }}
        >
          <Monitor size={14} className="text-slate-500" />
          Màn hình kiosk
        </Link>
      </div>
    </div>
  </header>
);