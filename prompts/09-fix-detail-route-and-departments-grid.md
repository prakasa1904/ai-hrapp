Tools: use only the tools you were actually given: `exec_command` for shell commands, `apply_patch` for file
edits, and `update_plan` for your checklist. There are no other tools. Don't write tool-call markup in your
messages; call the tools.

Fix two bugs found by testing the running app in a browser. Read AGENTS.md first. Change only what these fixes need.
Do not commit. **Don't start a dev server**: one is already running on port 3100 and reloads your changes
automatically, and port 3100 is taken. Check your work with `npm run check` and `npm run build` instead.

## 1. The employee profile page never shows

Clicking an employee row navigates to `/employees/<id>`, but the employee list stays on screen. Cause:
`src/client/routes/employees.tsx` (the list, route `/employees`) and `src/client/routes/employees.$employeeId.tsx`
make the detail route a *child* of the list route. `EmployeesPage` doesn't render an `<Outlet />`, so the child never
appears. The detail URL also inherits the list's search params (`?page=1&pageSize=20&sort=name&order=asc`).

Fix it the TanStack Router way, so the detail page is not nested inside the list:
- Rename `src/client/routes/employees.$employeeId.tsx` to `src/client/routes/employees_.$employeeId.tsx`. The
  trailing underscore on `employees_` un-nests the route while keeping the URL `/employees/<id>`. Change its
  `createFileRoute('/employees/$employeeId')` to `createFileRoute('/employees_/$employeeId')`.
- Update every reference to the old route id: `Link`/`navigate` calls with `to: '/employees/$employeeId'` (the
  employee row click, links from the dashboard or leave pages, the back link on the detail page) must use
  `to: '/employees/$employeeId'` with `params: { employeeId }`. That `to` path stays the same, but any
  `useParams({ from: ... })`, `Route.useParams()` or `getRouteApi(...)` that names the route id must use
  `'/employees_/$employeeId'`. Search with `rg "employees/\\$employeeId|employeeId" src/client`.
- Let the router plugin regenerate `src/client/app/routeTree.gen.ts` (`npx vite build` or `npx tsr generate`). Don't
  edit it by hand.
- Clicking a row must navigate without carrying the list's search params into the detail URL.

## 2. The departments grid overflows on desktop

On `/departments` at a 1440px-wide window, the 4th card in each row (for example "People & Culture") extends past the
right edge of the page and is cut off. The "8 employees" badge also wraps onto two lines. The grid is in
`src/client/features/departments/page.tsx` (`grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`).
The cards are in `department-card.tsx`. The likely cause is a flex/grid child without `min-w-0`: the main content
column in `src/client/app/root.tsx` and/or the card, so the grid can't shrink to the space left by the sidebar. Fix
it so all cards fit inside the content area at 1280px and 1440px, nothing overflows horizontally, and the employee
count badge stays on one line (`whitespace-nowrap`). Card text may wrap or truncate.

## Verify

`npm run check` and `npm run build` must both pass. End with a short summary per bug, including the files you changed.

Edit files with the apply_patch tool. In patches, lines to remove start with "-" and new lines with "+".
