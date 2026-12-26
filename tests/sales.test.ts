import assert from 'node:assert/strict';
import { test } from 'node:test';
import { testApp } from './test-app.ts';

const app = testApp();

test('a saved sale shows up in its day', async () => {
  await app.sell('2026-03-31T09:30:00+01:00', 1250);

  assert.deepEqual(await (await app.get('/days/2026-03-31')).json(), { day: '2026-03-31', sales: 1, total: '12.50' });
});

test('a day runs from midnight to midnight in the shop', async () => {
  await app.sell('2026-03-31T00:05:00+01:00', 100, 'web');
  await app.sell('2026-03-31T23:55:00+01:00', 200, 'web');
  await app.sell('2026-04-01T00:05:00+01:00', 400, 'web');

  assert.deepEqual(await (await app.get('/days/2026-03-31')).json(), { day: '2026-03-31', sales: 2, total: '3.00' });
});

test('a day without sales is zero', async () => {
  assert.deepEqual(await (await app.get('/days/2026-03-30')).json(), { day: '2026-03-30', sales: 0, total: '0.00' });
});

test('refuses a sale without a time, a known source or a price', async () => {
  const good = { soldAt: '2026-03-31T09:30:00+01:00', source: 'till', amountPence: 100 };

  assert.equal((await app.post({ ...good, soldAt: 'yesterday' })).status, 400);
  assert.equal((await app.post({ ...good, source: 'phone' })).status, 400);
  assert.equal((await app.post({ ...good, amountPence: 0 })).status, 400);
  assert.equal((await app.post({ ...good, amountPence: 9.99 })).status, 400);
});
