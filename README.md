# Digital Hearth Template

[![CI](https://github.com/DuckyMaster546/digital-hearth-template/actions/workflows/ci.yml/badge.svg)](https://github.com/DuckyMaster546/digital-hearth-template/actions/workflows/ci.yml)

An open-source template for a private web hub for two people — a partner, a best friend, or family. Only your two accounts can sign in and see anything inside.

## Features

- **Home** — days together, anniversary countdown, latest letters and surprises
- **Us / Timeline** — memories and milestones with photos
- **Places** — a map of places you've been and want to go (OpenStreetMap)
- **Letters** — letters to each other, optionally sealed until a date
- **Future** — shared bucket list and dated plans
- **Countdowns** — live countdowns to the days you're waiting for
- **Music** — embedded Spotify songs, albums and playlists
- **Games** — photo puzzle and a live-camera photobooth
- **Discover** — one search across everything, plus "on this day"
- **Archive** — links to other little sites you've made
- **Surprise** — a hidden surprise that opens on a date, unlocked gift by gift with secret codes
- Light/dark mode, private photo storage, couple-only database rules

## Stack

TanStack Start (React 19, Vite 8, Nitro) · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage) · Vercel

## Setup (about 15 minutes)

### 1. Create your repo

Click **Use this template** → **Create a new repository**. Keep it **private** if it will hold personal content.

### 2. Create the Supabase project

1. At [supabase.com](https://supabase.com), create a new **free** project.
2. In **SQL Editor**, run these files, one at a time:
   1. [`setup/01_schema.sql`](setup/01_schema.sql) — all 17 tables, functions, triggers and couple-only access rules
   2. [`setup/02_storage.sql`](setup/02_storage.sql) — the private `photos` bucket, limited to your two accounts
3. **Authentication → Users → Add user → Create new user**, twice, ticking **Auto Confirm User**. Use one email and password for each person. The first account becomes Partner A (admin), the second becomes Partner B. A third account is refused.
4. Optional: run [`setup/03_seed.example.sql`](setup/03_seed.example.sql) to add example content (one countdown, one letter, one archive link, one surprise with placeholder codes `GIFT-CODE-1` / `GIFT-CODE-2`).
5. **Turn off public sign-ups**: Authentication → Sign In / Providers → disable **Allow new users to sign up**.
6. Optional: run [`setup/test_selected_security_policies.sql`](setup/test_selected_security_policies.sql). A safe setup returns zero rows.

You never need to copy user IDs anywhere: access rules check membership in `public.user_roles`, which the signup trigger fills in for your two accounts.

### 3. Customize

Edit [`src/config/hearth.ts`](src/config/hearth.ts): site title, the two names (defaults `Alex` / `Sam`), anniversary date, welcome copy, footer line and accent colours.

### 4. Deploy to Vercel

1. At [vercel.com](https://vercel.com), **Add New → Project** and import your repo.
2. Add these environment variables for Production and Preview:

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable (anon) key |
| `VITE_SUPABASE_PROJECT_ID` | project ref (the part before `.supabase.co`) |
| `SUPABASE_URL` | same as `VITE_SUPABASE_URL` |
| `SUPABASE_PUBLISHABLE_KEY` | same as `VITE_SUPABASE_PUBLISHABLE_KEY` |
| `SUPABASE_PROJECT_ID` | same as `VITE_SUPABASE_PROJECT_ID` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret / service role key (server only) |
| `PASSWORD_RESET_PASSPHRASE` | a passphrase you choose for the "Update password" screen |

3. Deploy. Vercel builds with `VERCEL=1 npm run build` automatically.

### 5. Local development

```bash
npm install
cp .env.example .env   # fill in the values above
npm run dev            # prints the local URL (Vite default: http://localhost:5173)
npm run typecheck
npm run lint
VERCEL=1 npm run build
```

## Project layout

```
src/config/hearth.ts   personalization (edit this)
src/routes/            pages
src/lib/               data hooks, photos, server functions
setup/                 database + storage SQL
```

## License

[MIT](LICENSE)
