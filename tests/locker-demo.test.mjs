import test from 'node:test';
import assert from 'node:assert/strict';
import { demoPin, initialLocker, lockerReducer } from '../src/pages/kiosk/demoCompartments.ts';

const unlock = state => lockerReducer(lockerReducer(state, { type: 'pin', value: demoPin }), { type: 'open' });

test('demo rejects wrong PIN, unavailable doors and changes to a locked compartment', () => {
  const start = initialLocker();
  for (const code of ['C04', 'Z99']) {
    assert.equal(lockerReducer(start, { type: 'select', code }), start);
  }
  const failed = lockerReducer({ ...start, pin: '000000' }, { type: 'open' });
  assert.equal(failed.open, false);
  assert.equal(failed.error, true);
  assert.equal(failed.pin, '');
  assert.equal(lockerReducer(failed, { type: 'toggleItem' }), failed);
  assert.equal(unlock(failed).error, false);
});

test('deposit, lock, reopen and pick up keep each compartment independent', () => {
  const start = initialLocker();
  const opened = unlock(start);
  assert.equal(opened.open, true);
  assert.equal(lockerReducer(opened, { type: 'select', code: 'B01' }), opened);
  const loaded = lockerReducer(opened, { type: 'toggleItem' });
  assert.equal(start.occupied.has(start.selected), false);
  const locked = lockerReducer(loaded, { type: 'close' });
  assert.equal(locked.open, false);
  assert.equal(locked.occupied.has(start.selected), true);
  assert.equal(lockerReducer(locked, { type: 'open' }).open, false);
  assert.deepEqual(lockerReducer(unlock(locked), { type: 'toggleItem' }).occupied, start.occupied);
});
