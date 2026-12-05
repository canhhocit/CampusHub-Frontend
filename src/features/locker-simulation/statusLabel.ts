import type { SimCompartmentStatus } from '../../types/locker/simulation';

export const compartmentStatusLabel = (status: SimCompartmentStatus | string) => {
  switch (status) {
    case 'AVAILABLE':
      return 'Trống';
    case 'RESERVED':
      return 'Giữ chỗ';
    case 'OCCUPIED':
      return 'Có hàng';
    case 'MAINTENANCE':
      return 'Bảo trì';
    case 'ERROR':
      return 'Lỗi';
    case 'OUT_OF_SERVICE':
      return 'Ngừng phục vụ';
    default:
      return status;
  }
};

export const orderStatusLabel = (status: string) => {
  switch (status) {
    case 'AWAITING_DEPOSIT':
      return 'Chờ gửi hàng';
    case 'READY_FOR_PICKUP':
      return 'Chờ lấy hàng';
    case 'RENTING':
      return 'Đang thuê';
    case 'AWAITING_RETURN_DEPOSIT':
      return 'Chờ trả đồ';
    case 'READY_FOR_RETURN_PICKUP':
      return 'Chờ chủ đồ lấy lại';
    case 'COMPLETED':
      return 'Hoàn tất';
    default:
      return status;
  }
};

export const isProblemStatus = (status: string) =>
  status === 'MAINTENANCE' || status === 'ERROR' || status === 'OUT_OF_SERVICE';
