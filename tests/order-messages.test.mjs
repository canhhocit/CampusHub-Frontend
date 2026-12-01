import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { axiosInstance } from '../src/api/axios.ts';
import { createOrderMessage, getOrderMessages, markOrderMessagesRead } from '../src/api/orderMessages.ts';

test('order message API uses the bounded messages contract', async (t) => {
  const originalAdapter = axiosInstance.defaults.adapter;
  t.after(() => { axiosInstance.defaults.adapter = originalAdapter; });
  const calls = [];
  axiosInstance.defaults.adapter = async config => {
    calls.push({ method: config.method, url: config.url, params: config.params, data: config.data ? JSON.parse(config.data) : undefined });
    return { config, status: 200, statusText: 'OK', headers: {}, data: config.method === 'get' ? [] : { id: 7 } };
  };
  await getOrderMessages(42);
  await getOrderMessages(42, 7);
  await createOrderMessage(42, { body: 'Xin chao', clientMessageId: '123e4567-e89b-42d3-a456-426614174000' });
  await markOrderMessagesRead(42, 7);
  assert.deepEqual(calls, [
    { method: 'get', url: '/api/v1/orders/42/messages', params: { size: 30 }, data: undefined },
    { method: 'get', url: '/api/v1/orders/42/messages', params: { before: 7, size: 30 }, data: undefined },
    { method: 'post', url: '/api/v1/orders/42/messages', params: undefined, data: { body: 'Xin chao', clientMessageId: '123e4567-e89b-42d3-a456-426614174000' } },
    { method: 'patch', url: '/api/v1/orders/42/messages/read', params: undefined, data: { throughMessageId: 7 } },
  ]);
});

test('order message UI is bounded, participant-gated, and avoids fake message insertion', () => {
  const panel = readFileSync(new URL('../src/components/orders/OrderMessagePanel.tsx', import.meta.url), 'utf8');
  const detail = readFileSync(new URL('../src/pages/orders/OrderDetail.tsx', import.meta.url), 'utf8');
  const bell = readFileSync(new URL('../src/components/NotificationBell.tsx', import.meta.url), 'utf8');
  assert.match(panel, /refetchInterval: \(\) => \(isActive && isDocumentVisible \? 20000 : false\)/);
  assert.match(panel, /getOrderMessages\(orderId, earliestMessageId\)/);
  assert.match(panel, /newestMessages\.length === MESSAGE_PAGE_SIZE/);
  assert.match(panel, /markOrderMessagesRead\(orderId, throughMessageId\)/);
  assert.match(panel, /!message\.sentByMe/);
  assert.match(panel, /message\.sentByMe \? 'Bạn' : 'Người giao dịch'/);
  assert.doesNotMatch(panel, /sender(Id|Username|FullName)|isMine/);
  assert.match(panel, /clientMessageId: createClientMessageId\(\)/);
  assert.match(panel, /white-space-pre-wrap|whitespace-pre-wrap/);
  assert.doesNotMatch(panel, /setQueryData/);
  assert.match(detail, /\(isBuyer \|\| isSeller\) && \(/);
  assert.match(detail, /OrderMessagePanel/);
  assert.match(bell, /case 'ORDER_MESSAGE'/);
  assert.match(bell, /item\.type === 'ORDER_MESSAGE' \? 'Bạn có tin nhắn mới về đơn hàng này\.'/);
});
