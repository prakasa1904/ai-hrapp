Tools: use only the tools you were actually given: `exec_command` for shell commands, `apply_patch` for file
edits, and `update_plan` for your checklist. There are no other tools. Don't write tool-call markup in your
messages; call the tools. When you start a dev server to check something, stop it again before you finish (use
`npm run dev &` then `kill %1`).

Small fix. Read AGENTS.md first. Don't change anything except what's needed below. Do not commit.

`npx tsc -b` reports 2 errors:

```
src/client/features/employees/employee-form.tsx(93,21): error TS2314: Generic type 'FieldApi<...>' requires 23 type argument(s).
src/client/features/leave/new-leave-request-dialog.tsx(64,21): error TS2314: Generic type 'FieldApi<...>' requires 23 type argument(s).
```

Both files declare a local `type TextFieldApi = FieldApi<Record<string, string>, string, string, any, any, ...>`. That's
the wrong number of type arguments and breaks the project's no-`any` rule. Do what
`src/client/shared/ui/field.tsx` already does: delete the local `TextFieldApi` alias, and use
`import type { AnyFieldApi } from '@tanstack/react-form'` wherever `TextFieldApi` was used. Remove any import that
becomes unused.

Then:
1. `npm run check` and `npm run build` must both pass.
2. `rm -f data/hr.db`, `npm run dev &`, curl `http://localhost:3100/employees`, `/departments`, `/leave` and
   `/api/employees?page=1&pageSize=2`, then `kill %1`.

End with a two-line summary.

Edit files with the apply_patch tool. In patches, lines to remove start with "-" and new lines with "+".
