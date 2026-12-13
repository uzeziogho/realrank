# Working on RealRank

## Record every change

When a change ships (committed and pushed), in the same commit:

1. Add a line to the **Change log** at the bottom of `docs/HISTORY.md`, newest
   first: date, what changed, why. If it reverses an earlier decision, also add
   a row to **Tried and reversed**.
2. If it's meant to move a goal (money, listings, visits sent, search, email),
   add a line to `lib/impact-ships.ts`, so the Impact page (`/dashboard/impact`)
   can judge it 14 days later.
3. If it needs setup on the live site (a migration, an env var, a webhook), add
   it to **Setup the site still needs** in `docs/HISTORY.md`.
