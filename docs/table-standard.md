# Zappa table standard

All 17 visible tables across 11 application components use the ReUI `c-table-10` pattern. It was installed with `npx shadcn@latest add @reui/c-table-10 --yes`, then promoted from the generated example to `components/reui/table.tsx`. The demo subscription data was removed. Existing shared buttons and badges were preserved during installation.

Use `@/components/ui/table` for all table imports. This public entry point re-exports the single ReUI implementation. Do not add page-specific table components or duplicate typography, padding, border, hover, or empty-state styles. Column widths, numeric alignment, and content truncation can remain local.

The shared table supplies Zappa theme colors, consistent 14px body text and 12px headers, row separators, focus/selection states, sticky headers, and a keyboard-focusable horizontal scroll container. Mobile controls have 44px targets. `TableEmpty` handles standalone empty results; `TableEmptyRow` preserves column count inside a table. Table props, ARIA sorting attributes, row/cell actions, and refs pass through unchanged.

## Coverage

- Overview acquisition, campaign, and landing-page tables.
- Acquisition/referrer reports, campaigns, goals, top pages, and landing pages.
- Crawler request logs, including server pagination, filters, details, and copy actions.
- API keys, including existing sorting, filtering, row actions, and mobile cards.
- Visitor journeys in the design lab.
- Pricing comparisons, collector API documentation, and all four product-preview data tabs.

Event lists, visitor/source rankings, charts, and existing mobile card interfaces remain lists/cards. The two visually hidden chart data tables remain semantic HTML tables without visual scroll containers.

`components/reui/table.test.cjs` checks semantic rendering, sort/selection metadata, empty results, and scans every application component to reject new visible native tables. It runs with the existing tests during `npm run build`.

No API, data collection, sorting/filtering algorithms, pagination, or backend changes are required. Browser and authenticated-data end-to-end checks were not part of the local validation.
