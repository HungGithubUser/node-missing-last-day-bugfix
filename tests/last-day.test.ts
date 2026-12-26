import assert from 'node:assert/strict';
import { test } from 'node:test';
import { testApp } from './test-app.ts';

const app = testApp();

test('the last day of the month is in the report, from morning to evening', async () => {
  await app.sell('2026-03-30T12:00:00+01:00', 1000);
  await app.sell('2026-03-31T09:05:00+01:00', 2000);
  await app.sell('2026-03-31T23:55:00+01:00', 4000, 'web');
  await app.sell('2026-04-01T00:00:00+01:00', 8000, 'web'); // exactly midnight: already the next day

  assert.deepEqual(await app.report('2026-03-01', '2026-03-31'), ['2026-03-30,1,10.00', '2026-03-31,2,60.00', 'Total,3,70.00']);
});

test('a report of one day has the sales of that day', async () => {
  await app.sell('2026-03-31T09:05:00+01:00', 2000);

  assert.deepEqual(await app.report('2026-03-31', '2026-03-31'), ['2026-03-31,1,20.00', 'Total,1,20.00']);
});

// On these two days the clocks change in the shop, so the day has 23 or 25 hours.
test('the last day has 23 hours: the clocks go forward', async () => {
  await app.sell('2026-03-29T00:30:00Z', 1000, 'web');
  await app.sell('2026-03-29T23:55:00+01:00', 2000, 'web');
  await app.sell('2026-03-30T00:05:00+01:00', 4000, 'web');

  assert.deepEqual(await app.report('2026-03-01', '2026-03-29'), ['2026-03-29,2,30.00', 'Total,2,30.00']);
});

test('the last day has 25 hours: the clocks go back', async () => {
  await app.sell('2026-10-25T00:30:00+01:00', 1000, 'web');
  await app.sell('2026-10-25T23:55:00Z', 2000, 'web');
  await app.sell('2026-10-26T00:05:00Z', 4000, 'web');

  assert.deepEqual(await app.report('2026-10-01', '2026-10-25'), ['2026-10-25,2,30.00', 'Total,2,30.00']);
});
