import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AxiosError } from 'axios';
import { axiosInstance } from '../src/api/axios.ts';
import { getOrderDisputes } from '../src/api/disputes.ts';
import { canCreateOrderDispute } from '../src/utils/dispute.ts';
import { getNotificationPath } from '../src/utils/notification.ts';

const notification = {
  id: 1,
  title: 'Order notification',
  message: 'Order updated',
  type: 'ORDER_COMPLETED',
  referenceType: 'ORDER',
  referenceId: 42,
  read: false,
  createdAt: '2026-12-01T10:00:00',
};

const dispute = {
  id: 1,
  orderId: 42,
  orderNumber: 'ORD-42',
  productId: 12,
  productTitle: 'Textbook',
  totalAmount: 100000,
  buyerId: 2,
  buyerUsername: 'buyer',
  buyerFullName: 'Buyer Name',
  sellerId: 3,
  sellerUsername: 'seller',
  sellerFullName: 'Seller Name',
  reason: 'WRONG_ITEM',
  reasonDescription: 'Wrong item',
  description: 'The item does not match the order.',
  proofImageUrl: null,
  status: 'OPEN',
  statusDescription: 'Awaiting review',
  adminNote: null,
  resolvedByUsername: null,
  resolvedAt: null,
  createdAt: '2026-12-01T10:00:00',
};

test('notification navigation uses backend reference fields for orders and disputes', () => {
  for (const type of ['ORDER_COMPLETED', 'DISPUTE_OPENED', 'DISPUTE_RESOLVED']) {
    assert.equal(getNotificationPath({ ...notification, type }), '/orders/42');
  }
});

test('wallet and identity notifications do not require a reference ID', () => {
  assert.equal(getNotificationPath({ ...notification, referenceType: 'WALLET', referenceId: null }), '/wallet');
  assert.equal(getNotificationPath({ ...notification, referenceType: 'IDENTITY', referenceId: null }), '/verify-identity');
});

test('missing and unsupported notification references do not invent navigation', () => {
  assert.equal(getNotificationPath({ ...notification, referenceId: null }), null);
  assert.equal(getNotificationPath({ ...notification, referenceType: null }), null);
  assert.equal(getNotificationPath({ ...notification, referenceType: 'OTHER' }), null);
});

test('notification bell consumes the serialized read flag for mutations and display', () => {
  const source = readFileSync(new URL('../src/components/NotificationBell.tsx', import.meta.url), 'utf8');
  assert.match(source, /if \(!item\.read\)\s*\{\s*markReadMutation\.mutate\(item\.id\)/);
  assert.match(source, /item\.read \?/);
  assert.match(source, /getNotificationPath\(item\)/);
  assert.doesNotMatch(source, /item\.(isRead|targetType|targetId)/);
});

test('an empty dispute list permits creation for every backend-eligible order status', () => {
  for (const status of [
    'PENDING_SELLER', 'AWAITING_DEPOSIT', 'READY_FOR_PICKUP', 'RENTING',
    'AWAITING_RETURN_DEPOSIT', 'READY_FOR_RETURN_PICKUP', 'COMPLETED',
  ]) {
    assert.equal(canCreateOrderDispute(true, status, []), true, status);
  }
});

test('cancelled, rejected and expired orders cannot be disputed', () => {
  for (const status of ['CANCELLED', 'REJECTED', 'EXPIRED']) {
    assert.equal(canCreateOrderDispute(true, status, []), false, status);
  }
});

test('only the buyer with known dispute history can create a dispute', () => {
  assert.equal(canCreateOrderDispute(false, 'COMPLETED', []), false);
  assert.equal(canCreateOrderDispute(true, 'COMPLETED', undefined), false);
});

test('resolved and withdrawn history does not block creation but any OPEN entry does', () => {
  const history = ['RESOLVED_PAYOUT_SELLER', 'RESOLVED_REFUND_BUYER', 'CANCELLED']
    .map((status, id) => ({ ...dispute, id: id + 2, status }));
  const original = structuredClone(history);
  assert.equal(canCreateOrderDispute(true, 'COMPLETED', history), true);
  assert.equal(canCreateOrderDispute(true, 'COMPLETED', [...history, dispute]), false);
  assert.equal(canCreateOrderDispute(true, 'COMPLETED', [dispute, ...history]), false);
  assert.deepEqual(history, original);
});

test('dispute GET preserves the full newest-first list and successful empty responses', async (t) => {
  const originalAdapter = axiosInstance.defaults.adapter;
  t.after(() => { axiosInstance.defaults.adapter = originalAdapter; });
  for (const history of [[], [dispute, { ...dispute, id: 2, status: 'CANCELLED' }]]) {
    axiosInstance.defaults.adapter = async config => {
      assert.equal(config.method, 'get');
      assert.equal(config.url, '/api/v1/orders/42/disputes');
      return { config, data: history, status: 200, statusText: 'OK', headers: {} };
    };
    assert.deepEqual(await getOrderDisputes('42'), history);
  }
});

test('dispute GET failures propagate instead of becoming empty history', async (t) => {
  const originalAdapter = axiosInstance.defaults.adapter;
  t.after(() => { axiosInstance.defaults.adapter = originalAdapter; });
  for (const status of [403, 404, 500]) {
    axiosInstance.defaults.adapter = async config => {
      throw new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, null, {
        config, data: {}, status, statusText: 'Error', headers: {},
      });
    };
    await assert.rejects(getOrderDisputes('42'), error => error.response.status === status);
  }
});

test('order detail renders all history and gates creation on a successful dispute query', () => {
  const source = readFileSync(new URL('../src/pages/orders/OrderDetail.tsx', import.meta.url), 'utf8');
  assert.match(source, /useQuery<DisputeResponse\[\]>/);
  assert.match(source, /queryFn: \(\) => getOrderDisputes\(id!\)/);
  assert.match(source, /orderDisputes\?\.map\(/);
  assert.match(source, /orderDispute\.statusDescription/);
  assert.match(source, /canCreateOrderDispute\(isBuyer \|\| isSeller, order\.status, disputesLoaded \? orderDisputes : undefined\)/);
  const modal = readFileSync(new URL('../src/components/dispute/DisputeModal.tsx', import.meta.url), 'utf8');
  assert.match(modal, /queryKey: \['order-dispute', String\(orderId\)\]/);
});

test('admin dispute display and search use the actual participant DTO fields', () => {
  const source = readFileSync(new URL('../src/pages/admin/AdminDisputes.tsx', import.meta.url), 'utf8');
  for (const field of ['buyerFullName', 'sellerFullName', 'resolvedByUsername']) {
    assert.ok(source.includes(`dispute.${field}`));
  }
  assert.match(source, /d\.buyerFullName\?\.toLowerCase\(\)/);
  assert.match(source, /d\.sellerFullName\?\.toLowerCase\(\)/);
  assert.doesNotMatch(source, /\.(buyerName|sellerName|resolvedByName)\b/);
});
