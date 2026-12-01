import React from 'react';
import { Package, Radio, Unlock, Lock, AlertTriangle } from 'lucide-react';

export interface SimCompartment {
  id: number;
  code: string;
  size: 'S' | 'M' | 'L';
  status: 'AVAILABLE' | 'RESERVED' | 'OCCUPIED' | 'MAINTENANCE' | 'OUT_OF_SERVICE' | 'ERROR';
  itemLabel?: string;
  weightGrams?: number;
}

interface PhysicalLockerCabinetProps {
  stationName: string;
  stationLocation: string;
  compartments: SimCompartment[];
  openCompartmentCode: string | null;
  activeSessionType: 'SELLER_DEPOSIT' | 'RETURN_DEPOSIT' | 'BUYER_PICKUP' | 'RETURN_PICKUP' | null;
  sensorHasItem: boolean;
  sensorWarning: boolean;
  highlightedCode?: string | null;
  onToggleParcelInside: () => void;
  onDoorCloseAttempt: () => void;
  onSelectCompartment?: (comp: SimCompartment) => void;
}

export const PhysicalLockerCabinet: React.FC<PhysicalLockerCabinetProps> = ({
  stationName,
  stationLocation,
  compartments,
  openCompartmentCode,
  activeSessionType,
  sensorHasItem,
  sensorWarning,
  highlightedCode,
  onToggleParcelInside,
  onDoorCloseAttempt,
  onSelectCompartment,
}) => {
  const isDepositMode =
    activeSessionType === 'SELLER_DEPOSIT' || activeSessionType === 'RETURN_DEPOSIT';

  const getSizeHeight = (size: 'S' | 'M' | 'L') => {
    if (size === 'S') return 'h-24 sm:h-26';
    if (size === 'L') return 'h-36 sm:h-40';
    return 'h-28 sm:h-32';
  };

  const getStatusMeta = (status: SimCompartment['status'], isOpen: boolean) => {
    if (isOpen) {
      return {
        dot: sensorWarning ? 'bg-rose-400 animate-ping' : 'bg-emerald-400 animate-ping',
        label: 'ĐANG MỞ',
        textClass: sensorWarning ? 'text-rose-300' : 'text-emerald-300',
        borderClass: sensorWarning ? 'border-rose-500/80' : 'border-emerald-500/70',
      };
    }
    switch (status) {
      case 'AVAILABLE':
        return {
          dot: 'bg-emerald-400',
          label: 'Trống',
          textClass: 'text-emerald-400/90',
          borderClass: 'border-slate-700/90',
        };
      case 'RESERVED':
        return {
          dot: 'bg-sky-400',
          label: 'Chờ gửi',
          textClass: 'text-sky-300',
          borderClass: 'border-sky-500/40',
        };
      case 'OCCUPIED':
        return {
          dot: 'bg-amber-400',
          label: 'Có hàng',
          textClass: 'text-amber-300',
          borderClass: 'border-amber-500/35',
        };
      default:
        return {
          dot: 'bg-rose-500',
          label: 'Bảo trì',
          textClass: 'text-rose-400',
          borderClass: 'border-rose-500/30',
        };
    }
  };

  return (
    <div className="bg-gradient-to-b from-[#172033] via-[#101829] to-[#0a101d] rounded-2xl border border-slate-700/70 shadow-2xl shadow-black/50 overflow-hidden flex flex-col">
      {/* Brushed Steel Top Fascia */}
      <div className="px-5 py-3.5 bg-gradient-to-r from-[#0e1525] via-[#131d33] to-[#0e1525] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/25">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-live-pulse" />
            <span className="text-[10px] font-mono font-bold text-emerald-300 tracking-wider">
              IOT BUS ONLINE
            </span>
          </div>
          <div className="min-w-0">
            <div className="text-sm font-display font-bold text-white truncate">
              {stationName}
            </div>
            <div className="text-[11px] text-slate-400 truncate">{stationLocation}</div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3.5 text-[11px] text-slate-400 font-mono">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Trống
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-sky-400" />
            Chờ gửi
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            Có hàng
          </span>
        </div>
      </div>

      {/* Physical Locker Matrix Frame */}
      <div className="p-4 sm:p-6 flex-1">
        <div className="p-3 sm:p-4 rounded-xl bg-[#070b14] border-2 border-slate-800 shadow-inner">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-3.5">
            {compartments.map((comp) => {
              const isOpen = openCompartmentCode === comp.code;
              const isHighlighted = highlightedCode === comp.code && !isOpen;
              const hasParcelVisible = isOpen ? sensorHasItem : comp.status === 'OCCUPIED';
              const meta = getStatusMeta(comp.status, isOpen);

              return (
                <div
                  key={comp.id}
                  className={`relative locker-perspective ${getSizeHeight(comp.size)} rounded-lg select-none ${
                    isOpen ? 'z-30' : isHighlighted ? 'z-20' : 'z-10'
                  }`}
                >
                  {/* 1. RECESSED INTERIOR CAVITY (Revealed when door swings open) */}
                  <div
                    className={`absolute inset-0 rounded-lg overflow-hidden border transition-all duration-300 flex flex-col justify-between p-2.5 ${
                      isOpen
                        ? sensorWarning
                          ? 'bg-gradient-to-b from-rose-950/70 via-[#0c1220] to-[#050810] border-rose-500/70 ring-2 ring-rose-500/30'
                          : 'bg-gradient-to-b from-emerald-950/60 via-[#0d1526] to-[#050810] border-emerald-500/60 ring-2 ring-emerald-500/25'
                        : 'bg-[#050810] border-slate-800'
                    }`}
                    style={{
                      boxShadow: isOpen
                        ? 'inset 0 14px 28px rgba(0, 0, 0, 0.85), inset 0 2px 14px rgba(16, 185, 129, 0.18)'
                        : 'inset 0 8px 18px rgba(0, 0, 0, 0.9)',
                    }}
                  >
                    {/* Interior Top LED Strip */}
                    <div className="flex items-center justify-between">
                      <span
                        className={`h-1 w-12 rounded-full transition-all duration-300 ${
                          isOpen
                            ? sensorWarning
                              ? 'bg-rose-400 shadow-[0_0_12px_rgba(251,113,133,0.9)]'
                              : 'bg-emerald-300 shadow-[0_0_14px_rgba(52,211,153,0.95)]'
                            : 'bg-slate-800'
                        }`}
                      />
                      <span className="text-[9px] font-mono text-slate-400 font-bold">
                        {comp.code} · {comp.size}
                      </span>
                    </div>

                    {/* Interactive Interior Parcel Zone */}
                    <div className="flex-1 flex flex-col items-center justify-center relative my-1">
                      {hasParcelVisible ? (
                        <button
                          type="button"
                          disabled={!isOpen}
                          onClick={isOpen ? onToggleParcelInside : undefined}
                          title={
                            isOpen
                              ? 'Bấm để lấy gói hàng ra khỏi ngăn (Mô phỏng)'
                              : undefined
                          }
                          className={`animate-parcel-in group relative flex flex-col items-center justify-center px-2.5 py-2 rounded-lg bg-gradient-to-b from-amber-500/25 to-amber-700/20 border border-amber-400/50 text-amber-200 shadow-lg ${
                            isOpen
                              ? 'cursor-pointer hover:scale-105 hover:border-amber-300 active:scale-95 transition'
                              : 'cursor-default'
                          }`}
                        >
                          <Package size={22} className="text-amber-300 drop-shadow" />
                          <span className="text-[9px] font-medium text-amber-100 mt-1 max-w-[92px] truncate">
                            {comp.itemLabel || 'Gói hàng sinh viên'}
                          </span>
                          {isOpen && (
                            <span className="text-[8px] font-mono text-amber-300/90 uppercase mt-0.5">
                              {isDepositMode ? 'Bấm để lấy lại' : 'Bấm lấy hàng'}
                            </span>
                          )}
                        </button>
                      ) : isOpen ? (
                        <button
                          type="button"
                          onClick={onToggleParcelInside}
                          className="w-full h-full rounded-md border border-dashed border-emerald-400/50 hover:border-emerald-300 bg-emerald-500/5 hover:bg-emerald-500/15 flex flex-col items-center justify-center gap-1 text-emerald-300 transition cursor-pointer"
                        >
                          <Package size={16} className="opacity-80" />
                          <span className="text-[9px] font-semibold leading-tight text-center px-1">
                            {isDepositMode ? 'Bấm đặt hàng vào' : 'Ngăn đã trống'}
                          </span>
                        </button>
                      ) : (
                        <span className="text-[9px] font-mono text-slate-700">EMPTY</span>
                      )}
                    </div>

                    {/* Bottom IR Beam & Weight Plate Readout */}
                    <div className="space-y-1">
                      <div
                        className={`h-[2px] w-full rounded-full ${
                          isOpen
                            ? hasParcelVisible
                              ? 'bg-amber-400/80'
                              : 'bg-emerald-400/70 animate-ir-beam'
                            : 'bg-slate-800'
                        }`}
                      />
                      <div className="flex items-center justify-between text-[9px] font-mono">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            hasParcelVisible ? 'text-amber-300' : 'text-emerald-400'
                          }`}
                        >
                          <Radio size={9} />
                          {hasParcelVisible ? 'IR: CÓ ĐỒ' : 'IR: TRỐNG'}
                        </span>
                        <span className="text-slate-400 tabular-nums">
                          {hasParcelVisible ? `${comp.weightGrams || 420}g` : '0g'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 2. 3D SWINGING STEEL DOOR LEAF */}
                  <div
                    data-open={isOpen ? 'true' : 'false'}
                    onClick={() => {
                      if (isOpen) {
                        onDoorCloseAttempt();
                      } else if (onSelectCompartment) {
                        onSelectCompartment(comp);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (isOpen) {
                          onDoorCloseAttempt();
                        } else if (onSelectCompartment) {
                          onSelectCompartment(comp);
                        }
                      }
                    }}
                    aria-label={
                      isOpen
                        ? `Đóng cửa ngăn tủ ${comp.code}`
                        : `Ngăn tủ ${comp.code}, trạng thái ${meta.label}`
                    }
                    className="locker-door-leaf absolute inset-0 rounded-lg cursor-pointer"
                  >
                    {/* Front Exterior Steel Face */}
                    <div
                      className={`locker-door-face absolute inset-0 rounded-lg border p-2.5 flex flex-col justify-between transition-colors ${
                        isHighlighted
                          ? 'bg-gradient-to-br from-[#1d2b45] to-[#131d33] border-sky-400 ring-2 ring-sky-400/30'
                          : `bg-gradient-to-br from-[#1e293b] via-[#172133] to-[#111827] hover:from-[#243249] hover:to-[#162033] ${meta.borderClass}`
                      }`}
                      style={{
                        boxShadow:
                          'inset 0 1px 0 rgba(255,255,255,0.08), inset 0 -1px 0 rgba(0,0,0,0.5)',
                      }}
                    >
                      {/* Top row: Code + Size badge + Status LED */}
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-sm text-white tracking-tight">
                            {comp.code}
                          </span>
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-white/[0.06] text-slate-400 border border-white/[0.08]">
                            {comp.size}
                          </span>
                        </div>
                        <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dot}`} />
                      </div>

                      {/* Center Engraved Steel Vent / Handle Grip */}
                      <div className="flex items-center justify-between my-auto px-0.5">
                        <div className="space-y-1">
                          <div className="w-8 h-[2px] rounded-full bg-slate-600/50" />
                          <div className="w-5 h-[2px] rounded-full bg-slate-600/35" />
                        </div>

                        {/* Recessed Right-side Magnetic Latch */}
                        <div className="w-2.5 h-8 rounded-sm bg-[#0a0f1c] border border-slate-700/80 flex items-center justify-center shadow-inner">
                          {isOpen ? (
                            <Unlock size={9} className="text-emerald-400" />
                          ) : (
                            <Lock size={9} className="text-slate-500" />
                          )}
                        </div>
                      </div>

                      {/* Bottom Status Row */}
                      <div className="flex items-center justify-between text-[10px]">
                        <span className={`font-medium ${meta.textClass}`}>{meta.label}</span>
                        {comp.status === 'OCCUPIED' && comp.itemLabel && (
                          <span className="text-[9px] text-slate-400 truncate max-w-[65px]">
                            {comp.itemLabel}
                          </span>
                        )}
                        {isHighlighted && (
                          <span className="text-[9px] font-mono text-sky-300 font-semibold">
                            ĐƯỢC CHỈ ĐỊNH
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Inner Back-Face of Steel Door (Visible when swung open -106deg) */}
                    <div className="locker-door-back absolute inset-0 rounded-lg bg-gradient-to-br from-[#0f172a] to-[#1e293b] border border-emerald-500/40 p-2 flex flex-col items-center justify-center text-center">
                      <span className="text-[9px] font-mono text-emerald-300 font-bold tracking-wider">
                        CỬA {comp.code}
                      </span>
                      <span className="text-[8px] text-slate-400 mt-1">Bấm đóng cửa</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Physical Action Prompt Strip under Cabinet when a Door is Open */}
        {openCompartmentCode && (
          <div
            className={`mt-4 p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              sensorWarning
                ? 'bg-rose-500/10 border-rose-500/40 text-rose-200'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-100'
            }`}
          >
            <div className="flex items-center gap-2.5 text-xs">
              {sensorWarning ? (
                <AlertTriangle size={16} className="text-rose-400 shrink-0" />
              ) : (
                <Unlock size={16} className="text-emerald-400 shrink-0" />
              )}
              <span>
                Ngăn <strong className="font-mono text-white">{openCompartmentCode}</strong> đang mở:
                bạn có thể bấm trực tiếp vào lòng tủ để{' '}
                <strong>{sensorHasItem ? 'lấy hàng ra' : 'đặt gói hàng vào'}</strong>, sau đó bấm cánh cửa hoặc nút đóng cửa để chốt cảm biến.
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleParcelInside}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition"
              >
                {sensorHasItem ? 'Lấy hàng khỏi ngăn' : 'Đặt hàng vào ngăn'}
              </button>
              <button
                type="button"
                onClick={onDoorCloseAttempt}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition"
              >
                Đóng cửa ngăn {openCompartmentCode}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Steel Plinth */}
      <div className="px-5 py-2.5 bg-[#080c16] border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-slate-500">
        <span>CHASSIS: CAMPUSHUB-SL12 · SOLENOID 12V DC · IR + LOADCELL</span>
        <span>DIGITAL TWIN (SIMULATED)</span>
      </div>
    </div>
  );
};
