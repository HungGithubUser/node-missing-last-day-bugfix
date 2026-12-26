import type { Pool } from 'pg';

// The days in every report are days in the shop, wherever the server is.
const SHOP_TIME_ZONE = 'Europe/London';

export type DaySales = { day: string; sales: number; pence: number };

/** Sales per day, from the first to the last day (both like '2026-03-31'). */
export async function salesPerDay(db: Pool, firstDay: string, lastDay: string): Promise<DaySales[]> {
  const { rows } = await db.query<DaySales>(
    `select (sold_at at time zone $3)::date::text as day,
            count(*)::int as sales,
            sum(amount_pence)::int as pence
       from sales
      where sold_at >= $1::timestamp at time zone $3
        and sold_at < ($2::date + 1)::timestamp at time zone $3
      group by 1
      order by 1`,
    [firstDay, lastDay, SHOP_TIME_ZONE],
  );
  return rows;
}

/** One day, for closing the till in the evening. */
export async function dayTotal(db: Pool, day: string): Promise<DaySales> {
  const { rows } = await db.query<DaySales>(
    `select $1::text as day,
            count(*)::int as sales,
            coalesce(sum(amount_pence), 0)::int as pence
       from sales
      where (sold_at at time zone $2)::date = $1::date`,
    [day, SHOP_TIME_ZONE],
  );
  return rows[0]!;
}
