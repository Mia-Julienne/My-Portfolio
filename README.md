# Mia's Services

Personal portfolio for Gwanmesia Emma Julienne Bidmia, built with the existing Next.js App Router, React, TypeScript, and Tailwind CSS architecture. It includes Home, About, Projects, Contact, and Feedback pages, with English, French, German, Dutch, and Spanish translations.

## Local setup

Requirements: Node.js 20.9 or later and npm.

```powershell
npm install
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm run dev
```

Add credentials to `.env.local` only after checking that you are not replacing an existing file. `.env.local` is ignored by Git. `.env.example` contains names and blank placeholders only.

## Contact email

Configure these server-side environment variables when enabling the contact form:

| Variable | Value |
| --- | --- |
| `SMTP_HOST` | SMTP server, such as `smtp.gmail.com` |
| `SMTP_PORT` | SMTP port, commonly `587` |
| `SMTP_SECURE` | `false` for port 587; use `true` with port 465 |
| `SMTP_USER` | Account used to authenticate |
| `SMTP_PASS` | SMTP password or provider app password |
| `SMTP_FROM` | Sender address |
| `CONTACT_TO_EMAIL` | Inbox for portfolio inquiries |
| `CONTACT_SEND_CONFIRMATION` | Optional visitor confirmation: `true` or `false` |

SMTP credentials remain server-only. Automated tests use mocked SMTP and never send email.

## Search and social metadata

Set `NEXT_PUBLIC_SITE_URL` to the exact HTTPS origin used for production (for example, your own configured domain, with no path). Do not use a preview URL as the production canonical origin. This single setting controls canonical URLs, absolute Open Graph/Twitter image URLs, JSON-LD URLs, and the sitemap's public URLs. Without it, canonical links and absolute social-image metadata are omitted, and the sitemap has no entries rather than publishing an assumed domain. Set it in the deployment build environment and rebuild after configuring it.

The five public pages have distinct English titles and descriptions. The generated `/api/seo-image` portfolio sharing image is a branded 1200 × 630 PNG. API endpoints and downloadable CV documents return `X-Robots-Tag: noindex, nofollow`; the sitemap lists only Home, About, Projects, Contact, and Feedback.

The language selector currently saves a client-side preference and does not provide locale-specific URLs. Search engines therefore receive the English server-rendered page at each route. No `hreflang` alternatives are emitted because there are no separate indexable French, German, Dutch, or Spanish URLs yet. Add locale-specific routes and server-rendered translations before publishing language alternates.

## Feedback database (Supabase/PostgreSQL)

Configure these Supabase variables:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public publishable key for public feedback reads |
| `SUPABASE_SECRET_KEY` | Server-only secret key for feedback writes and database rate-limit calls |
| `FEEDBACK_RATE_LIMIT_SECRET` | Private random secret used to hash request addresses |

`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are public values and are safe to include in browser bundles. This project currently uses the publishable key only through the server-only Supabase utility for public feedback reads. `SUPABASE_SECRET_KEY` and `FEEDBACK_RATE_LIMIT_SECRET` must remain server-only. Generate the rate-limit secret locally, for example:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

The Supabase URL must be an HTTPS origin with no path, query, credentials, or
fragment. HTTP is accepted only for localhost development. `SUPABASE_SECRET_KEY`
is used only in server routes and must never be copied into browser code.

### Apply the database migrations

Apply the migrations in order:

1. [`20261217000000_create_portfolio_feedback.sql`](./supabase/migrations/20261217000000_create_portfolio_feedback.sql) creates the original feedback table and PostgreSQL-backed rate limiter.
2. [`20261217090000_publish_feedback_immediately.sql`](./supabase/migrations/20261217090000_publish_feedback_immediately.sql) is the previous immediate-publication migration.
3. [`20261218000000_restore_pending_feedback.sql`](./supabase/migrations/20261218000000_restore_pending_feedback.sql) restores approval_status, pending submissions, and approved-only public reads.
4. [`20261218010000_fix_feedback_timestamps.sql`](./supabase/migrations/20261218010000_fix_feedback_timestamps.sql) fixes PostgreSQL timestamp variable resolution in the rate-limit and submission functions.
5. [`20261218020000_fix_feedback_public_view.sql`](./supabase/migrations/20261218020000_fix_feedback_public_view.sql) recreates the approved-only public view so publishable-key reads work without exposing email.
6. [`20261218100000_create_portfolio_cms.sql`](./supabase/migrations/20261218100000_create_portfolio_cms.sql) adds an isolated CMS schema foundation. It does not seed content, alter feedback, create Storage buckets, or switch public pages to database content.
7. [`20261218110000_add_project_technologies.sql`](./supabase/migrations/20261218110000_add_project_technologies.sql) adds the project technology list required by the admin editor.
8. [`20261218120000_create_admin_notifications.sql`](./supabase/migrations/20261218120000_create_admin_notifications.sql) adds a private notification table and feedback insert/status triggers. It requires the feedback table and the CMS migration to exist first.
9. [`20261218130000_create_career_gallery_and_cms_notifications.sql`](./supabase/migrations/20261218130000_create_career_gallery_and_cms_notifications.sql) adds the career-gallery tables and private CMS-change notification triggers. It requires the CMS and notification migrations to exist first.
10. [`20261218140000_complete_cms_workflows.sql`](./supabase/migrations/20261218140000_complete_cms_workflows.sql) adds contact-message idempotency and spam status, contact status notifications, and private SEO/translation notification routing. It depends on the CMS notification and site-settings tables from steps 6, 8, and 9.

If the database has no feedback migrations yet, apply the pending migration, timestamp fix, and public-view fix. If the first two migrations were already applied, apply the third, fourth, and fifth. If the pending migration was already applied, apply the fourth and fifth. Before using `npx supabase db push`, compare local and remote migration history and review every pending migration; the command applies all pending local migrations, including the CMS foundation. In the Supabase Dashboard SQL Editor, run only the migrations confirmed as appropriate for the existing schema.

The prior project handoff records step 9 (`20261218130000`) as not applied remotely; step 10 (`20261218140000`) was created locally in this phase and has not been applied. Remote status for all other migrations is unverified. Confirm the live migration ledger, current schema, RLS policies, and legacy feedback archive before manual application. Apply step 9 only after the CMS/notification foundation, and step 10 only after step 9. Do not apply migrations blindly or use `supabase db push` without reviewing every pending migration. The existing public pages continue to use their current TypeScript content sources; the CMS and notification work does not switch public page content to the database.

New feedback is stored with `approval_status = 'pending'` and is not visible on the homepage until it is changed to `approved`. Existing feedback records from the immediate-publication migration are preserved and marked approved by the forward migration so existing public feedback remains visible. Anonymous visitors can read only the fields in `portfolio_feedback_public` (`id`, `name`, `message`, `rating`, and `created_at`); email is not part of that view. Anonymous direct writes to the table are not allowed: the server API validates each submission, uses a honeypot and PostgreSQL-backed rate limiter, and checks for recent duplicates.

The homepage reads feedback dynamically, and a successful API submission invalidates `/`. The complete feedback migration chain appropriate to the existing database must be applied before feedback submissions are enabled. Do not treat database publishing as verified until an actual submission has been checked against the configured project.

## Feedback administration

Configure these server-only environment variables to enable `/admin`:

| Variable | Purpose |
| --- | --- |
| `ADMIN_PASSWORD` | Password used to sign in to feedback moderation |
| `ADMIN_SESSION_SECRET` | Server-only secret used to sign and verify administrator sessions |

Generate a session secret locally, for example:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Choose a strong administrator password and keep both values outside browser/client environment variables. The session is stored in an HttpOnly, SameSite cookie, expires after eight hours, and state-changing operations require a same-origin request and matching CSRF token. Sign in at `/admin/login`; feedback moderation is at `/admin/feedback` inside the dashboard.

The admin feedback inbox reads pending, approved, rejected, or all records from the existing feedback table. Feedback stays pending until an administrator approves it. The notification-center API and authenticated server-sent-event stream require the new notifications migration. The stream polls privately on the server every five seconds; the browser receives notifications through the authenticated stream and EventSource reconnect behavior. This is not a Supabase Realtime subscription, and it has not been tested with two live administrator sessions.

The CMS currently exposes protected management routes for projects, About and journey entries, achievements, services, skills, media, site settings, and career-gallery items, as well as dedicated contact, homepage, translation, and SEO workflows. They require the CMS migrations and the server-side `SUPABASE_SECRET_KEY`. Public portfolio routes still read their original TypeScript content and are not changed by CMS edits.

The protected CMS includes a homepage content editor, five-language translation editor, dedicated SEO draft editor, and contact-message inbox. The homepage editor's “Preview saved CMS copy” link opens `/admin-preview/homepage`, which requires the administrator session and renders the existing homepage components with saved CMS translations. The preview has an explicit draft notice; it does not change public rendering, use unsaved editor text, or publish CMS data. Homepage, translation, and SEO saves remain private CMS drafts: public pages still use their reviewed TypeScript dictionaries and existing SEO helpers. Translation editing starts from the actual source dictionaries, validates their structure, and never machine-generates translations. The SEO editor keeps canonical URLs blank by default and does not invent a production domain or accept arbitrary structured data. Contact submissions are persisted before SMTP delivery; the form reports failure if persistence fails, and its UUID idempotency key prevents duplicate records or repeated accepted email delivery on retries. Messages are private, paginated, searchable, and managed through `/admin/messages`; replying opens the administrator's mail client without exposing SMTP credentials.

CMS JSON API requests are streamed with a 128 KiB byte limit. Media uploads are bounded before multipart parsing to the 8 MiB image limit plus multipart overhead.

The existing server-side authenticated SSE notification stream remains privately polled rather than database-native realtime. Database notifications include feedback, CMS changes, contact status, translation drafts, and SEO drafts, with dedicated links for the translation and SEO sections. Notification triggers and unread counts require the migrations above and have not been verified against the live database. No new environment variables were introduced for these workflows; contact rate limiting reuses the configured `FEEDBACK_RATE_LIMIT_SECRET` and existing service-role rate-limit function.

### Supabase Storage for CMS media

The upload interface uses the private `portfolio-media-staging` bucket and uploads only JPEG, PNG, and WebP files up to 8 MiB. Create this bucket manually in Supabase Storage with a private visibility setting, an 8 MiB file limit, and the same three MIME types. Do not add browser write policies: uploads are authorized by the server-side admin session and use the server-only secret key. Existing `public/` portfolio assets are not imported, overwritten, or deleted by the media interface. SVG uploads are intentionally unsupported until a sanitizer is introduced.

The admin media screen and upload endpoint are prepared for this bucket. Uploads and CMS queries have not been tested against the live project; a missing bucket or unapplied migration is reported as an error rather than treated as success. No new environment variables are required.

### Career gallery media

The Career Gallery accepts an existing CMS image asset or an externally hosted YouTube/Vimeo video URL. Video uploads are deliberately not supported. Use the existing protected image upload flow for images and optional video posters; it validates JPEG, PNG, and WebP content up to 8 MiB and creates a unique object name in the private staging bucket. The About narrative and existing portfolio content remain on their original TypeScript sources; the new gallery renders only published CMS gallery items and stays hidden if none are available. Private staging images use short-lived signed URLs, while public-bucket assets use their configured public URLs. Video embeds are restricted to `youtube-nocookie.com` and `player.vimeo.com` by the Content Security Policy.

The new gallery migration creates only database tables, policies, and server-side notification triggers. It does not create Storage buckets or change Storage policies. Review the remote migration ledger and current schema before manually applying the new migration; never run `supabase db push` without reviewing every pending migration. Do not add anonymous table access or browser write policies.

Before enabling notifications, review the remote migration ledger and apply `20261218120000_create_admin_notifications.sql` only after confirming the preceding feedback and CMS schema are present. Apply the gallery/expanded-notifications migration only after that. Then verify feedback persistence and admin visibility, confirm the visitor response, and test delivery with two separate authenticated administrator browser sessions. Do not widen RLS or add anonymous policies to make the stream work.

## Tests and checks

Automated tests mock SMTP and Supabase. They do not send real email or create database feedback.

```powershell
npm test
npm run lint
npx tsc --noEmit
npm run build
npm audit --audit-level=moderate
```

For browser verification, check 360, 390, 768, 1024, and 1440 pixel widths, both themes, all five languages, keyboard form interactions, and system/accessibility reduced-motion settings. The current phase has not tested the authenticated dashboard or two-session notifications; no authorized authenticated admin session or live Supabase verification was available.

## Deployment

Deploy with a Node.js runtime supported by the installed Next.js version. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the build environment, and configure `SUPABASE_SECRET_KEY`, `FEEDBACK_RATE_LIMIT_SECRET`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, and SMTP variables in server-side runtime settings. Review and apply only the migrations required by the verified remote schema before enabling feedback, CMS writes, or notifications; create the private Storage bucket separately if uploads are needed. Redeploy after changing environment variables. Do not copy `.env.local` into the repository or deployment bundle.

### Vercel setup

Vercel does not require a custom `vercel.json` for this project; it will detect Next.js from `package.json`.

Before a preview or production deployment:

1. Install the Vercel CLI if needed: `npm i -g vercel`.
2. Run `vercel link` from the project directory and choose the intended Vercel project.
3. Configure the environment variable names listed in `.env.example` in the Vercel project.
4. Set `NEXT_PUBLIC_SITE_URL` to the exact HTTPS production origin before the production build.
5. Use `vercel` for a preview deployment or `vercel --prod` only after the production environment and Supabase feedback settings are verified.

The public portfolio does not require the five CMS migrations to build or render. CMS tables may remain unavailable; public projects, services, skills, journey content, and career-gallery fallback behavior will continue to use the existing static implementation or existing real data where already implemented.
