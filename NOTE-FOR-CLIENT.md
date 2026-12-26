# Note: the last day is missing from the sales report

*Own example, made with AI tools, not client work. A real job ends with a note like this one.*

**Result.** The report now has all sales of its last day. In a year of invented sales, 10 of the 12 monthly reports
were too low, together £8,591.35. After the fix all 12 are equal to the days added up one by one.

**Cause.** The report took the end date as 00:00 on that day, the moment it starts. What you sold later that day was left out.

**Fix.** One line, in `src/reports.ts`. The report now runs until the end of the last day, in shop time.
Your sales were always saved correctly. Nothing in your data changes, and there is no database update to run.

**Which old reports were wrong**
- Every report with sales on its last day, also reports of one week. A report of one single day showed nothing.
- Months that end on a day you were closed are right (here August and November).
- `db/old-reports.sql` lists the months, with the number of sales and the amount that was missing. It only reads.
  In the example it gives 10 months, for example March 2026: 40 sales, £980.60.
- It uses the sales as they are in the database today. Send your bookkeeper new reports for the months on the list.

**How it was checked**
- Four new tests fail without the fix and pass with it. They stay in your project and fail if this bug comes back.
- Your 9 other tests pass before and after.
- The other usual cause is a server that runs in another time zone than the shop. It was not the cause here: all tests
  give the same result with the app and the database in 5 time zones, also when the clocks change in the shop.

**Not checked**
- Your own server and your real data. Please make the March report again and compare it with your till slips.
- Whether the till and the web shop send the right time.
- Other lists or exports that also use a start and an end date. They can have the same bug.

**Seen, not changed**
- If the till sends a time without a time zone, the database reads it in its own zone. A sale late in the evening can
  then land on another day. Worth a look at what the till sends.

**How to undo.** Run `git revert 6387790` (this takes back only this one change) and put the service online again the way
you normally do. There is nothing to restore in the database.
