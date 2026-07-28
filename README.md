# Onboarding Skeleton

A lean, AI-friendly "hello world" skeleton for the company. It runs on your laptop in one command
and deploys to a public URL with zero config. This is the base we ship everything else on top of.

**Live deploy:** _(added after first deploy — see the AGU-2 issue comment for the URL)_

---

## Stack (and why)

| Choice | Why |
|---|---|
| **Next.js (App Router) + TypeScript** | One framework for UI **and** API routes. Huge community, so AI coding tools know it well. TypeScript catches mistakes before they ship. |
| **React 19** | Ships with Next; nothing extra to wire up. |
| **Vercel** | `git push` → live URL. No servers to manage. Free tier covers us today. |
| **GitHub Actions CI** | Every push/PR is type-checked and built before it can merge. |

We deliberately **did not** add a database, auth, containers, or a heavyweight AI framework yet —
see [Cost & time trade-offs](#cost--time-trade-offs). The skeleton is intentionally boring so it
stays fast to change.

---

## Run it locally

Requires **Node 20+** ([nodejs.org](https://nodejs.org)).

```bash
npm install
npm run dev
```

Open **http://localhost:3000**. You should see the hello page.

Other commands:

```bash
npm run build      # production build (what CI runs)
npm run start      # serve the production build
npm run typecheck  # TypeScript check, no compile output
```

### Endpoints

- `GET /` — the hello page
- `GET /api/health` — `{ "status": "ok", ... }` (used by monitors / CI smoke test)
- `GET /api/echo?message=hi` — returns `{ "echo": "hi" }`
- `POST /api/echo` with `{ "message": "hi" }` — same, via JSON body

---

## Deploy

The hosted target is **Vercel**. Two ways to ship:

1. **Automatic (recommended):** connect this GitHub repo to a Vercel project once. After that, every
   push to `main` deploys to production and every PR gets a preview URL. No extra steps.
2. **Manual:** `npx vercel` (preview) or `npx vercel --prod` (production) from your machine.

There is nothing to configure — Vercel detects Next.js automatically.

---

## Adding AI

The `/api/echo` route is the seam where model calls go. To add the Vercel AI SDK:

```bash
npm install ai @ai-sdk/openai
```

Then in `app/api/echo/route.ts`:

```ts
import { generateText } from "ai";
import { openai } from "@ai-sdk/openai";

const { text } = await generateText({ model: openai("gpt-4o-mini"), prompt: message });
return NextResponse.json({ reply: text });
```

Set `OPENAI_API_KEY` (or an Anthropic key with `@ai-sdk/anthropic`) as an environment variable —
locally in `.env.local`, and in the Vercel project settings for production. **Never commit keys.**

---

## Cost & time trade-offs

Flagged up front so we adopt heavyweight infra only when a real need shows up:

- **No database yet.** Adding one (Vercel Postgres, Supabase, Neon) is ~30 min when we have data to
  store. Free tiers exist. Skipping it keeps the skeleton dependency-free.
- **No auth yet.** Add Clerk/Auth.js when we have real users. ~1–2 hrs.
- **No containers / Kubernetes.** Vercel serverless covers us to meaningful scale. Containers would
  add ops burden with no benefit today. Revisit only for long-running/background workloads.
- **Vercel free tier** is fine for a skeleton and early product. Production traffic or team seats
  move us to Pro (~$20/user/mo). No cost until then.
- **AI SDK not installed yet** — it needs a paid model API key. Left out so the skeleton builds and
  deploys with zero secrets. One `npm install` away (see above).

Bottom line: this costs **$0** to run today and stays cheap until we have paying-customer reasons to
grow it.

---

## Repo layout

```
app/
  layout.tsx        # root layout
  page.tsx          # hello page
  api/health/route.ts
  api/echo/route.ts # AI seam
.github/workflows/ci.yml
```
