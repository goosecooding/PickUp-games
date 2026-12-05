<div align="center">

# ⚽🏀 Pickup Games

**A mobile-first match organizer for friends who play football and basketball together.**

Register for the next game in one tap, see who's coming live, keep every result, and settle the "who's the best scorer?" debate with real rankings.

![Next.js](https://img.shields.io/badge/Next.js-16.5-black?logo=next.js)
![React](https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=black)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Realtime-3ECF8E?logo=supabase&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-3.15-88CE02?logo=greensock&logoColor=black)

</div>

---

## Table of contents

- [Why this exists](#why-this-exists)
- [Features](#features)
- [How to use it](#how-to-use-it)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Database](#database)
- [Getting started](#getting-started)
- [Deployment](#deployment)
- [Security model](#security-model)
- [Design decisions](#design-decisions)

---

## Why this exists

Organizing pickup games through a group chat is chaos: *"who's coming??"* × 40 messages, nobody knows if the team is full, and nobody remembers who scored last week.

Pickup Games replaces that with a single link:

- Everyone sees **live** how many players are in (`7/10`) and who is on the waitlist.
- Every played match is **saved** with its score, teams and each player's stats.
- **Rankings** are calculated automatically from those stats, per sport.

It's built to be used **on phones**, often on mobile data, so it's designed to be light, fast and readable on small screens (tested down to 320px wide).

---

## Features

### For players
| | |
|---|---|
| 📅 **Upcoming matches** | Sport, date & time (Algeria time), location, and a **live counter** with a progress bar. |
| ✋ **One-tap registration** | No account needed: pick your name once, the phone remembers it. |
| ⏳ **Automatic waitlist** | The first *N* sign-ups are in, everyone after is on the waitlist. If someone leaves, #1 moves up automatically. |
| 🔴 **Realtime updates** | Counters and player lists update instantly on every phone when someone joins or leaves. |
| 🏟️ **Match pages** | Live player list for upcoming matches; scoreboard, teams, stats and ⭐ top scorer for played matches. |
| 🏆 **Rankings** | Football and basketball, ranked by **Goals / Points**, **Assists** or **G+A**, with medals and a highlighted "you" row. |
| 🔗 **Rich link previews** | Sharing a match link in WhatsApp shows the date, place and player count (or final score). |

### For the admin
| | |
|---|---|
| 🔐 **Password-protected dashboard** | `/admin`, secured with a signed, httpOnly cookie. |
| ➕ **Create matches** | Sport, date & time, location (with suggestions), max players. |
| 🅰️🅱️ **Split teams** | Assign each player to Team A or B with big tap targets and instant (optimistic) feedback. |
| 🏁 **Finish a match** | Enter the final score and each player's goals/points and assists with steppers. Saved in a single database transaction. |
| ✏️ **Edit results** | Reopen any played match to fix a typo; rankings update immediately. |
| 🧹 **Player cleanup** | Remove unused names in one tap; players with match history are protected. |
| 🚫 **Cancel / remove** | Cancel a match or remove a registration. |

### Experience
- **Animated page loader** with a progress bar driven by real loading milestones (once per session).
- **Rankings intro**: the G+A leader is revealed with a star, sparkles and a name drop, then flies into place.
- **Skeletons** while data streams in, **per-section error boundaries** with "Try again", friendly empty and 404 pages.
- Respects **"reduce motion"** accessibility settings and supports **light & dark mode**.

---

## How to use it

### As a player

1. **Open the link** shared in the group. The home page lists upcoming matches and past results.
2. Tap **"I'm in"** on a match. The first time, a sheet asks **"Who are you?"**: pick your name or type it to add yourself. Your phone remembers you (shown at the top as *"Playing as Wafik · change"*).
3. The button now shows your status:
   - **✓ You're in · Leave**: you have a spot.
   - **Waitlist #2 · Leave**: the match is full; you move up automatically if someone leaves.
4. Tap a match to see **who's coming**, or the **score and stats** once it's played.
5. Open **Rankings** to see the leaderboard. Switch between ⚽ / 🏀 and rank by Goals, Assists or G+A.

### As the admin

1. Go to **`/admin`** and log in with the admin password.
2. **Create a match** in the *New match* form.
3. On match day, open the match from *Upcoming matches* and **assign every player to Team A or B** (tap again to unassign). The list refreshes live if someone joins or leaves.
4. After the game, fill in **Finish match**: the final score, then each player's goals (or points) and assists. The hint under each score shows the sum of the players' goals to catch typos.
5. Made a mistake? Open the match from **Played matches** and use **Edit result**.
6. Use **Remove unused names** in *Players* to keep the name list clean.

---

## Tech stack

| Layer | Technology | Why |
|---|---|---|
| Framework | **Next.js 16.5** (App Router, Turbopack) | Server Components, Server Actions, streaming and caching out of the box. |
| UI | **React 19.3** | `useOptimistic`, `useActionState`, `useSyncExternalStore`, `useEffectEvent`. |
| Styling | **Tailwind CSS 4.3** | Fast mobile-first styling with no CSS files to maintain. |
| Database | **Supabase** (PostgreSQL) | Postgres with Row Level Security, SQL views and functions. |
| Realtime | **Supabase Realtime** | Live counters and player lists via Postgres change events. |
| Animations | **GSAP 3.15** | Timeline-based loader and rankings intro. |
| Language | **JavaScript** + JSDoc types | Editor autocomplete and type hints without a build step. |

No other runtime dependencies: `@supabase/supabase-js`, `gsap` and `server-only` are the only packages added to a fresh Next.js app.

### Next.js 16 features used
- **Cache Components / Partial Prerendering**: every page ships an instant static shell; live data streams in behind `<Suspense>`.
- **`'use cache'` + `cacheTag` / `updateTag`**: rankings are cached and invalidated only when a result is saved.
- **Server Actions** with `refresh()` for all admin mutations.
- **`catchError`** (`next/error`) for section-level error boundaries; `error.js` and `not-found.js` for routes.
- **`generateMetadata`** + `React.cache` for per-match link previews without a duplicate query.
- **`io()`** to mark request-time reads (the session expiry check) under Cache Components.

---

## Architecture

```mermaid
flowchart LR
    subgraph Browser["📱 Browser"]
        UI[Pages & Client Components]
        LS[(localStorage<br/>chosen player)]
    end

    subgraph Next["▲ Next.js server"]
        RSC[Server Components<br/>read data]
        SA[Server Actions<br/>admin writes]
        AUTH{{Admin cookie<br/>check}}
    end

    subgraph Supabase["🟢 Supabase"]
        DB[(PostgreSQL<br/>+ RLS)]
        RT[Realtime]
    end

    UI -- "anon key: read, register, unregister" --> DB
    RT -- "registration changes" --> UI
    UI --> RSC -- "anon key: read" --> DB
    UI -- "admin forms" --> SA --> AUTH -- "service role key" --> DB
    UI <--> LS
```

**Two Supabase clients, two levels of trust:**

| Client | Key | Where it runs | Can do |
|---|---|---|---|
| `src/lib/supabase.js` | Anon (public) | Browser + server | Read everything, add players, register / unregister for **upcoming** matches (enforced by RLS + a trigger). |
| `src/lib/supabase-admin.js` | Service role (secret) | Server only (`import 'server-only'`) | Everything. Used **only** in Server Actions after `requireAdmin()`. |

---

## Project structure

```
src/
├── app/
│   ├── layout.js                 # Header, nav tabs, player provider, splash loader
│   ├── page.js                   # Home: upcoming (live) + past matches
│   ├── error.js / not-found.js   # Route-level error and 404 pages
│   ├── matches/[id]/page.js      # Match detail (upcoming / played / cancelled) + link preview
│   ├── rankings/
│   │   ├── page.js               # Cached rankings ('use cache')
│   │   ├── RankingsTable.js      # Sport tabs, sort chips, table, leader card
│   │   └── RankingsIntro.js      # GSAP intro: star → name → fly into place
│   └── admin/
│       ├── page.js               # Login or dashboard
│       ├── actions.js            # ALL admin Server Actions (each calls requireAdmin)
│       ├── LoginForm.js · CreateMatchForm.js · PlayersManager.js
│       └── matches/[id]/
│           ├── page.js           # Manage one match
│           ├── MatchManager.js   # Teams A/B, remove, cancel (optimistic UI)
│           └── FinishMatchForm.js# Score + stats entry / edit
├── components/
│   ├── PlayerProvider.js         # "Who are you?" identity (localStorage) + picker sheet
│   ├── LiveRegistrations.js      # One realtime channel per page, live counter, register button
│   ├── LiveRoster.js             # Live player list + waitlist
│   ├── MatchCard.js · NavTabs.js · RealtimeRefresh.js
│   ├── SectionError.js           # Per-section error boundary (catchError)
│   └── Splash.js                 # GSAP page loader with progress bar
└── lib/
    ├── supabase.js               # Public client (anon key)
    ├── supabase-admin.js         # Admin client (service role, server-only)
    ├── admin-auth.js             # Password check, signed session cookie
    ├── admin-data.js             # Admin queries (server-only)
    ├── matches.js · rankings.js  # Public queries
    ├── roster.js                 # Waitlist logic (in vs waiting)
    ├── format.js                 # Sports, labels, Algeria-time date formatting
    └── types.js · uuid.js · splash.js
```

---

## Database

Four tables, one view, one function and one trigger.

```mermaid
erDiagram
    players ||--o{ registrations : "signs up"
    matches ||--o{ registrations : "has"
    players ||--o{ match_stats : "scores in"
    matches ||--o{ match_stats : "records"

    players {
        uuid id PK
        text name UK
        timestamptz created_at
    }
    matches {
        uuid id PK
        text sport
        text location
        timestamptz starts_at
        int max_players
        text status
        int score_a
        int score_b
    }
    registrations {
        uuid match_id PK
        uuid player_id PK
        text team
        timestamptz created_at
    }
    match_stats {
        uuid match_id PK
        uuid player_id PK
        int goals
        int assists
    }
```

| Object | Purpose |
|---|---|
| `registrations.created_at` | Sign-up order. The first `max_players` rows are "in", the rest are the waitlist. Nothing else is stored. |
| `registrations.team` | `A` / `B`, set by the admin per match (teams change every game). |
| `match_stats.goals` | Goals for football, **points** for basketball. |
| `player_rankings` (view) | Totals per player and sport from played matches. Calculated, never stored, so it can't drift out of sync. |
| `finish_match()` (function) | Saves score + status + stats **in one transaction**: all or nothing. |
| `registrations_only_upcoming` (trigger) | Visitors can only join or leave **upcoming** matches. |

<details>
<summary><b>📜 Full SQL setup (run in order in the Supabase SQL editor)</b></summary>

> Tip: run each block in an empty editor with **nothing selected**. Supabase only runs the selected text when something is highlighted.

**1. Tables**
```sql
create table players (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz default now()
);

create table matches (
  id uuid primary key default gen_random_uuid(),
  sport text not null check (sport in ('football', 'basketball')),
  location text,
  starts_at timestamptz not null,
  max_players int not null default 10,
  status text not null default 'upcoming' check (status in ('upcoming', 'played', 'cancelled')),
  score_a int,
  score_b int,
  created_at timestamptz default now()
);

create table registrations (
  match_id uuid references matches(id) on delete cascade,
  player_id uuid references players(id) on delete cascade,
  team text check (team in ('A', 'B')),
  created_at timestamptz default now(),
  primary key (match_id, player_id)
);

create table match_stats (
  match_id uuid references matches(id) on delete cascade,
  player_id uuid references players(id) on delete cascade,
  goals int not null default 0,
  assists int not null default 0,
  primary key (match_id, player_id)
);
```

**2. Row Level Security**
```sql
alter table players       enable row level security;
alter table matches       enable row level security;
alter table registrations enable row level security;
alter table match_stats   enable row level security;

create policy "public read" on players       for select using (true);
create policy "public read" on matches       for select using (true);
create policy "public read" on registrations for select using (true);
create policy "public read" on match_stats   for select using (true);

create policy "anyone can add a player" on players       for insert with check (true);
create policy "anyone can register"     on registrations for insert with check (true);
create policy "anyone can unregister"   on registrations for delete using (true);
-- No write policies on matches / match_stats: only the server (service role) writes there.
```

**3. Table privileges** (newer Supabase projects don't grant these automatically)
```sql
grant usage on schema public to anon, service_role;
grant select on players, matches, registrations, match_stats to anon;
grant insert on players to anon;
grant insert, delete on registrations to anon;
grant all on players, matches, registrations, match_stats to service_role;
```

**4. Realtime**: enable it for `registrations` (Database → Publications → `supabase_realtime`), or:
```sql
alter publication supabase_realtime add table registrations;
```

**5. Finish-match transaction**
```sql
create or replace function public.finish_match(p_match_id uuid, p_score_a int, p_score_b int, p_stats jsonb)
returns void language plpgsql as $$
begin
  update public.matches set score_a = p_score_a, score_b = p_score_b, status = 'played' where id = p_match_id and status in ('upcoming', 'played');
  if not found then raise exception 'Match not found or cancelled'; end if;
  delete from public.match_stats where match_id = p_match_id;
  insert into public.match_stats (match_id, player_id, goals, assists)
    select p_match_id, (s->>'player_id')::uuid, (s->>'goals')::int, (s->>'assists')::int from jsonb_array_elements(p_stats) as s;
end;
$$;

revoke execute on function public.finish_match(uuid, int, int, jsonb) from public, anon, authenticated;
grant execute on function public.finish_match(uuid, int, int, jsonb) to service_role;
```

**6. Rankings view**
```sql
create or replace view public.player_rankings
with (security_invoker = true) as
select
  p.id                as player_id,
  p.name,
  m.sport,
  count(*)::int       as matches_played,
  sum(s.goals)::int   as goals,
  sum(s.assists)::int as assists
from public.match_stats s
join public.matches m on m.id = s.match_id and m.status = 'played'
join public.players p on p.id = s.player_id
group by p.id, p.name, m.sport;

grant select on public.player_rankings to anon, service_role;
```

**7. Hardening**
```sql
create or replace function public.registrations_only_upcoming()
returns trigger language plpgsql as $$
begin
  if current_user in ('anon', 'authenticated') and not exists (
    select 1 from public.matches
    where id = coalesce(new.match_id, old.match_id) and status = 'upcoming'
  ) then
    raise exception 'Registrations are closed for this match';
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists registrations_only_upcoming on public.registrations;
create trigger registrations_only_upcoming
  before insert or delete on public.registrations
  for each row execute function public.registrations_only_upcoming();

alter table public.players
  add constraint players_name_length check (char_length(btrim(name)) between 2 and 20) not valid;
```

</details>

---

## Getting started

### Prerequisites
- **Node.js 20+** and npm
- A free **[Supabase](https://supabase.com)** project

### 1. Install
```bash
git clone <your-repo-url> pickup-games
cd pickup-games
npm install
```

### 2. Set up the database
Run the SQL blocks from [Database → Full SQL setup](#database), in order.

### 3. Environment variables
Create `.env.local` at the project root (it is git-ignored):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co   # Project Settings → API
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...                    # public "anon" key
SUPABASE_SERVICE_ROLE_KEY=eyJ...                        # secret! never expose it
ADMIN_PASSWORD=choose-a-strong-password                 # for /admin
```

| Variable | Public? | Used for |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Public client, limited by RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | ❌ **secret** | Admin writes, server only |
| `ADMIN_PASSWORD` | ❌ **secret** | Admin login; changing it logs out every admin session |

### 4. Run
```bash
npm run dev      # http://localhost:3000
```

To test on your phone, open `http://<your-computer-ip>:3000` on the same Wi-Fi.

### Scripts
| Command | Description |
|---|---|
| `npm run dev` | Development server (Turbopack) |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |

---

## Deployment

The app deploys to any Node.js host; **[Vercel](https://vercel.com)** is the simplest:

1. Push the repository to GitHub and import it in Vercel.
2. Add the **four environment variables** in *Project → Settings → Environment Variables*.
3. Deploy. The admin cookie is `Secure`, so it requires HTTPS (which Vercel provides).

---

## Security model

- **Secrets stay on the server.** The service role key has no `NEXT_PUBLIC_` prefix and its client file starts with `import 'server-only'`, so the build fails if it's ever imported into browser code.
- **Every admin Server Action re-checks the session** (`requireAdmin()`). Server Actions are public POST endpoints, so the page-level check alone is not enough.
- **Admin session**: an `httpOnly`, `Secure`, `SameSite=Lax` cookie holding an expiry and an **HMAC signature** keyed from the admin password. It can't be forged or extended, and the password is never stored in it. Password comparison is constant-time, and wrong attempts are slowed down.
- **All input is validated on the server**: sports, dates, numbers, string lengths and UUIDs, regardless of what the form allows.
- **Database rules**: RLS + grants limit visitors to reading, adding names and (un)registering; a trigger restricts (un)registering to upcoming matches; `finish_match` can't be called from the browser.
- **History is protected**: players with match stats can't be deleted (that would cascade into the rankings).
- **Known trade-off**: players don't log in, so identity is a convenience, not a guarantee. It's fine for a group of friends, but not for strangers.

---

## Design decisions

| Decision | Reason |
|---|---|
| **No player accounts** | Zero friction: friends just pick their name. Identity lives in `localStorage`. |
| **Waitlist derived from sign-up time** | Nothing to keep in sync: promotion after someone leaves is automatic. |
| **Teams on `registrations`, not on players** | Teams are reshuffled every match. |
| **Rankings as a SQL view** | Always correct, even after editing a past result. |
| **One transaction to finish a match** | A dropped connection can't leave a "played" match without stats. |
| **Live data is never cached; rankings are** | The "7/10" counter must be live; rankings only change when a result is saved (`updateTag`). |
| **Refetch on realtime events** | Simpler and always correct (DELETE events can't be filtered by match). |
| **Dates formatted in `Africa/Algiers`** | Servers run in UTC; Algeria is UTC+1 with no daylight saving. |
| **Optimistic UI for team assignment** | Instant feedback on slow mobile connections, auto-rollback on failure. |
| **Plain JavaScript + JSDoc** | Typed editor experience with less tooling to learn. |

---

<div align="center">
Made for the Sunday crew ⚽🏀
</div>
