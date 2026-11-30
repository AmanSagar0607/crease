# Homepage section plan and wireframes

## Direction and assumptions

Use Zappa's coral, Geist typography, and existing product data in a calm editorial grid inspired by Zernio's spacing and hairline structure. The reference supplies layout principles; Zappa copy, routes, analytics, and theme controls remain authoritative. The sample dashboard must remain interactive and clearly labeled as sample data.

## Reading order and wireframes

| Section | Content and composition | Small-screen behavior |
| --- | --- | --- |
| A Announcement | One line linking to pricing, with a dismiss control | Text remains centered and the close control stays reachable |
| B Navigation | Wordmark left, product links center, theme and auth right | Links move into the menu; primary signup stays visible |
| C Hero | Badge, oversized headline, short lead, two actions, platform row, animated coral bars | Headline wraps naturally; bars remain below the platform row |
| D Trust | Small caption above a horizontal row of product facts | Facts wrap into balanced rows |
| E Feature panel | Coral tracker scene with install controls, chart, and three linked benefits | Code and chart stack, with readable controls |
| F Quote | One centered founder statement and attribution | Statement scales down without becoming body copy |
| G Product preview | Framed sample dashboard with working tabs, chart, and reports | Frame uses the available width; content flows vertically |
| H Setup | Dark full-width chapter with four numbered steps and install command | Steps precede code, with clear dividers |
| I Data ownership | Three distinct treatments for retention, cookies, and source | Cards stack in reading order |
| J Pricing | Large $0 numeral, explanation, pricing link | Numeral and text center within one column |
| K FAQ | Question column and seven native disclosure rows | Single-column accordion |
| L Final CTA | Large closing statement, signup and demo actions, reassurance facts | Buttons wrap without crowding |
| M Footer | Wordmark, product/project links, legal copy, theme control | One-column navigation and comfortable tap targets |

## Current verification ledger

- Components A–M are present in `app/page.tsx`; E and G retain live client interactions.
- Desktop, tablet, and narrow mobile screenshots have been inspected. The hero graphic, navigation, and preview frame stay inside the page width.
- The five requested viewport overrides (375, 768, 1024, 1280, and 1536px) were measured in the browser. The browser's zoom made the effective CSS widths 417, 853, 1138, 1422, and 1707px; no page overflow appeared. A true 100% zoom pass is still needed for exact breakpoint evidence.
- Production build and TypeScript checks pass after the latest layout changes.
- Remaining completion checks: exact CSS-pixel browser passes at 375, 768, 1024, 1280, and 1536px; keyboard, contrast, reduced-motion, theme, and reference comparison at each relevant state. The full-page Lighthouse desktop target is also unverified.
