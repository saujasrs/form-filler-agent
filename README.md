# OneForm

OneForm is a hackathon MVP for the magic moment:

> Fill one customer profile once, then automatically populate many external forms.

The prototype uses Next.js 15, TypeScript, Tailwind CSS, Prisma, SQLite, Playwright, and the OpenAI API. SQLite is the default so the demo is fast to run locally; Prisma keeps the data layer ready for PostgreSQL later.

## Project Architecture

- **Next.js App Router UI**: dashboard, master form, mapping controls, automation runs, metrics, and local demo target forms.
- **Prisma data layer**: customer profiles, target forms, field mappings, and automation run logs.
- **Playwright automation**: opens target pages, fills mapped fields, optionally stops before submission, and captures screenshots.
- **AI mapping service**: extracts target form fields, sends them to OpenAI when `OPENAI_API_KEY` is present, and falls back to deterministic heuristic mapping when it is not.
- **Demo target portals**: three local lender forms under `/demo/forms/*` with intentionally different field names.

## Folder Structure

```txt
oneform/
  prisma/
    schema.prisma          # Database schema
    seed.ts                # Demo customer, target forms, mappings
  public/screenshots/      # Playwright run screenshots
  scripts/
    prepare-db.mjs         # Pre-creates SQLite file for local setup
  src/
    app/
      api/                 # Dashboard, profile, form, mapping, automation APIs
      demo/forms/          # Mock lender portals
      globals.css
      layout.tsx
      page.tsx
    components/
      oneform-dashboard.tsx
    lib/
      ai-mapping.ts        # OpenAI + heuristic mapping
      automation.ts        # Playwright extraction and filling
      master-fields.ts
      prisma.ts
      url.ts
      validation.ts
```

## Database Schema

- `CustomerProfile`: the single master form data.
- `TargetForm`: a configurable external form URL and submit mode.
- `FieldMapping`: maps a canonical field like `firstName` to a target field like `borrower_fname`, with confidence and approval state.
- `AutomationRun`: status, logs, screenshots, fields filled, duration, and time-saved metrics.

## Local Setup

```bash
npm run setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

If you want OpenAI-backed mapping suggestions, set `OPENAI_API_KEY` in `.env`. Without it, the MVP still works using the built-in heuristic mapper.

## Demo Flow

1. Open the dashboard.
2. Use the seeded `Maya Patel` profile or create a new master profile.
3. Review the three seeded lender target forms.
4. Click `Map` on a target form to extract fields and generate mapping suggestions.
5. Click `Approve` if any mappings are pending.
6. Click `Run` to launch Playwright.
7. Watch status update, metrics increase, and a screenshot appear in Automation Runs.

## Useful Commands

```bash
npm run dev       # Start the Next.js app
npm run build     # Production build
npm run lint      # Lint
npm run db:push   # Sync Prisma schema to SQLite
npm run db:seed   # Seed demo data
```

## Notes

- The default target forms are local pages so a hackathon demo does not depend on third-party portals.
- Automation stops before submission by default.
- Screenshots are written to `public/screenshots`.
- Estimated time saved is currently `12 seconds x fields filled`, which is intentionally simple and demo-friendly.
