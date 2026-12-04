# API Keys

Project-scoped keys use `zp_live_` plus 32 random bytes. Database stores only SHA-256, short prefix and last eight characters. API keys never authorize key management. Existing browser write keys and private crawler keys continue to work.

Scopes: `analytics:read` for overview and crawler request log; `events:write` for event ingestion; `crawlers:write` for crawler ingestion. Read-only keys receive only `analytics:read`. Project owner session manages keys. Each key reaches its selected project only. Last-used metadata is throttled and stores short client product name and masked network prefix.

Migration: `backend/migrations/versions/0014_api_keys.py`; apply `alembic upgrade head` before backend deploy. No default keys are created.

UI: Developers → API Keys. Panels use centered dialogs. Existing crawler collector key appears as a system row linked to crawler settings. API examples use placeholders.

Validation: `python -m unittest test_api_keys` (7 tests); TypeScript and Next build.
