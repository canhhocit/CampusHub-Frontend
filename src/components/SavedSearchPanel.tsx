import { useId, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Bell, Bookmark, ChevronDown, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { createSavedSearch, deleteSavedSearch, getSavedSearches, setSavedSearchAlerts } from '../api/savedSearches';
import { readSavedSearchFilters, savedSearchParams } from '../utils/savedSearch';
import type { SavedSearch, SavedSearchFilters, SavedSearchInput } from '../types/savedSearch';

interface Props {
  categories: { id: number; name: string }[];
  lockers: { id: number; name: string }[];
}

const buttonClass =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-none px-3 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F6B52] disabled:cursor-not-allowed disabled:opacity-50';

function errorMessage(error: unknown): string {
  if (isAxiosError(error) && typeof error.response?.data?.message === 'string') return error.response.data.message;
  return 'Không thể cập nhật tìm kiếm. Vui lòng thử lại; dữ liệu của bạn vẫn được giữ nguyên.';
}

export function SavedSearchPanel(props: Props) {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return null;
  if (!user)
    return (
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-none border border-[#D8D6D0] bg-white px-4 py-2 text-xs text-[#5C5B57]">
        <span className="inline-flex items-center gap-2">
          <Bookmark size={14} className="text-[#111111]" aria-hidden="true" />
          <span>Lưu bộ lọc để tìm lại nhanh và nhận thông báo tin mới.</span>
        </span>
        <Link
          className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0F6B52] underline underline-offset-4 hover:text-[#111111]"
          to="/login"
          state={{ from: { pathname: `${location.pathname}${location.search}` } }}
        >
          Đăng nhập để lưu →
        </Link>
      </div>
    );
  return <SavedSearchControls key={user.username} username={user.username} {...props} />;
}

function SavedSearchControls({ username, categories, lockers }: Props & { username: string }) {
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const queryKey = ['saved-searches', username];
  const list = useQuery({ queryKey, queryFn: getSavedSearches });
  const [expanded, setExpanded] = useState(false);
  const [name, setName] = useState('');
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const panelButtonRef = useRef<HTMLButtonElement>(null);
  const id = useId();

  let filters: SavedSearchFilters | undefined;
  let filterError = '';
  try {
    filters = readSavedSearchFilters(params);
  } catch (error) {
    filterError = error instanceof Error ? error.message : 'Bộ lọc không hợp lệ.';
  }

  function summary(value: SavedSearchFilters): string {
    const parts: string[] = [];
    if (value.search) parts.push(`“${value.search}”`);
    if (value.categoryId) parts.push(categories.find((item) => item.id === value.categoryId)?.name ?? 'Danh mục đã chọn');
    if (value.lockerId) parts.push(lockers.find((item) => item.id === value.lockerId)?.name ?? 'Điểm tủ đã chọn');
    if (value.minPrice != null) parts.push(`Từ ${value.minPrice.toLocaleString('vi-VN')} đ`);
    if (value.maxPrice != null) parts.push(`Đến ${value.maxPrice.toLocaleString('vi-VN')} đ`);
    if (value.listingType) parts.push({ SALE: 'Mua đứt', RENT: 'Chỉ cho thuê', BOTH: 'Mua hoặc thuê' }[value.listingType]);
    return parts.join(' · ');
  }

  function mutationError(error: unknown) {
    setError(errorMessage(error));
    setFeedback('');
    requestAnimationFrame(() => errorRef.current?.focus());
  }

  const create = useMutation({
    mutationFn: (input: SavedSearchInput) => createSavedSearch(input),
    onSuccess: async () => {
      setName('');
      setError('');
      setFeedback('Đã lưu tìm kiếm. Thông báo chỉ áp dụng cho tin mới, không quét lại tin cũ.');
      await queryClient.invalidateQueries({ queryKey });
    },
    onError: mutationError,
  });
  const toggle = useMutation({
    mutationFn: (item: SavedSearch) => setSavedSearchAlerts(item.id, !item.alertsEnabled),
    onSuccess: async (item) => {
      setError('');
      setFeedback(item.alertsEnabled ? 'Đã bật thông báo tin mới.' : 'Đã tạm dừng thông báo. Bộ lọc vẫn được lưu.');
      await queryClient.invalidateQueries({ queryKey });
    },
    onError: mutationError,
  });
  const remove = useMutation({
    mutationFn: deleteSavedSearch,
    onSuccess: async () => {
      setDeleteId(null);
      setError('');
      setFeedback('Đã xóa tìm kiếm đã lưu.');
      await queryClient.invalidateQueries({ queryKey });
      panelButtonRef.current?.focus();
    },
    onError: mutationError,
  });
  const busy = create.isPending || toggle.isPending || remove.isPending;
  const atLimit = (list.data?.length ?? 0) >= 20;

  return (
    <section className="mb-4 rounded-none border border-[#D8D6D0] bg-white" aria-label="Tìm kiếm đã lưu">
      <button
        ref={panelButtonRef}
        type="button"
        aria-expanded={expanded}
        aria-controls={`${id}-panel`}
        onClick={() => setExpanded(!expanded)}
        className={`${buttonClass} w-full justify-between px-4 text-[#111111] hover:bg-[#FAFAF8]`}
      >
        <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.06em]">
          <Bookmark size={14} aria-hidden="true" />
          Lưu và theo dõi tìm kiếm
        </span>
        <span className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-[#5C5B57] tabular-nums">
          {list.data && `${list.data.length}/20`}
          <ChevronDown size={15} className={`transition-transform ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
        </span>
      </button>
      {expanded && (
        <div id={`${id}-panel`} className="space-y-4 border-t border-[#D8D6D0] p-4">
          <p className="text-xs text-[#5C5B57]">
            Lưu bộ lọc đang áp dụng. Tin mới phù hợp sẽ xuất hiện trong chuông thông báo khi bạn bật theo dõi.
          </p>
          <p
            ref={errorRef}
            tabIndex={-1}
            role={error ? 'alert' : undefined}
            className={error ? 'rounded-none border border-error-600 bg-error-50 p-3 text-xs text-error-700' : 'hidden'}
          >
            {error}
          </p>
          <p role="status" className={feedback ? 'text-xs font-medium text-[#0F6B52]' : 'sr-only'}>
            {feedback}
          </p>
          <form
            className="space-y-3 rounded-none border border-[#D8D6D0] bg-[#FAFAF8] p-3"
            onSubmit={(event) => {
              event.preventDefault();
              setFeedback('');
              if (!name.trim()) {
                setError('Nhập tên cho tìm kiếm.');
                nameRef.current?.focus();
                return;
              }
              if (!filters) {
                setError(filterError);
                requestAnimationFrame(() => errorRef.current?.focus());
                return;
              }
              setError('');
              create.mutate({ ...filters, name: name.trim(), alertsEnabled });
            }}
          >
            <p id={`${id}-filters`} className="break-words font-mono text-[11px] text-[#5C5B57]">
              {filters ? `Sẽ lưu: ${summary(filters)}` : filterError}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1">
                <label htmlFor={`${id}-name`} className="mb-1 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5C5B57]">
                  Tên tìm kiếm
                </label>
                <input
                  id={`${id}-name`}
                  ref={nameRef}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                  required
                  placeholder="Ví dụ: Giáo trình dưới 200 nghìn"
                  disabled={busy}
                  aria-describedby={`${id}-filters`}
                  className="min-h-10 w-full rounded-none border border-[#D8D6D0] bg-white px-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>
              <button
                className={`${buttonClass} bg-[#111111] text-white hover:bg-[#2A2A2A]`}
                type="submit"
                disabled={busy || !filters || atLimit || !list.isSuccess}
              >
                {create.isPending ? 'Đang lưu…' : 'Lưu bộ lọc'}
              </button>
            </div>
            <label className="flex min-h-10 items-center gap-2 text-xs text-[#111111]">
              <input
                type="checkbox"
                checked={alertsEnabled}
                disabled={busy}
                onChange={(event) => setAlertsEnabled(event.target.checked)}
                className="h-4 w-4 accent-[#0F6B52]"
              />
              Thông báo khi có tin mới phù hợp
            </label>
            {atLimit && <p className="text-xs text-warning-700">Đã đạt giới hạn 20 tìm kiếm. Xóa một mục không còn cần để lưu thêm.</p>}
          </form>

          {list.isPending && (
            <p role="status" className="text-xs text-[#5C5B57]">
              Đang tải tìm kiếm đã lưu…
            </p>
          )}
          {list.isError && (
            <div role="alert" className="flex flex-wrap items-center gap-2 text-xs text-error-700">
              Không thể tải danh sách đã lưu.
              <button type="button" onClick={() => void list.refetch()} disabled={list.isFetching} className={`${buttonClass} underline`}>
                Thử lại
              </button>
            </div>
          )}
          {list.isSuccess && list.data.length === 0 && (
            <p className="text-xs text-[#5C5B57]">Chưa có tìm kiếm đã lưu. Bộ lọc của bạn sẽ xuất hiện ở đây.</p>
          )}
          {list.isSuccess && (
            <ul className="max-h-96 space-y-2 overflow-y-auto">
              {list.data.map((item) => (
                <li key={item.id} className="rounded-none border border-[#D8D6D0] p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 basis-48">
                      <button
                        type="button"
                        className="text-left text-xs font-semibold text-[#0F6B52] underline underline-offset-4 break-words hover:text-[#111111]"
                        onClick={() => {
                          setParams(savedSearchParams(item));
                          setError('');
                          setFeedback(`Đã áp dụng: ${item.name}`);
                        }}
                      >
                        {item.name}
                      </button>
                      <p className="break-words font-mono text-[11px] text-[#5C5B57] mt-1">{summary(item)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busy}
                        aria-pressed={item.alertsEnabled}
                        aria-label={`${item.alertsEnabled ? 'Tắt' : 'Bật'} thông báo: ${item.name}`}
                        onClick={() => toggle.mutate(item)}
                        className={`${buttonClass} border border-[#D8D6D0] ${item.alertsEnabled ? 'text-[#0F6B52] border-[#0F6B52]' : 'text-[#5C5B57]'}`}
                      >
                        <Bell size={14} aria-hidden="true" />
                        {item.alertsEnabled ? 'Đang theo dõi' : 'Đã tắt'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setDeleteId(item.id)}
                        aria-label={`Xóa tìm kiếm: ${item.name}`}
                        className={`${buttonClass} border border-[#D8D6D0] text-[#5C5B57] hover:text-error-700 hover:border-error-600`}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  {deleteId === item.id && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[#D8D6D0] pt-2 text-xs">
                      <p>Xóa tìm kiếm này và ngừng theo dõi tin mới?</p>
                      <button
                        type="button"
                        disabled={busy}
                        className={`${buttonClass} bg-error-600 text-white`}
                        onClick={() => remove.mutate(item.id)}
                      >
                        {remove.isPending ? 'Đang xóa…' : 'Xác nhận xóa'}
                      </button>
                      <button type="button" disabled={busy} className={`${buttonClass} border border-[#D8D6D0] text-[#111111]`} onClick={() => setDeleteId(null)}>
                        Giữ lại
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
