# GitHub Feature-by-Feature Development Protocol

## Objective
Develop and publish this project to GitHub incrementally. Every completed feature must have its own meaningful Git commit and be pushed to the remote repository.

## Mandatory development cycle (every feature)
1. Read AGENTS.md.
2. Identify the next feature in the approved implementation plan.
3. Inspect existing codebase and Git status.
4. Implement ONLY that feature.
5. Run relevant tests and verify functionality.
6. Review all changes using `git diff`.
7. Check for secrets, unrelated files, unfinished code.
8. Stage only relevant files.
9. Create a meaningful commit.
10. Push to GitHub.
11. Report commit hash and verification results.
12. Wait for approval before starting the next feature.

Never combine multiple independent features into one commit.

## Suggested commit roadmap
- `chore: initialize FoundIt project`
- `docs: add project engineering guidelines`
- `feat: build responsive application layout`
- `feat: implement lost and found reporting`
- `feat: integrate Supabase database`
- `feat: add Supabase storage uploads`
- `feat: implement report browsing and filters`
- `feat: integrate NVIDIA Nemotron matching`
- `feat: add AI-powered match suggestions`
- `fix: improve form validation and error handling`
- `docs: update setup and deployment guide`

## Commit message standards
Use Conventional Commits: feat, fix, chore, docs, refactor, test. Short, specific, descriptive.

Good: `feat: add lost item submission form`  
Bad: `update`, `final changes`, `all work done`

## Git safety rules
- Never force-push. Never squash/amend/rewrite feature history.
- Never blindly `git add ..`. Never commit `.env` or API keys.
- Never claim a push succeeded without verifying.

## Feature completion checklist
- Implementation complete; functionality tested.
- Existing functionality still works. No critical errors.
- No secrets staged. Git diff reviewed. Only relevant files staged.
- Commit message accurate.

## Reporting after each feature
Feature / Implementation / Files modified / Testing / Git commit hash / GitHub push status / Remaining issues — then STOP and wait for approval.
