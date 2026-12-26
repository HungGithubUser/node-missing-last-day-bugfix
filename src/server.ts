import { readFileSync } from 'node:fs';
import pg from 'pg';
import { createApp } from './app.ts';

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
await db.query(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));

const port = Number(process.env.PORT ?? 3000);
createApp(db).listen(port, () => console.log(`Listening on ${port}`));
