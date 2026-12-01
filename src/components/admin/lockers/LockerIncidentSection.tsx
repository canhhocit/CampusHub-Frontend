import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ChevronLeft, ChevronRight, ClipboardPlus, Wrench } from 'lucide-react';
import {
  createLockerIncident,
  getLockerIncidents,
  resolveLockerIncident,
} from '../../../api/lockerIncidents';
import type { Compartment } from '../../../types/locker';
import type {
  LockerIncidentSeverity,
  LockerIncidentStatus,
  LockerIncidentType,
} from '../../../types/lockerIncident';

interface LockerIncidentSectionProps {
  lockerId: number;
  compartments: Compartment[];
}

const INCIDENT_TYPES: Array<{ value: LockerIncidentType; label: string }> = [
  { value: 'HARDWARE_FAILURE', label: 'Lỗi phần cứng' },
  { value: 'DOOR_JAM', label: 'Kẹt cửa ngăn' },
  { value: 'SENSOR_FAULT', label: 'Lỗi cảm biến' },
  { value: 'CAPACITY_BLOCKED', label: 'Bị chặn sức chứa' },
  { value: 'SECURITY_CONCERN', label: 'Quan ngại an ninh' },
  { value: 'OTHER', label: 'Khác' },
];

const SEVERITIES: Array<{ value: LockerIncidentSeverity; label: string }> = [
  { value: 'LOW', label: 'Thấp' },
  { value: 'MEDIUM', label: 'Trung bình' },
  { value: 'HIGH', label: 'Cao' },
  { value: 'CRITICAL', label: 'Nghiêm trọng' },
];

const statusText: Record<LockerIncidentStatus, string> = { OPEN: 'Đang mở', RESOLVED: 'Đã xử lý' };

const messageFromError = (error: unknown, fallback: string) => {
  const candidate = error as { response?: { data?: { message?: unknown } } };
  return typeof candidate.response?.data?.message === 'string' ? candidate.response.data.message : fallback;
};

const formatDate = (value: string | null) => value
  ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value))
  : null;

export const LockerIncidentSection = ({ lockerId, compartments }: LockerIncidentSectionProps) => {
  const queryClient = useQueryClient();
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<LockerIncidentStatus>('OPEN');
  const [page, setPage] = useState(0);
  const [compartmentId, setCompartmentId] = useState('');
  const [type, setType] = useState<LockerIncidentType>('HARDWARE_FAILURE');
  const [severity, setSeverity] = useState<LockerIncidentSeverity>('MEDIUM');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [resolveId, setResolveId] = useState<number | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [resolveError, setResolveError] = useState<string | null>(null);

  const incidentsQuery = useQuery({
    queryKey: ['locker-incidents', lockerId, status, page],
    queryFn: () => getLockerIncidents({ lockerId, status, page, size: 10 }),
  });

  useEffect(() => {
    if (formError) errorSummaryRef.current?.focus();
  }, [formError]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['locker-incidents', lockerId] });

  const createMutation = useMutation({
    mutationFn: createLockerIncident,
    onSuccess: () => {
      setCompartmentId('');
      setType('HARDWARE_FAILURE');
      setSeverity('MEDIUM');
      setNote('');
      setFormError(null);
      setPage(0);
      setStatus('OPEN');
      refresh();
    },
    onError: (error) => setFormError(messageFromError(error, 'Không thể ghi nhận sự cố. Vui lòng thử lại.')),
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, resolutionNote: submittedNote }: { id: number; resolutionNote: string }) =>
      resolveLockerIncident(id, { resolutionNote: submittedNote }),
    onSuccess: () => {
      setResolveId(null);
      setResolutionNote('');
      setResolveError(null);
      refresh();
    },
    onError: (error) => setResolveError(messageFromError(error, 'Không thể cập nhật sự cố. Vui lòng thử lại.')),
  });

  const submitIncident = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedNote = note.trim();
    if (trimmedNote.length < 1 || trimmedNote.length > 1000) {
      setFormError('Mô tả sự cố phải có từ 1 đến 1.000 ký tự.');
      return;
    }
    setFormError(null);
    createMutation.mutate({
      lockerId,
      ...(compartmentId ? { compartmentId: Number(compartmentId) } : {}),
      type,
      severity,
      note: trimmedNote,
    });
  };

  const submitResolution = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedNote = resolutionNote.trim();
    if (resolveId === null || trimmedNote.length < 1 || trimmedNote.length > 1000) {
      setResolveError('Ghi chú xử lý phải có từ 1 đến 1.000 ký tự.');
      return;
    }
    setResolveError(null);
    resolveMutation.mutate({ id: resolveId, resolutionNote: trimmedNote });
  };

  const data = incidentsQuery.data;
  const incidents = data?.content ?? [];

  return (
    <section className="bg-white rounded-lg shadow-2xs border border-slate-200 p-4 sm:p-6" aria-labelledby="locker-incidents-heading">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between mb-6">
        <div>
          <h2 id="locker-incidents-heading" className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <AlertTriangle size={20} className="text-amber-600" aria-hidden="true" /> Sự cố tủ
          </h2>
          <p className="text-sm text-slate-500 mt-1">Ghi nhận và theo dõi sự cố vận hành của tủ này.</p>
        </div>
        <span className="text-xs text-slate-500">Không tự động thay đổi trạng thái tủ hoặc ngăn.</span>
      </div>

      <form onSubmit={submitIncident} className="border border-slate-200 rounded-lg p-4 bg-slate-50" noValidate>
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><ClipboardPlus size={17} aria-hidden="true" /> Ghi nhận sự cố thủ công</h3>
        {formError && (
          <div ref={errorSummaryRef} tabIndex={-1} role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {formError}
          </div>
        )}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <label className="text-sm font-medium text-slate-700">Ngăn tủ <span className="font-normal text-slate-500">(không bắt buộc)</span>
            <select value={compartmentId} onChange={(event) => setCompartmentId(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-emerald-600 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20">
              <option value="">Toàn bộ tủ</option>
              {compartments.map((compartment) => <option key={compartment.id} value={compartment.id}>{compartment.code}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">Loại sự cố
            <select value={type} onChange={(event) => setType(event.target.value as LockerIncidentType)} className="mt-1.5 block min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-emerald-600 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20">
              {INCIDENT_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">Mức độ
            <select value={severity} onChange={(event) => setSeverity(event.target.value as LockerIncidentSeverity)} className="mt-1.5 block min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus:border-emerald-600 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20">
              {SEVERITIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
        </div>
        <label className="block mt-3 text-sm font-medium text-slate-700">Mô tả sự cố
          <textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={1000} rows={3} aria-invalid={Boolean(formError)} aria-describedby={formError ? 'incident-note-error' : undefined} className="mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20" placeholder="Mô tả dấu hiệu, vị trí hoặc thông tin cần theo dõi." />
          {formError && <span id="incident-note-error" className="sr-only">{formError}</span>}
        </label>
        <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs text-slate-500" aria-live="polite">{note.length}/1.000 ký tự</span>
          <button type="submit" disabled={createMutation.isPending} className="min-h-11 rounded-md bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60">
            {createMutation.isPending ? 'Đang ghi nhận...' : 'Ghi nhận sự cố'}
          </button>
        </div>
      </form>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-base font-bold text-slate-900">Lịch sử sự cố</h3>
        <div className="flex rounded-lg border border-slate-300 p-1" role="group" aria-label="Lọc trạng thái sự cố">
          {(['OPEN', 'RESOLVED'] as const).map((value) => <button key={value} type="button" onClick={() => { setStatus(value); setPage(0); }} aria-pressed={status === value} className={`min-h-11 rounded-md px-3 text-sm font-semibold ${status === value ? 'bg-slate-800 text-white' : 'text-slate-700 hover:bg-slate-100'}`}>{statusText[value]}</button>)}
        </div>
      </div>

      {incidentsQuery.isLoading ? <p className="py-8 text-center text-sm text-slate-500">Đang tải sự cố...</p> : null}
      {incidentsQuery.isError ? (
        <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p>Không thể tải danh sách sự cố.</p>
          <button type="button" onClick={() => incidentsQuery.refetch()} className="mt-2 min-h-11 font-bold underline">Thử lại</button>
        </div>
      ) : null}
      {!incidentsQuery.isLoading && !incidentsQuery.isError && incidents.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">Không có sự cố {statusText[status].toLowerCase()}.</p> : null}
      {incidents.length > 0 ? <div className="mt-4 space-y-3">
        {incidents.map((incident) => (
          <article key={incident.id} className="rounded-lg border border-slate-200 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2"><h4 className="font-bold text-slate-900">{INCIDENT_TYPES.find((item) => item.value === incident.type)?.label ?? incident.type}</h4><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{SEVERITIES.find((item) => item.value === incident.severity)?.label ?? incident.severity}</span><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${incident.status === 'OPEN' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{statusText[incident.status]}</span></div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{incident.note}</p>
                <p className="mt-2 text-xs text-slate-500">{incident.compartmentCode ? `Ngăn ${incident.compartmentCode} · ` : ''}Tạo lúc {formatDate(incident.createdAt)}</p>
              </div>
              {incident.status === 'OPEN' && <button type="button" onClick={() => { setResolveId(incident.id); setResolutionNote(''); setResolveError(null); }} className="min-h-11 rounded-md border border-emerald-700 px-3 text-sm font-bold text-emerald-800 hover:bg-emerald-50 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2">Đánh dấu đã xử lý</button>}
            </div>
            {incident.status === 'RESOLVED' && <div className="mt-3 rounded-md bg-emerald-50 p-3 text-sm text-emerald-950"><p><strong>Ghi chú xử lý:</strong> {incident.resolutionNote || 'Không có ghi chú.'}</p><p className="mt-1 text-xs text-emerald-800">{incident.resolvedByUsername ? `Cập nhật bởi ${incident.resolvedByUsername} · ` : ''}{formatDate(incident.resolvedAt)}</p></div>}
            {resolveId === incident.id && <form onSubmit={submitResolution} className="mt-4 border-t border-slate-200 pt-4" noValidate>
              <p className="text-sm font-semibold text-slate-900 flex items-center gap-2"><Wrench size={16} aria-hidden="true" /> Xác nhận ghi nhận xử lý</p>
              <p className="mt-1 text-xs text-slate-500">Thao tác này chỉ cập nhật hồ sơ sự cố, không xác nhận thiết bị đã được sửa chữa.</p>
              {resolveError && <p role="alert" className="mt-2 text-sm text-red-700">{resolveError}</p>}
              <label className="sr-only" htmlFor={`resolution-${incident.id}`}>Ghi chú xử lý</label>
              <textarea id={`resolution-${incident.id}`} value={resolutionNote} onChange={(event) => setResolutionNote(event.target.value)} maxLength={1000} rows={3} aria-invalid={Boolean(resolveError)} className="mt-3 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20" placeholder="Nêu biện pháp xử lý hoặc bàn giao." />
              <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" disabled={resolveMutation.isPending} onClick={() => { setResolveId(null); setResolveError(null); }} className="min-h-11 rounded-md px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60">Hủy</button><button type="submit" disabled={resolveMutation.isPending} className="min-h-11 rounded-md bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60">{resolveMutation.isPending ? 'Đang cập nhật...' : 'Xác nhận xử lý'}</button></div>
            </form>}
          </article>
        ))}
      </div> : null}
      {data && data.totalPages > 1 && <nav className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4" aria-label="Phân trang sự cố"><span className="text-sm text-slate-600">Trang {data.number + 1} / {data.totalPages} ({data.totalElements} sự cố)</span><div className="flex gap-2"><button type="button" disabled={data.first} onClick={() => setPage((current) => Math.max(0, current - 1))} className="min-h-11 min-w-11 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50" aria-label="Trang trước"><ChevronLeft size={18} className="mx-auto" aria-hidden="true" /></button><button type="button" disabled={data.last} onClick={() => setPage((current) => current + 1)} className="min-h-11 min-w-11 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50" aria-label="Trang sau"><ChevronRight size={18} className="mx-auto" aria-hidden="true" /></button></div></nav>}
    </section>
  );
};
