# Project memory

## Product intent & audience

- Web app for QA/testing workflows: dashboard, projects, tasks, team, QA, test runs, defects, reports, notifications, settings.
- Auth-gated app with sign-in/sign-up; three roles: QA engineer, developer, project manager (accounts table with roles is live).
- Expected to be production-worthy and fully featured (per `.bolt/prompt`); user cares strongly about visual polish.

## Brand personality & voice

- Modern, vibrant, energetic; user repeatedly rejects timid/flat styling — wants bold, striking visuals, and asks for palette changes when colors disappoint. Latest ask: "attractive and classy."

## Visual design & UX direction

- Current palette: "midnight luxe" — deep sapphire/navy blues with warm gold accents; explicitly no purple (user asked for classy, non-purple).
  - Sidebar: midnight-navy gradient; buttons/links rich sapphire.
  - Page background: soft blend of sapphire and gold glows.
  - Dashboard hero: midnight-blue banner with golden light accents; page titles fade sapphire → gold; blue-to-gold scrollbar sheen.
  - Charts: sapphire/gold/emerald tones for progress bars, pass-rate trends, pie charts; avatars in blue-and-gold family.
  - Implementation: Tailwind `teal` scale remapped to a sapphire ramp so existing classes re-theme automatically; status hexes updated in dashboard and reports.
- Icons via lucide-react (logos included); no extra UI/icon packages unless requested.
- Frosted-glass cards/top bar/modals; PageHeader with gradient accent bar + gradient titles; stat cards with gradient accent strips + tinted icon tiles (carried over, now in new palette).

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind CSS, JSX, React hooks; `@/` path alias (per `.bolt/prompt`).
- Theming centralized in design-system/theme files + shared components (sidebar, top bar, primitives, PageHeader, hero), so palette changes propagate app-wide from few edits; teal-scale remapping leverages this.
- Dashboard is role-adaptive (per signed-in role):
  - QA engineer: stats for assigned test cases (ready-to-run, failures, blocked, defects to verify, pass rate), horizontal bar chart of test queue, "My test queue" list (failing first), quick actions.
  - Developer: stats for their tasks (open, overdue, in-review, completed) plus assigned defects, combined "My work queue" (tasks + defects, urgent first), quick actions to task board and defects.
  - Project manager: stats for owned/active projects, open tasks, team-wide overdue work, active defects; "Projects I own" panel, "Delivery risks" panel, team workload grid.
- Hero greeting + primary CTA are role-specific; shared sections render only where relevant to the role.
- Palette history: violet/indigo (rejected) → bolder violet/cyan (rejected) → emerald-teal-cyan with amber (superseded) → navy-sapphire + gold (current).

## Open questions & assumptions

- Whether the navy/gold palette satisfies the user is unconfirmed; offered to tune further page-by-page.
- Dashboard demo data isn't tied to the signed-in account — "my" stats reflect the demo user; connecting assignments to the signed-in profile is the offered next step.
- Dark/light mode behavior with the gradient theme not yet addressed.
- Auth flow (role selection, account creation) works in principle but hasn't been user-verified end-to-end.