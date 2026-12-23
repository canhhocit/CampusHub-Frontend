export interface KioskLockerInfo {
  id: number;
  name: string;
  code: string;
  location: string;
  status: string;
  mqttOnline?: boolean;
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

export interface KioskSessionStatusResponse {
  sessionToken: string;
  state: 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED';
  actionType?: 'BUYER_PICKUP' | 'RETURN_PICKUP' | 'SELLER_DEPOSIT' | 'RETURN_DEPOSIT';
  lockerId: number;
  compartmentId?: number;
  compartmentCode?: string;
  orderNumber?: string;
  orderStatus?: string;
  productTitle?: string;
  sensorItemDetected?: boolean;
  message?: string;
  timestamp?: string;
}
