# FITSYNC

A private fitness app for one small group of friends. Open it, tap your profile on **"Who's training today?"**, and you're in your dashboard.

## ⚠️ No authentication: read this first

FITSYNC has **no login, no passwords, no accounts and no Supabase Auth**. Picking a profile is a convenience, not a security check.

**Anyone who has the URL can view and change everyone's data.** Treat it as a trusted-group app:

- Share the link only with the group. The app sends `noindex` headers so search engines skip it, but that does not hide it.
- Don't store sensitive data. No passwords, ID documents, medical records or real contact details.
- Progress photos sit in a **private** Supabase Storage bucket and are only served through the app (`/api/photos/[id]`). They have no public bucket URL, but anyone with the app link can still view them.
- Photos are downscaled in the browser before upload, which also strips EXIF/GPS metadata.

What the app does to limit damage:

| Protection | How |
|---|---|
| Database locked to the server | RLS is enabled on every table with no policies, so the public `anon` key can't read or write anything. All access goes through Next.js server code using the service-role key, which never reaches the browser. |
| Server-side validation | Every write is validated with Zod (types, ranges, lengths). Photos are checked by type, size (5 MB) and file signature. |
| Rate limiting | A per-IP limit on every server action, stricter for member creation and the AI coach. It's in-memory per instance, so it's best-effort. |
| Ownership checks | Deleting an entry requires the matching member ID, so one profile can't remove another's rows by accident. |
| Accidental data loss | Deleting a member needs the member's name typed in, and it's a **soft delete**: history stays and can be restored by clearing `deleted_at`. The local JSON store writes atomically and keeps a `.bak` copy. |

Possible future step (not built): a single shared group PIN or hosting on a private network (Tailscale, VPN). Neither one is a login system.

## Features

- **Profile picker**: animated cards showing avatar, goal, status, streak and weekly progress. Add, edit or delete members, change avatar (emoji + colour) and set goals and targets.
- **Personal dashboard**: today's workout (from the routine planned for today), calorie and macro rings, one-tap water logging, weight trend, day and week streaks, challenges, PRs, AI coach tips, leaderboard, achievements. The header always shows who's active, with a **Switch** button.
- **Train**: workout logger with sets/reps/kg, "repeat last set", rest timer (with vibration), routines with planned weekdays, history, weekly volume chart, PRs (estimated 1RM).
- **Fuel**: food log by meal with macros, quick re-add of recent foods, water tracking, 7-day calorie chart, browse past days.
- **Progress**: weight, body fat and measurements with charts, history table, progress photos, achievements.
- **AI Coach**: a chat grounded in the member's own data (Claude via `ANTHROPIC_API_KEY`). Without a key it answers with rule-based insights.
- **Group page**: weekly completion %, who trained today, crew streak, group volume, challenges with everyone's progress, leaderboard, recent workouts, group achievements.
- **PWA**: installable (manifest + icons), service worker caches static assets and shows an offline page.

Members can view each other's dashboards from the leaderboard and group page.

## Stack

Next.js 16 (App Router, server actions) · TypeScript · Tailwind CSS 4 · shadcn-style UI (Radix) · Supabase PostgreSQL + Storage · Recharts · Framer Motion · Zod · Vitest.

## Setup

```bash
npm install
cp .env.example .env.local
```

### Option A: local development without Supabase

Leave the Supabase variables empty and run `npm run dev`. Data goes to `.data/fitsync.json` and is seeded with four members on first run. This works for development; **for the real group, use Supabase** so data is shared across devices and hosts.

### Option B: Supabase

1. Create a Supabase project.
2. Apply the schema and seed data, either:
   - with the CLI: `supabase link --project-ref <ref>`, then `supabase db push` and `psql "$DB_URL" -f supabase/seed.sql`, or
   - by pasting `supabase/migrations/20261130000000_init.sql` and then `supabase/seed.sql` into the SQL editor.
3. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API) in `.env.local` or your host's env settings.
4. `npm run build && npm start`, or deploy to Vercel with the same env vars.

The migration creates the private `progress-photos` storage bucket. Supabase Auth is not used. `supabase/config.toml` disables it for local `supabase start`.

### Rename the starter members

The seed adds **Adam, Member 2, Member 3, Member 4**. Tap the ✏️ on a card to rename them and set goals, or delete them and add your own.

## Data model

One `members` table with stable UUIDs. Every other table references `member_id`:
`routines`, `workouts` (exercises as JSONB), `food_logs`, `water_logs`, `body_metrics`, `progress_photos`, `challenges`, `challenge_participants`, `achievements` (persisted when first unlocked).

The "active profile" is a cookie that remembers who last picked a card, so the group page knows who is joining a challenge. It is not a session or a credential.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / server |
| `npm test` | Unit tests (streaks, PRs, scoring, challenges, validation) |
| `npm run typecheck` / `npm run lint` | Type check / ESLint |
