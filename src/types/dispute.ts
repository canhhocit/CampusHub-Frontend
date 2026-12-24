export type DisputeReason =
  | 'EMPTY_COMPARTMENT'
  | 'DAMAGED_ITEM'
  | 'WRONG_ITEM'
  | 'COUNTERFEIT'
  | 'NOT_AS_DESCRIBED'
  | 'NOT_RETURNED'
  | 'MISSING_PARTS'
  | 'LOCKER_FAILURE'
  | 'OTHER';

export type DisputeStatus =
  | 'OPEN'
  | 'RESOLVED_REFUND_BUYER'
  | 'RESOLVED_PAYOUT_SELLER'
  | 'RECONCILIATION_REQUIRED'
  | 'RECONCILED'
  | 'CANCELLED';

export interface DisputeResponse {
  id: number;
  orderId: number;
  creatorUsername: string;
  responseUntil?: string;
  proposalVersion: number;
  proposalBy?: string;
  proposalNote?: string;
  proposalResolution?: DisputeStatus;
  verifiedDamage: number;
  proposedCompensation: number;
  lost: boolean;
  releaseRequested: boolean;
  orderStatus: string;
  orderType: string;
  sellerPayout: number;
  depositAmount: number;
  platformFee: number;
  dueReturnAt?: string;
  returnDepositAt?: string;
  returnPickedUpAt?: string;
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

