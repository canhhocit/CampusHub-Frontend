import { dong, localTime } from '../../utils/finance';
import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axiosInstance } from '../../api/axios';
import type { DisputeResponse } from '../../types/dispute';
import type { Order } from '../../types/order';

type Note = { id: number; body: string; author: string; recordedAt: string; mediaType?: string };
export function RentalInspection({ order, isSeller, blocked }: { order: Order; isSeller: boolean; blocked: boolean }) {
  const cache = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const confirm = useMutation({
    mutationFn: () => axiosInstance.post(`/api/v1/orders/${order.id}/confirm-return-condition`),
    onSuccess: () => {
      for (const key of ['order-detail', 'order-dispute', 'wallet', 'selling-orders'])
        void cache.invalidateQueries({ queryKey: [key] });
    },
  });
  if (order.inspectionClosedAt) return (
    <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">
      Đã quyết toán • Bồi thường {dong(order.compensation ?? 0)} • Hoàn cọc {dong((order.depositAmount ?? 0) - (order.compensation ?? 0))}
    </p>
  );
  if (order.status !== 'COMPLETED') {
    if (order.collectionAlerted) return <p>Đồ đã gửi trả. Chủ đồ vui lòng đến nhận.</p>;
    if (order.overdueAlerted && ['RENTING', 'AWAITING_RETURN_DEPOSIT'].includes(order.status))
      return <p className="text-sm text-amber-800">Đã quá hạn trả đồ. Vui lòng trả đồ hoặc báo sự cố.</p>;
    return null;
  }
  if (!order.inspectionDeadline) return null;
  return (
    <div className="space-y-2 rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
      <strong>Đang giữ tiền thuê và {dong(order.depositAmount ?? 0)} tiền cọc</strong>
      <p>Kiểm tra đến {localTime(order.inspectionDeadline)}. Nếu không có khiếu nại, hệ thống sẽ tự hoàn đủ cọc.</p>
      {isSeller && !blocked && (confirming ? <>
        <p>Xác nhận sẽ giải ngân ngay. Sau đó, sự cố mới cần đối soát riêng.</p>
        <button className="mr-4 font-semibold" onClick={() => setConfirming(false)}>Quay lại</button>
        <button disabled={confirm.isPending} onClick={() => confirm.mutate()} className="rounded-lg bg-emerald-800 px-3 py-2 text-white">Xác nhận quyết toán</button>
      </> : <button className="rounded-lg bg-emerald-800 px-3 py-2 text-white" onClick={() => setConfirming(true)}>Đồ nguyên vẹn</button>)}
      {confirm.isError && <p role="alert">Chưa thể quyết toán. Hãy kiểm tra trạng thái khiếu nại.</p>}
    </div>
  );
}

export function CaseEvidence({ dispute }: { dispute: DisputeResponse }) {
  const cache = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const requestKey = useRef('');
  const url = `/api/v1/disputes/${dispute.id}/evidence`;
  const active = ['OPEN', 'RECONCILIATION_REQUIRED'].includes(dispute.status);
  const history = useQuery({
    queryKey: ['evidence', dispute.id, dispute.proposalVersion],
    queryFn: async () => (await axiosInstance.get<Note[]>(url)).data,
    enabled: expanded,
  });
  const send = useMutation({
    mutationFn: async () => {
      const data = new FormData(form.current!);
      if (!(data.get('image') as File)?.size) data.delete('image');
      requestKey.current ||= crypto.randomUUID();
      return axiosInstance.post(url, data, { headers: { 'Content-Type': 'multipart/form-data', 'Idempotency-Key': requestKey.current } });
    },
    onSuccess: () => {
      requestKey.current = '';
      form.current?.reset();
      void cache.invalidateQueries({queryKey: ['evidence', dispute.id]});
      void cache.invalidateQueries({queryKey: ['admin-disputes']});
    },
  });
  async function show(n: Note) {
    try {
      const {data} = await axiosInstance.get<Blob>(url + '/' + n.id, { responseType: 'blob' });
      const src = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = src;
      a.download = 'chung-cu-' + n.id + (n.mediaType === 'image/png' ? '.png' : '.jpg');
      a.click();
      setTimeout(() => URL.revokeObjectURL(src), 10000);
    } catch { setError(true); }
  }
  return <details className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-800"
    onToggle={e => setExpanded(e.currentTarget.open)}>
    <summary className="cursor-pointer font-semibold">Trao đổi và bằng chứng</summary>
    {active && dispute.responseUntil && <p className="mt-2 text-xs">Mốc phản hồi {localTime(dispute.responseUntil)}. Hai bên và quản trị viên có thể xem nội dung. Hãy che thông tin cá nhân trước khi gửi.</p>}
    {history.isLoading && <p>Đang tải…</p>}
    {history.data?.map(n => <div key={n.id} className="mt-3 border-t border-slate-100 pt-2">
      <small>{n.author} • {localTime(n.recordedAt)}</small><p className="break-words">{n.body}</p>
      {n.mediaType && <button type="button" className="underline" onClick={() => show(n)}>Tải ảnh</button>}
    </div>)}
    {active && <form ref={form} className="mt-3 grid gap-2" onChange={() => { requestKey.current = ''; }}
      onSubmit={e => { e.preventDefault(); send.mutate(); }}>
      <textarea name="body" required maxLength={2000} placeholder="Giải trình hoặc bổ sung bằng chứng" aria-label="Giải trình" className="rounded border p-2" />
      <input className="w-full text-xs" type="file" name="image" accept="image/png,image/jpeg" aria-label="Ảnh JPEG hoặc PNG tối đa 3 MB" />
      <button disabled={send.isPending} className="justify-self-start rounded-lg bg-slate-800 px-3 py-2 text-white">Gửi bổ sung</button>
    </form>}
    {(error || history.isError || send.isError) && <p role="alert" className="text-rose-700">Không thể xử lý bằng chứng. Kiểm tra quyền và ảnh JPEG hoặc PNG tối đa 3 MB.</p>}
  </details>;
}
