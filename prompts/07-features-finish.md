Tools: use only the tools you were actually given: `exec_command` for shell commands, `apply_patch` for file
edits, and `update_plan` for your checklist. There is no `plan_mode`, `exec_patch` or any other tool. Don't write
tool-call markup in your messages; call the tools. When you start a dev server to check something, stop it again
before you finish (use `npm run dev &` then `kill %1`).

Finish the features task from prompts/06-features.md. The previous run wrote all three features (employees,
departments, leave) but stopped before it compiled. Read AGENTS.md and prompts/06-features.md first. Don't rewrite
working code or change the design; fix and complete it. Don't change `src/server/`. Do not commit.

Current state: `npx tsc -b` reports 62 errors, all in `src/client/features/{employees,departments,leave}/` plus 2 in
`src/client/shared/lib/http.test.ts`. Most come from using older library APIs. **The installed versions are
@tanstack/react-form 1.33, @tanstack/react-router 1.171, @tanstack/react-table 9.3, @tanstack/react-query 5.108 and
zod 4.6.** Before writing code against a library, look at how the existing, compiling code in this repo uses it, and
check its type definitions under `node_modules/<package>/dist/` with `rg`. Don't guess from memory.

Correct APIs for these versions:
- TanStack Form v1: create the form with `useForm({ defaultValues, validators: { onSubmit: zodSchema }, onSubmit })`.
  Render fields with the component API `<form.Field name="email">{(field) => ...}</form.Field>`, and read
  `field.state.value`, `field.handleChange`, `field.handleBlur` and `field.state.meta.errors`. There is no
  `form.useField` and no exported `Form` component: use a plain `<form onSubmit={(e) => { e.preventDefault();
  void form.handleSubmit(); }}>`. For values that other fields depend on (like the leave day preview), use
  `<form.Subscribe selector={(s) => s.values.startDate}>` or `useStore(form.store, selector)`. The existing
  `src/client/shared/ui/field.tsx` already takes a field; keep using it.
- TanStack Router: read validated search params with `Route.useSearch()` inside the route file, or
  `useSearch({ from: '/leave' })` (with the route id) in feature components. Update them with
  `useNavigate({ from: '/leave' })` and `navigate({ search: (prev) => ({ ...prev, status }) })`. Define each route's
  search schema with `validateSearch` in the route file.
- `DataTable` in `src/client/shared/ui/data-table.tsx` requires a `sorting` prop. Pass the sorting state (from search
  params) and an `onSortingChange` handler, the way its props type says.
- Index records with typed keys (for example `Record<LeaveType, string>`, indexed by a `LeaveType` value), not plain
  `string`. No `any`, no `as` casts to silence errors, no non-null assertions.
- `http.test.ts`: remove the duplicate `request` import.

Work one feature at a time: departments first (smallest), then employees, then leave. After each feature, run
`npx tsc -b` and get its errors to zero before moving on. Keep every file under 500 lines.

## Verify

1. `npm run check` and `npm run build` must both pass.
2. `rm -f data/hr.db`, `npm run dev &`, then curl `http://localhost:3100/employees`, `/departments`, `/leave` and
   `/employees/<an id from /api/employees>` (each must return the HTML page), and `/api/leave-requests?status=pending`.
   Then `kill %1`.

End with a short summary per feature.

Edit files with the apply_patch tool. In patches, lines to remove start with "-" and new lines with "+".
