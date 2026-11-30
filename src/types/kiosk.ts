export interface KioskLockerInfo {
  id: number;
  name: string;
  code: string;
  location: string;
  status: string;
}

export interface KioskCompartmentInfo {
  id: number;
  code: string;
  status: string;
}

export interface KioskActionResponse {
  success: boolean;
  actionType: 'BUYER_PICKUP' | 'RETURN_PICKUP' | 'SELLER_DEPOSIT' | 'RETURN_DEPOSIT' | 'SESSION_CANCELLED';
  orderId?: number;
  orderNumber?: string;
  orderStatus?: string;
  productTitle?: string;
  lockerId: number;
  lockerCode: string;
  lockerName?: string;
  compartmentId?: number;
  compartmentCode?: string;
  doorState?: 'OPEN' | 'CLOSED';
  sessionToken?: string;
  sensorItemDetected?: boolean;
  message: string;
  timestamp?: string;
}
