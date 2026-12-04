# AI traffic explorer

The dashboard's AI traffic section is a reusable report component. Referrals measure visitor sessions attributed to a recognized AI referring site. Crawlers measure requests reported by a key-authenticated site collector. They are separate datasets.

## Category definitions

The interface groups the category stored with each request; it does not infer identity from a provider logo or verify ownership.

| Recorded category | View |
| --- | --- |
| `ai_assistant_fetcher` | AI answers |
| `ai_search_crawler` | Indexing |
| `ai_training_crawler` | Training |
| `general_search_crawler` | Search bots |
| Unclassified categories | Other |

Definitions checked against official documentation on 3 December 2026:

- [OpenAI crawlers](https://developers.openai.com/api/docs/bots): ChatGPT-User supports user actions, OAI-SearchBot search, GPTBot potential training use.
- [Anthropic crawlers](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler): Claude-User, Claude-SearchBot, and ClaudeBot have distinct purposes.
- [Perplexity crawlers](https://docs.perplexity.ai/docs/resources/perplexity-crawlers): Perplexity-User supports user requests; PerplexityBot supports search, not foundation-model training.
- [Google common crawlers](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers): Google-Extended is a policy token without a separate HTTP User-Agent. A Googlebot request does not establish a Gemini visit.

Other stored categories remain visible without inventing a provider or use case. A User-Agent can be spoofed, so category labels describe the observed claim.

## Data boundaries

- The overview response adds a bounded `ai_traffic.explorer` snapshot for client filtering, comparison and chart shaping. Existing fields remain available to older consumers.
- Each current/previous period contains sparse hourly crawler buckets and anonymous referral session/visitor IDs. These IDs permit distinct counts after local filtering; they contain no IP address or additional user profile data.
- Snapshot limits and truncation are explicit. The paginated request log remains separate so a snapshot cap does not silently cap log search.
- Buckets use UTC, matching the overview reporting window. Date labels must identify that zone. Request detail timestamps may use the existing dashboard display timezone.
- A missing HTTP response status is `0` in the collector contract and displays as a dash with an explanation. It is never presented as an HTTP success or failure.
- Query strings are not collected; the UI cannot reconstruct them or offer a working query-string toggle.
- First/last timestamps inside a selected period describe that period. They do not establish when a crawler first visited the website in its lifetime.
- A configured key confirms configuration only. The latest stored crawler timestamp is evidence of a received request, not a live availability guarantee.
- This change does not implement IP verification. Existing unverified requests remain unverified. It does not change collection, keys, storage schema, robots.txt or CDN bot policy.

## Local design preview

The development-only preview uses explicitly labelled sample data to exercise chart interactions and responsive layouts. Sample data must not be used as a fallback in the production dashboard.

## Provider discovery

All is the default crawler view; purpose tabs narrow recorded requests. Historical generic names resolve from stored User-Agents without rewriting records. New crawler product names remain visible without registry entries.

Known providers use local brand assets. Unknown providers use an owner-scoped, cached theSVG lookup, then a favicon from an explicit homepage in the observed User-Agent. No domain is guessed. Public HTTPS fetching validates DNS and image content; unavailable icons retain the generic fallback. Logo metadata never verifies identity or establishes AI purpose.
