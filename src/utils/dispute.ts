import type { DisputeResponse } from '../types/dispute';
import type { OrderStatus } from '../types/order';

export function canCreateOrderDispute(
  isParticipant: boolean,
  orderStatus: OrderStatus,
  disputes: readonly DisputeResponse[] | undefined,
): boolean {
  // Unknown history must not be treated as an empty list while loading or after an error.
  return isParticipant && disputes !== undefined
    && !['CANCELLED', 'REJECTED', 'EXPIRED'].includes(orderStatus)
    && !disputes.some((dispute) => ['OPEN', 'RECONCILIATION_REQUIRED'].includes(dispute.status));
}
