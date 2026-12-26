import assert from 'node:assert/strict';
import { test } from 'node:test';
import { testApp } from './test-app.ts';

const app = testApp();

test('adds up the sales per day and the total', async () => {
  await app.sell('2026-03-10T10:15:00Z', 1250);
  await app.sell('2026-03-10T15:40:00Z', 799, 'web');
  await app.sell('2026-03-12T11:00:00Z', 4500);

  assert.deepEqual(await app.report('2026-03-01', '2026-03-31'), ['2026-03-10,2,20.49', '2026-03-12,1,45.00', 'Total,3,65.49']);
});

test('counts the first day from midnight in the shop', async () => {
  await app.sell('2026-03-31T23:59:00+01:00', 1000, 'web');
  await app.sell('2026-04-01T00:05:00+01:00', 2000, 'web');

  assert.deepEqual(await app.report('2026-04-01', '2026-04-30'), ['2026-04-01,1,20.00', 'Total,1,20.00']);
});

test('leaves out the days after the last day', async () => {
  await app.sell('2026-03-15T12:00:00Z', 1000);
  await app.sell('2026-04-01T00:05:00+01:00', 2000, 'web');

  assert.deepEqual(await app.report('2026-03-01', '2026-03-31'), ['2026-03-15,1,10.00', 'Total,1,10.00']);
});

test('a month without sales has a total of zero', async () => {
  assert.deepEqual(await app.report('2026-03-01', '2026-03-31'), ['Total,0,0.00']);
});

test('refuses a day that does not exist, and an end before the start', async () => {
  assert.equal((await app.get('/reports/sales.csv?from=2026-02-01&to=2026-02-30')).status, 400);
  assert.equal((await app.get('/reports/sales.csv?from=2026-03-31&to=2026-03-01')).status, 400);
  assert.equal((await app.get('/reports/sales.csv')).status, 400);
});
