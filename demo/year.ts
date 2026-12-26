import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import pg from 'pg';
import { createApp } from '../src/app.ts';

// A year of invented sales, the 12 monthly reports, and the same months added up day by day.
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const sql = (file: string) => readFileSync(new URL(`../db/${file}`, import.meta.url), 'utf8');
await db.query(sql('schema.sql'));
await db.query('truncate sales');

// Always the same numbers, so every run gives the same year.
let seed = 2026;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const between = (low: number, high: number) => low + Math.floor(random() * (high - low + 1));
const two = (n: number) => String(n).padStart(2, '0');

const months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2025, 11 + i, 1)));
const daysOf = (month: Date) => {
  const last = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
  return Array.from({ length: last }, (_, i) => `${month.toISOString().slice(0, 7)}-${two(i + 1)}`);
};

const times: string[] = [];
const sources: string[] = [];
const amounts: number[] = [];
const add = (day: string, source: string, firstHour: number, lastHour: number) => {
  times.push(`${day} ${two(between(firstHour, lastHour))}:${two(between(0, 59))}:${two(between(0, 59))}`);
  sources.push(source);
  amounts.push(between(250, 4500));
};
for (const day of months.flatMap(daysOf)) {
  const closed = new Date(`${day}T00:00:00Z`).getUTCDay() === 1; // The shop is closed on Mondays, and so is the web shop.
  if (closed) continue;
  for (let n = between(15, 40); n > 0; n--) add(day, 'till', 9, 17);
  for (let n = between(0, 4); n > 0; n--) add(day, 'web', 7, 23);
}
await db.query(
  `insert into sales (sold_at, source, amount_pence)
   select t at time zone 'Europe/London', s, a from unnest($1::timestamp[], $2::text[], $3::int[]) as x (t, s, a)`,
  [times, sources, amounts],
);

const server = createApp(db).listen(0);
const get = (path: string) => fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}${path}`);
const money = (pounds: number) => pounds.toFixed(2).padStart(10);

console.log(`${times.length} invented sales\n\nMonth    Last day       Report   Day by day    Missing`);
let missingInYear = 0;
const tooLow: string[] = [];
for (const month of months) {
  const days = daysOf(month);
  const last = days.at(-1)!;
  const csv = await (await get(`/reports/sales.csv?from=${days[0]}&to=${last}`)).text();
  const report = Number(csv.trim().split(',').at(-1));
  let dayByDay = 0;
  for (const day of days) dayByDay += Number(((await (await get(`/days/${day}`)).json()) as { total: string }).total);
  const missing = Math.round((dayByDay - report) * 100) / 100;
  missingInYear += missing;
  if (missing !== 0) tooLow.push(`${last.slice(0, 7)} ${missing.toFixed(2)}`);
  const weekday = new Date(last).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' });
  console.log(`${last.slice(0, 7)}  ${weekday} ${last.slice(8)}   ${money(report)}   ${money(dayByDay)} ${money(missing)}`);
}
console.log(`\n${tooLow.length} of 12 reports are too low, together ${missingInYear.toFixed(2)} pounds.`);

const { rows } = await db.query(sql('old-reports.sql'));
console.log('\ndb/old-reports.sql, the list of old reports that were too low:');
for (const r of rows) console.log(`${r.month}  last day ${r.last_day}  ${String(r.missing_sales).padStart(3)} sales  ${r.missing_pounds.padStart(9)}`);
if (tooLow.length > 0) {
  const same = JSON.stringify(rows.map((r) => `${r.month} ${r.missing_pounds}`)) === JSON.stringify(tooLow);
  console.log(same ? 'The same months and amounts as in the reports above.' : 'NOT the same as in the reports above.');
  if (!same) process.exitCode = 1;
}

server.close();
await db.end();
