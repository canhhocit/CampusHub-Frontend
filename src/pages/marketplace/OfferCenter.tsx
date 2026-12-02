import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  PackageCheck,
  RotateCcw,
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

const statusPresentation: Record<ProductOfferStatus, { label: string; dotClassName: string; textClassName: string }> = {
  PENDING: { label: 'Chờ phản hồi', dotClassName: 'bg-amber-500', textClassName: 'text-amber-800' },
  COUNTERED: { label: 'Có giá mới', dotClassName: 'bg-blue-600', textClassName: 'text-blue-800' },
  ACCEPTED: { label: 'Đã chấp nhận', dotClassName: 'bg-emerald-600', textClassName: 'text-emerald-800' },
  REJECTED: { label: 'Đã từ chối', dotClassName: 'bg-rose-600', textClassName: 'text-rose-800' },
  CANCELLED: { label: 'Đã rút', dotClassName: 'bg-slate-400', textClassName: 'text-slate-600' },
  EXPIRED: { label: 'Hết hạn', dotClassName: 'bg-slate-400', textClassName: 'text-slate-600' },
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
      <div className="mx-auto w-full max-w-5xl space-y-6 px-4 sm:px-6 lg:px-8">
        <UserNavTabs />

        <header className="space-y-2">
          <p className="text-sm font-medium text-emerald-800">Thương lượng giá</p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950">Đề nghị giá</h1>
          <p className="max-w-2xl text-sm leading-6 text-slate-600">
            Xem các mức giá đã gửi và phản hồi. Mỗi đề nghị có hiệu lực 24 giờ.
          </p>
        </header>

        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-4 sm:px-6">
            <div className="flex gap-6" role="tablist" aria-label="Danh sách đề nghị giá">
              <button
                type="button"
                role="tab"
                id="offer-tab-sent"
                aria-controls="offer-list-panel"
                aria-selected={view === 'sent'}
                onClick={() => selectView('sent')}
                className={`-mb-px min-h-12 border-b-2 px-1 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 ${
                  view === 'sent'
                    ? 'border-slate-900 text-slate-950'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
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
                className={`-mb-px min-h-12 border-b-2 px-1 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 ${
                  view === 'received'
                    ? 'border-slate-900 text-slate-950'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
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
              <div className="px-4 py-10 text-center">
                <ArrowLeftRight size={20} className="mx-auto text-slate-400" aria-hidden="true" />
                <h2 className="mt-3 text-base font-semibold text-slate-900">
                  {view === 'sent' ? 'Bạn chưa gửi đề nghị giá nào' : 'Chưa có đề nghị giá gửi đến bạn'}
                </h2>
                <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
                  {view === 'sent'
                    ? 'Mở tin đăng đang bán và gửi mức giá bạn muốn trả.'
                    : 'Khi có người trả giá cho tin đăng của bạn, đề nghị sẽ xuất hiện ở đây.'}
                </p>
                {view === 'sent' && (
                  <Link
                    to="/marketplace"
                    className="mt-4 inline-flex min-h-11 items-center justify-center rounded-md px-1 text-sm font-semibold text-slate-900 underline underline-offset-4 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                  >
                    Khám phá tin đăng
                  </Link>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-200 border-y border-slate-200">
                {offers.map((offer) => {
                  const expired = isOfferExpired(offer, now);
                  const status = expired ? statusPresentation.EXPIRED : statusPresentation[offer.status];
                  const active = !expired && (offer.status === 'PENDING' || offer.status === 'COUNTERED');
                  const actionBusy = actionMutation.isPending && actionMutation.variables?.offerId === offer.id;
                  const counterBusy = counterMutation.isPending && counterMutation.variables?.offerId === offer.id;

                  return (
                    <article key={offer.id} className="py-5 first:pt-0 last:pb-0">
                      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className={`inline-flex items-center gap-2 text-xs font-semibold ${status.textClassName}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${status.dotClassName}`} aria-hidden="true" />
                              {status.label}
                            </span>
                            <span className="text-xs text-slate-400">#{offer.id}</span>
                          </div>
                          <Link
                            to={`/marketplace/${offer.productId}`}
                            className="mt-1.5 inline-block text-base font-semibold text-slate-950 underline-offset-4 hover:text-emerald-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                          >
                            {offer.productTitle}
                          </Link>
                          <div className="mt-2 flex flex-wrap items-baseline gap-x-6 gap-y-1">
                            <p className="text-sm text-slate-500">
                              Mức giá <span className="ml-1 text-lg font-semibold tabular-nums tracking-tight text-slate-950">{formatPrice(offer.amount)}</span>
                            </p>
                            <p className="text-sm text-slate-500">
                              {view === 'sent' ? 'Người bán' : 'Người mua'}{' '}
                              <span className="font-medium text-slate-800">
                                {view === 'sent' ? offer.sellerUsername : offer.buyerUsername}
                              </span>
                            </p>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
                            <span>Cập nhật {formatDate(offer.updatedAt)}</span>
                            {(active || expired || offer.status === 'EXPIRED') && (
                              <span className={active ? 'text-amber-800' : ''}>
                                {active ? 'Phản hồi trước' : 'Hết hạn'} {formatDate(offer.expiresAt)}
                              </span>
                            )}
                            {offer.counterCount > 0 && (
                              <span>{offer.counterCount}/2 lượt trả giá lại</span>
                            )}
                          </div>
                          {offer.acceptedOrderId && (
                            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-l-2 border-emerald-600 pl-3">
                              <p className="text-sm text-slate-700">Đơn chờ người bán xác nhận</p>
                              <Link
                                to={`/orders/${offer.acceptedOrderId}`}
                                className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                              >
                                <PackageCheck size={16} aria-hidden="true" />
                                Mở đơn
                              </Link>
                            </div>
                          )}
                        </div>

                        {active && (
                          <div className="flex flex-wrap gap-2 md:max-w-64 md:justify-end">
                            {view === 'received' && (
                              <>
                                {offer.status === 'PENDING' && (
                                  <button
                                    type="button"
                                    disabled={actionBusy || counterBusy}
                                    onClick={() => setActionTarget({ offer, action: 'accept' })}
                                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3 text-sm font-semibold text-white hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    <Check size={16} aria-hidden="true" />
                                    Chấp nhận
                                  </button>
                                )}
                                {offer.counterCount < 2 && (
                                  <button
                                    type="button"
                                    disabled={actionBusy || counterBusy}
                                    onClick={() => {
                                      setCounteringOfferId(offer.id);
                                      setCounterAmount(String(offer.amount));
                                      setCounterError(null);
                                    }}
                                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    <RotateCcw size={15} aria-hidden="true" />
                                    Đề xuất giá
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={actionBusy || counterBusy}
                                  onClick={() => setActionTarget({ offer, action: 'reject' })}
                                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-medium text-slate-500 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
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
                                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3 text-sm font-semibold text-white hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    <Check size={16} aria-hidden="true" />
                                    Chấp nhận giá mới
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={actionBusy || counterBusy}
                                  onClick={() => setActionTarget({ offer, action: 'cancel' })}
                                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-medium text-slate-500 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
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
                          className="mt-4 border-t border-slate-200 pt-4"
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
                              className="min-h-11 min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-950 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
                            />
                            <button
                              type="submit"
                              disabled={counterBusy}
                              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 disabled:opacity-50"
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
                              className="min-h-11 rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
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
                    className="inline-flex min-h-11 items-center gap-1 rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label="Trang trước"
                  >
                    <ChevronLeft size={17} aria-hidden="true" />
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={pageData.last}
                    onClick={() => changePage(page + 1)}
                    className="inline-flex min-h-11 items-center gap-1 rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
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
