Tools: use only the tools you were actually given: `exec_command` for shell commands, `apply_patch` for file
edits, and `update_plan` for your checklist. There is no `plan_mode` or other planning tool. Don't write tool-call
markup in your messages; call the tools. When you start a dev server to check something, stop it again before you
finish (use `npm run dev &` then `kill %1`).

Build the main HR features of People Hub on top of the existing design system (`src/client/shared/ui`), app
shell and API. Read AGENTS.md first and follow every rule (feature folders, thin routes, TanStack Query/Table/Form,
zod contracts, no file over 500 lines). Don't change the server unless an endpoint is genuinely broken; if you
change it, keep its tests passing. Do not commit.

## First, fix two layout bugs from the previous task

1. `src/client/app/root.tsx`: the desktop sidebar's white background stops below the nav links. It must run the
   full height of the viewport (for example a sticky `h-screen` aside, or a full-height flex column).
2. Dashboard "Headcount by department" (`features/dashboard/headcount-by-department.tsx`): the bars render as thin
   1–2px lines. Each bar must be a visible track (`h-2 rounded-full bg-slate-100`) with a filled indigo bar whose
   width is proportional to the department's headcount relative to the largest department (100% for the largest).

## Employees (feature `employees`)

- `/employees`: PageHeader with an "Add employee" button. Toolbar: debounced search, department select, status
  select, employment type select, all stored in the route's search params (validated with zod in the route) so
  the URL is shareable. DataTable with server-side pagination and sorting. Columns: employee (avatar, full name,
  email), code, job title, department, type, status badge, hire date. Clicking a row opens the detail page.
- `/employees/$employeeId`: profile header (avatar, name, title, status badge, department, manager), info cards
  (contact, employment, compensation in IDR), a "Leave history" table for this employee, and actions: Edit (opens
  the form dialog) and Terminate (ConfirmDialog, then calls terminate, toast, invalidate queries).
- Employee form dialog (create and edit) with TanStack Form + the zod contract: first/last name, email, phone, job
  title, department (select), manager (select of active employees in that department), employment type, status
  (edit only), hire date, salary. Show inline field errors and server 409/422 errors, toast on success, invalidate
  the employee list and dashboard queries.

## Departments (feature `departments`)

- `/departments`: grid of department cards (name, description, employee count, "View employees" link to
  `/employees?departmentId=...`), with "Add department".
- Create/edit dialog (TanStack Form + zod). Delete with ConfirmDialog; show the server's 409 message ("still has
  employees") in a toast.

## Leave (feature `leave`)

- `/leave`: tabs or a segmented control for status (Pending, Approved, Rejected, Cancelled, All) in search params,
  a type filter, and a DataTable with columns: employee, type badge, dates, days, reason, status badge, requested
  at, and actions.
- Pending rows: Approve (confirm), Reject (dialog with a required note), Cancel. Use optimistic updates or quick
  invalidation, and toasts.
- "New leave request" dialog: employee (searchable select of active employees), type, start date, end date (live
  preview of weekday count), reason. Show the server's overlap error inline.

## Quality bar

- Every list has loading skeletons, an empty state and an error state with retry.
- Keyboard accessible dialogs and buttons; visible focus.
- Responsive: tables scroll horizontally on small screens; toolbars wrap.
- No file over 500 lines: split pages into components, hooks and column definitions.

## Verify

Run `npm run check` and `npm run build` and fix everything until both pass. Then start `npm run dev`, curl
`http://localhost:3100/`, `http://localhost:3100/employees` and `http://localhost:3100/api/employees?page=1&pageSize=3`
(frontend and API share port 3100), and stop the server. End with a short summary per feature.

Edit files with the apply_patch tool. In patches, lines to remove start with "-" and new lines with "+".
