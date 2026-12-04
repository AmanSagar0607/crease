# AI provider marks

Brand marks are served locally and unmodified. Their owners retain their trademarks. Icons are decorative alongside text, and do not indicate verified crawler ownership.

theSVG registry checked 3 December 2026:
https://cdn.jsdelivr.net/gh/glincker/thesvg@main/src/data/icons.json

SVG sources use the registry's actual default path under:
`https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons/`

- `openai/{default,dark}.svg`
- `apple/{default,dark}.svg`
- `claude/default.svg`
- `perplexity/default.svg`
- `gemini/default.svg`
- `google/default.svg`
- `microsoft/default.svg`
- `microsoft-bing/color.svg` (saved as `microsoft-bing.svg`)
- `microsoft-copilot/default.svg`
- `amazon/default.svg`
- `meta/default.svg`
- `bytedance/default.svg`
- `duckduckgo/default.svg`
- `phind/mono.svg` (saved as `phind.svg`)
- `poe/default.svg`

Official favicon fallbacks for marks absent from the registry:

- You.com: https://you.com/favicon.ico
- Common Crawl: https://cdn.prod.website-files.com/6479b8d98bf5dcb4a69c4f31/648962712d8394e5aa35ead4_Common_Crawl_Rev3_LPX_White%20Icon%20(1).png (linked by https://commoncrawl.org/)

Unknown providers and image failures use a generic bot icon. Mapping is centralized in `app/dashboard/ai-traffic/provider-icons.ts`.

## Future providers

Reviewed local asset mappings and aliases live in `app/dashboard/ai-traffic/provider-registry.json`. Add providers there without editing components. Unknown observed providers use the cached server-side theSVG manifest, then the favicon of an explicit homepage in their User-Agent. The manifest refreshes every six hours; unavailable icons display initials. Never infer identity, category or verification from a logo. The 1000logos chatbot article is a visual reference, not a maintained crawler feed.
