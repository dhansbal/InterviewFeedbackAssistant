# Debrief

Upload your company's interview evaluation sheet once. After each interview, talk for 2 minutes and get the sheet filled in, with the quote behind every rating and the criteria you didn't cover flagged.

Stack: Next.js on Vercel, Supabase (database + login), Claude API (reads sheets, fills them), OpenAI transcription (voice to text).

## How it works

Every account starts with ready-made roles, job descriptions and evaluation sheets (`src/lib/library.ts`), added the first time it opens the app.

1. **Pick a role** under "New debrief": its job description loads with it. Or add a new role and upload or paste its job description (PDF, image or text).
2. **Pick an evaluation sheet**: a saved one, an upload of your company's own sheet (Claude reads it into sections, fields and a rating scale), or criteria suggested from the job description. Every sheet can be edited.
3. **Record or type**: up to 3 minutes in the browser, or typed notes. A voice note is turned into text first (`/api/transcribe`) and the interviewer checks and fixes it. Audio is never stored.
4. **Fill**: Claude fills every field from the checked notes and must quote them word for word. Our code (`checkEvidence` in `src/lib/ai.ts`) drops any quote that isn't in the notes and marks that field "Needs your check".
5. **Preview and edit**: the filled sheet opens in the sheet's own layout. Switch to Edit to change any answer (autosaved), then export a PDF, copy as text, or create a read-only share link.

## Setup (about 15 minutes)

1. **Supabase**: create a project. In SQL Editor, run `supabase/schema.sql`. In Authentication > Users, add a demo user (email + password, "Auto confirm" ticked) and share its login privately with reviewers. There is no public demo button: every AI feature needs a signed-in account.
2. **API keys**: create an Anthropic API key and an OpenAI API key, and set a monthly spend limit on each.
3. **Local run**: copy `.env.example` to `.env.local`, fill it in, then:

   ```bash
   npm install
   npm run dev
   ```

4. **Deploy**: push to GitHub, import the repo in Vercel, add the same environment variables, deploy.
5. In Supabase > Authentication > URL Configuration, set the Site URL to your Vercel URL.

## Checks

```bash
npx tsx scripts/check-logic.ts   # evidence check + output schemas, no API calls
npm run build
```
