# game1 — Memory Match Game

A configurable memory-matching card game with a full admin console, built with:

- **Frontend:** Next.js (App Router), Tailwind CSS, Framer Motion, lucide-react
- **Backend:** NestJS, PostgreSQL (`pg`), JWT auth, bcrypt
- **Database:** PostgreSQL

The design — colors, fonts, card layout, flip animation, win/lose celebration animations, logo
and the eight default product images — is based on the original game page design, kept as the
default theme. Everything about it (colors, logo, images, and the rules below) is editable from
the admin console without touching code.

## How it works for players

1. Open `/game`. Cards show face-up for a configurable "memorize" window, then shuffle once and
   flip face-down.
2. Players tap two cards at a time to find matching pairs.
3. **There is no limit on wrong matches** — players can try as many times as they want.
4. The round has an overall time limit. Match the configured number of pairs before time runs out
   to win; run out of time first and you lose. Both outcomes play the same celebration / "time's
   up" animations as the original design.
5. Every finished round is recorded (anonymously) for the dashboard.

## Admin console

Click the logo on the game page (top-left) to open `/admin/login`. Sign in with the default admin
account (see `backend/.env.example` — change the password immediately from **Account** once
you're in). From there:

- **Dashboard** — total games, winners vs. losers, win rate, average attempts/duration, and a
  14-day wins/losses chart.
- **Game Rules** — memorize time (seconds), round time limit (seconds), and how many correct
  matches are needed to win.
- **Branding & Colors** — logo image + brand name, and every brand color. Changes apply instantly
  to both the admin console and the player-facing game.
- **Product Images** — add, rename, re-image, deactivate or remove the cards used in the game
  deck.
- **Account** — change the admin password.

## Project layout

```
game1/
  backend/    NestJS API (auth, settings, products, game sessions, dashboard)
  frontend/   Next.js app (player game + admin console)
  docker-compose.yml   Optional local Postgres
```

## Running locally

### 1. Database

Use the provided `docker-compose.yml` (recommended for local dev):

```bash
docker compose up -d
```

Or point `DATABASE_URL` at any Postgres instance you already have.

### 2. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run start:dev
```

The API listens on `http://localhost:4000` by default. On first boot it automatically creates all
tables, seeds the 8 default products, and seeds one admin user from
`DEFAULT_ADMIN_USERNAME` / `DEFAULT_ADMIN_PASSWORD` in `.env` (only if the `admin_users` table is
empty — change the password afterwards from the admin panel).

### 3. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:3000`.

## Notes

- Uploaded images (logo, product photos) are stored under `backend/uploads` and served at
  `/uploads/...`.
- Auth uses a short-lived JWT stored in the browser; every admin API route requires it.
- This is intentionally a small, readable codebase — there's no ORM, just parameterized SQL in
  each service, which keeps the data model easy to see and change.
