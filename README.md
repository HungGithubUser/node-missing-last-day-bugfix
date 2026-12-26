# Node.js bug fix example: the last day is missing from the report

**In a year of invented sales, 10 of the 12 monthly reports were too low, together £8,591.35. Now all 12 are right.
One line changed, and a list shows which old reports were wrong.**

This is my own example, made with AI tools. It is not client work: the company, the message and the sales are invented.
The code, the bug and the test results are real, and you can run them yourself.

TypeScript on Node.js 24 (long-term support), Express 5, PostgreSQL 18.

## What you would get for a job like this

| | Here |
|---|---|
| Your problem, in your words | [COMPLAINT.md](COMPLAINT.md) |
| Tests that fail because of the bug | [commit 71f1984](../../commit/71f1984) |
| The smallest fix, as its own change | [commit 6387790](../../commit/6387790) |
| All tests, before and after | [below](#tests) |
| One page to keep: cause, fix, wrong old reports, what was not checked, how to undo | [NOTE-FOR-CLIENT.md](NOTE-FOR-CLIENT.md) |

## The bug

You choose 1 March to 31 March. The report took "31 March" as 00:00 on that day, the moment it starts.
Everything sold on the 31st came later, so it was left out, without an error.

```diff
       where sold_at >= $1::timestamp at time zone $3
-        and sold_at <= $2::timestamp at time zone $3
+        and sold_at < ($2::date + 1)::timestamp at time zone $3
```

It adds one day on the calendar, not 24 hours: when the clocks change, a day has 23 or 25 hours.

## Before and after

9,243 invented sales, December 2025 to November 2026. "Day by day" is each day of the month added up, like the client did by hand.

| Month | Report before | Report after | Day by day |
|---|---:|---:|---:|
| March 2026 | £18,876.04 | £19,856.64 | £19,856.64 |
| August 2026 (ends on a Monday, shop closed) | £17,885.99 | £17,885.99 | £17,885.99 |
| Reports that are too low | 10 of 12 | 0 of 12 | |

That is why some months were right: nothing was sold on their last day.

## Other ways to fix it

- **End at 23:59:59.** It misses a sale in the last second: one at 23:59:59.5 was left out.
- **Add 24 hours.** It fails the two tests for days when the clocks change.
- **Compare the date of each sale** (`(sold_at at time zone $3)::date between ...`). It passes all tests, but the database can't use
  the index on `sold_at`. With 120,000 invented sales it read all of them (25 ms); this fix read only the 1,486 of that month (0.4 ms). One run.

## Tests

| | Passed | Failed |
|---|---:|---:|
| As the client had it | 9 | 0 |
| With the 4 new tests, before the fix | 9 | 4 |
| After the fix | 13 | 0 |

The same in 5 time zones (UTC, London, New York, Tokyo, Kiritimati), each set on both the app and its database connection.
Two of the new tests end a report on a day when the clocks change in the shop.
The first one failed with (`+` is what came back, `-` is what is missing):

```
    '2026-03-30,1,10.00',
+   'Total,1,10.00'
-   '2026-03-31,2,60.00',
-   'Total,3,70.00'
```

## Run it

You need Docker and git.

```
git clone https://github.com/HungGithubUser/node-missing-last-day-bugfix.git
cd node-missing-last-day-bugfix
docker compose run --rm --build test
docker compose run --rm --build year
```

To see it fail, go back to the commit before the fix, and run the same two commands:

```
git checkout 71f1984
```

`git checkout main` brings you back. Clean up with `docker compose down --rmi local`.

## Author

Duong Quang Hung. I fix one bug at a time this way: [how it works](https://hunggithubuser.github.io/reliable-backend/bugfix.html).
