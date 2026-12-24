import { Loader2 } from 'lucide-react';
import { useState, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axiosInstance } from '../../api/axios';
import { useAuth } from '../../contexts/AuthContext';
import { CaseEvidence } from '../../components/dispute/CaseEvidence';
import { dong, localTime } from '../../utils/finance';
import type { DisputeResponse, DisputeStatus } from '../../types/dispute';
import type { PageResponse } from '../../types/marketplace';

const states = {
  OPEN: 'Đang xử lý', RECONCILIATION_REQUIRED: 'Chờ đối soát', RECONCILED: 'Đã đối soát',
  RESOLVED_REFUND_BUYER: 'Hoàn toàn đơn', RESOLVED_PAYOUT_SELLER: 'Giữ giao dịch',
  CANCELLED: 'Đã hủy', ALL: 'Tất cả',
};
const field = 'w-full rounded-lg border border-slate-300 bg-white p-2 text-sm';
const button = 'rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50';
const refund = 'RESOLVED_REFUND_BUYER';
const seller = 'RESOLVED_PAYOUT_SELLER';

function Review({ dispute: d }: { dispute: DisputeResponse }) {
  const { user } = useAuth();
  const cache = useQueryClient();
  const late = d.status === 'RECONCILIATION_REQUIRED';
  const pending = !!d.proposalBy;
  const [resolution, setResolution] = useState<DisputeStatus>(pending ? d.proposalResolution! : late ? 'RECONCILED' : seller);
  const [damage, setDamage] = useState(pending ? d.verifiedDamage : 0);
  const [amount, setAmount] = useState(pending ? d.proposedCompensation : 0);
  const [lost, setLost] = useState(pending && d.lost);
  const [release, setRelease] = useState(pending && d.releaseRequested);
  const [note, setNote] = useState('');
  const rental = d.orderType === 'RENTAL';
  const complete = d.orderStatus === 'COMPLETED';
  const canReportLoss = rental && !d.returnDepositAt && ['RENTING', 'AWAITING_RETURN_DEPOSIT'].includes(d.orderStatus);
  const settle = resolution === seller && (complete || lost);
  const split = settle && rental ? amount : 0;
  const modal = useRef<HTMLDialogElement>(null);
  const resolveMutation = useMutation({
    mutationFn: (action: 'propose' | 'approve' | 'reject') => axiosInstance.post(
      `/api/v1/admin/disputes/${d.id}/${action === 'propose' ? 'proposals' : 'decisions'}`,
      action === 'propose' ? {
        resolution, adminNote: note, verifiedDamage: settle ? damage : 0, compensation: split,
        lost: resolution === seller && lost, releaseCompartment: release,
      } : { version: d.proposalVersion, approve: action === 'approve', reason: note }),
    onSettled: () => {
      for (const key of ['admin-disputes','admin-finance-summary','order-dispute','evidence','order-detail','treasury'])
        void cache.invalidateQueries({queryKey:[key]});
    },
  });
  const own = user?.username === d.proposalBy;
  return <>
    <button className={button} onClick={() => modal.current?.showModal()}>{pending ? 'Kiểm tra đề xuất' : 'Lập đề xuất'}</button>
    <dialog role="dialog" aria-modal="true" aria-label="Phán quyết" ref={modal}
      className="m-auto max-h-[90vh] w-[min(94vw,36rem)] rounded-xl bg-white p-4 shadow-xl backdrop:bg-slate-900/40">
    <div className="mb-3 flex items-center justify-between"><strong>{d.orderNumber} · Cọc {dong(d.depositAmount)}</strong>
      <button aria-label="Đóng cửa sổ phán quyết" onClick={() => modal.current?.close()}>Đóng</button></div>
    <form className="space-y-3 rounded-xl bg-slate-50 p-4" onSubmit={e => {e.preventDefault(); if (!pending) resolveMutation.mutate('propose');}}>
    <h3 className="font-semibold">{pending ? `Chờ duyệt đề xuất #${d.proposalVersion} của ${d.proposalBy}` : 'Đề xuất xử lý'}</h3>
    {pending && <p className="break-words">{d.proposalNote}</p>}
    <fieldset disabled={pending} className="space-y-3">
      {late ? <p>Ghi kết luận đối soát. Thao tác này không tự động điều chỉnh số dư.</p> : <>
        <select className={field} aria-label="Phương án" value={resolution} onChange={e => setResolution(e.target.value as DisputeStatus)}>
          <option value={seller}>{complete ? 'Quyết toán đơn' : 'Tiếp tục giao dịch'}</option>
          <option value={refund}>Hoàn toàn đơn cho bên mua hoặc thuê</option>
        </select>
        {canReportLoss && resolution === seller && <label className="block">
          <input type="checkbox" checked={lost} onChange={e => setLost(e.target.checked)} /> Đã xác minh mất đồ sau hạn trả. Kết thúc thuê và ẩn sản phẩm.
        </label>}
        {settle && rental && <div className="grid gap-3 sm:grid-cols-2">
          <label>Thiệt hại xác minh (đ)<input className={field} type="number" min="0" required value={damage} onChange={e => setDamage(Number(e.target.value))}/></label>
          <label>Trích cọc (đ)<input className={field} type="number" min="0" max={Math.min(d.depositAmount,damage)} required value={amount} onChange={e => setAmount(Number(e.target.value))}/></label>
        </div>}
        {d.isCompartmentIsolated && resolution === refund && <label className="block"><input type="checkbox" checked={release} onChange={e => setRelease(e.target.checked)} /> Đã kiểm tra ngăn trống và đủ điều kiện mở lại</label>}
        <p className="rounded-lg bg-emerald-50 p-3 font-semibold text-emerald-950">
          {resolution === refund ? 'Hoàn ' + dong(d.totalAmount ?? 0) + ' • Phí sàn 0 đ' : settle ?
            `Chủ đồ ${dong(d.sellerPayout + split)} • Hoàn cọc ${dong(d.depositAmount - split)} • Phí sàn ${dong(d.platformFee)}` :
            'Tiếp tục giữ tiền đến khi hoàn tất giao nhận.'}
        </p>
      </>}
    </fieldset>
    {own ? <p>Cần một quản trị viên khác kiểm tra và duyệt.</p> : <>
      <textarea className={field} maxLength={1000} placeholder={pending ? 'Lý do nếu trả lại đề xuất' : 'Căn cứ và lý do xử lý'} value={note} onChange={e => setNote(e.target.value)}/>
      {pending ? <div className="flex gap-3">
        <button type="button" className={button} disabled={resolveMutation.isPending} onClick={() => resolveMutation.mutate('approve')}>Duyệt và áp dụng</button>
        <button type="button" className="font-semibold disabled:opacity-50" disabled={!note.trim() || resolveMutation.isPending} onClick={() => resolveMutation.mutate('reject')}>Trả lại</button>
      </div> : <button className={button} disabled={!note.trim() || resolveMutation.isPending}>Gửi đề xuất duyệt</button>}
    </>}
    {resolveMutation.isError && <p role="alert" className="text-rose-800">Chưa áp dụng. Kiểm tra hạn trả, thiệt hại, quyền duyệt và phiên bản đề xuất.</p>}
    {resolveMutation.isPending && <Loader2 className="animate-spin" aria-label="Đang lưu" />}
  </form></dialog></>;
}

export const AdminDisputes = () => {
  const [status, setStatus] = useState('OPEN');
  const [term,setTerm] = useState('');
  const [page,setPage] = useState(0);
  const {data,isPending,isError,refetch} = useQuery({
    queryKey:['admin-disputes',status,page],
    queryFn:async () => (await axiosInstance.get<PageResponse<DisputeResponse>>('/api/v1/admin/disputes',{
      params:{page, size:15,status:status === 'ALL' ? undefined : status},
    })).data,
    refetchInterval: 30000,
  });
  const q = term.toLowerCase().trim();
  const rows = data?.content.filter(d => !q || d.buyerFullName?.toLowerCase().includes(q) ||
    d.sellerFullName?.toLowerCase().includes(q) || [d.orderNumber,d.creatorUsername,d.productTitle,d.buyerUsername,d.sellerUsername]
      .some(s => s?.toLowerCase().includes(q)));
  return <main className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 text-sm text-slate-800">
    <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Khiếu nại và đối soát</h1>
      <button className={button} onClick={() => refetch()}>Làm mới</button></div>
    <div className="grid gap-3 sm:grid-cols-2">
      <input className={field} placeholder="Tìm đơn hoặc người dùng trong trang" value={term} onChange={e => setTerm(e.target.value)}/>
      <select className={field} aria-label="Trạng thái" value={status} onChange={e => {setStatus(e.target.value);setPage(0);}}>
        {Object.entries(states).map(([k,label]) => <option key={k} value={k}>{label}</option>)}
      </select>
    </div>
    {isPending && <p>Đang tải…</p>}{isError && <p role="alert">Không tải được hồ sơ.</p>}
    {rows?.length === 0 && <p className="rounded-xl bg-white p-8 text-center">Không có hồ sơ phù hợp.</p>}
    {rows?.map(dispute => <article key={dispute.id} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap justify-between gap-2"><h2 className="text-base font-bold">{dispute.orderNumber} · {dispute.productTitle}</h2>
        <span className="text-emerald-800">{states[dispute.status]}</span></div>
      <p>Bên mua hoặc thuê <b>{dispute.buyerFullName}</b> · Chủ đồ <b>{dispute.sellerFullName}</b> · Tổng {dong(dispute.totalAmount ?? 0)} · Cọc {dong(dispute.depositAmount)}</p>
      <p className="break-words"><strong>@{dispute.creatorUsername} · {dispute.reasonDescription}</strong> — {dispute.description}</p>
      <p className="text-xs text-slate-600">{localTime(dispute.createdAt)} · {dispute.lockerName} {dispute.compartmentCode}
        {dispute.dueReturnAt && ' • Hạn trả ' + localTime(dispute.dueReturnAt)}
        {dispute.returnDepositAt && ' • Đã gửi ' + localTime(dispute.returnDepositAt)}
        {dispute.returnPickedUpAt && ' • Nhận lại ' + localTime(dispute.returnPickedUpAt)}</p>
      {dispute.proofImageUrl?.startsWith('https://') && <a className="underline" href={dispute.proofImageUrl} target="_blank" rel="noreferrer">Ảnh đã gửi trước đây</a>}
      <CaseEvidence dispute={dispute}/>
      {['OPEN','RECONCILIATION_REQUIRED'].includes(dispute.status) ?
        <Review key={dispute.proposalVersion + '-' + dispute.proposalBy} dispute={dispute}/> :
        <p>Đã xử lý bởi {dispute.resolvedByUsername} · {dispute.adminNote} · Bồi thường {dong(dispute.proposedCompensation)}</p>}
    </article>)}
    <div className="flex items-center justify-between">
      <button disabled={!page} onClick={() => setPage(page-1)}>Trang trước</button>
      <span>{page+1} / {Math.max(1,data?.totalPages ?? 0)}</span>
      <button disabled={page+1 >= (data?.totalPages ?? 0)} onClick={() => setPage(page+1)}>Trang sau</button>
    </div>
  </main>;
};
