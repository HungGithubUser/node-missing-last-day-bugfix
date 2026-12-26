import pg from 'pg';

// Shows that the time zone set in run-tests.sh really reached the app and the database.
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const { rows } = await db.query(`select to_char('2026-07-01T12:00Z'::timestamptz, 'HH24:MI') as time`);
await db.end();
const app = new Date('2026-07-01T12:00Z').toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
console.log(`=== ${process.env.TZ}: 12:00 UTC on 1 July is ${app} for the app, ${rows[0].time} for the database ===`);
