# Zappa documentation UI

## Context and goals
The docs must use a content-first, three-column layout inspired by the supplied OpenUI reference while retaining Zappa content and routes.

## Tokens and foundations
Components must use the scoped `--docs-*` semantic tokens in `docs.module.css`. Text must use Inter with the provided fallback, 16px base text, 28px body line height, and a 34px page heading. Navigation should use 14px text; metadata should use 12px. Light and dark palettes must retain readable text and borders. The two-row header must remain 116px on desktop and 108px on mobile; anchor offsets must account for it.

## Component rules
- Header links must resolve to existing docs or product destinations. Active tabs and page links must show a persistent neutral selected state.
- Navigation groups must support click, touch, Enter and Space to collapse. Buttons must expose `aria-expanded` and unique controlled IDs. Long titles must wrap.
- Search must open with the search button or Ctrl/Cmd+K, trap focus, close with Escape or the close button, and restore focus to its trigger. Results must support Tab and Enter. Empty results must offer useful search terms.
- Mobile navigation must use a modal drawer, trap focus, make background content inaccessible while open, and close on selection or Escape.
- Code must scroll within its own block. Copy buttons must expose idle, copying, copied, and failure feedback; copying must disable repeated activation. Markdown copy must retain fenced code and headings.
- Table of contents links must use real section anchors and show the active section. The rail should hide when article width is constrained.
- Interactive elements must have default, hover, active and focus-visible states. Disabled or loading buttons must expose disabled state. Copy failure must show a retry label. Static content must not simulate loading or error states unnecessarily.

## Accessibility acceptance criteria
- Pass: Tab reaches all visible links and controls, with a 2px visible neutral focus outline. Fail: focus is hidden or clipped.
- Pass: dialog focus stays inside until closed, Escape closes it, and focus returns to the opener. Fail: keyboard reaches background controls.
- Pass: mobile navigation has no duplicate IDs, a named dialog, and keyboard-operable groups. Fail: groups reference another navigation region's IDs.
- Pass: every TOC target remains visible below the sticky header. Fail: headings are obscured.
- Pass: at 375px and 200% text zoom, the document has no page-wide horizontal overflow; code and tables can scroll locally.
- Pass: text contrast meets WCAG AA in both themes. Color must not be the only active-state signal.
- Pass: reduced-motion preference disables nonessential transitions.

## Content and tone
Labels must describe actions: “Copy Markdown”, “Search documentation”, and “Open dashboard”. Instructions should be short and implementation-focused. The UI must retain Zappa terminology and working content instead of adopting OpenUI product copy.

## Anti-patterns and migration
Components must not add fake navigation, social counts, empty demos, or external OpenUI branding. Styling must not rely on global dashboard tokens or orange focus outlines. Teams should extend scoped semantic tokens instead of appending conflicting overrides.

## QA checklist
- [ ] Check desktop, tablet and 375px layouts in light and dark themes.
- [ ] Navigate all six docs pages and verify snippets and next/previous links.
- [ ] Test search shortcut, empty results, focus loop and Escape restoration.
- [ ] Test mobile drawer, collapsible groups and outside dismissal.
- [ ] Test copy success and clipboard rejection.
- [ ] Verify TOC anchors and active section, code scrolling and 200% zoom.
- [ ] Run TypeScript checks and inspect browser console.
