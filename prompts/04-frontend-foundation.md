Tools: use only the tools you were actually given: `exec_command` for shell commands, `apply_patch` for file
edits, and `update_plan` for your checklist. There is no `plan_mode` or other planning tool. Don't write tool-call
markup in your messages; call the tools. When you start a dev server to check something, stop it again before you
finish (use `npm run dev &` then `kill %1`).

Build the frontend foundation of People Hub: the design system, the app shell and the dashboard. Read AGENTS.md
first and follow every rule (layers, dependency rules, strict TypeScript, TanStack libraries, no file over 500
lines). The backend API already exists in `src/server/` with contracts in `src/shared/contracts/`. Don't change the
server. Do not commit.

## Design direction (modern, Tailwind v4)

- Clean, modern SaaS look: light background (slate-50), white cards (rounded-xl, 1px slate-200 border, subtle
  shadow), slate-900 headings, slate-500 secondary text. One brand accent: indigo-600 (hover indigo-700), with
  emerald, amber and rose for status colours. Inter font from Google Fonts with system fallbacks.
- Define the tokens in `src/client/app/styles.css` with `@theme` (colours, radius, shadow, font) and use them
  through Tailwind classes.
- Comfortable density: 14px base text in tables, 8px spacing grid, visible focus rings (ring-2 ring-indigo-500/40),
  WCAG AA contrast.
- Responsive: sidebar layout on desktop (≥ lg); on smaller screens a top bar with a menu button that opens the
  sidebar as a drawer.

## Design system (src/client/shared/ui)

Small, typed, composable components, each in its own file: Button (variants primary/secondary/ghost/danger, sizes
sm/md, loading state), IconButton, Card (+ CardHeader, CardBody), Badge (tones neutral/indigo/emerald/amber/rose),
Input, Textarea, Select, Field (label + hint + error for a TanStack Form field), Dialog (accessible modal with focus
trap and Escape), ConfirmDialog, Toast (provider + `useToast`), Skeleton, EmptyState, ErrorState (with retry),
PageHeader (title, description, actions), StatCard, Avatar (initials), DataTable (generic wrapper around TanStack
Table with sortable headers, loading skeleton rows, empty state, and server-side pagination controls), Pagination.

## Shared lib (src/client/shared/lib)

- `http.ts`: a typed `request()` that calls `/api/...`, parses JSON, validates the response with a zod schema
  from contracts, and throws an `ApiError` carrying the server's `{ error: { code, message } }`.
- `format.ts`: IDR currency (`Rp 12.500.000`), dates (`12 Mar 2025`), relative days, full names.

## App shell (src/client/app)

- Root layout with sidebar: logo "People Hub", nav items Dashboard (/), Employees (/employees), Departments
  (/departments), Leave (/leave), with lucide icons and an active state. Top bar with page title area and a user
  chip ("HR Admin").
- Query client defaults: staleTime 30s, retry 1, refetchOnWindowFocus false. Toast provider. 404 page.

## Dashboard (feature `dashboard`, route `/`)

From `GET /api/dashboard`: 4 stat cards (Total employees, Active, On leave today, Pending leave requests), a
"Headcount by department" card with horizontal bars (pure Tailwind, no chart library), an "On leave today" list
with avatars, and "Upcoming leave" and "New hires (30 days)" lists. Loading skeletons and an error state with retry.

Add placeholder pages for /employees, /departments and /leave that show a PageHeader and an EmptyState saying "Coming
next". The next task builds them.

## Verify

Run `npm run check` and `npm run build` and fix everything until both pass. End with a short summary listing the
components you created.

Edit files with the apply_patch tool. In patches, lines to remove start with "-" and new lines with "+".
