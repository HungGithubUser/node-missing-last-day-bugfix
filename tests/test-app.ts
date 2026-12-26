import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach } from 'node:test';
import pg from 'pg';
import { createApp } from '../src/app.ts';

/** Starts the real app on the real database; the tables are empty before each test. */
export function testApp() {
  const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const server = createApp(db).listen(0);
  const url = (path: string) => `http://127.0.0.1:${(server.address() as AddressInfo).port}${path}`;

  before(async () => {
    await db.query(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  });
  beforeEach(async () => {
    await db.query('truncate sales');
  });
  after(async () => {
    server.close();
    await db.end();
  });

  const get = (path: string) => fetch(url(path));
  const post = (body: unknown) =>
    fetch(url('/sales'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

  return {
    get,
    post,
    /** soldAt always names its own offset, so the time zone of the computer does not matter. */
    async sell(soldAt: string, amountPence: number, source: 'till' | 'web' = 'till') {
      const res = await post({ soldAt, source, amountPence });
      if (res.status !== 201) throw new Error(`Sale refused: ${await res.text()}`);
    },
    async report(from: string, to: string): Promise<string[]> {
      const res = await get(`/reports/sales.csv?from=${from}&to=${to}`);
      if (res.status !== 200) throw new Error(`Report refused: ${await res.text()}`);
      return (await res.text()).trim().split('\n').slice(1);
    },
  };
}
