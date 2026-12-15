# Handover UI acceptance standard

Owner requirement, 2026-12-15: a beautiful pink UI for the daily dispatcher, with the polish of the Robot Dispatch project. No partial reskin or legacy-looking lower sections.

Use a cohesive rose-pink, warm-white design system with accessible contrast, restrained semantic status colors, consistent typography, spacing, cards, tables, controls and icons. Mobile-first; preserve efficient desktop use. Pink is the default, not merely an optional accent. Keep routine workflows concise; reveal advanced information only when needed.

Scope every active route: fleet, orders, dispatch, tally, trip logs, WhatsApp, settings, backup/import, dialogs, menus, empty/error/loading states, expanded sections and responsive layouts. Audit actual active render paths rather than styling obsolete functions. Preserve operational data and rules. No AI API or cloud sync.

Acceptance: inspect actual rendered full pages from top to bottom at phone and desktop widths, including populated realistic data and exception states. Check horizontal overflow, legibility, touch targets, visual consistency and working controls. Do not claim completion from syntax checks, mockups, or isolated screenshots. No legacy-looking fragments. Compare against Robot Dispatch reference if available; do not claim it was inspected otherwise. Deliver only after functional and visual regression checks.
