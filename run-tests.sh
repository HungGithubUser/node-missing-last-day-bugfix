#!/bin/sh
# All tests, once per time zone: the app and the database connection both use that zone.
# London is the shop's own zone, with summer time. Kiritimati is 14 hours ahead of UTC.
npm run --silent check || exit 1
failed=0
for zone in UTC Europe/London America/New_York Asia/Tokyo Pacific/Kiritimati; do
  export TZ=$zone PGOPTIONS="-c TimeZone=$zone"
  node tests/show-zone.ts || exit 1
  npm test --silent || failed=1
done
exit $failed
