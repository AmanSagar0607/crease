# AI traffic exploration

The chart previously zero-filled the whole reporting range, showed eight sources plus Other, and put every series on Total's scale. Monotone interpolation was already present; the missing fitted window and sparse rendering were the main readability problems.

The explorer now starts with at least seven daily buckets around activity, retains the reporting range end, and shows the full range when activity spans more than 60% of it. The fit/full choice and custom time bounds are shareable URL state. Zoom, presets, drag pan, Shift-drag selection, modifier-wheel zoom, touch gestures, keyboard navigation, and the overview share the same clamped window math.

All views default to line graphs, including sparse data. Bars remain an explicit chart-menu choice. Lines use straight segments, sparse markers, trimmed zero runs, and end labels for the first three sources when they fit. Total, five leading sources, and expandable Other are shown initially. Pinning, optional selection scaling, small multiples, linear/square-root/share scales, and chart preferences are available in the chart menu.

The reporting snapshot already contains UTC hourly crawler counts and visitor activity. No collection, classification, verification, or backend changes are required for hourly exploration. Hour, day, week, and automatic monthly aggregation reuse that snapshot. Source grouping and distinct-count aggregation are memoized independently of ordinary window gestures. The renderer preserves per-series extrema when downsampling and uses canvas above 2,000 visible buckets. The accessible table is paged in groups of 200 to avoid rendering 100,000 table rows.

## Validation and limits

- The existing Node suite includes checks for fitting, granularity, domain ticks, zoom/pan bounds, source trimming, scales, URL state, summaries, and 100,000-point downsampling.
- The preview provides sparse, 90-day, single-source, and 100,000-hour fixtures. Sparse daily source totals reproduce the observed 37 requests on December 3–4; sample hourly timestamps are illustrative, not recovered production timestamps.
- UTC hour aggregates cannot be split precisely at half-hour time-zone boundaries such as IST. Local day/week/month grouping assigns each aggregate by its start time, and the chart explicitly explains this limitation. Exact local boundaries require finer backend aggregates or raw request times.
- Test-request filtering is unavailable because the snapshot has no test-request dimension. The options menu explains this instead of offering a nonfunctional filter.
- The browser visual matrix, full gesture/component automation, and the 50 FPS hardware target have not been certified. The user requested limiting further testing and pushing after local checks.
- Dense canvas views currently use a compact text tooltip and no direct labels. PNG export retains the SVG path for ordinary charts; dense canvas PNG export is not included.
- Domain updates use the chart library's 200 ms series animation; continuous axis tweening is not implemented. Reduced-motion preferences disable chart animation.
- Gestures keep draft state in refs and commit URL bounds on release; pan feedback translates the current plot rather than drawing newly entered buckets before release.
- Square-root stacks transform cumulative boundaries so the stack height matches the transformed total. Share values and distinct metrics are bucket-local; unique visitor/page totals must not be summed across buckets as period-wide distinct counts.

Files: `chart-model.ts` contains pure window/render helpers; `data.ts` handles aggregation and URL settings; `useAiTrafficView.ts` coordinates fitted windows; `ExplorerChart.tsx` renders interactions; `AiTrafficChart.tsx` contains shared labels/tooltips; the card, toolbar, stylesheet, tests, and preview connect those changes.
