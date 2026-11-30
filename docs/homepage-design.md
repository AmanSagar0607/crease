# Zappa homepage design

Use a centered introduction followed by a working tracker example. Give the sample dashboard its own section so visitors can explore the product before choosing an installation method.

Use Paper (#ffffff), Fog (#f5f5f4), Ink (#0a0a0a), Graphite (#52525b), Signal (#eb3514), and Night (#121214). Use Geist Sans for prose and controls and Geist Mono for commands and data. Set sections on an 8px spacing scale within a 1200px frame. Reserve the coral gradient for the tracker demonstration. On narrow screens, stack content in reading order.

| Section | Desktop wireframe | Design decision |
|---|---|---|
| Announcement | [pricing link] [dismiss] | Keep dismissal local to the visit. |
| Navigation | [brand / links] [theme / auth] | Retain account-aware actions. |
| Hero | [badge] / [headline] / [lead] / [actions] / [platforms] | Give signup and preview separate destinations. |
| Trust | [license / tracker / hosting / storage / retention] | Use verifiable product facts. |
| Tracker | [install commands] [sample chart / events] | Connect a developer action to its observable result. |
| Quote | [quote] / [founder] | Attribute the perspective to the maker. |
| Preview | [heading / lead] / [working dashboard] | Reuse the actual report component. |
| Setup | [ordered steps] [command / docs] | Use numbers only for the installation sequence. |
| Data | [retention: wide] [tracker] [source] | Give the configurable retention window more space. |
| Pricing | [price] / [conditions] / [details] | Keep the early-access qualifier beside the price. |
| FAQ | [heading / issues] [seven disclosures] | Keep each answer close to its question. |
| Final action | [heading] / [signup / demo] / [terms] | Repeat the two entry points. |
| Footer | [brand] [product] [project] [ownership] / [copyright / theme] | Group links by destination. |

The design review removed repeated uppercase section labels and decorative motion from the proposed layout. Focus and data selection should remain visible with reduced motion enabled.

## Reference comparison and QA

| Reference element | Zappa implementation | Difference |
|---|---|---|
| Warm gray canvas, centered headline, red action | Shared marketing tokens, centered hero, coral signup action | Zappa copy and account routes replace Zernio messaging. |
| Soft orange hero floor | Stepped coral gradient below the hero | Color follows Zappa's coral brand. |
| Product demonstration | Interactive tracker chart and install methods | Real Zappa analytics concepts replace marketing API examples. |
| Customer and partner proof | Verifiable project facts and maker quote | No unverified logos or testimonials. |
| Feature, pricing, FAQ, and footer sections | Dedicated Zappa sections, seven FAQ disclosures, and theme controls | Navigation and content reflect Zappa's product. |

- [x] Production build and TypeScript check pass.
- [x] No horizontal overflow at 375, 768, 1024, 1280, or 1536px.
- [x] Tracker metric and FAQ respond to Enter; focus remains visible.
- [x] White text on the coral text area exceeds 5.7:1; body text on the canvas exceeds 4.6:1.
- [x] Reduced-motion styles remove chart transitions, card tilt, and smooth scrolling.
- [x] Signup, login, docs, pricing, preview, source, and FAQ links have destinations.
