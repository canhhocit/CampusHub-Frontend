import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_ROOT = path.resolve(__dirname, '..');

const read = (relPath) => fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf8');

test('RESP-01: UserLayout applies mobile bottom clearance outside main so Footer is not covered by MobileBottomNav', () => {
  const code = read('src/components/UserLayout.tsx');
  assert.match(code, /<div className="min-h-screen[\s\S]*?pb-20 md:pb-0/);
  assert.doesNotMatch(code, /<main[^>]*pb-20 md:pb-0/);
});

test('RESP-02: AdminDisputes and AdminPayouts have responsive outer page padding', () => {
  for (const rel of ['src/pages/admin/AdminDisputes.tsx', 'src/pages/admin/AdminPayouts.tsx']) {
    const code = read(rel);
    assert.match(code, /p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6/, `${rel} must have outer responsive padding`);
  }
});

test('RESP-03: LockerKiosk 6-digit PIN boxes fit within 375px mobile viewport', () => {
  const code = read('src/pages/kiosk/LockerKiosk.tsx');
  assert.match(code, /w-10 h-12 sm:w-12 sm:h-14/);
});

test('RESP-04: OrderDetail return modal scrolls vertically and PIN/counterparties/payment grids stack on 375px', () => {
  const code = read('src/pages/orders/OrderDetail.tsx');
  assert.match(code, /max-w-lg w-full p-6 shadow-dialog border border-\[#D8D6D0\] space-y-5[\s\S]*?max-h-\[90vh\] overflow-y-auto/);
  assert.match(code, /grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs/);
  assert.match(code, /grid grid-cols-1 sm:grid-cols-2 gap-1\.5 p-1 bg-\[#F2F1EC\] rounded-none/);
  assert.match(code, /flex flex-wrap items-center justify-center gap-3/);
});

test('RESP-05: MyListings status tabs scroll cleanly and AdminPayouts quick presets wrap', () => {
  const myListings = read('src/pages/marketplace/MyListings.tsx');
  assert.match(myListings, /overflow-x-auto[\s\S]*?whitespace-nowrap/);

  const adminPayouts = read('src/pages/admin/AdminPayouts.tsx');
  assert.match(adminPayouts, /flex flex-wrap items-center gap-2[\s\S]*?Gợi ý nhanh:/);
});

test('RESP-06: SmartLockerSimulator stacks with vertical gap on < lg and LockerList/AdminDashboard/demo doors adapt on 375px', () => {
  const sim = read('src/pages/kiosk/SmartLockerSimulator.tsx');
  assert.match(sim, /flex flex-col gap-6[\s\S]*?lg:grid/);

  const lockerList = read('src/pages/admin/lockers/LockerList.tsx');
  assert.match(lockerList, /flex flex-wrap items-center justify-between gap-2 mb-3/);

  const adminDash = read('src/pages/admin/AdminDashboard.tsx');
  assert.match(adminDash, /grid grid-cols-1 sm:grid-cols-3 gap-3 text-center/);

  const cabinet = read('src/pages/kiosk/locker-demo.css');
  assert.match(cabinet, /\.demo-doors\s*\{[^}]*grid-template-columns:\s*repeat\(4,\s*1fr\)/);
  assert.match(cabinet, /@media \(max-width:1023px\)[\s\S]*?\.demo-cabinet/);
});

test('RESP-07: MarketplaceList uses quickKeywords, >=44px mobile controls, and scrollbar-thin is defined in CSS', () => {
  const mp = read('src/pages/marketplace/MarketplaceList.tsx');
  assert.match(mp, /quickKeywords\.map\(/);
  assert.match(mp, /min-h-\[44px\][\s\S]*?Bộ lọc/);

  const css = read('src/index.css');
  assert.match(css, /\.scrollbar-thin\s*\{/);
  assert.doesNotMatch(css, /@keyframes shimmerGlow/);

  const pd = read('src/pages/marketplace/ProductDetail.tsx');
  assert.doesNotMatch(pd, /scrollbar-thin/);
});
