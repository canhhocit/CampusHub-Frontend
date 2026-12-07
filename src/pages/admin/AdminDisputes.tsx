import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { axiosInstance } from '../../api/axios';
import { getMediaUrl } from '../../api/cloudinary';
import type { DisputeResponse, DisputeStatus, DisputeReason } from '../../types/dispute';
import type { PageResponse } from '../../types/marketplace';
import {
  ShieldAlert,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  ExternalLink,
  AlertTriangle,
  X,
  Loader2,
} from 'lucide-react';

export const AdminDisputes = () => {
  const [page, setPage] = useState<number>(0);
  const [statusFilter, setStatusFilter] = useState<string>('OPEN');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedDispute, setSelectedDispute] = useState<DisputeResponse | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Resolution modal state
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [resolveTargetStatus, setResolveTargetStatus] = useState<DisputeStatus>('RESOLVED_REFUND_BUYER');
  const [adminNote, setAdminNote] = useState('');
  const [releaseCompartment, setReleaseCompartment] = useState<boolean>(true);

  const releaseCompartmentMutation = useMutation({
    mutationFn: ({ lockerId, compartmentId }: { lockerId: number; compartmentId: number }) =>
      axiosInstance.patch(`/api/v1/lockers/${lockerId}/compartments/${compartmentId}/status`, {
        status: 'AVAILABLE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-disputes'] });
      queryClient.invalidateQueries({ queryKey: ['lockers'] });
    },
  });

  const queryClient = useQueryClient();

  const { data: pageData, isLoading, refetch, isFetching } = useQuery<PageResponse<DisputeResponse>>({
    queryKey: ['admin-disputes', page, statusFilter],
    queryFn: () =>
      axiosInstance
        .get('/api/v1/admin/disputes', {
          params: {
            page,
            size: 15,
            status: statusFilter && statusFilter !== 'ALL' ? statusFilter : undefined,
          },
        })
        .then((res) => res.data),
  });

  const resolveMutation = useMutation({
    mutationFn: ({
      id,
      status,
      adminNote,
      releaseCompartment,
    }: {
      id: number;
      status: DisputeStatus;
      adminNote: string;
      releaseCompartment?: boolean;
    }) =>
      axiosInstance.post(`/api/v1/admin/disputes/${id}/resolve`, {
        status,
        adminNote,
        releaseCompartment,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-disputes'] });
      setResolveModalOpen(false);
      setSelectedDispute(null);
      setAdminNote('');
    },
  });

  const handleOpenResolve = (dispute: DisputeResponse, targetStatus: DisputeStatus) => {
    setSelectedDispute(dispute);
    setResolveTargetStatus(targetStatus);
    setReleaseCompartment(true);
    setAdminNote(
      targetStatus === 'RESOLVED_REFUND_BUYER'
        ? 'Xác minh có cơ sở: Ngăn tủ không có hàng hoặc hàng bị lỗi. Hoàn tiền 100% cho người mua.'
        : 'Sau khi kiểm tra camera/lịch sử tủ: Giao dịch hợp lệ, bác khiếu nại và giữ thanh toán cho người bán.'
    );
    setResolveModalOpen(true);
  };

  const disputes = pageData?.content || [];
  const filteredDisputes = disputes.filter((d) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      d.orderNumber?.toLowerCase().includes(term) ||
      d.buyerFullName?.toLowerCase().includes(term) ||
      d.sellerFullName?.toLowerCase().includes(term) ||
      d.description?.toLowerCase().includes(term)
    );
  });

  const getReasonLabel = (reason: DisputeReason) => {
    switch (reason) {
      case 'EMPTY_COMPARTMENT':
        return { label: 'Tủ trống không có đồ', color: 'bg-rose-50 text-rose-700 border-rose-200' };
      case 'DAMAGED_ITEM':
        return { label: 'Hàng bị hư hỏng / vỡ', color: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'WRONG_ITEM':
        return { label: 'Giao nhầm sản phẩm', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
      case 'COUNTERFEIT':
        return { label: 'Hàng giả / nhái', color: 'bg-red-50 text-red-700 border-red-200' };
      case 'NOT_AS_DESCRIBED':
        return { label: 'Khác xa mô tả', color: 'bg-orange-50 text-orange-700 border-orange-200' };
      default:
        return { label: 'Sự cố khác', color: 'bg-slate-50 text-slate-700 border-slate-200' };
    }
  };

  const getStatusBadge = (status: DisputeStatus) => {
    switch (status) {
      case 'OPEN':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md bg-amber-50 text-amber-700 border border-amber-200">
            <Clock size={12} /> Đang thụ lý
          </span>
        );
      case 'RESOLVED_REFUND_BUYER':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 size={12} /> Hoàn tiền Người mua
          </span>
        );
      case 'RESOLVED_PAYOUT_SELLER':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md bg-blue-50 text-blue-700 border border-blue-200">
            <CheckCircle2 size={12} /> Trả tiền Người bán
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md bg-slate-100 text-slate-600">
            Đã hủy
          </span>
        );
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="text-emerald-600" size={26} />
            Giải quyết Khiếu nại Đơn hàng
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Xử lý tranh chấp giao nhận tủ thông minh và chất lượng sản phẩm giữa sinh viên.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition shadow-2xs"
          >
            <RefreshCw size={15} className={isFetching ? 'animate-spin text-emerald-600' : ''} />
            Làm mới
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'OPEN', label: 'Chờ giải quyết' },
            { id: 'RESOLVED_REFUND_BUYER', label: 'Đã hoàn tiền mua' },
            { id: 'RESOLVED_PAYOUT_SELLER', label: 'Đã trả tiền bán' },
            { id: 'ALL', label: 'Tất cả' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setStatusFilter(tab.id);
                setPage(0);
              }}
              className={`px-3 py-1.5 min-h-[44px] text-xs sm:text-sm font-medium rounded-md whitespace-nowrap transition ${
                statusFilter === tab.id
                  ? 'bg-emerald-600 text-white font-semibold shadow-2xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo mã đơn, tên..."
            className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition shadow-2xs"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 text-sm">Đang tải danh sách khiếu nại...</div>
        ) : filteredDisputes.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ShieldAlert className="mx-auto text-slate-300" size={36} />
            <p className="text-slate-600 font-medium">Không có khiếu nại nào</p>
            <p className="text-xs text-slate-400">Tất cả giao dịch đang hoạt động bình thường và an toàn</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Mã đơn</th>
                  <th className="px-4 py-3">Người mua (Khiếu nại)</th>
                  <th className="px-4 py-3">Người bán</th>
                  <th className="px-4 py-3">Lý do & Mô tả</th>
                  <th className="px-4 py-3">Bằng chứng</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Phán quyết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDisputes.map((dispute) => {
                  const reasonInfo = getReasonLabel(dispute.reason);
                  return (
                    <tr key={dispute.id} className="hover:bg-slate-50/60 transition">
                      <td className="px-4 py-3.5">
                        <span className="font-mono font-bold text-slate-900">
                          {dispute.orderNumber}
                        </span>
                        <div className="text-[11px] text-slate-400">
                          {new Date(dispute.createdAt).toLocaleString('vi-VN', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">{dispute.buyerFullName}</div>
                        <div className="text-xs text-slate-400">ID: #{dispute.buyerId}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-800">{dispute.sellerFullName}</div>
                        <div className="text-xs text-slate-400">ID: #{dispute.sellerId}</div>
                      </td>
                      <td className="px-4 py-3.5 max-w-xs">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-xs font-semibold border ${reasonInfo.color} mb-1`}
                        >
                          {reasonInfo.label}
                        </span>
                        <p className="text-xs text-slate-700 line-clamp-2" title={dispute.description}>
                          {dispute.description}
                        </p>
                        {dispute.compartmentCode && (
                          <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                            {dispute.isCompartmentIsolated ? (
                              <>
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                                  <AlertTriangle size={11} /> Đã khóa cách ly: {dispute.lockerName || 'Tủ'} #{dispute.compartmentCode}
                                </span>
                                {dispute.lockerId && dispute.compartmentId && (
                                  <button
                                    onClick={() =>
                                      releaseCompartmentMutation.mutate({
                                        lockerId: dispute.lockerId!,
                                        compartmentId: dispute.compartmentId!,
                                      })
                                    }
                                    disabled={releaseCompartmentMutation.isPending}
                                    className="text-[11px] text-emerald-700 hover:text-emerald-800 underline font-semibold"
                                  >
                                    Mở lại ngăn
                                  </button>
                                )}
                              </>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium bg-slate-50 text-slate-600 border border-slate-200">
                                Trạm {dispute.lockerName || 'Locker'} • Ngăn #{dispute.compartmentCode}
                                {dispute.compartmentStatus === 'AVAILABLE' && (
                                  <span className="text-emerald-600 font-medium"> (Khả dụng)</span>
                                )}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {dispute.proofImageUrl ? (
                          <button
                            onClick={() => setPreviewImage(getMediaUrl(dispute.proofImageUrl))}
                            className="relative group block w-14 h-14 rounded-md overflow-hidden border border-slate-200 hover:border-emerald-500 transition"
                          >
                            <img
                              src={getMediaUrl(dispute.proofImageUrl)}
                              alt="Bằng chứng"
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition text-white">
                              <ExternalLink size={14} />
                            </div>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Không có ảnh</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {getStatusBadge(dispute.status)}
                        {dispute.resolvedByUsername && (
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Bởi: {dispute.resolvedByUsername}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right space-x-2">
                        {dispute.status === 'OPEN' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenResolve(dispute, 'RESOLVED_REFUND_BUYER')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-emerald-600 text-white rounded-md hover:bg-emerald-700 transition shadow-2xs"
                              title="Hoàn trả 100% tiền đơn và cọc cho người mua"
                            >
                              <CheckCircle2 size={12} />
                              Hoàn tiền Mua
                            </button>
                            <button
                              onClick={() => handleOpenResolve(dispute, 'RESOLVED_PAYOUT_SELLER')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition"
                              title="Bác khiếu nại, trả tiền cho người bán"
                            >
                              Trả tiền Bán
                            </button>
                          </div>
                        ) : (
                          <div className="text-xs text-slate-500 max-w-xs text-right">
                            {dispute.adminNote && (
                              <p className="italic text-[11px] text-slate-600" title={dispute.adminNote}>
                                &ldquo;{dispute.adminNote}&rdquo;
                              </p>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Image Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div className="bg-white rounded-lg p-2 max-w-2xl max-h-[85vh] overflow-hidden">
            <img src={previewImage} alt="Ảnh bằng chứng" className="max-h-[80vh] w-auto object-contain rounded" />
          </div>
        </div>
      )}

      {/* UP-13: Resolution Confirmation Modal with Accessibility and 8-State Feedback */}
      {resolveModalOpen && selectedDispute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-2xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dispute-modal-title"
            className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 id="dispute-modal-title" className="font-bold text-slate-900 text-lg flex items-center gap-2">
                <ShieldAlert className="text-emerald-600" size={20} />
                Phán quyết tranh chấp đơn {selectedDispute.orderNumber}
              </h3>
              <button
                type="button"
                aria-label="Đóng cửa sổ phán quyết"
                onClick={() => setResolveModalOpen(false)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition focus:outline-hidden focus:ring-2 focus:ring-slate-400"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs space-y-1">
              <div>
                <strong>Người mua:</strong> {selectedDispute.buyerFullName}
              </div>
              <div>
                <strong>Người bán:</strong> {selectedDispute.sellerFullName}
              </div>
              <div>
                <strong>Lý do:</strong> {getReasonLabel(selectedDispute.reason).label}
              </div>
              <div>
                <strong>Phương án phán quyết:</strong>{' '}
                <span className="font-bold text-emerald-800">
                  {resolveTargetStatus === 'RESOLVED_REFUND_BUYER'
                    ? 'HOÀN TIỀN 100% CHO NGƯỜI MUA (Ví tiền người mua sẽ nhận lại tiền hàng + cọc)'
                    : 'BÁC KHIẾU NẠI & GIẢI NGÂN CHO NGƯỜI BÁN (Ví người bán sẽ nhận tiền)'}
                </span>
              </div>
            </div>

            {selectedDispute.compartmentCode && (
              <div
                className={`p-3 rounded-md border text-xs space-y-1.5 ${
                  selectedDispute.isCompartmentIsolated
                    ? 'bg-amber-50/70 border-amber-200 text-amber-900'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle
                    size={14}
                    className={selectedDispute.isCompartmentIsolated ? 'text-amber-600' : 'text-slate-400'}
                  />
                  <span>
                    Trạng thái ngăn tủ: {selectedDispute.lockerName || 'Tủ'} • Ngăn #{selectedDispute.compartmentCode}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">
                  {selectedDispute.isCompartmentIsolated
                    ? 'Ngăn tủ đã tự động chuyển sang trạng thái SỰ CỐ / CÁCH LY ngay khi người mua gửi khiếu nại để ngăn chặn phân bổ cho đơn hàng khác.'
                    : `Trạng thái hiện tại của ngăn: ${selectedDispute.compartmentStatus || 'Bình thường'}`}
                </p>
                <label className="flex items-center gap-2 pt-1 font-medium cursor-pointer text-slate-900">
                  <input
                    type="checkbox"
                    checked={releaseCompartment}
                    onChange={(e) => setReleaseCompartment(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                  />
                  <span>Giải phóng và mở lại ngăn tủ về trạng thái Khả dụng (AVAILABLE)</span>
                </label>
              </div>
            )}

            <div className="space-y-2 text-sm">
              <label className="block text-xs font-semibold text-slate-700">
                Ghi chú phán quyết của Quản trị viên <span className="text-rose-500">*</span>
              </label>
              <textarea
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setResolveModalOpen(false)}
                className="min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 rounded-lg transition focus:outline-hidden focus:ring-2 focus:ring-slate-400"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={!adminNote.trim() || resolveMutation.isPending}
                onClick={() =>
                  resolveMutation.mutate({
                    id: selectedDispute.id,
                    status: resolveTargetStatus,
                    adminNote: adminNote.trim(),
                    releaseCompartment: selectedDispute.compartmentCode ? releaseCompartment : undefined,
                  })
                }
                className="min-h-[40px] px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition shadow-xs flex items-center gap-1.5 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              >
                {resolveMutation.isPending ? (
                  <>
                    <Loader2 size={14} className="animate-spin text-white" />
                    <span>Đang cập nhật...</span>
                  </>
                ) : (
                  <span>Xác nhận Phán Quyết</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
