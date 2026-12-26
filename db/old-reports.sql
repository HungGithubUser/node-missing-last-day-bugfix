-- Which monthly reports were too low, and by how much? Only reads, changes nothing.
-- The old report stopped at 00:00 on its last day, so it missed what was sold on that day.
select to_char(day, 'YYYY-MM') as month,
       day::date::text as last_day,
       count(*)::int as missing_sales,
       (sum(amount_pence) / 100.0)::numeric(12, 2)::text as missing_pounds
  from (select sold_at at time zone 'Europe/London' as shop_time, amount_pence from sales) s
 cross join lateral (select date_trunc('month', shop_time) + interval '1 month' - interval '1 day' as day) m
 where shop_time > day
 group by day
 order by day;
