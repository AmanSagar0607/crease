# Dashboard data loading

Render navigation, titles, tabs, and filters outside data loading boundaries. Wrap the smallest region whose content depends on an API response in `DataRegion`. Pass a region-sized skeleton, the query's loading and refresh state, and a retry callback. Keep cached content available when a background refresh fails.

Use the SWR provider in `app/auth-data-cache.tsx` for authenticated reads. It isolates cache entries by Clerk user, organization, and session. Include the project ID and all filters in the request key. Sort query parameters for new keys and target only affected keys on mutations. Never store API key secrets in SWR.

Current request deduplication windows changed in this pass: 30 seconds for project card traffic and 5 minutes for the project list. The card still polls every minute while visible and refreshes after live events. Explicit refreshes can bypass deduplication. These windows are not cache expiration guarantees.

Use `?debugLoading=1` on the first page opened in development. Record A → B → A with console logs preserved. The probe reports observed shell and loading frames and browser resource timing. Compare application GETs separately from route payloads and live streams.
