import { useRef, useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { axiosInstance } from '../../api/axios';
import { dong, localTime } from '../../utils/finance';

const base = '/api/v1/admin/finance';
const labels: Record<string, string> = {
  STATEMENT: 'Khai báo sao kê', WITHDRAWAL: 'Rút doanh thu', APPROVE: 'Duyệt',
  REJECT: 'Từ chối', UNKNOWN: 'Chưa rõ kết quả', CANCEL: 'Hủy yêu cầu', FAILED: 'Xác nhận chưa chi',
  PAID: 'Xác nhận đã chi', PROCESSING: 'Đã duyệt, chờ xác nhận chuyển khoản', PENDING: 'Chờ duyệt',
  REJECTED: 'Đã từ chối', CONFIRMED: 'Đã kiểm tra', CANCELLED: 'Đã hủy',
  CASH: 'Tiền thực', PRICE: 'Tiền đơn', DEPOSIT: 'Cọc', USER_WALLET: 'Ví cá nhân',
  REVENUE: 'Doanh thu', FROZEN: 'Ví bị khóa',
};
type Event = {
  ticket: string; actor: string; originator: string; kind: string; state: string; at: string;
  amount: number; destination: string; reference?: string; reason: string; id: number;
};
type Limits = {
  cash: number | null; earned: number; reserved: number; available: number; expected: number;
  block?: string; destination: string; canCreate: boolean; canReview: boolean;
  canReconcile: boolean; recent: Event[];
};
type Entry = { source_key: string; order_id: number | null; debit: string; credit: string; amount: number; recorded_at: string };
const input = 'rounded-lg border border-slate-300 px-3 py-2 text-sm w-full';
const button = 'rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-sm disabled:opacity-50';
const primary = 'rounded-lg bg-emerald-800 px-3 py-2 font-semibold text-sm text-white disabled:opacity-50';

function Ledger() {
  const [page,setPage] = useState(0);
  const [order,setOrder] = useState('');
  const {data,isError,isLoading} = useQuery({
    queryKey:['finance-entries', page, order],
    queryFn: async () => (await axiosInstance.get<Entry[]>(base + '/entries', {params:{page,orderId:order || undefined}})).data,
  });
  return <div className="space-y-3">
    <input className={input} placeholder="Lọc theo ID đơn" inputMode="numeric" value={order}
      onChange={e => {setOrder(e.target.value.replace(/[^0-9]/g,''));setPage(0);}}/>
    {isLoading && <p>Đang tải sổ…</p>}{isError && <p role="alert">Không thể tải sổ.</p>}
    <div className="max-h-96 overflow-auto"><table className="w-full whitespace-nowrap text-left text-sm">
      <thead className="sticky top-0 bg-slate-100"><tr>{['Thời gian','Nguồn','ID đơn','Nợ','Có','Số tiền'].map(h => <th key={h} className="p-2">{h}</th>)}</tr></thead>
      <tbody>{data?.map(e => <tr key={e.source_key} className="border-b border-slate-100">
        <td className="p-2">{localTime(e.recorded_at)}</td><td className="p-2">{e.source_key}</td>
        <td className="p-2">{e.order_id ?? '—'}</td><td className="p-2">{labels[e.debit] ?? e.debit}</td>
        <td className="p-2">{labels[e.credit] ?? e.credit}</td><td className="p-2">{dong(e.amount)}</td>
      </tr>)}</tbody>
    </table></div>
    {!data?.length && !isLoading && <p>Chưa có bút toán.</p>}
    <div className="flex justify-between"><button className={button} disabled={!page} onClick={() => setPage(page-1)}>Trang trước</button>
      <span>Trang {page+1}</span><button className={button} disabled={data?.length !== 50} onClick={() => setPage(page+1)}>Trang sau</button></div>
  </div>;
}

function History({ticket}:{ticket:string}) {
  const {data,isError} = useQuery({
    queryKey:['treasury-log',ticket],
    queryFn: async () => (await axiosInstance.get<Event[]>(base+'/treasury/'+ticket)).data,
  });
  if (isError) return <p>Chưa tải được lịch sử.</p>;
  return <ol className="border-l-2 border-slate-300 pl-3">
    {data?.map(e => <li key={e.id} className="mb-1 break-words">{localTime(e.at)} · {e.actor} · {labels[e.state]} · {e.reason} {e.reference}</li>)}
  </ol>;
}

function CashDesk() {
  const {user} = useAuth();
  const cache = useQueryClient();
  const [history,setHistory] = useState('');
  const [choice,setChoice] = useState<{action:string; row?:Event; key:string}>();
  const dialog = useRef<HTMLDialogElement>(null);
  const {data,isError,refetch} = useQuery({
    queryKey:['treasury', user?.username],
    queryFn: async () => (await axiosInstance.get<Limits>(base+'/treasury')).data,
    refetchInterval:30000,
  });
  const submit = useMutation({
    mutationFn: (form:FormData) => axiosInstance.post(base+'/treasury', {
      action:choice!.action, ticket:choice!.row?.ticket, reason:form.get('reason'),
      amount:form.has('amount') ? Number(form.get('amount')) : undefined, reference:form.get('reference'),
    },{headers:{'Idempotency-Key':choice!.key}}),
    onSuccess: () => {
      dialog.current?.close();
      setChoice(undefined);
      for (const key of ['treasury','treasury-log','finance-entries','admin-finance-summary'])
        void cache.invalidateQueries({queryKey:[key]});
    },
  });
  function open(action:string,row?:Event) {
    submit.reset();
    setChoice({action,row,key:crypto.randomUUID()});
    dialog.current?.showModal();
  }
  if (isError) return <button className={button} onClick={() => refetch()}>Không tải được số dư. Thử lại</button>;
  if (!data) return <p>Đang kiểm tra sổ…</p>;
  return <div className="space-y-4 text-sm">
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {[['Số dư dự kiến',dong(data.expected)],['Sao kê gần nhất', data.cash == null ? 'Chưa có' : dong(data.cash)],
        ['Đã giữ chỗ',dong(data.reserved)],['Có thể rút',dong(data.available)]].map(([k,v]) =>
        <div className="rounded-lg bg-slate-50 p-3" key={k}><dt>{k}</dt><dd className="font-bold">{v}</dd></div>)}
    </dl>
    {data.block && <p className="rounded-lg bg-amber-50 p-3 text-amber-900">Tạm khóa rút tiền • {data.block}</p>}
    {data.destination && <p>Tài khoản tổ chức <strong>{data.destination}</strong></p>}
    <p className="text-xs text-slate-600">Lệnh chi thủ công. Chỉ chuyển khoản ngoài hệ thống một lần sau khi duyệt. Nếu chưa rõ kết quả, giữ chỗ và kiểm tra ngân hàng trước khi xác nhận.</p>
    <div className="flex flex-wrap gap-2">
      <button className={button} onClick={() => refetch()}>Đối chiếu lại</button>
      {data.canReconcile && <button className={button} onClick={() => open('STATEMENT')}>Khai báo sao kê</button>}
      {data.canCreate && <button className={primary} disabled={!data.available} onClick={() => open('WITHDRAWAL')}>Yêu cầu rút</button>}
    </div>
    {data.recent.map(row => {
      const own = row.originator === user?.username;
      const actions = row.state === 'PENDING' ? own ? ['CANCEL'] : data.canReview ? ['APPROVE','REJECT'] : [] :
        !own && data.canReconcile && ['PROCESSING','UNKNOWN'].includes(row.state) ?
          ['PAID','FAILED',...(row.state === 'PROCESSING' ? ['UNKNOWN'] : [])] : [];
      return <article key={row.ticket} className="space-y-2 border-t border-slate-200 pt-3">
        <p className="font-semibold">{labels[row.kind]} · {dong(row.amount)} · {labels[row.state]}</p>
        <p className="break-words text-xs">{localTime(row.at)} · {row.originator} · {row.reason} · {row.reference ?? row.destination}</p>
        <div className="flex flex-wrap gap-2">{actions.map(action => <button key={action} className={button}
          onClick={() => open(action,row)}>{labels[action]}</button>)}
          <button className="text-xs underline" onClick={() => setHistory(history === row.ticket ? '' : row.ticket)}>Lịch sử</button>
        </div>
        {history === row.ticket && <><p className="break-all">{row.ticket}</p><History ticket={row.ticket}/></>}
      </article>;
    })}
    <dialog ref={dialog} aria-label="Xác nhận nghiệp vụ tài chính" className="m-auto w-[min(92vw,30rem)] rounded-xl p-6 shadow-xl backdrop:bg-slate-900/40">
      {choice && <form key={choice.key} className="space-y-4" onSubmit={e => {e.preventDefault();submit.mutate(new FormData(e.currentTarget));}}>
        <h3 className="font-bold">{labels[choice.action]} {choice.row && dong(choice.row.amount)}</h3>
        {choice.row ? <p>{choice.row.originator} · {choice.row.reference || choice.row.destination} · {choice.row.reason}</p> :
          <label className="block">{choice.action === 'STATEMENT' ? 'Số dư thực tế theo sao kê (đ)' : 'Số tiền rút (đ)'}
          <input name="amount" type="number" min={choice.action === 'STATEMENT'?0:1} max={choice.action==='WITHDRAWAL'?data.available:undefined} className={input} required/></label>}
        {['PAID','FAILED','STATEMENT'].includes(choice.action) && <input name="reference" className={input} required minLength={3} maxLength={100} placeholder="Mã đối soát ngân hàng duy nhất"/>}
        <textarea name="reason" required className={input} maxLength={500} placeholder="Lý do và căn cứ xác nhận"/>
        {submit.isError && <p role="alert">Chưa ghi nhận. Kiểm tra quyền, hạn mức, trạng thái lệnh và mã đối soát.</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className={button} disabled={submit.isPending} onClick={() => dialog.current?.close()}>Quay lại</button>
          <button className={primary} disabled={submit.isPending}>Xác nhận</button>
        </div>
      </form>}
    </dialog>
  </div>;
}

export function Treasury() {
  const [panel,setPanel] = useState('');
  return <div className="mt-4 space-y-4">
    <div className="flex flex-wrap gap-2">{[['ledger','Sổ cái'],['cash','Đối soát và rút doanh thu']].map(([key,label]) =>
      <button key={key} className={panel === key ? primary : button} aria-expanded={panel === key}
        onClick={() => setPanel(panel === key ? '' : key)}>{label}</button>)}</div>
    {panel === 'ledger' && <Ledger/>}{panel === 'cash' && <CashDesk/>}
  </div>;
}
