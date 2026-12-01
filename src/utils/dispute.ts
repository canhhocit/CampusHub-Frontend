import type { DisputeResponse } from '../types/dispute';
import type { OrderStatus } from '../types/order';

export function canCreateOrderDispute(
  isBuyer: boolean,
  orderStatus: OrderStatus,
  disputes: readonly DisputeResponse[] | undefined,
): boolean {
  // Unknown history must not be treated as an empty list while loading or after an error.
  return isBuyer && disputes !== undefined
    && !['CANCELLED', 'REJECTED', 'EXPIRED'].includes(orderStatus)
    && !disputes.some((dispute) => dispute.status === 'OPEN');
}
