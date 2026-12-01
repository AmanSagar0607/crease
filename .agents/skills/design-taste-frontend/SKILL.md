---
name: design-taste-frontend
description: Apply a distinctive, client-specific visual direction when building, redesigning, or reviewing a frontend page. Use for landing pages and product sites; preserve the product's real purpose and existing design system.
---

# Frontend design taste

Make the page feel authored for this product and its audience. Keep the useful parts of the current brand and improve the weakest visual decisions instead of replacing everything by default.

## Direction

- Start from the page's job, audience, product facts, and primary action. Keep copy factual and specific; do not invent claims to fill a layout.
- Build hierarchy with type scale, alignment, contrast, and spacing. Use divider lines only when spacing cannot show the grouping; keep any retained rules intentional and aligned.
- Prefer real product UI and assets the project already owns. Do not add generic dashboard mockups, decorative imagery, gradients, or animation without a clear product reason.
- Use existing colors, type, spacing, and motion tokens. New styles should fit the project's system and coexist with its current components.
- Give links and controls clear interactive affordance. Keep hover and focus feedback restrained, keyboard-visible, and consistent with neighboring UI.

## Adapt and review

- Keep DOM reading order aligned with visual order. Use logical CSS properties for direction-aware spacing and borders.
- Let content determine responsive breakpoints. Check that columns collapse cleanly, text wraps, and actions remain visible at narrow widths and zoom.
- Respect reduced-motion preferences. Add motion only when it reinforces hierarchy or feedback.
- Before changing a polished page, identify the specific visual problem and make the smallest coherent set of improvements. Summarize what changed and any viewport behavior that could not be checked.
