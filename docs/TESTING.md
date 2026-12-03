# Testing rule — Women Who Move Africa

## Rule

**Test only what the current milestone changed** (the new pages, routes, and model constraints it adds). Do **not** run the full test suite or a full end-to-end run of the app unless you are explicitly cutting a release.

## How to apply it

| Milestone | Run these checks only |
|-----------|------------------------|
| **1 — Data model** | Constraint/schema tests (`npm run test:m1`). Migrate + seed against Postgres. Do not hit nomination, admin, or vote routes. |
| **2 — Nominations** | Nomination form/API tests: submit on a ~360px viewport path, phase closed returns clear error, 6th submission from one IP in an hour is blocked (`npm run test:m2`). Do not run voting or admin suite. |
| **3 — Admin** | Status pipeline for one nomination + coordinator country isolation (`npm run test:m3`). Skip public nominee/vote suites. |
| **4 — Public nominees** | Published profile renders; unpublished / non-consented returns 404 (`npm run test:m4`). Skip nomination rate-limit and vote suites. |
| **5 — Voting** | Second vote same email refused; expired/wrong code refused; voting outside `voting_open` refused; public count API exposes no raw counts when `show_vote_counts=hidden` (`npm run test:m5`). Skip nomination form suite. |

## Commands

```bash
npm run test:m1   # constraints + phase/vote-count helpers + seed constants
npm run test:m2   # nomination API / rate limit (needs DB + SKIP_TURNSTILE=true)
npm run test:m3   # admin visibility + consent pipeline (needs DB)
npm run test:m4   # public nominee visibility (needs DB)
npm run test:m5   # voting rules + public counts (needs DB)
```

Use `npm test -- tests/<file>.test.ts` when adding a focused file. Avoid `npm test` with no filter during milestone work.

## What “done” means per milestone

Done means the **milestone’s** acceptance checks pass — not that every later milestone’s tests are green.
