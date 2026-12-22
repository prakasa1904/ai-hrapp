Build the backend of People Hub. Read AGENTS.md first and follow every rule in it: layers, dependency rules, strict
TypeScript, no file over 500 lines. Work only in `src/server/`, `src/shared/contracts/` and tests. Do not touch
`src/client/`. Do not commit.

## Domain (src/server/domain)

- `Department`: id, name (unique, 2-60 chars), description (optional), createdAt.
- `Employee`: id, employeeCode (e.g. "EMP-0001", unique), firstName, lastName, email (unique, valid), phone
  (optional), jobTitle, departmentId, managerId (optional, another employee), employmentType
  (`full_time | part_time | contract | intern`), status (`active | on_leave | terminated`), hireDate (ISO date),
  salary (integer, monthly, IDR), createdAt, updatedAt.
- `LeaveRequest`: id, employeeId, type (`annual | sick | unpaid | parental`), startDate, endDate (inclusive, end >=
  start), days (computed, weekdays only), reason (optional), status (`pending | approved | rejected | cancelled`),
  reviewedAt (optional), reviewNote (optional), createdAt.
- Domain errors: `NotFoundError`, `ConflictError` (duplicates), `ValidationError`, `InvalidStateError` (for example,
  approving a request that is not pending).
- Pure domain functions with unit tests: weekday counting between two dates; leave status transitions
  (pending -> approved/rejected/cancelled only); an employee can't be their own manager.

## Contracts (src/shared/contracts)

zod schemas and inferred types for every request and response body below, including list query params
(page, pageSize ≤ 100, search, filters, sort).

## Application (src/server/application)

Repository interfaces (ports): `DepartmentRepository`, `EmployeeRepository`, `LeaveRequestRepository`. Use cases:
- Departments: list (with employee counts), get, create, update, delete (reject with ConflictError if it still has
  employees).
- Employees: list (search on name/email/code; filter by departmentId, status, employmentType; sort by name,
  hireDate or jobTitle; paginate), get (with department name and manager name), create (auto-generate
  employeeCode), update, terminate (status -> terminated; soft, keep row).
- Leave requests: list (filter by status, employeeId, type; paginate, newest first), create (validate dates,
  compute days, reject overlap with the same employee's pending/approved requests), approve, reject (with note),
  cancel.
- Dashboard summary: headcount by status, headcount by department, employees on leave today, pending leave count,
  new hires in the last 30 days, 5 upcoming approved leaves.

## Infrastructure (src/server/infrastructure)

- `node:sqlite` `DatabaseSync` connection; DB file at `data/hr.db` (create the folder). Use `:memory:` in tests.
- Versioned migrations (a `schema_migrations` table), foreign keys on, indexes on email, departmentId and status.
- Repository implementations with parameterized SQL only, mapping rows to domain entities.
- Seed (runs on startup when the departments table is empty): 6 departments (Engineering, Product, Design, People &
  Culture, Finance, Sales), 48 employees with realistic Indonesian and international names, managers set inside
  departments, mixed statuses and types, hire dates over the last 6 years, salaries in IDR; 25 leave requests
  across all statuses, including a few covering today.

## Interface (src/server/interface/http)

Hono app with one route module per resource under `/api`:
- `GET /api/dashboard`
- `GET|POST /api/departments`, `GET|PATCH|DELETE /api/departments/:id`
- `GET|POST /api/employees`, `GET|PATCH /api/employees/:id`, `POST /api/employees/:id/terminate`
- `GET|POST /api/leave-requests`, `POST /api/leave-requests/:id/approve|reject|cancel`
- `GET /api/health`
Validate params, query and body with the shared zod schemas. Map domain errors to 404/409/422/400 using the error
shape in AGENTS.md. Log each request (method, path, status, ms) to stdout.

`main.ts` is the composition root: open the db, run migrations and seed, build repositories and use cases, and mount
the app.

## Single port: frontend and backend on one server (port 3100)

Replace the two-port setup (web 3100 + API 3101 with a Vite proxy) with **one Node HTTP server on port 3100** (env
`PORT`) that serves both:
- `src/server/interface/http/server.ts` (or a similar small module) creates a `node:http` server. Requests to `/api/*`
  go to the Hono app through `getRequestListener(app.fetch)` from `@hono/node-server`.
- Development (`NODE_ENV !== "production"`): every other request goes to Vite running in middleware mode
  (`createServer({ server: { middlewareMode: true, hmr: { server: httpServer } }, appType: "spa" })` and
  `vite.middlewares`), so hot reload keeps working on the same port. Import Vite dynamically, only in development.
- Production: every other request serves static files from `dist/client` (correct content types, long cache for
  hashed assets, no cache for `index.html`), and any unknown non-API path falls back to `index.html` so client
  routes work. Unknown `/api/*` paths return a JSON 404 in the error shape.
- Scripts: `dev` = `tsx watch --ignore ./src/client src/server/main.ts` (one process; remove `concurrently` and
  `dev:web`/`dev:api` if no longer needed), `build` = typecheck + `vite build` (output `dist/client`), `start` =
  `NODE_ENV=production tsx src/server/main.ts`.
- Remove the `/api` proxy from `vite.config.ts`.
- Update the Commands and Stack sections of AGENTS.md to describe the single-port setup.

## Tests

Vitest tests for the domain functions, and for each use case against an in-memory SQLite database: happy paths plus
the conflict, overlap and invalid-state cases.

## Verify

Run `npm run check` and `npm run build` and fix everything until both pass. Start the server with `npm run dev`,
curl `http://localhost:3100/` (must return the HTML page), `/api/health`, `/api/dashboard`,
`/api/employees?page=1&pageSize=5` and `/api/departments` on port 3100, check the JSON looks right, and stop the
server. Then do the same with `npm run build && npm start`, including a client route such as
`http://localhost:3100/employees` (must return `index.html`). Delete `data/hr.db` afterwards so the seed runs fresh. End with a short summary.

Edit files with the apply_patch tool. In patches, lines to remove start with "-" and new lines with "+".
