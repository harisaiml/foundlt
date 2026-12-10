# FoundIt Engineering Audit and Implementation Plan

**Status:** Milestones 1–6 implemented and pushed; milestone 7 verification/deployment readiness remains
**Audit date:** 2026-12-10

## 1. Current architecture

- React 19, Vite 8, TypeScript 7, Tailwind CSS 4, Framer Motion, React Router, and Lucide.
- Supabase JS client configured from `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Supabase Postgres and Storage access is mostly in `src/services/reports.ts`.
- `api/match.ts` is a Vercel Edge API route that calls NVIDIA Nemotron and has a heuristic fallback.
- SQL schema and policies are in `supabase/migrations/001_initial_schema.sql`.
- UI routes cover discovery, report creation, report detail, and match exploration.
- Vercel configuration supplies the frontend build and API route configuration.

## 2. Repository state and existing functionality

- Git is clean on `main`, tracking `origin/main` at `3d149cd`.
- History contains eight focused commits from initialization through Vercel API configuration; no local changes were present during the audit.
- Existing working paths in code: Supabase report listing and detail retrieval, report insert, optional image upload, search/type/category filters, client validation, match request UI, server-side provider adapter, and a clearly marked heuristic fallback.
- Existing architecture should be retained; no dependency replacement is planned.
- No test, spec, Vitest, Jest, or Playwright files/configuration were found. Build/lint were not run during this audit.
- `.env` exists locally and is ignored by Git. Its values were not read. `.env.example` currently documents a mismatched NVIDIA variable.
- The actual remote Supabase schema, bucket privacy setting, policies, credentials, NVIDIA account/model availability, and deployed behavior could not be inspected from repository access. The checked-in migration and docs are the only evidence available here.
- A read-only Supabase REST probe has since confirmed the `reports` endpoint and expected report columns, plus the existence of `claims` and `match_suggestions`. Auth settings report email sign-up enabled with email confirmation required. The Storage bucket detail request returned HTTP 400, and RLS policies cannot be inspected through the anon key; no secrets or row data were printed.
- NVIDIA's current model catalog identifies `nemotron-4-340b-reward` as deprecated and as a response-grading reward model. Its chat-completions API reference lists `nvidia/nemotron-3.5-bolt-e4b`; the existing default should be replaced and non-streaming JSON behavior made explicit.
- The first production build revealed Tailwind v4 was not wired into Vite: its directives and `@apply` rules were emitted as CSS instead of compiled. The project also referenced brand/lost/found color utilities without defining a v4 theme palette.
- Vercel's current Vite SPA guidance requires an `index.html` fallback for client-side deep links; existing configuration only had a no-op API rewrite. Its docs also recommend setting environment variables in Project Settings instead of `vercel.json`.

## 3. Audit findings

### Security and data access

1. **Critical: anonymous report rows are editable by anyone.** The reports UPDATE policy accepts any row with `user_id IS NULL`; anonymous inserts set no user ID. Anonymous users can consequently update another anonymous report. There is no DELETE policy, so deletion is currently denied by RLS, but ownership-based management is not implemented.
2. **High: claim messages are public.** `claims` has a public SELECT policy and unrestricted anonymous INSERT. A message may contain contact details or other sensitive information; there is no authenticated reporter/requester authorization model.
3. **High: match endpoint trusts request data.** It accepts target and candidate contents from the browser, does not validate their field types/lengths or opposite report types, and does not fetch or authorize records itself. `candidate_ids` is sliced, but the raw body and `candidates` array are not bounded. Calls can trigger paid provider usage without rate limiting or authentication.
4. **High: Storage instructions and reads disagree.** Migration comments direct operators to create a private bucket, while the client calls `getPublicUrl()`. Private objects will not load from that URL. Storage upload/read policies are not included in the migration.
5. **Medium: claimed contact privacy is not implemented.** `mailto:` and `sms:` links have no recipient and do not create or notify on a claim. They expose no contact information, but also do not connect the parties.

### Product and reliability

6. **Medium: found-item CTA preselection is broken.** The UI links to `/create?type=found`, but `CreateReport` reads a route parameter; the form defaults to Lost.
7. **Medium: Cancel in the form submits it.** The Cancel button has no explicit button type and is inside the form, so its native type is submit.
8. **Medium: date validation is timezone-sensitive.** A `YYYY-MM-DD` value is parsed as UTC and compared to local midnight. In UTC+5, today can be treated as a future date.
9. **Medium: image upload can orphan objects.** The image uploads before the report insert; if the insert fails, the object remains. No cleanup/delete/replacement service exists.
10. **Medium: no user dashboard or authentication exists.** Current rows have nullable `user_id`; UI does not register/login/logout, show a session, or provide owner-specific edit/close/delete. This conflicts with the pasted product objective and expands the original MVP scope.
11. **Medium: AI suggestions are temporary and not reviewable.** Match records are present in SQL but the app does not persist suggestions or provide accept/reject/retry workflow. AI response parsing validates candidate IDs but does not deduplicate output, cap provider-returned matches to three, or robustly validate request payloads.
12. **Medium: requested discovery controls are incomplete.** There is no location/date filter, sort control, or pagination; only the first 50 reports are queried in Home and up to 100 in Matches. Search text is interpolated into a PostgREST `.or()` filter without escaping filter grammar characters.
13. **Low: visible dead interactions and misleading copy.** Navbar Search has no action. Hero and detail copy imply a private mutual contact workflow that is not implemented. README describes email/SMS contact and full AI matching as delivered.
14. **Low: accessibility and lifecycle gaps.** Image preview object URLs are not revoked when replaced/removed/unmounted. Several clickable controls have limited accessible labeling/state; card links wrap interactive content only in places where there are no nested controls today.

## 4. Scope and constraints

The pasted product prompt requests authentication, user dashboards, owned report management, persisted match review, and a recovery flow. The checked-in `AGENTS.md` defines a 90-minute MVP where Auth and a personal report view are optional and emphasizes approval before scope expansion or changing access rules. This plan treats the larger requested product as the target, while implementing in small approved milestones and preserving the existing stack. It does not authorize destructive live database operations, deployment, or commits by itself.

Before database work, inspect the live schema and Storage settings using an authorized Supabase connection. If unavailable, prepare additive migrations and report that live policies could not be verified; do not assume applying the initial migration is safe. Existing anonymous rows need an explicit compatibility treatment when ownership is introduced.

## 5. Proposed implementation sequence

Each milestone gets a focused diff, relevant verification, review, and its own commit only after it is complete. Stop for approval at any product/security decision that changes scope or data access.

### Progress log

- **Milestone 1 — completed:** corrected Lost/Found query preselection, form Cancel behavior, local date validation, preview URL cleanup, stale report search responses, search focus navigation, bounded/sanitized search input, generated image names, NVIDIA environment variable docs, and the deprecated model/default streaming behavior. Added Tailwind's official Vite plugin and defined the missing color theme; replaced deprecated `__dirname` use with `import.meta.dirname`. Updated Vercel SPA deep-link fallback and moved environment variable setup to Project Settings guidance. `npm run build` and `npm run lint` pass. The build still reports a large JavaScript chunk warning; no runtime/visual smoke test has been performed.
- **Milestone 2 — implemented locally:** added email/password registration, sign-in, sign-out, session restoration, password reset, route protection for report creation, owner IDs on new report rows, owner-scoped database update/delete policies, and authenticated per-user Storage write/delete paths. Removed public read/write policies from claims until the private recovery flow exists and stopped selecting `user_id` in public report service responses. Added migration `002_auth_ownership.sql` and setup notes. Build and lint pass. The live reports schema and Auth provider settings were checked read-only; Storage details and RLS behavior remain unverified, and the migration has not been applied.
- **Milestone 3 — implemented locally:** added owner-scoped report edit, close/reopen, and delete flows; moved image reads to expiring signed URLs; and made image replacement/deletion cleanup owner-scoped. New migration `003_private_report_images.sql` makes the bucket private, enforces the image MIME and size limits, and permits signed reads only for photos referenced by public reports. Build and lint pass. Live Storage/RLS behavior remains unverified and migrations 002–003 have not been applied.
- **Milestone 4 — implemented locally:** discovery now supports location/date filters, newest/oldest sorting, debounced search, and bounded pagination. Added an authenticated dashboard with profile name/password links, lost/found and active/closed filters, and paginated owner reports. Build and lint pass; full UI/DB behavior still needs a test account after the migrations are applied.
- **Milestone 5 — implemented and pushed:** matching now authenticates the caller, loads the target and bounded candidate set from Supabase, validates Nemotron output, persists/reuses suggestions, and records each report owner's private review. `/matches` is protected. Added migration `004_secure_match_suggestions.sql` and a server API TypeScript build check. Commits `6e95dfe`, `fe6be92`, and `4447762`; build and lint pass. Migration and `SUPABASE_SERVICE_ROLE_KEY` configuration are not applied to production.
- **Milestone 6 — implemented and pushed:** added authenticated private in-app requests, owner-only status review, requester/owner inbox, no email/SMS claims, migration `005_private_claim_handoff.sql`, and setup documentation. Commit `f41df2d`; build and lint pass. Migration and service-role configuration remain unapplied; live RLS behavior is not verified.

### Milestone 1 — Repair existing flows and runtime configuration

- Read `type` from query parameters; give all form buttons explicit types; fix date-only validation; revoke image preview URLs; cap/escape discovery search and handle request races.
- Correct `.env.example` and README so server-only `NVIDIA_API_KEY` is named accurately and never uses a Vite-prefixed secret.
- Align Vercel/local API runtime configuration with the actual supported platform behavior; verify provider model/endpoint against NVIDIA docs and available credentials before claiming AI support.
- Correct UI copy and remove dead navbar search or make it focus the home search.

### Milestone 2 — Safe authentication and ownership foundation

- Add Supabase Auth session context, registration, login, logout, password reset, route guards, and accessible error/loading states using the installed Supabase SDK.
- Define additive profile/ownership migration needs only after inspecting the remote schema. Enforce owner-scoped update/delete in RLS and keep public report fields separate from private profile/contact fields.
- Decide how to treat legacy rows where `user_id` is null; do not assign them to an account without a justified migration rule.
- Add profile and owner-report service methods.

### Milestone 3 — Report and image lifecycle

- Validate all report fields at the service boundary as well as in the UI.
- Implement create, detail, owner edit, close/reopen, and delete operations with status constraints and ownership checks.
- Select one coherent image access model: public images with explicit safe policies, or private images with signed URLs. Make bucket limits/policies documented and consistent.
- Clean up uploaded objects when database insertion fails; replace/delete images safely without deleting an object still referenced by a report.
- Add upload progress where supported and prevent duplicate submits.

### Milestone 4 — Discovery and dashboard

- Add location/date filters, newest sort, and pagination or incremental loading with bounded Supabase queries.
- Add a protected dashboard for profile, own lost/found reports, status, and management actions.
- Add clear empty/loading/error/retry states and confirm destructive actions.

### Milestone 5 — Secure AI matching and review

- Verify NVIDIA endpoint/model/response contract using current official documentation and configured credentials; keep credentials server-side.
- Move candidate retrieval and target validation server-side (or otherwise ensure the API uses trusted database records); validate auth/visibility, request size, field lengths, candidate count, opposite types, rate limits, timeout, and output schema.
- Persist deduplicated suggestions with constraints and review state; add safe retries and idempotency to prevent duplicate match records.
- Add match cards with report photos/details, cautious confidence/reasons, and accept/reject actions that only affect authorized records. Preserve an honestly labeled heuristic fallback.

### Milestone 6 — Safe recovery/contact workflow

- Implement an authenticated interest/claim request that stores minimal private data and is visible only to requester and report owner (or an explicitly authorized moderator).
- Provide owner notifications only if an existing supported notification channel is configured; otherwise present an honest in-app request inbox rather than claiming notifications were sent.
- Track pending/reviewed/closed or recovered status without equating a suggested match with verified ownership.

### Milestone 7 — Quality, documentation, and deployment readiness

- Add test tooling only if approved and absent dependencies are needed; cover validation, service behavior, API validation, RLS/storage policy cases, and core UI states. Prefer existing scripts/dependencies first.
- Run build, lint, available tests, and manual responsive checks; run authenticated/unauthorized Supabase checks only against an explicitly designated test project/data set.
- Update README, environment docs, architecture, migration/storage setup, AI limitations, deployment, and smoke-test instructions.
- Review staged diffs and secret status; create focused commits per approved milestone. Deploy only with explicit authorization and verify the deployed app before reporting success.

## 6. Database/API changes anticipated

Likely additive schema work after live inspection:

- User profile table keyed to `auth.users`, with private fields isolated from public report reads.
- Constraints/indexes for report ownership/status/date/type/category and bounded discovery queries.
- Match suggestions with both lost/found foreign keys, uniqueness, score/confidence, explanation, and review state; enforce that the referenced reports are opposite types.
- Private claim/interest records with requester and report-owner visibility policies.
- Storage object policies and a documented public or signed URL approach.

No migration should be applied until current remote objects and existing data have been checked. The browser must not choose trusted `user_id` values or authoritative match candidates.

## 7. Testing and verification strategy

- No automated test suite/config was found during the repository audit.
- Add focused unit tests for date/category/image validation, query encoding, match schema validation, confidence normalization, and auth/ownership service behavior.
- Exercise API request size/schema limits, forged IDs, mismatched types, provider failures/timeouts, malformed responses, and fallback labeling.
- Verify RLS as anonymous, authenticated owner, and different authenticated user; verify claim privacy and Storage reads/writes/deletes with a designated test project.
- Verify report create/list/detail/edit/close/delete, image lifecycle, dashboard, search filters, match persistence/review, and mobile/keyboard paths.
- Run the available npm build/lint commands and report their actual results. Do not use real user data for destructive integration checks.

## 8. Risks and dependencies

- Access to the existing Supabase project and permission to inspect its schema/policies are required to safely modify data access.
- Auth/password reset requires configured Supabase Auth providers, redirect URLs, and an email delivery setup.
- NVIDIA matching quality depends on confirming a currently supported generative model (the current default is `nvidia/nemotron-4-340b-reward`, which must be verified for this chat-completion use) and valid server-side credentials.
- Vercel Edge/API compatibility and environment variable behavior must be confirmed against the actual deployment target.
- Full authentication, dashboard, persistence, recovery, testing, and production readiness exceed the original 90-minute hackathon MVP; implementation should be staged and approved rather than compressed into one change.
- Real notification delivery, moderation, maps, and mobile/native support are not assumed in this plan.

## 9. Approval requested

Review the audit and approve or revise the proposed scope and sequence before application code, migrations, external services, or Git commits are changed. In particular, confirm whether authenticated ownership and dashboard features are approved despite their being optional in the existing `AGENTS.md`, and how existing anonymous reports should be handled.
