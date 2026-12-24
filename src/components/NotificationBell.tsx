import { useCurrentMinute } from '../hooks/useCurrentMinute';
import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { axiosInstance } from '../api/axios';
import type { NotificationResponse } from '../types/notification';
import { getNotificationPath } from '../utils/notification';
import type { PageResponse } from '../types/marketplace';
import {
  Bell,
  CheckCheck,
  Package,
  Wallet,
  ShieldAlert,
  Info,
  Clock,
  MessageSquare,
} from 'lucide-react';

export const NotificationBell = () => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: countData } = useQuery<{ unreadCount: number }>({
    queryKey: ['notifications-unread-count'],
    queryFn: () => axiosInstance.get('/api/v1/notifications/unread-count').then((res) => res.data),
    refetchInterval: 20000,
  });

  const unreadCount = countData?.unreadCount || 0;

  const { data: notifData, isLoading } = useQuery<PageResponse<NotificationResponse>>({
    queryKey: ['notifications-list'],
    queryFn: () =>
      axiosInstance
        .get('/api/v1/notifications', { params: { page: 0, size: 8 } })
        .then((res) => res.data),
    enabled: isOpen,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => axiosInstance.patch(`/api/v1/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => axiosInstance.patch('/api/v1/notifications/read-all'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
    },
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleNotificationClick = (item: NotificationResponse) => {
    if (!item.read) {
      markReadMutation.mutate(item.id);
    }
    setIsOpen(false);

    const path = getNotificationPath(item);
    if (path) {
      navigate(path);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'ORDER_CREATED':
      case 'ORDER_DEPOSITED':
      case 'ORDER_PICKED_UP':
      case 'ORDER_COMPLETED':
      case 'SAVED_SEARCH_MATCH':
        return <Package size={15} className="text-[#0F6B52]" />;
      case 'ORDER_MESSAGE':
        return <MessageSquare size={15} className="text-[#111111]" />;
      case 'PAYOUT_APPROVED':
      case 'PAYOUT_REJECTED':
      case 'WALLET_CREDITED':
        return <Wallet size={15} className="text-info-700" />;
      case 'DISPUTE_OPENED':
      case 'DISPUTE_RESOLVED':
        return <ShieldAlert size={15} className="text-error-600" />;
      default:
        return <Info size={15} className="text-[#5C5B57]" />;
    }
  };

  const now = useCurrentMinute();
  const formatRelativeTime = (dateStr: string) => {
    try {
      const past = new Date(dateStr);
      const diffMs = now - past.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'Vừa xong';
      if (diffMins < 60) return `${diffMins} phút trước`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours} giờ trước`;
      return past.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
    } catch {
      return '';
    }
  };

  const notifications = notifData?.content || [];

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-none border border-transparent hover:border-[#D8D6D0] text-[#5C5B57] hover:text-[#111111] hover:bg-[#FAFAF8] transition-colors focus:outline-none"
        title="Thông báo"
        aria-label="Thông báo"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute top-0.5 right-0.5 flex items-center justify-center min-w-4 h-4 px-1 rounded-none bg-error-600 text-white font-mono text-[10px] font-bold leading-none tabular-nums">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute -right-8 sm:right-0 mt-2 w-[calc(100vw-2.5rem)] max-w-sm sm:w-96 bg-white border border-[#111111] rounded-none shadow-dialog z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#D8D6D0] flex items-center justify-between bg-[#FAFAF8]">
            <div className="flex items-center gap-2 font-display font-bold text-[#111111] text-sm">
              <span>Thông báo</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-none border border-[#0F6B52] font-mono text-[10px] font-semibold bg-[#ECF6F2] text-[#0A5440]">
                  {unreadCount} MỚI
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                onClick={() => markAllReadMutation.mutate()}
                disabled={markAllReadMutation.isPending}
                className="font-mono text-[11px] text-[#0F6B52] hover:text-[#111111] font-semibold flex items-center gap-1 transition-colors"
              >
                <CheckCheck size={14} />
                Đã đọc tất cả
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-[#D8D6D0]">
            {isLoading ? (
              <div className="p-8 text-center font-mono text-xs text-[#5C5B57]">Đang tải thông báo...</div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center space-y-1.5">
                <Bell size={22} className="mx-auto text-[#8E8C86]" />
                <p className="text-xs text-[#5C5B57] font-medium">Bạn chưa có thông báo nào</p>
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleNotificationClick(item)}
                  className={`p-3.5 flex gap-3 cursor-pointer transition-colors ${
                    item.read ? 'bg-white hover:bg-[#FAFAF8]' : 'bg-[#ECF6F2]/60 hover:bg-[#ECF6F2]'
                  }`}
                >
                  <div className="w-8 h-8 rounded-none bg-white border border-[#D8D6D0] flex items-center justify-center shrink-0 mt-0.5">
                    {getNotificationIcon(item.type)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-1">
                      <h4
                        className={`text-xs ${
                          item.read ? 'font-semibold text-[#111111]' : 'font-bold text-[#111111]'
                        } line-clamp-1`}
                      >
                        {item.title}
                      </h4>
                      {!item.read && (
                        <span className="w-2 h-2 rounded-full bg-[#0F6B52] shrink-0 mt-1" />
                      )}
                    </div>
                    <p className="text-xs text-[#5C5B57] line-clamp-2 mt-0.5">
                      {item.type === 'ORDER_MESSAGE' ? 'Bạn có tin nhắn mới về đơn hàng này.' : item.message}
                    </p>
                    <div className="flex items-center gap-1 font-mono text-[10px] text-[#8E8C86] mt-1">
                      <Clock size={10} />
                      <span>{formatRelativeTime(item.createdAt)}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
