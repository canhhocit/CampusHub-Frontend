export type DisputeReason =
  | 'EMPTY_COMPARTMENT'
  | 'DAMAGED_ITEM'
  | 'WRONG_ITEM'
  | 'COUNTERFEIT'
  | 'NOT_AS_DESCRIBED'
  | 'OTHER';

export type DisputeStatus =
  | 'OPEN'
  | 'RESOLVED_REFUND_BUYER'
  | 'RESOLVED_PAYOUT_SELLER'
  | 'CANCELLED';

export interface DisputeResponse {
  id: number;
  orderId: number;
  orderNumber: string;
  productId: number | null;
  productTitle: string | null;
  totalAmount: number | null;
  buyerId: number;
  buyerUsername: string;
  buyerFullName: string;
  sellerId: number;
  sellerUsername: string;
  sellerFullName: string;
  reason: DisputeReason;
  reasonDescription: string;
  description: string;
  proofImageUrl?: string | null;
  status: DisputeStatus;
  statusDescription: string;
  adminNote?: string | null;
  resolvedByUsername?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  lockerId?: number | null;
  lockerName?: string | null;
  compartmentId?: number | null;
  compartmentCode?: string | null;
  compartmentStatus?: string | null;
  isCompartmentIsolated?: boolean | null;
}

export interface DisputeCreateRequest {
  reason: DisputeReason;
  description: string;
  proofImageUrl?: string;
}

export interface DisputeResolveRequest {
  status: DisputeStatus;
  adminNote?: string;
  releaseCompartment?: boolean;
}

