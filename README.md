# CS348 Study Session Tracker

A database-backed web application built with Next.js, TypeScript, and Supabase/PostgreSQL for CS348 Stages 2 and 3.

## Features

- Add, edit, and delete study sessions.
- Select courses dynamically from the database.
- Filter sessions by course and inclusive start/end dates.
- Display matching sessions, session count, total minutes, and average duration.

The app manages study sessions, not courses. Add courses through Supabase; they appear in the dropdown when the page is refreshed.

## Run locally

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env.local` and enter your own Supabase project URL and publishable key. Never commit `.env.local`; no service-role key is needed.
3. Use a Supabase project containing the tables described below. For a new database, run `docs/schema.sql`, then `docs/demo-access.sql` and `docs/stage3-indexes.sql` in the Supabase SQL Editor. Do not rerun table creation against existing tables.
4. Add course rows and optional sample sessions through Supabase. Course codes/names are not seeded or hardcoded by the app.
5. Start the app:

```sh
npm run dev
```

Open http://localhost:3000 for session management and http://localhost:3000/report for reports.

```sh
# Code checks
npm run lint
npx tsc --noEmit
npm run build

# Run a production build locally
npm run start
```

The starter uses a Google font that may require network access during builds.

## Database design

| Table | Columns and constraints |
| --- | --- |
| `courses` | `course_id`: generated BIGINT primary key; `code`: unique required text; `name`: required text |
| `study_sessions` | `session_id`: generated BIGINT primary key; `course_id`: required foreign key; `session_date`: required date; `duration_minutes`: required positive integer; `notes`: optional text |

`study_sessions.course_id` references `courses.course_id`: one course can have many sessions. The foreign key rejects nonexistent courses. Deleting a course cascades to its sessions; deleting a session does not delete its course.

`docs/schema.sql` contains the table definitions and demo policies. `docs/demo-access.sql` supplies the table grants and can restore the intended policies without recreating tables.

This is a shared, single-user class demo. The supplied RLS policies intentionally allow anonymous and authenticated CRUD; they do not provide private per-user data access. Starter authentication pages remain available but are not required to use the tracker.

## Code guide

| File | Responsibility |
| --- | --- |
| `app/page.tsx` | Session list and add/edit screen; `?edit=ID` selects a row for editing |
| `components/study-session-form.tsx` | Shared add/edit form, pending/error states, delete confirmation |
| `app/actions.ts` | Server-side validation and INSERT/UPDATE/DELETE operations |
| `lib/study-sessions.ts` | Course reads, session reads, related course data, and report filters |
| `components/study-session-table.tsx` | Shared table for session management and reporting |
| `app/report/page.tsx` | Filter controls, matching rows, and statistics |
| `lib/supabase/server.ts` | Supabase client using request cookies and environment configuration |
| `lib/supabase/proxy.ts` | Session refresh; permits anonymous access to `/` and `/report` |
| `docs/stage3-indexes.sql` | Course/date report index and a read-only index inspection query |

### Save flow

The form submits to `saveSession()`. An empty session ID means INSERT; an existing ID means UPDATE restricted by that primary key. PostgreSQL generates IDs for new rows. `deleteSession()` also targets one primary key. After successful writes, the actions revalidate both pages and redirect to a success message.

### Report flow

The report passes URL filter values to `getSessions()`. `.eq()` matches a course, `.gte()` applies the inclusive start date, and `.lte()` applies the inclusive end date. Blank filters are omitted. `courses(code, name)` uses the foreign-key relationship to include course details.

Equivalent SQL when all filters are supplied:

```sql
SELECT s.*, c.code, c.name
FROM study_sessions AS s
LEFT JOIN courses AS c ON c.course_id = s.course_id
WHERE s.course_id = $1
  AND s.session_date >= $2
  AND s.session_date <= $3
ORDER BY s.session_date DESC, s.session_id DESC;
```

This is an explanatory SQL equivalent; the application uses Supabase API calls. Reads fetch ordered batches until an empty batch is returned, avoiding a single-response row limit.

Statistics are calculated in TypeScript from the returned sessions: count is the array length, total is the sum of durations, and average is total divided by count, rounded to one decimal place. An empty report displays zero for all statistics.

## Stage 3 database concepts

### SQL injection protection

The application passes values through Supabase's `.insert()`, `.update()`, `.delete()`, and filter methods. It does not concatenate user input into SQL strings. The underlying PostgREST API generates parameterized queries, keeping values separate from SQL instructions. Table names, column names, and operators are fixed in the source. SQL-looking notes are stored as text rather than executed.

Server-side ID, calendar-date, and integer-duration validation additionally rejects invalid inputs. Validation is not a substitute for parameterization. RLS controls access separately from SQL injection protection.

### Indexes and their queries

| Index | Specific use |
| --- | --- |
| Primary key on `study_sessions(session_id)` | Locating the row targeted by update/delete |
| Primary key on `courses(course_id)` | Related course lookups; can support course-ID ordering for dropdown reads |
| Unique index on `courses(code)` | Enforces unique course codes; the report does not filter by this column |
| `study_sessions_course_date_idx` on `(course_id, session_date DESC, session_id DESC)` | Report with a selected course and optional date range, matching its date/session-ID ordering |

The report index was added in Supabase during Stage 3; `docs/stage3-indexes.sql` records its definition for reproducibility. It is a B-tree index (PostgreSQL's default), ordered by course, then date, then session ID to break date ties. It does not physically cluster the table. No separate date-only index is included.

The index is best aligned with reports selecting one course. It does not provide the same direct date-range access for an all-courses report. PostgreSQL chooses whether to use it; a sequential scan can be cheaper for small tables. No measured speedup is claimed. Indexes consume storage and add maintenance work to writes. The foreign key itself does not automatically create an index on `study_sessions.course_id`.

### Transactions, isolation, and concurrency

PostgREST runs each database request in a transaction. An individual session write succeeds as a whole or is rolled back on an error. For example, an update with an invalid duration does not partially save its notes. The API manages transaction boundaries; the TypeScript does not issue BEGIN/COMMIT. Separate API calls are separate transactions, and page revalidation is not a database transaction.

The application does not override the API's normal Read Committed isolation. This default prevents dirty reads and is a reasonable choice for simple single-operation writes in this single-user demo. The live role-specific isolation settings have not been independently verified.

A possible multi-user limitation is a stale-form lost update: Alice saves 45 minutes, then Bob saves an old form still containing 30. Row locks coordinate the writes but do not detect the old form. Even Serializable isolation on the save alone does not connect it to the earlier, separate read transaction. A future version check could update only when the row still has the version originally loaded. Version checking is not currently implemented.

Report batches also run in separate transactions. Concurrent changes can shift pagination offsets and cause missing or repeated rows. A future multi-user report could use one database operation for a consistent snapshot. Current statistics describe the fetched rows, not a guaranteed snapshot across multiple requests.

## AI Usage

OpenAI Codex assisted with inspecting the starter, drafting the CRUD/report implementation and documentation, debugging, running technical checks, proposing the report index, and preparing explanations and demo scripts.

The student reviewed the schema, form/action flow, filtering, parameterized queries, B-tree index design, and transaction/isolation behavior through code walkthroughs and follow-up questions. The student applied the report index in Supabase and recorded the project demo. Codex performed the automated checks described below and consulted the official documentation linked here. Automated checks are distinguished from the student's own review; no additional personal testing is claimed.

## Verification and limits

Before the Stage 3 source submission, lint and TypeScript checks passed again. A production build passed with `npm run build -- --webpack`; the default Turbopack build encountered an environment restriction on opening an internal port. This fallback does not change application features.

During Stage 2, automated checks passed for TypeScript, lint, and the production build. Live checks covered course reads, insert/update/delete, foreign-key course selection, date/course filters, changed report totals, and the positive-duration constraint. Actual HTML form submissions were also tested through the running app. Temporary test records were removed. These were HTTP/database checks, not visual browser automation.

The report index's performance and the live API isolation settings have not been benchmarked or independently verified. The project uses small identity IDs; BIGINT values beyond JavaScript's safe integer range would require additional handling. Authentication, course-management UI, optimistic concurrency checks, and cloud hosting of the web app are outside the implemented feature scope.

## Official references

- [Supabase queries and related tables](https://supabase.com/docs/reference/javascript/select)
- [PostgREST parameterized queries](https://docs.postgrest.org/en/stable/references/configuration.html#db-prepared-statements)
- [PostgREST transactions and isolation](https://docs.postgrest.org/en/stable/references/transactions.html)
- [PostgreSQL multicolumn indexes](https://www.postgresql.org/docs/17/indexes-multicolumn.html)
- [PostgreSQL constraints](https://www.postgresql.org/docs/17/ddl-constraints.html)
- [PostgreSQL transaction isolation](https://www.postgresql.org/docs/17/transaction-iso.html)
- [Next.js server actions](https://nextjs.org/docs/app/getting-started/updating-data)
- [Next.js revalidatePath](https://nextjs.org/docs/app/api-reference/functions/revalidatePath)
