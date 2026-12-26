import express, { type Express } from 'express';
import type { Pool } from 'pg';
import { dayTotal, salesPerDay } from './reports.ts';

const pounds = (pence: number) => (pence / 100).toFixed(2);

function isDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function createApp(db: Pool): Express {
  const app = express();
  app.use(express.json());

  // The till and the web shop send every sale here.
  app.post('/sales', async (req, res) => {
    const { soldAt, source, amountPence } = req.body ?? {};
    if (typeof soldAt !== 'string' || Number.isNaN(Date.parse(soldAt))) {
      res.status(400).json({ error: 'soldAt must be a date and time' });
      return;
    }
    if (source !== 'till' && source !== 'web') {
      res.status(400).json({ error: 'source must be till or web' });
      return;
    }
    if (!Number.isInteger(amountPence) || amountPence <= 0) {
      res.status(400).json({ error: 'amountPence must be a whole number above 0' });
      return;
    }
    await db.query('insert into sales (sold_at, source, amount_pence) values ($1, $2, $3)', [soldAt, source, amountPence]);
    res.status(201).end();
  });

  // "Close the day": one day on the screen.
  app.get('/days/:day', async (req, res) => {
    if (!isDay(req.params.day)) {
      res.status(400).json({ error: 'use a day like 2026-03-31' });
      return;
    }
    const total = await dayTotal(db, req.params.day);
    res.json({ day: total.day, sales: total.sales, total: pounds(total.pence) });
  });

  // The report for the bookkeeper, opened in Excel.
  app.get('/reports/sales.csv', async (req, res) => {
    const { from, to } = req.query;
    if (!isDay(from) || !isDay(to) || to < from) {
      res.status(400).json({ error: 'from and to must be days like 2026-03-31, from first' });
      return;
    }
    const days = await salesPerDay(db, from, to);
    const sales = days.reduce((sum, d) => sum + d.sales, 0);
    const pence = days.reduce((sum, d) => sum + d.pence, 0);
    const lines = ['Day,Sales,Total', ...days.map((d) => `${d.day},${d.sales},${pounds(d.pence)}`), `Total,${sales},${pounds(pence)}`];
    res.type('text/csv').send(lines.join('\n') + '\n');
  });

  return app;
}
