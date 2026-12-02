import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  LoaderCircle,
  PackageCheck,
  RotateCcw,
  Tag,
  X,
} from 'lucide-react';
import {
  acceptProductOffer,
  cancelProductOffer,
  counterProductOffer,
  getMyOffers,
  getReceivedOffers,
  rejectProductOffer,
  type ProductOfferResponse,
  type ProductOfferStatus,
} from '../../api/offers';
import type { PageResponse } from '../../types/marketplace';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { UserNavTabs } from '../../components/UserNavTabs';

type OfferView = 'sent' | 'received';
type OfferAction = 'accept' | 'reject' | 'cancel';

const statusPresentation: Record<ProductOfferStatus, { label: string; className: string }> = {
  PENDING: { label: 'Đang chờ phản hồi', className: 'border-amber-200 bg-amber-50 text-amber-800' },
  COUNTERED: { label: 'Có giá đề xuất mới', className: 'border-blue-200 bg-blue-50 text-blue-800' },
  ACCEPTED: { label: 'Đã chấp nhận', className: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
  REJECTED: { label: 'Đã từ chối', className: 'border-rose-200 bg-rose-50 text-rose-800' },
  CANCELLED: { label: 'Đã rút đề nghị', className: 'border-slate-200 bg-slate-100 text-slate-700' },
  EXPIRED: { label: 'Đã hết hạn', className: 'border-slate-200 bg-slate-100 text-slate-700' },
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError<{ message?: string }>(error) && error.response?.data?.message) {
    return error.response.data.message;
  }
  return fallback;
}

function formatPrice(amount: number): string {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Không xác định';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isOfferExpired(offer: ProductOfferResponse, now: number): boolean {
  return (offer.status === 'PENDING' || offer.status === 'COUNTERED')
    && new Date(offer.expiresAt).getTime() <= now;
}

export const OfferCenter = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const view: OfferView = searchParams.get('view') === 'received' ? 'received' : 'sent';
  const parsedPage = Number.parseInt(searchParams.get('page') || '0', 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 0;
  const [now, setNow] = useState(() => Date.now());
  const [actionTarget, setActionTarget] = useState<{ offer: ProductOfferResponse; action: OfferAction } | null>(null);
  const [counteringOfferId, setCounteringOfferId] = useState<number | null>(null);
  const [counterAmount, setCounterAmount] = useState('');
  const [counterError, setCounterError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const offersQuery = useQuery<PageResponse<ProductOfferResponse>>({
    queryKey: ['offers', view, page],
    queryFn: () => (view === 'sent' ? getMyOffers(page) : getReceivedOffers(page)),
    refetchInterval: 60_000,
  });

  const actionMutation = useMutation({
    mutationFn: ({ offerId, action }: { offerId: number; action: OfferAction }) => {
      if (action === 'accept') return acceptProductOffer(offerId);
      if (action === 'reject') return rejectProductOffer(offerId);
      return cancelProductOffer(offerId);
    },
    onSuccess: (offer, variables) => {
      queryClient.invalidateQueries({ queryKey: ['offers'] });
      setActionTarget(null);
      setActionError(null);
      setNotice(variables.action === 'accept' && offer.acceptedOrderId
        ? 'Đã chấp nhận đề nghị. Đơn hàng đang chờ người bán xác nhận trước khi thanh toán.'
        : variables.action === 'reject'
          ? 'Đã từ chối đề nghị giá.'
          : 'Đã rút đề nghị giá.');
    },
    onError: (error: unknown) => {
      setActionTarget(null);
      setActionError(getErrorMessage(error, 'Không thể cập nhật đề nghị. Tải lại danh sách và thử lại.'));
    },
  });

  const counterMutation = useMutation({
    mutationFn: ({ offerId, amount }: { offerId: number; amount: number }) => counterProductOffer(offerId, amount),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['offers'] });
      setCounteringOfferId(null);
      setCounterAmount('');
      setCounterError(null);
      setActionError(null);
      setNotice('Đã gửi mức giá đề xuất mới.');
    },
    onError: (error: unknown) => {
      setCounterError(getErrorMessage(error, 'Không thể gửi mức giá mới. Vui lòng thử lại.'));
    },
  });

  const selectView = (nextView: OfferView) => {
    const next = new URLSearchParams(searchParams);
    next.set('view', nextView);
    next.delete('page');
    setSearchParams(next);
    setActionError(null);
    setNotice(null);
    setCounteringOfferId(null);
  };

  const changePage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage === 0) next.delete('page');
    else next.set('page', String(nextPage));
    setSearchParams(next);
  };

  const confirmAction = () => {
    if (!actionTarget) return;
    setActionError(null);
    actionMutation.mutate({ offerId: actionTarget.offer.id, action: actionTarget.action });
  };

  const submitCounter = (offer: ProductOfferResponse) => {
    const amount = Number(counterAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setCounterError('Nhập mức giá lớn hơn 0.');
      return;
    }
    setCounterError(null);
    setActionError(null);
    counterMutation.mutate({ offerId: offer.id, amount });
  };

  const pageData = offersQuery.data;
  const offers = pageData?.content ?? [];
  const confirmTitle = actionTarget?.action === 'accept'
    ? 'Chấp nhận đề nghị giá?'
    : actionTarget?.action === 'reject'
      ? 'Từ chối đề nghị giá?'
      : 'Rút đề nghị giá?';
  const confirmMessage = actionTarget?.action === 'accept'
    ? 'Hệ thống sẽ tạo đơn hàng ở trạng thái chờ người bán xác nhận. Thanh toán chưa được thực hiện ở bước này.'
    : actionTarget?.action === 'reject'
      ? 'Người mua sẽ không thể chấp nhận đề nghị này sau khi bạn từ chối.'
      : 'Đề nghị sẽ được đóng và không thể khôi phục.';

  return (
    <main className="min-h-screen bg-slate-50 py-6 sm:py-8">
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
        <UserNavTabs />

        <header className="space-y-1">
          <div className="flex items-center gap-2 text-emerald-700">
            <Tag size={18} aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wide">Marketplace</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">Đề nghị giá</h1>
          <p className="max-w-2xl text-sm leading-6 text-slate-600">
            Theo dõi các mức giá đã gửi và phản hồi đề nghị từ người mua. Mỗi đề nghị có hiệu lực 24 giờ.
          </p>
        </header>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-4 pt-3 sm:px-6">
            <div className="flex gap-2" role="tablist" aria-label="Danh sách đề nghị giá">
              <button
                type="button"
                role="tab"
                id="offer-tab-sent"
                aria-controls="offer-list-panel"
                aria-selected={view === 'sent'}
                onClick={() => selectView('sent')}
                className={`min-h-11 border-b-2 px-3 text-sm font-semibold transition-colors ${
                  view === 'sent'
                    ? 'border-emerald-600 text-emerald-800'
                    : 'border-transparent text-slate-600 hover:text-slate-950'
                }`}
              >
                Đã gửi
              </button>
              <button
                type="button"
                role="tab"
                id="offer-tab-received"
                aria-controls="offer-list-panel"
                aria-selected={view === 'received'}
                onClick={() => selectView('received')}
                className={`min-h-11 border-b-2 px-3 text-sm font-semibold transition-colors ${
                  view === 'received'
                    ? 'border-emerald-600 text-emerald-800'
                    : 'border-transparent text-slate-600 hover:text-slate-950'
                }`}
              >
                Đã nhận
              </button>
            </div>
          </div>

          <div
            id="offer-list-panel"
            className="space-y-4 p-4 sm:p-6"
            role="tabpanel"
            aria-labelledby={`offer-tab-${view}`}
          >
            {notice && (
              <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">
                <Check size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{notice}</span>
              </div>
            )}
            {actionError && (
              <div role="alert" className="flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800">
                <span>{actionError}</span>
                <button type="button" className="shrink-0 font-semibold underline" onClick={() => offersQuery.refetch()}>
                  Tải lại
                </button>
              </div>
            )}

            {offersQuery.isLoading ? (
              <div role="status" className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-600">
                <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
                Đang tải đề nghị giá...
              </div>
            ) : offersQuery.isError ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-center">
                <p className="text-sm font-semibold text-rose-900">Không tải được danh sách đề nghị</p>
                <p className="mt-1 text-sm text-rose-800">Kiểm tra kết nối rồi thử tải lại.</p>
                <button
                  type="button"
                  onClick={() => offersQuery.refetch()}
                  className="mt-3 min-h-11 rounded-lg bg-white px-4 text-sm font-semibold text-rose-800 ring-1 ring-rose-300 hover:bg-rose-100"
                >
                  Thử lại
                </button>
              </div>
            ) : offers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-500 ring-1 ring-slate-200">
                  <ArrowLeftRight size={20} aria-hidden="true" />
                </div>
                <h2 className="mt-3 text-sm font-bold text-slate-900">
                  {view === 'sent' ? 'Bạn chưa gửi đề nghị giá nào' : 'Chưa có đề nghị giá gửi đến bạn'}
                </h2>
                <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-600">
                  {view === 'sent'
                    ? 'Mở tin đăng đang bán và gửi mức giá bạn muốn trả.'
                    : 'Khi có người trả giá cho tin đăng của bạn, đề nghị sẽ xuất hiện ở đây.'}
                </p>
                {view === 'sent' && (
                  <Link
                    to="/marketplace"
                    className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    Khám phá tin đăng
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {offers.map((offer) => {
                  const expired = isOfferExpired(offer, now);
                  const status = expired ? statusPresentation.EXPIRED : statusPresentation[offer.status];
                  const active = !expired && (offer.status === 'PENDING' || offer.status === 'COUNTERED');
                  const actionBusy = actionMutation.isPending && actionMutation.variables?.offerId === offer.id;
                  const counterBusy = counterMutation.isPending && counterMutation.variables?.offerId === offer.id;

                  return (
                    <article key={offer.id} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`inline-flex min-h-7 items-center rounded-full border px-2.5 text-xs font-semibold ${status.className}`}>
                              {status.label}
                            </span>
                            <span className="text-xs text-slate-500">Mã đề nghị #{offer.id}</span>
                          </div>
                          <Link
                            to={`/marketplace/${offer.productId}`}
                            className="mt-2 inline-block text-base font-semibold text-slate-950 underline-offset-2 hover:text-emerald-800 hover:underline"
                          >
                            {offer.productTitle}
                          </Link>
                          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                            <p className="text-slate-600">
                              {view === 'sent' ? 'Người bán' : 'Người mua'}:{' '}
                              <span className="font-medium text-slate-900">
                                {view === 'sent' ? offer.sellerUsername : offer.buyerUsername}
                              </span>
                            </p>
                            <p className="text-slate-600">
                              Giá hiện tại: <span className="font-bold tabular-nums text-slate-950">{formatPrice(offer.amount)}</span>
                            </p>
                            <p className="text-slate-600">
                              Đề xuất lúc: <span className="text-slate-800">{formatDate(offer.updatedAt)}</span>
                            </p>
                            <p className={`inline-flex items-center gap-1.5 ${active ? 'text-amber-800' : 'text-slate-600'}`}>
                              <Clock3 size={15} aria-hidden="true" />
                              {active ? 'Hạn phản hồi: ' : 'Hạn ban đầu: '}
                              <span>{formatDate(offer.expiresAt)}</span>
                            </p>
                          </div>
                          {offer.counterCount > 0 && (
                            <p className="mt-2 text-xs text-slate-600">
                              Đã dùng {offer.counterCount}/2 lượt đề xuất giá lại
                            </p>
                          )}
                          {offer.acceptedOrderId && (
                            <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5">
                              <p className="text-sm font-semibold text-emerald-900">
                                Đơn hàng đang chờ người bán xác nhận
                              </p>
                              <Link
                                to={`/orders/${offer.acceptedOrderId}`}
                                className="mt-1 inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-950"
                              >
                                <PackageCheck size={16} aria-hidden="true" />
                                Mở đơn hàng
                              </Link>
                            </div>
                          )}
                        </div>

                        {active && (
                          <div className="flex flex-wrap gap-2 sm:max-w-64 sm:justify-end">
                            {view === 'received' && (
                              <>
                                <button
                                  type="button"
                                  disabled={actionBusy || counterBusy}
                                  onClick={() => setActionTarget({ offer, action: 'accept' })}
                                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <Check size={16} aria-hidden="true" />
                                  Chấp nhận
                                </button>
                                {offer.counterCount < 2 && (
                                  <button
                                    type="button"
                                    disabled={actionBusy || counterBusy}
                                    onClick={() => {
                                      setCounteringOfferId(offer.id);
                                      setCounterAmount(String(offer.amount));
                                      setCounterError(null);
                                    }}
                                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    <RotateCcw size={15} aria-hidden="true" />
                                    Đề xuất giá
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={actionBusy || counterBusy}
                                  onClick={() => setActionTarget({ offer, action: 'reject' })}
                                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 text-sm font-semibold text-rose-800 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <X size={15} aria-hidden="true" />
                                  Từ chối
                                </button>
                              </>
                            )}
                            {view === 'sent' && (
                              <>
                                {offer.status === 'COUNTERED' && (
                                  <button
                                    type="button"
                                    disabled={actionBusy || counterBusy}
                                    onClick={() => setActionTarget({ offer, action: 'accept' })}
                                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    <Check size={16} aria-hidden="true" />
                                    Chấp nhận giá mới
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={actionBusy || counterBusy}
                                  onClick={() => setActionTarget({ offer, action: 'cancel' })}
                                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <X size={15} aria-hidden="true" />
                                  Rút đề nghị
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      {counteringOfferId === offer.id && view === 'received' && active && (
                        <form
                          className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3"
                          onSubmit={(event) => {
                            event.preventDefault();
                            submitCounter(offer);
                          }}
                        >
                          <label htmlFor={`counter-amount-${offer.id}`} className="block text-sm font-semibold text-slate-800">
                            Mức giá bạn đề xuất
                          </label>
                          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                            <input
                              id={`counter-amount-${offer.id}`}
                              type="number"
                              inputMode="decimal"
                              min="0.01"
                              step="0.01"
                              required
                              value={counterAmount}
                              onChange={(event) => setCounterAmount(event.target.value)}
                              aria-invalid={Boolean(counterError)}
                              aria-describedby={counterError ? `counter-error-${offer.id}` : undefined}
                              className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-950 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
                            />
                            <button
                              type="submit"
                              disabled={counterBusy}
                              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                            >
                              {counterBusy && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />}
                              Gửi giá mới
                            </button>
                            <button
                              type="button"
                              disabled={counterBusy}
                              onClick={() => {
                                setCounteringOfferId(null);
                                setCounterError(null);
                              }}
                              className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Hủy
                            </button>
                          </div>
                          {counterError && (
                            <p id={`counter-error-${offer.id}`} role="alert" className="mt-2 text-sm text-rose-700">
                              {counterError}
                            </p>
                          )}
                          <p className="mt-2 text-xs text-slate-600">
                            Còn {2 - offer.counterCount} lượt đề xuất lại. Mỗi lần gửi sẽ gia hạn phản hồi thêm 24 giờ.
                          </p>
                        </form>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            {!offersQuery.isLoading && !offersQuery.isError && pageData && pageData.totalPages > 1 && (
              <nav className="flex items-center justify-between border-t border-slate-100 pt-4" aria-label="Phân trang đề nghị giá">
                <p className="text-sm text-slate-600">
                  Trang {pageData.number + 1} / {pageData.totalPages}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={pageData.first}
                    onClick={() => changePage(page - 1)}
                    className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label="Trang trước"
                  >
                    <ChevronLeft size={17} aria-hidden="true" />
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={pageData.last}
                    onClick={() => changePage(page + 1)}
                    className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label="Trang sau"
                  >
                    Sau
                    <ChevronRight size={17} aria-hidden="true" />
                  </button>
                </div>
              </nav>
            )}
          </div>
        </section>
      </div>

      <ConfirmDialog
        isOpen={Boolean(actionTarget)}
        onClose={() => setActionTarget(null)}
        onConfirm={confirmAction}
        title={confirmTitle}
        message={confirmMessage}
        confirmText={actionTarget?.action === 'accept' ? 'Chấp nhận' : actionTarget?.action === 'reject' ? 'Từ chối' : 'Rút đề nghị'}
        variant={actionTarget?.action === 'reject' || actionTarget?.action === 'cancel' ? 'warning' : 'success'}
        isLoading={actionMutation.isPending}
      />
    </main>
  );
};
