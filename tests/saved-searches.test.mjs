import test from 'node:test';
import assert from 'node:assert/strict';
import { AxiosError } from 'axios';
import { axiosInstance } from '../src/api/axios.ts';
import { readSavedSearchFilters, savedSearchParams } from '../src/utils/savedSearch.ts';
import { createSavedSearch, deleteSavedSearch, getSavedSearches, setSavedSearchAlerts } from '../src/api/savedSearches.ts';
import { getNotificationPath } from '../src/utils/notification.ts';

test('saved filters normalize applied parameters and ignore pagination or unknown fields', () => {
  const filters = readSavedSearchFilters(new URLSearchParams({
    search: '  Giáo trình  ', categoryId: '2', lockerId: '5', minPrice: '0', maxPrice: '200000.50',
    listingType: 'BOTH', page: '7', sort: 'price', direction: 'asc', ownerId: '999',
  }));
  assert.deepEqual(filters, { search: 'Giáo trình', categoryId: 2, lockerId: 5, minPrice: 0, maxPrice: 200000.5, listingType: 'BOTH' });
});

test('invalid filters are rejected rather than broadened silently', () => {
  for (const params of [
    '', 'search=%20%20', 'page=2&sort=price', 'minPrice=-1', 'minPrice=Infinity',
    'minPrice=1e3', 'minPrice=0x10', 'minPrice=1.001', 'maxPrice=10000000000',
    'minPrice=100&maxPrice=99', 'categoryId=0', 'lockerId=-2', 'lockerId=2.5',
    'categoryId=9007199254740992', 'listingType=RENTAL', `search=${'a'.repeat(201)}`,
  ]) assert.throws(() => readSavedSearchFilters(new URLSearchParams(params)), Error, params);
});

test('zero price and each real listing type can be saved independently', () => {
  assert.deepEqual(readSavedSearchFilters(new URLSearchParams('maxPrice=0')), { maxPrice: 0 });
  assert.deepEqual(readSavedSearchFilters(new URLSearchParams('maxPrice=9999999999.99')), { maxPrice: 9999999999.99 });
  for (const type of ['SALE', 'RENT', 'BOTH']) {
    assert.deepEqual(readSavedSearchFilters(new URLSearchParams({ listingType: type })), { listingType: type });
  }
});

test('restoring search resets pagination and sorting without leaking owner or subscription data', () => {
  const restored = savedSearchParams({
    id: 5, name: 'Saved name', alertsEnabled: true, search: 'A&B + C', minPrice: 0,
    maxPrice: null, categoryId: 2, lockerId: null, listingType: 'RENT', createdAt: '2026-12-01',
  });
  assert.deepEqual(Object.fromEntries(restored), {
    page: '0', sort: 'createdAt', direction: 'desc', search: 'A&B + C', categoryId: '2', minPrice: '0', listingType: 'RENT',
  });
  assert.equal(new URLSearchParams(restored.toString()).get('search'), 'A&B + C');
});

test('saved search API CRUD preserves server contracts', async () => {
  const original = axiosInstance.defaults.adapter;
  const calls = [];
  const item = { id: 42, name: 'Books', search: 'book', alertsEnabled: true, createdAt: '2026-12-01' };
  axiosInstance.defaults.adapter = async config => {
    calls.push({ method: config.method, url: config.url, data: config.data ? JSON.parse(config.data) : undefined });
    return { status: config.method === 'delete' ? 204 : 200, statusText: 'OK', headers: {}, config,
      data: config.method === 'get' ? [item] : item };
  };
  try {
    assert.deepEqual(await getSavedSearches(), [item]);
    assert.deepEqual(await createSavedSearch({ name: 'Books', search: 'book', alertsEnabled: true }), item);
    assert.deepEqual(await setSavedSearchAlerts(42, false), item);
    await deleteSavedSearch(42);
    assert.deepEqual(calls, [
      { method: 'get', url: '/api/v1/saved-searches', data: undefined },
      { method: 'post', url: '/api/v1/saved-searches', data: { name: 'Books', search: 'book', alertsEnabled: true } },
      { method: 'patch', url: '/api/v1/saved-searches/42/alerts', data: { alertsEnabled: false } },
      { method: 'delete', url: '/api/v1/saved-searches/42', data: undefined },
    ]);
  } finally { axiosInstance.defaults.adapter = original; }
});

test('failed saved search requests remain errors, not an empty successful list', async () => {
  const original = axiosInstance.defaults.adapter;
  axiosInstance.defaults.adapter = async config => {
    throw new AxiosError('Unavailable', 'ERR_NETWORK', config);
  };
  try { await assert.rejects(getSavedSearches(), /Unavailable/); }
  finally { axiosInstance.defaults.adapter = original; }
});

test('new listing alert opens its real product and ignores missing reference', () => {
  assert.equal(getNotificationPath({ referenceType: 'PRODUCT', referenceId: 42 }), '/marketplace/42');
  assert.equal(getNotificationPath({ referenceType: 'PRODUCT', referenceId: null }), null);
});
