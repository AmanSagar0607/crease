# Developers relocation — Phase 1

The main sidebar now reads:

- Home
- Projects
- Project: <name>: Analytics, Domains
- Project: Integrations, Settings
- Developers: Installation, APIs, Logs, API reference (external)
- Resources: Docs
- Account footer

Developers is hidden until a project is selected. Navigation keeps existing sidebar, drawer, icons, active styles and project context. APIs shows a labelled dot only when the existing overview explicitly reports a missing crawler key. No failure or invalid-key state is inferred from inactivity.

## Routes and components

- `HomeDashboard.tsx`: Developers navigation, project-scoped rendering, breadcrumb and status dot.
- `DashboardView.tsx`: existing Installation renderer and redirects from internal Installation actions; Settings links Project ID to APIs.
- `developers/DeveloperApis.tsx`: owner-project context, Keys/Endpoints URL tabs, focused anchors, existing crawler log entry point.
- `developers/CopyValue.tsx`: copy feedback, check icon and live announcement.
- `developers/endpoints.ts`: six real endpoint descriptions and placeholder-only cURL examples.
- `developers/navigation.ts`: shared project paths and navigation definitions.
- `projects/[id]/developers/[section]/page.tsx`: Installation, APIs and Logs routes; unknown sections return 404.
- `projects/[id]/installation/page.tsx` and `installation/page.tsx`: permanent (308) redirects.
- `ai-traffic/CrawlerSetupPanel.tsx`: compact health footer and management link; existing reveal-once dialog reused on APIs.
- `DocsContent.tsx`: preserves `/docs#ai-crawlers` by forwarding to the existing crawler documentation page.

The pre-existing Installation location was `/dashboard/home?projectId=...#installation`. URL fragments never reach the server, so this specific legacy location uses a client replacement, not an HTTP 308. Both path-based legacy Installation routes return 308 after authentication.

## Existing backend reused unchanged

| Endpoint | Purpose | Authentication | Boundary |
| --- | --- | --- | --- |
| POST `/api/events` | Event collection | Project ID + write key | Browser; verified domain and origin required |
| POST `/api/ai-crawlers` | Site collector observations | Project ID + `X-Zappa-Crawler-Key` | Server only |
| GET `/api/projects/{id}/overview` | Overview, key configured flag, latest crawler receipt | Owner session | Dashboard |
| GET `/api/projects/{id}/ai-crawlers` | Paginated stored crawler requests | Owner session | Dashboard |
| POST `/api/projects/{id}/ai-crawler-key` | Rotate/create private key | Owner session | Server credential, revealed once |
| POST `/api/projects/{id}/write-key` | Rotate browser write key | Owner session | Existing Installation flow |

The direct crawler base URL comes from the server's configured backend origin; other examples use the current dashboard origin. Internal forwarding routes are not presented as public APIs. No backend code or permissions changed: the project list is owner-filtered and key rotation checks `owned(...)` server-side. There is no member/admin role model to simulate.

## Omitted because no source exists

Project creation date, last diagnostic-test timestamp, last collector-write failure, rejected-request counts, quotas and rate-limit usage are not exposed. No fake status, Usage tab, test action, pass/fail record or placeholder future key card was added. Next.js/Vercel instructions reuse existing docs, npm command and environment variables; they do not claim a nonexistent collector SDK helper.

## Phase 2 inventory

Existing: browser write keys, private crawler keys, paginated crawler observations, Installation event evidence, Stripe inbound payment integration webhook and Clerk inbound account webhook.

Not built: named scoped general API keys, outbound customer webhooks/delivery logs, ingestion/API/audit log system, rejected-request usage, quotas, developer overview/test action, package-version detection, member roles, IP allow-list and playground. Existing inbound Stripe/Clerk callbacks are not presented as a customer outbound Webhooks feature. Logs opens only the existing crawler request log. Broader Phase 2 remains optional and unimplemented.

## Validation

- Production Next build and TypeScript.
- `node --test app/dashboard/developers/navigation.test.cjs`: navigation, real endpoints/auth descriptions, placeholder cURL examples and legacy redirects.
- `playwright-cli run-code --filename scripts/developers-ui-check.js` against the local dev server: explicitly synthetic fixtures; mocked rotation; acknowledgement guard; Escape protection; key cleared on close; environment clipboard value; management-link focus; missing-key sidebar reason; URL tabs and Back; mobile drawer; six light/dark screenshots at 375/768/1280 plus expanded endpoints at 375px; no page overflow.
- The fixture route returns 404 in production. No real key was rotated. Signed-in production account flow was not exercised; project ownership remains enforced by existing backend APIs.
