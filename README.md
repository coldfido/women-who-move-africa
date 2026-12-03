# Women Who Move Africa (WWMA)

Standalone nominations + People's Choice voting site for the awards weekend **13–14 March 2027**. EmpowerDale appears only as founding partner (footer + About).

## Stack

- Next.js App Router (TypeScript)
- Postgres + Prisma
- Resend (email)
- Cloudflare Turnstile (captcha)
- Vercel Blob (photo uploads)
- next-intl (English + French stub)

## Quick start

```bash
cp .env.example .env
docker compose up -d
npm install
npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Set `SEED_ADMIN_EMAIL` before seeding to allowlist an admin for `/admin` magic-link sign-in.

## Phases

A single `Settings` row drives the site phase: `coming_soon` → `nominations_open` → `verification` → `profiles_published` → `voting_open` → `results`. Nominations and votes are enforced on the server, not only in the UI.

`show_vote_counts`: `hidden` (default) | `tiers` | `live`. Public APIs never expose raw counts unless `live`.

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Local app |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Categories, African countries, settings |
| `npm run test:m1` … `test:m5` | Milestone-scoped tests — see [docs/TESTING.md](docs/TESTING.md) |

## Scope now vs later

**Now:** nominations, admin review/consent, public nominee profiles, People's Choice voting.

**Later:** judging UI, sponsors, conference registration — keep modules isolated so those can land without rewriting the core.
