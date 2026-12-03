# Attribution presentation

Research checked 3 December 2026.

- Datafast documents a `Direct / None` referrer bucket: https://datafa.st/docs/api/website/breakdowns/referrers
- Datafast recommends campaign links and supports `ref`, `source`, `via`, and standard UTMs: https://datafa.st/docs/utm-tracking
- Fathom explains that missing referrers can mean typed URLs or a source that withheld referral information. AI sources with neither a referrer nor UTM source cannot be identified: https://usefathom.com/docs/features/sources

Zappa uses the label **Direct / unattributed** to explain this ambiguity. Missing medium and campaign values should render as an accessible dash rather than repeated Unknown labels. Keep backend grouping identifiers unchanged for compatibility.

Source details describe aggregate source groups. The source field can contain a UTM value or a referrer hostname; it must not be presented as proof of a specific referring website. Attribution may select a touchpoint before the current report window.

Observed activity in a selected period is evidence of past receipt, not a live installation health check. Missing AI reporting must not render as measured zero. A configured crawler key does not establish that a server collector is installed.

Campaign links use the standard UTMs already supported by Zappa. The builder should follow the collector's character and length limits. Referral aliases supported by Datafast are not automatically supported by Zappa.

A dedicated installation test mode with excluded test traffic needs an explicit ingestion and reporting contract; ordinary campaign links still count as real traffic.
