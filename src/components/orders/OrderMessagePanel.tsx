import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LoaderCircle, MessageSquare, Send } from 'lucide-react';
import { createOrderMessage, getOrderMessages, markOrderMessagesRead } from '../../api/orderMessages';
import type { OrderMessageResponse } from '../../types/orderMessage';

const MESSAGE_PAGE_SIZE = 30;

function createClientMessageId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16);
    const value = character === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export function getOrderMessageValidationError(body: string): string | null {
  const trimmed = body.trim();
  if (!trimmed) return 'Nhập nội dung tin nhắn trước khi gửi.';
  if (trimmed.length > 1000) return 'Tin nhắn không được dài quá 1000 ký tự.';
  if (/\b(?:https?:\/\/|www\.)\S+/i.test(trimmed) || /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i.test(trimmed)) {
    return 'CampusHub chặn liên kết và thông tin liên hệ để bảo vệ giao dịch.';
  }
  if (/\b(?:\+?\d[\s.-]?){9,14}\d\b/.test(trimmed) || /\b\d{12}\b/.test(trimmed) || /\b\d{6}\b/.test(trimmed)) {
    return 'CampusHub chặn số liên hệ, thông tin định danh và mã PIN nhận hàng.';
  }
  return null;
}

function formatMessageTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('vi-VN', {
    hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric',
  });
}

function mergeMessages(...groups: OrderMessageResponse[][]): OrderMessageResponse[] {
  return Array.from(new Map(groups.flat().map((message) => [message.id, message])).values())
    .sort((a, b) => a.id - b.id);
}

export function OrderMessagePanel({ orderId, isActive }: { orderId: number; isActive: boolean }) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [olderMessages, setOlderMessages] = useState<OrderMessageResponse[]>([]);
  const [olderPageLoaded, setOlderPageLoaded] = useState(false);
  const [hasMoreOlder, setHasMoreOlder] = useState(false);
  const [isDocumentVisible, setIsDocumentVisible] = useState(() => typeof document === 'undefined' || !document.hidden);
  const readThroughIds = useRef(new Set<number>());

  useEffect(() => {
    const updateVisibility = () => setIsDocumentVisible(!document.hidden);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => document.removeEventListener('visibilitychange', updateVisibility);
  }, []);

  useEffect(() => {
    setOlderMessages([]);
    setOlderPageLoaded(false);
    setHasMoreOlder(false);
    readThroughIds.current.clear();
  }, [orderId]);

  const messagesQuery = useQuery<OrderMessageResponse[]>({
    queryKey: ['order-messages', orderId],
    queryFn: () => getOrderMessages(orderId),
    refetchInterval: () => (isActive && isDocumentVisible ? 20000 : false),
  });
  const newestMessages = messagesQuery.data ?? [];
  const messages = mergeMessages(olderMessages, newestMessages);
  const earliestMessageId = messages[0]?.id;
  const canLoadOlder = olderPageLoaded ? hasMoreOlder : newestMessages.length === MESSAGE_PAGE_SIZE;

  const markReadMutation = useMutation({
    mutationFn: (throughMessageId: number) => markOrderMessagesRead(orderId, throughMessageId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] }),
  });

  useEffect(() => {
    if (!messagesQuery.isSuccess) return;
    const latestIncoming = newestMessages.filter((message) => !message.sentByMe).at(-1);
    if (latestIncoming && !readThroughIds.current.has(latestIncoming.id)) {
      readThroughIds.current.add(latestIncoming.id);
      markReadMutation.mutate(latestIncoming.id);
    }
  }, [messagesQuery.isSuccess, newestMessages, markReadMutation]);

  const olderMessagesMutation = useMutation({
    mutationFn: () => getOrderMessages(orderId, earliestMessageId),
    onSuccess: (response) => {
      setOlderMessages((current) => mergeMessages(response, current));
      setOlderPageLoaded(true);
      setHasMoreOlder(response.length === MESSAGE_PAGE_SIZE);
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: (messageBody: string) => createOrderMessage(orderId, {
      body: messageBody.trim(),
      clientMessageId: createClientMessageId(),
    }),
    onSuccess: () => {
      setBody('');
      setValidationError(null);
      queryClient.invalidateQueries({ queryKey: ['order-messages', orderId] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isActive || sendMessageMutation.isPending) return;
    const error = getOrderMessageValidationError(body);
    setValidationError(error);
    if (!error) sendMessageMutation.mutate(body);
  };

  return (
    <section className="bg-white rounded-none border border-[#D8D6D0] p-4 sm:p-6 space-y-4" aria-labelledby="order-messages-heading">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-none bg-[#F2F1EC] text-slate-700 flex items-center justify-center shrink-0" aria-hidden="true">
          <MessageSquare size={19} />
        </div>
        <div>
          <h2 id="order-messages-heading" className="text-sm font-bold text-[#111111]">Tin nhắn giao dịch</h2>
          <p className="text-xs text-[#5C5B57] mt-0.5">Chỉ người mua và người bán của đơn hàng có thể xem và nhắn tin.</p>
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto rounded-none border border-[#D8D6D0] bg-[#FAFAF8] p-3 space-y-3" aria-live="polite" aria-label="Nội dung tin nhắn giao dịch">
        {canLoadOlder && messages.length > 0 && (
          <button type="button" onClick={() => olderMessagesMutation.mutate()} disabled={olderMessagesMutation.isPending} className="min-h-11 w-full rounded-none border border-[#D8D6D0] bg-white text-xs font-medium text-slate-700 hover:bg-[#FAFAF8] disabled:opacity-50">
            {olderMessagesMutation.isPending ? 'Đang tải tin nhắn cũ...' : 'Tải tin nhắn cũ hơn'}
          </button>
        )}
        {messagesQuery.isLoading ? (
          <p className="py-8 text-center text-xs text-[#5C5B57]" role="status">Đang tải tin nhắn...</p>
        ) : messagesQuery.isError ? (
          <div className="py-6 text-center space-y-2" role="alert">
            <p className="text-xs text-rose-700">Không thể tải tin nhắn giao dịch.</p>
            <button type="button" onClick={() => messagesQuery.refetch()} className="min-h-11 px-3 text-xs font-semibold text-[#111111] underline">Thử lại</button>
          </div>
        ) : messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#5C5B57]">Chưa có tin nhắn. Trao đổi ngay trong CampusHub để giao dịch an toàn.</p>
        ) : messages.map((message) => (
          <article key={message.id} className={`max-w-[88%] rounded-none px-3 py-2.5 text-xs ${message.sentByMe ? 'ml-auto bg-[#111111] text-white' : 'bg-white border border-[#D8D6D0] text-[#111111]'}`}>
            <div className={`font-semibold ${message.sentByMe ? 'text-slate-200' : 'text-slate-700'}`}>{message.sentByMe ? 'Bạn' : 'Người giao dịch'}</div>
            <p className="mt-1 whitespace-pre-wrap break-words">{message.body}</p>
            <time className={`mt-1.5 block text-[10px] ${message.sentByMe ? 'text-slate-300' : 'text-slate-400'}`} dateTime={message.createdAt}>{formatMessageTime(message.createdAt)}</time>
          </article>
        ))}
      </div>

      {!isActive ? (
        <p className="rounded-none border border-[#D8D6D0] bg-[#FAFAF8] p-3 text-xs text-[#5C5B57]">Đơn hàng đã kết thúc nên không thể gửi thêm tin nhắn.</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-2">
          <label htmlFor={`order-message-${orderId}`} className="sr-only">Nội dung tin nhắn</label>
          <textarea id={`order-message-${orderId}`} value={body} onChange={(event) => { setBody(event.target.value); setValidationError(null); }} maxLength={1000} rows={3} disabled={sendMessageMutation.isPending} className="w-full rounded-none border border-[#D8D6D0] px-3 py-2.5 text-sm text-[#111111] outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-200 disabled:bg-[#FAFAF8]" placeholder="Nhập tin nhắn về đơn hàng" aria-describedby={`order-message-help-${orderId} ${validationError || sendMessageMutation.isError ? `order-message-error-${orderId}` : ''}`} />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p id={`order-message-help-${orderId}`} className="text-[11px] text-[#5C5B57]">Không chia sẻ liên kết, email, số điện thoại, mã định danh hoặc mã PIN. {body.length}/1000</p>
            <button type="submit" disabled={sendMessageMutation.isPending || !body.trim()} className="min-h-11 shrink-0 inline-flex items-center justify-center gap-1.5 rounded-none bg-[#111111] px-4 text-xs font-semibold text-white hover:bg-[#2A2A2A] disabled:opacity-50">
              {sendMessageMutation.isPending ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : <Send size={15} aria-hidden="true" />}
              {sendMessageMutation.isPending ? 'Đang gửi...' : 'Gửi tin nhắn'}
            </button>
          </div>
          {(validationError || sendMessageMutation.isError) && <p id={`order-message-error-${orderId}`} role="alert" className="text-xs text-rose-700">{validationError || 'Không thể gửi tin nhắn. Nội dung của bạn vẫn được giữ lại để thử lại.'}</p>}
          {sendMessageMutation.isSuccess && <p role="status" className="text-xs text-[#0F6B52]">Đã gửi tin nhắn.</p>}
        </form>
      )}
    </section>
  );
}
