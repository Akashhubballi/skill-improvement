# SkillCoach — AI Interview & Skill-Gap Coach

Pick a target role → answer 4 AI-generated interview questions → get an honest
readiness score, strengths, gaps, and a 3-step learning path. Built for the
"Skill Development" hackathon theme.

## 1. Run it locally (5 minutes)

```bash
npm install
cp .env.example .env.local
# open .env.local and paste your Gemini API key
npm run dev
```

Open http://localhost:3000 — try the full flow once before deploying.

**Get a free API key (no credit card required):**
1. Go to https://aistudio.google.com/apikey
2. Sign in with any Google account
3. Click **Create API key**
4. Copy it and paste into `.env.local`:
   ```
   GEMINI_API_KEY=your_key_here
   ```

This uses Gemini 2.5 Flash, which is genuinely free with generous rate
limits (1,500 requests/day) — plenty for a hackathon demo. No billing setup
needed.

## 2. Deploy to Vercel (10 minutes)

1. Push this folder to a new GitHub repo:
   ```bash
   git init
   git add .
   git commit -m "SkillCoach MVP"
   gh repo create skillcoach --public --source=. --push
   ```
   (No `gh` CLI? Create an empty repo on github.com, then
   `git remote add origin <url> && git push -u origin main`.)

2. Go to https://vercel.com/new, import the repo, click **Deploy**.

3. **Critical step** — add your API key so the deployed app can call Gemini:
   Vercel dashboard → your project → **Settings → Environment Variables**
   → add `GEMINI_API_KEY` = your key → redeploy.

4. Open the live `.vercel.app` URL and run the full flow there — not just
   locally — before you submit. A working local demo and a working
   deployed demo are not the same thing.

## How it works

- `app/page.jsx` — the entire user flow as one state machine: role input →
  questions → answers → results.
- `app/api/generate-questions/route.js` — sends the role to Claude, asks for
  4 interview questions back as JSON.
- `app/api/evaluate/route.js` — sends the Q&A pairs to Claude, asks for a
  score, strengths, gaps, and a learning path back as JSON.
- No database — this MVP is stateless by design to keep it fast to ship.
  See "Fast follow-ups" below for how to add persistence if you have time
  left.

## If you have 1-2 extra hours: fast follow-ups

- **Persistence**: add a Supabase project (free tier), insert a row into a
  `sessions` table at the end of `handleSubmitAnswers` so users can see
  history. This is the single highest-value addition for judges if you have
  time.
- **Multiple roles / comparison view**: let users retry and see score
  trend over attempts (ties directly into "skill development over time").
- **Regional language toggle**: add a language dropdown and pass
  `Respond in {language}` into the prompts — cheap way to strengthen the
  accessibility/social-impact angle.

## Troubleshooting

- **"Failed to generate questions"** → check `GEMINI_API_KEY` is set
  correctly in `.env.local` (local) or Vercel env vars (deployed). Also
  restart `npm run dev` after adding/changing the key — env files are only
  read at server startup.
- **Blank/broken deploy** → check the Vercel build logs tab; almost always
  a missing env var, not a code issue.
- **Model returned unexpected format** → rare; the prompts already force
  JSON-only output. If it recurs, just click "Try another role" and retry.
- **Rate limited (429)** → free tier allows 15 requests/minute and 1,500/day
  per Gemini 2.5 Flash — wait a few seconds and retry if you hit this during
  heavy testing.
