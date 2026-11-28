# Debrief

Upload your company's interview evaluation sheet once. After each interview, talk for 2 minutes and get the sheet filled in, with the quote behind every rating and the criteria you didn't cover flagged.

Stack: Next.js on Vercel, Supabase (database + login), Claude API (reads sheets, fills them), OpenAI transcription (voice to text).

## How it works

1. **Set up a role**: title, job description (PDF, image or pasted text), and an evaluation sheet: a saved one, a new upload, or criteria suggested from the job description.
2. **Confirm the sheet**: Claude reads the upload into sections, fields and a rating scale; the interviewer fixes anything it got wrong.
3. **Record**: up to 3 minutes in the browser (typed notes as a fallback). Audio goes to the transcription API and is never stored.
4. **Fill**: Claude fills every field from the transcript and must quote the notes word for word. Our code (`checkEvidence` in `src/lib/ai.ts`) drops any quote that isn't in the transcript and marks that field "Needs your check".
5. **Review and export**: edit in place (autosaved), export PDF, copy as text, or create a read-only share link.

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
