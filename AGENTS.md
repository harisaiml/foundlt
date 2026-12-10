# AGENTS.md — FoundIt

> Project instruction file for the AI coding agent.
> Read this file before changing code. Treat it as the source of truth for product scope,
> architecture, security, design, testing, and Git workflow.

## 1. Product definition

**Product name:** FoundIt  
**One-line description:** A focused lost-and-found platform that helps people reconnect lost items with the people who found them.

### Problem
Lost-and-found information is scattered across WhatsApp groups, social media posts, noticeboards, and informal conversations. Posts get buried, descriptions vary, and people have no reliable way to discover a possible match.

### Target users
- People reporting an item they lost.
- People reporting an item they found.
- A moderator or administrator reviewing reports and disputed claims.

### Core value
A user can publish a lost or found report, discover relevant reports, and receive AI-assisted possible-match suggestions. AI suggestions are leads, not proof of ownership.

### Product principle
Build a working, trustworthy lost-and-found workflow. Do not turn this into a generic social network, chatbot, or oversized marketplace.

## 2. Hackathon constraints and priorities

- Total build window: **90 minutes**.
- The finished project must be published to GitHub.
- The project must use at least two real Supabase features.
- NVIDIA Nemotron is the intended AI model/provider.
- Git history must show meaningful, feature-by-feature development. Do not make one giant final commit.
- Prioritize a reliable end-to-end demo over a large feature count.

### Priority order
1. Working report creation and browsing.
2. Real Supabase persistence.
3. Image upload using Supabase Storage.
4. AI-assisted matching using Nemotron.
5. Clear match review and safe contact/claim flow.
6. Visual polish, responsive behavior, README, and deployment.

If time becomes tight, cut optional features. Never fake a working feature.

## 3. Approved MVP scope

### Required features
1. **Report an item**
   - User chooses `Lost` or `Found`.
   - Required fields: item title, category, description, approximate location, and date.
   - Optional image upload.
   - Save the report to Supabase.
2. **Browse reports**
   - Show recent lost and found reports.
   - Filter by report type and category.
   - Search title, description, and location.
   - Show clear empty, loading, and error states.
3. **Item detail**
   - Display report details and image when available.
   - Do not expose private contact information publicly.
4. **AI possible-match suggestions**
   - For a lost report, compare it with found reports; for a found report, compare it with lost reports.
   - Use structured item information, not just title similarity.
   - Return a short explanation and confidence band.
   - Label results as **Possible match — verify with the reporter**.
5. **Claim/contact handoff**
   - Let a user express interest in a possible match.
   - Keep the initial MVP simple: a claim/request record or a safe contact handoff.
   - Do not reveal sensitive personal details or declare ownership automatically.

### Optional only if the MVP is stable
- Supabase Auth.
- Realtime updates for newly created reports.
- Moderator status controls.
- Duplicate-report warning.
- A simple “My reports” view.

### Explicitly out of scope
- Payments, subscriptions, chat system, social feed, follower system, native mobile app.
- Complex geospatial search or maps unless already available and quick to implement.
- Face recognition, identity recognition, or sensitive inference from photographs.
- Automatic ownership verification.
- Automatic public exposure of phone numbers, email addresses, student IDs, or other personal data.
- Any claim that AI can prove two reports refer to the same physical item.

## 4. Technical stack

Use the simplest maintainable implementation compatible with the existing repository.

Preferred defaults:
- Frontend: React + Vite + TypeScript.
- Styling: Tailwind CSS, if already configured or quick to add.
- Icons: Lucide.
- Motion UI: Framer Motion.
- Backend: Supabase.
- Database: Supabase Postgres.
- File storage: Supabase Storage.
- AI: NVIDIA Nemotron through a server-side integration.
- Deployment: Vercel or another platform that supports the chosen app.

Before adding dependencies, inspect `package.json` and the current codebase. Reuse existing libraries where reasonable. Do not replace a working stack without approval.

## 5. Architecture

Keep the architecture small and understandable.

Suggested separation:
- `src/components/` — reusable UI components.
- `src/pages/` — page-level screens.
- `src/lib/supabase.ts` — Supabase client.
- `src/lib/validation.ts` — input validation and shared schemas.
- `src/services/reports.ts` — report database operations.
- `src/services/matching.ts` — match request and result handling.
- `src/types/` — shared TypeScript types.
- `src/styles/` — global styles, if needed.
- `supabase/migrations/` — SQL migrations and policies.
- `prompts/features/` — feature implementation prompts and notes.

Do not create folders that have no actual use. Adapt this structure to the existing project rather than forcing a rewrite.

### Data flow
1. The user submits a report through the frontend.
2. Validate the data on the client for usability.
3. Persist report data in Supabase Postgres.
4. If an image is supplied, upload it to the designated Supabase Storage bucket and save its storage path.
5. When a user requests possible matches, retrieve a bounded set of opposite-type candidate reports.
6. Send only the minimum required report fields to the server-side Nemotron integration.
7. Validate the model's structured response before displaying it.
8. Save match suggestions where practical, or display them as clearly labeled temporary results if time does not permit persistence.

## 6. Supabase requirements

The MVP must use at least two real Supabase features. Preferred implementation:

### Feature A — Postgres Database
Create a `reports` table with fields similar to:

- `id`: UUID primary key.
- `report_type`: text constrained to `lost` or `found`.
- `title`: text, required.
- `category`: text, required.
- `description`: text, required.
- `location_text`: text, required.
- `incident_date`: date, required.
- `image_path`: text, nullable.
- `status`: text, default `open`, constrained to approved statuses.
- `created_at`: timestamp with time zone, default current timestamp.
- `updated_at`: timestamp with time zone, default current timestamp.
- `user_id`: UUID nullable only if the chosen MVP permits anonymous reports; otherwise reference the authenticated user.

Create a `match_suggestions` table only if it fits the time budget:
- `id`: UUID primary key.
- `lost_report_id`: UUID reference to a lost report.
- `found_report_id`: UUID reference to a found report.
- `score_band`: constrained text such as `low`, `medium`, `high`.
- `explanation`: short text.
- `created_at`: timestamp with time zone.

Create a `claims` table only if implementing the claim flow:
- `id`: UUID primary key.
- `report_id`: UUID reference to a report.
- `requester_id`: UUID, where authentication is enabled.
- `message`: short text.
- `status`: constrained text such as `pending`, `reviewed`, `closed`.
- `created_at`: timestamp with time zone.

Use SQL migrations checked into GitHub. Do not rely only on undocumented manual dashboard changes.

### Feature B — Supabase Storage
- Create a bucket for report images.
- Restrict accepted file types to safe image formats.
- Enforce a reasonable upload size limit.
- Use generated unique object names; do not trust user-supplied filenames.
- Store the object path in `reports.image_path`.
- Do not make the bucket public unless the product design and access policies explicitly require it.
- Never upload executable files or arbitrary documents.

### Optional Feature C — Supabase Realtime
If time permits, subscribe to report changes and update the report list without a full page refresh. Realtime is a bonus, not a substitute for database persistence.

### Security and Row Level Security
- Enable RLS on tables exposed through the Supabase client.
- Write policies that match the actual authentication model.
- If anonymous report creation is enabled for the demo, restrict insertable fields and prevent anonymous users from updating or deleting arbitrary reports.
- Do not create permissive `USING (true)` update/delete policies as a shortcut.
- Do not put the Supabase service-role key in frontend code.
- Document any intentionally simplified hackathon permissions in the README.
- Never expose private contact details in public report queries.

If a secure anonymous write policy cannot be implemented confidently in the time available, use Supabase Auth or a controlled server-side write path rather than weakening RLS blindly.

## 7. NVIDIA Nemotron integration

AI must perform a specific product task: **rank and explain possible lost/found item matches**.

### Inputs
Send only the fields needed for matching:
- report type,
- title,
- category,
- description,
- approximate location text,
- date,
- non-sensitive visual description if supplied by the user.

Do not send phone numbers, email addresses, account identifiers, or other unnecessary personal data.

### Matching behavior
- Compare a lost report against found reports, and vice versa.
- Consider category, distinctive item details, color/material/brand when explicitly described, location, and date.
- Do not treat generic overlap (for example, “black bag”) as a strong match by itself.
- Return a small number of candidates, ideally the top three.
- Explain which details overlap and which details are uncertain.
- Never say that a match is confirmed or that ownership is proven.

### Structured output
Prefer validated JSON with a schema equivalent to:

```json
{
  "matches": [
    {
      "candidate_report_id": "uuid",
      "confidence": "low",
      "reason": "Both reports mention a blue backpack near the library; the brand is not confirmed."
    }
  ]
}
```

Allowed confidence values: `low`, `medium`, `high`.

The server must:
- Keep the NVIDIA API key in a server-side environment variable.
- Validate and bound input length and candidate count.
- Handle timeouts, provider errors, malformed JSON, and empty results.
- Validate candidate IDs against the candidate set actually supplied to the model.
- Treat model output as untrusted data.
- Never execute model-generated code, SQL, URLs, or instructions.
- Provide a graceful fallback message if AI is unavailable.

Do not call the NVIDIA API directly from browser code. If a serverless function or Supabase Edge Function is used, keep secrets there. Do not invent an API endpoint or model identifier: verify the current NVIDIA API documentation and the available credentials before integration. If that cannot be verified during the event, isolate the provider adapter and continue with a clearly labeled non-AI fallback rather than pretending AI is connected.

## 8. UI/UX direction

The product should feel like a credible, focused utility, not a generic AI dashboard.

### Design principles
- Clear hierarchy and readable typography.
- Calm, trustworthy visual language.
- Strong contrast and accessible text sizes.
- Consistent spacing and restrained color use.
- Mobile-first responsive layouts.
- Clear distinction between `Lost` and `Found` reports.
- Use real report data in the interface.
- Avoid excessive gradients, glassmorphism, glowing borders, decorative charts, and unnecessary animation.
- Use concise, human labels. Avoid AI-generated marketing filler.

### Required screens
1. Home / report discovery.
2. Create report form.
3. Report detail.
4. Possible matches.
5. Minimal moderator or report-management view only if time allows.

### Interaction requirements
Every visible primary button must work. Include:
- loading states,
- empty states,
- validation messages,
- success feedback,
- recoverable error messages,
- confirmation before destructive actions.

Do not use placeholder buttons or fake progress indicators.

## 9. Validation and reliability

Validate all user input before database writes:
- Trim strings.
- Enforce maximum lengths.
- Require the core fields.
- Validate report type and category against allowed values.
- Validate date format and reasonable date bounds.
- Validate image MIME type and file size.
- Escape or safely render user-provided text; never inject it as HTML.

Use TypeScript types for database records and service responses. Handle Supabase errors explicitly. Avoid broad `any` types unless there is a documented reason.

## 10. GitHub workflow — mandatory

The repository must show feature-by-feature progress. Never implement the entire app and push one giant commit.

### Required process
For every milestone:
1. Read this file and the approved feature plan.
2. Implement only the next approved feature.
3. Run the relevant check or manual test.
4. Review `git diff` and `git status`.
5. Ensure no secrets, `.env` files, generated junk, or unrelated changes are staged.
6. Create one focused commit.
7. Push that commit to the GitHub branch.
8. Report the commit hash and test result before moving on.

Do not start the next feature until the current milestone has been reviewed.

### Suggested commit sequence
Adapt names to the actual work. Do not create empty commits just to match this list.

1. `chore: initialize FoundIt project`
2. `docs: add project agent instructions and implementation plan`
3. `feat: build responsive FoundIt interface`
4. `feat: add Supabase report persistence`
5. `feat: add report image uploads`
6. `feat: implement lost and found browsing`
7. `feat: add Nemotron-assisted item matching`
8. `feat: add possible match review flow`
9. `fix: improve validation and error handling`
10. `docs: document setup and deployment`

If Realtime or Auth is implemented, give it its own focused commit.

### Git safeguards
- Never force-push.
- Never rewrite or squash the required feature history.
- Never use `git add .` blindly. Inspect and stage specific files or review the complete staged diff.
- Never commit secrets.
- Keep the default branch history readable.
- If a commit fails, diagnose and fix the issue; do not bypass hooks without a clear reason.

## 11. Testing and definition of done

A feature is complete only when:
- Its intended user flow works.
- Data persists correctly where persistence is required.
- Loading, empty, success, and error states are handled where relevant.
- Existing features still work.
- No critical browser console errors remain.
- The relevant build, lint, and test commands pass when available.
- The change has been reviewed in `git diff`.
- A focused Git commit has been pushed.

### MVP end-to-end acceptance test
1. Open the app.
2. Create a lost-item report.
3. Confirm it appears in the report list after refresh.
4. Upload an image and confirm it displays from Supabase Storage.
5. Create a corresponding found-item report.
6. Request AI possible matches.
7. Confirm the suggestion names the correct candidate and provides a cautious explanation.
8. Confirm the UI labels it as a possible match, not a verified match.
9. Test an invalid form and an AI/provider failure.
10. Open the deployed app and repeat the essential flow.

Do not claim a test passed unless it was actually run.

## 12. 90-minute execution plan

Treat the time limits as targets, not permission to skip security or verification.

- 0–8 min: inspect environment, initialize project, configure Git.
- 8–15 min: finalize `AGENTS.md`, architecture and feature plan.
- 15–30 min: build the essential UI and report form.
- 30–45 min: implement Supabase database persistence and RLS.
- 45–55 min: implement image upload with Storage.
- 55–68 min: implement Nemotron matching through a server-side adapter.
- 68–77 min: connect possible-match results and handle failures.
- 77–85 min: test the full demo, fix critical bugs, deploy.
- 85–90 min: verify GitHub history, README, deployment URL and demo path.

If the schedule slips:
1. Keep report creation and browsing.
2. Keep real Supabase persistence.
3. Keep one additional real Supabase feature (Storage is preferred).
4. Keep the AI matching feature only if it can be integrated safely and honestly.
5. Cut optional Auth, Realtime, claims, moderation, and decorative features before cutting core reliability.

## 13. Agent operating procedure

Before each coding task:
- Inspect the current repository and relevant files.
- State the exact feature being implemented.
- Identify files expected to change.
- Identify any database migration or environment variable required.
- Do not modify unrelated features.

After each coding task:
- Summarize what changed.
- List commands and tests actually run, with their results.
- List any known limitation or unfinished work.
- Show the Git diff summary.
- Wait for explicit approval before starting the next feature or creating/pushing a commit if the user has not already authorized that milestone.

### Approval gates
The human developer owns product decisions, scope changes, security trade-offs, and commit approval. Ask before:
- adding a new major dependency,
- changing the approved stack,
- weakening RLS or authentication,
- exposing or changing data access,
- expanding the MVP,
- replacing a working implementation,
- proceeding to the next feature when approval is required.

## 14. Truthfulness

- Do not invent completed work, test results, deployment URLs, API behavior, or Git commits.
- Do not describe mock data as live Supabase data.
- Do not describe a heuristic fallback as Nemotron AI.
- Do not claim a match is verified.
- If something cannot be completed within the hackathon, state the limitation and preserve a working product.

**Primary objective:** Ship a small, polished, honest, end-to-end FoundIt demo with real Supabase functionality, a meaningful Nemotron use case, and a clear feature-by-feature GitHub history.