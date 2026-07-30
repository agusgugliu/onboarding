# Deploying the Tracker

The tracker is a **dynamic Next.js app** (Server Actions + dynamic routes + Supabase).
It requires a Node server, so the canonical host is **Vercel**. GitHub Pages / static
export cannot run it and has been removed from the repo.

The app itself is complete and verified end-to-end against the live Supabase backend
(create / edit / status views all work). The only remaining step is a **one-time host
connect**, which needs an account action.

---

## Option A — Connect the GitHub repo in the Vercel dashboard (recommended)

1. Go to **vercel.com → Add New → Project**.
2. Import `agusgugliu/onboarding` (branch `agu-11-tracker-mvp`, or `main` once merged).
3. Framework preset autodetects **Next.js**. Leave build/output settings default.
4. Under **Environment Variables**, add the two values from your local `.env.local`:

   | Name | Value |
   |------|-------|
   | `NEXT_PUBLIC_SUPABASE_URL` | the Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the Supabase anon key |

5. Click **Deploy**. You'll get a live `https://agusgugliu-tracker.vercel.app` URL.
6. From then on, every push to the connected branch redeploys automatically; every PR
   gets its own preview URL.

## Option B — Deploy from your machine

```bash
npx vercel --prod
```

Vercel auto-detects Next.js. Set the same two env vars when prompted (or in the dashboard).

## Option C — Let the Claude/Vercel connector deploy it

The automated connector currently lacks the **"create project"** permission on the Vercel
account (it returns `403 forbidden: You don't have permission to create a project`). Grant
that permission (Vercel → Settings → the connector's role) and the agent can create the
`agusgugliu-tracker` project and deploy without any manual steps.

---

## Verifying a deploy

- `GET /api/health` → `{"status":"ok",...}`
- `/board` → four status columns (Blocked / In Progress / To Do / Done) with live items
- `/today` → Blocked, Moving, Stale, and Just-shipped sections
- Add an item from the Board header input → it appears immediately in the right column.

## Security note

RLS on the `TRK_*` tables is currently permissive with the anon key, so anyone with the
URL can read and write. That's fine for an internal MVP demo. Before wider sharing, add
Row Level Security policies (or a simple access gate) — tracked as a follow-up.
