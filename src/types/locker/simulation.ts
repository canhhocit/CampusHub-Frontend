export type SimMode = 'DEMO' | 'LIVE';
export type ScenarioId = 'SALE_ESCROW' | 'RENTAL_CYCLE' | 'SENSOR_ERROR';
export type ScreenState = 'IDLE' | 'DEPOSIT' | 'PICKUP' | 'DOOR_OPEN' | 'SUCCESS';
export type LockerActionType = 'SELLER_DEPOSIT' | 'RETURN_DEPOSIT' | 'BUYER_PICKUP' | 'RETURN_PICKUP';
export type TelemetryTag = 'SOLENOID' | 'SENSOR' | 'REED' | 'API' | 'ESCROW' | 'WARN';
export type CompartmentSize = 'S' | 'M' | 'L';

export type SimCompartmentStatus =
  | 'AVAILABLE'
  | 'RESERVED'
  | 'OCCUPIED'
  | 'MAINTENANCE'
  | 'OUT_OF_SERVICE'
  | 'ERROR';

export interface SimCompartment {
  id: number;
  code: string;
  size: CompartmentSize;
  status: SimCompartmentStatus;
  itemLabel?: string;
  weightGrams?: number;
}

export interface TelemetryEntry {
  id: number;
  time: string;
  tag: TelemetryTag;
  text: string;
  simulated: boolean;
}

export type DemoOrderStatus =
  | 'AWAITING_DEPOSIT'
  | 'READY_FOR_PICKUP'
  | 'RENTING'
  | 'AWAITING_RETURN_DEPOSIT'
  | 'READY_FOR_RETURN_PICKUP'
  | 'COMPLETED';

export interface DemoOrderState {
  orderNumber: string;
  productTitle: string;
  priceVnd: number;
  depositVnd?: number;
  isRental: boolean;
  compartmentCode: string;
  returnCompartmentCode?: string;
  status: DemoOrderStatus;
  pickupPin: string | null;
  returnPin: string | null;
  escrowStatus: string;
}

export interface SuccessInfo {
  title: string;
  detail: string;
  compartmentCode: string;
  orderNumber: string;
  newStatus: string;
  generatedPin?: string;
}

export interface ActiveUserOrderSummary {
  id: number;
  orderNumber: string;
  status: string;
  productTitle?: string;
  lockerId?: number;
  returnLockerId?: number;
  pickupCode?: string;
  returnPickupCode?: string;
}
