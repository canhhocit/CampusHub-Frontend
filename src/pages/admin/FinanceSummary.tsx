import { Treasury } from './Treasury';
import { useQuery } from '@tanstack/react-query';
import { axiosInstance } from '../../api/axios';

type Summary = {
  availableBalances: number;
  frozenBalances: number;
  heldPrices: number;
  heldDeposits: number;
  disputedFunds: number;
  earnedFees: number;
  totalLiabilities: number;
  reviewOrders: number;
};

const money = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 2,
});

export function FinanceSummary() {
  const { data, isError, refetch } = useQuery({
    queryKey: ['admin-finance-summary'],
    queryFn: async () => (await axiosInstance.get<Summary>('/api/v1/admin/finance/summary')).data,
    staleTime: 30_000,
  });

  if (isError) {
    return (
      <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
        Chưa tải được báo cáo tài chính.{' '}
        <button type="button" onClick={() => void refetch()} className="font-semibold underline">
          Thử lại
        </button>
      </div>
    );
  }
  if (!data) return <p role="status">Đang tổng hợp tài chính…</p>;

  const balances = [
    ['Ví khả dụng', data.availableBalances],
    ['Ví đang khóa', data.frozenBalances],
    ['Tiền hàng và thuê đang giữ', data.heldPrices],
    ['Cọc đang giữ', data.heldDeposits],
  ] as const;

  return (
    <section aria-label="Tài chính" className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-600">Tổng tiền phải trả người dùng</h2>
          <p className="text-2xl font-bold tabular-nums text-slate-900">{money.format(data.totalLiabilities)}</p>
          <p className="text-xs text-slate-500">Trong đó {money.format(data.disputedFunds)} đang tranh chấp</p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-600">Phí sàn đã ghi nhận</h2>
          <p className="text-2xl font-bold tabular-nums text-emerald-700">{money.format(data.earnedFees)}</p>
          <p className="text-xs text-slate-500">Lũy kế theo đơn đã giải ngân, chưa đối soát ngân hàng</p>
        </div>
      </div>
      <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 xl:grid-cols-4">
        {balances.map(([label, amount]) => (
          <div key={label}>
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="font-semibold tabular-nums text-slate-800">{money.format(amount)}</dd>
          </div>
        ))}
      </dl>
      {data.reviewOrders > 0 && (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Có {data.reviewOrders} đơn cần kiểm tra lại phân bổ tiền. Số liệu có thể thay đổi sau đối soát.
        </p>
      )}
      <Treasury />
    </section>
  );
}
