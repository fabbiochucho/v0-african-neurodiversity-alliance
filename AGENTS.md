# Rules for coding agents

Read these before changing ANDA. `docs/` has the detail.

- **Data:** every table has RLS. A new table needs RLS on and policies that check ownership (`auth.uid()` or `has_permission()`), never just "signed in". Signed-out visitors have no grants by default (migration 049): grant `anon` explicitly only for public content.
- **Admin:** every admin page, server action and API route checks a permission from `lib/admin/permissions.ts` through `requireStaff` / `staffForAction` / `staffForApi` (`lib/admin.ts`: staff role, 2FA, 30-minute idle) and records changes with `logAdminAction`. The audit log is append-only. Staff may only *view* a user's account read-only; never act as them.
- **Keys:** only `NEXT_PUBLIC_SUPABASE_ANON_KEY` may reach the browser. The service role key, payment, email, AI and cron secrets stay in server code; never put them in a `NEXT_PUBLIC_` variable.
- **Children and health:** profiles are often about children and their development. No ad pixels, session replay, or third-party SDKs that capture what people type. Analytics gets page paths only (`components/analytics.tsx`).
- **AI:** AI features need the person's consent (`docs/AI_BEHAVIOUR.md`). Chat starts with an "AI, not a person" notice. Never send surnames, dates of birth, documents or reports.
- **New vendor, script, SDK or font:** update the DPA register (`anda/DPA_REGISTER.md` in the private repo `fabbiochucho/neurodiversity-private`), the processors list in `app/privacy/page.tsx`, `docs/PRIVACY_DATA_FLOW.md` and the CSP in `lib/csp.ts` in the same PR, and bump `LEGAL_UPDATED`. Fonts stay self-hosted through `next/font`.
- **Accessibility:** build to WCAG 2.2 AA (see `/accessibility`).
- **Packages:** check every new package exists and is the one you meant before adding it. Commit the lockfile.
- **AI model licence:** the default model is Google Gemma 4 (Apache 2.0, no end-user notice needed). The consent screen (`PROVIDERS` in `lib/ai.ts`) and the privacy policy's AI section name it; change both if the model or provider changes. A Llama model would need "Built with Llama" shown again.
- **Legal text:** the DPO clause in `lib/dpo.ts` is verbatim and test-guarded; don't edit it.
- **Payments:** a plan is paid per period and never renews automatically. Don't add wording that says it does.
- **Database changes:** add a new numbered file in `scripts/` (never edit one that has been applied), make it safe to run twice, and add a check in `tests/db/` when it changes who can read or write. `scripts/apply.sh` applies what a database is missing and records it in `schema_migrations`; CI runs the same script.
