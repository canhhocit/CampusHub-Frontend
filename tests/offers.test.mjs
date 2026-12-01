import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const SRC_DIR = path.resolve('src');

test('Offer API covers create, counter, accept, reject, cancel and inbox', () => {
  const content = fs.readFileSync(path.join(SRC_DIR, 'api/offers.ts'), 'utf8');
  assert.ok(content.includes('/api/v1/offers/products/${productId}'));
  assert.ok(content.includes('/counter'));
  assert.ok(content.includes('/accept'));
  assert.ok(content.includes('/reject'));
  assert.ok(content.includes('/cancel'));
  assert.ok(content.includes('/api/v1/offers/mine'));
  assert.ok(content.includes('/api/v1/offers/received'));
});

test('Product detail exposes offer flow with loading and feedback states', () => {
  const content = fs.readFileSync(path.join(SRC_DIR, 'pages/marketplace/ProductDetail.tsx'), 'utf8');
  assert.ok(content.includes('createProductOffer'));
  assert.ok(content.includes('Đề xuất mức giá'));
  assert.ok(content.includes('Mức giá đề nghị'));
  assert.ok(content.includes('createOfferMutation.isPending'));
  assert.ok(content.includes('offerError'));
  assert.ok(content.includes('offerSuccess'));
});
