# Vijay Travels — Transport Parcel System

A small, private daily register for a transport business. All five screens are
implemented: the dashboard, **New Parcel Entry**, **All Parcel Records**,
**Expenses Management**, and owner-only **Reports & Accounting**. Data lives in
a Neon PostgreSQL database and is reached only from the server through the `pg`
driver.

## Current scope

| Screen | Route | Status | Admin | Operator |
| --- | --- | --- | --- | --- |
| Dashboard | `/dashboard` | **Live** | Yes | Yes |
| New Parcel Entry | `/parcels/new` | **Live** | Yes | Yes |
| All Parcel Records | `/parcels` | **Live** | Yes | Yes |
| Expenses Management | `/expenses` | **Live** | Yes | Yes |
| Reports & Accounting | `/reports` | **Live** | Yes | No |

The operator navigation never renders Reports, and `/reports` re-checks the
role on the server and redirects an operator to the dashboard.

Every screen is implemented: dashboard metrics, parcel and expense registers,
and owner-only reports.

## What Phase 2 adds

- A `parcels` table with a database sequence that generates unique parcel
  numbers (`VT-000001`, `VT-000002`, …). The browser cannot choose a number.
- **New Parcel Entry** (`/parcels/new`) with a Server Action and Zod validation
  for sender, receiver, route, goods, booking date, collection amount, driver
  payable, payment status (`paid`/`pending`), and optional notes.
- A parcel detail page (`/parcels/[id]`) with INR amounts, Indian dates, contact
  links, payment and archive badges, and the generated parcel number.
- **Edit parcel** (`/parcels/[id]/edit`) for signed-in operators and owners.
  Archived parcels cannot be edited until restored.
- Owner-only **archive** and **restore** controls with confirmation. Archiving
  is soft: nothing is deleted.
- An owner-only activity timeline on the parcel page. Entries are written by a
  database trigger, not by the browser.
- Database protections: row-level security, column-level grants, immutable
  parcel identity fields, admin-only archive state, and `updated_at`
  maintained by the database.

The operator can create and edit shared parcel records but never sees the
activity history, archive controls, reports, or profit summaries.

## What Phase 3 adds

- **All Parcel Records** (`/parcels`) as the searchable daily register, newest
  booking first, with 20 rows per page.
- Search across parcel number, sender and receiver names and phones, origin,
  destination, and goods description. Commas, wildcards, and other query
  syntax are stripped before the value is used in an `ILIKE` parameter.
- Filters for payment status (`paid`/`pending`), booking date range, and, for
  the owner only, active, archived, or both record views.
- URL-driven state: every filter and page is a shareable link. Invalid dates,
  payment values, and page numbers fall back to safe defaults.
- Row links to the parcel detail page, with payment and archive badges.
- Empty states for a new register, an empty archive, and a search with no
  matches. A bookmarked page that no longer exists falls back to the last real
  page.
- Operator-safe by construction: the archived view is parsed away for
  operators on the server, and the database policies remain the backstop.

No new migration is needed for Phase 3. The existing
`parcels (booking_date desc, id desc)` index serves the default newest-first
paging, and the filter predicates are cheap at this data size. Add an index on
`payment_status` or `archived_at` only if the register grows enough to need it;
search would want a trigram index.

## What Phase 4 adds

- An `expenses` table with six fixed categories: breakfast, lunch, dinner, tea,
  auto, and other (where the other category accepts a custom typed name).
- **New expense** (`/expenses/new`) with a Server Action and Zod validation for
  expense date, category, description, amount (INR, greater than zero), and
  optional notes.
- **Expenses Management** (`/expenses`) as the expense register, newest expense
  date first, with 20 rows per page and a live **filtered total** that follows
  the applied filters.
- Search across description and notes, filters for category and expense-date
  range, and, for the owner only, active, archived, or both record views.
  Search terms are sanitised exactly like the parcel register before they
  are used in an `ILIKE` parameter.
- An expense detail page (`/expenses/[id]`) with the amount in INR, the
  category badge, notes, and the owner-only activity timeline.
- **Edit expense** (`/expenses/[id]/edit`) for signed-in operators and owners.
  Archived expenses cannot be edited until restored.
- Owner-only **archive** and **restore** controls with confirmation, shared
  with the parcel detail page. Nothing is deleted.
- Database protections mirroring parcels: row-level security via
  `is_active_user()`, column-level grants, immutable identity fields, an
  admin-only archive guard trigger, and a `SECURITY DEFINER` audit trigger
  writing `expense.created` / `expense.updated` / `expense.archived` /
  `expense.restored` entries to `activity_log`.
- Indexes on `(expense_date desc, id desc)` for paging and
  `(category, expense_date desc)` for the category filter.

Operators record and edit expenses but never see archive controls, the
activity history, or the archived view. The expense register never exposes
profit: expenses are only a cost ledger for the accounting phase.

## Stack

- Next.js 16 App Router, React 19, strict TypeScript
- Tailwind CSS 4
- Neon PostgreSQL over the `pg` driver (no client-side database access)
- Zod for input validation
- Lucide icons
- `bcryptjs` for password hashing

No UI kit, state library, or form library is used.

## Local setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create the Neon project

Create a project at [neon.tech](https://neon.tech) and copy the **pooled**
connection string from **Connect**. It looks like:

```text
postgresql://<user>:<password>@<endpoint>-pooler.<region>.aws.neon.tech/neondb?sslmode=require
```

The connection string contains the database password. It is server-only and
must never reach the browser.

### 3. Apply the schema

`migrate.js` rebuilds the whole schema — profiles, sessions, parcels, expenses,
the activity log, the parcel-number sequence, the helper functions, the guard
and audit triggers, row-level security, and the `authenticated` role. It is
written for a fresh database and **drops the app tables first**, so do not run
it against a database that already holds real records.

```bash
node migrate.js
```

To verify the result, connect to the project's SQL editor and check that
`public.profiles`, `public.sessions`, `public.parcels`, `public.expenses`, and
`public.activity_log` exist.

### 4. Create the accounts

There is no sign-up screen and no hosted auth provider. `profiles` stores the
email, bcrypt password hash, role, and active flag; `sessions` stores opaque
session tokens.

`seed.js` creates one owner and one operator and imports the first register
row. It reads `DATABASE_URL` from `.env.local`:

```bash
node seed.js
```

The development accounts it creates are:

| Email | Password | Role |
| --- | --- | --- |
| `admin@vijaytravels.in` | `VijayTravels@1234` | admin |
| `operator@vijaytravels.in` | `Operator@1234` | operator |

Change these before real use. To add or reset an account, hash the password
with `bcryptjs` and upsert the profile:

```sql
insert into public.profiles (email, full_name, role, password_hash, is_active)
values ('name@example.com', 'Full Name', 'operator', '<bcrypt-hash>', true)
on conflict (email) do update
set full_name = excluded.full_name,
    role = excluded.role,
    password_hash = excluded.password_hash,
    is_active = excluded.is_active;
```

Set `is_active = false` to suspend someone. The change takes effect on the next
request; existing sessions for that account are denied immediately.

### 5. Add environment variables

Copy the example file:

```bash
# macOS / Linux
cp .env.example .env.local

# PowerShell
Copy-Item .env.example .env.local
```

Fill in the pooled Neon connection string:

```dotenv
DATABASE_URL=postgresql://<user>:<password>@<endpoint>-pooler.<region>.aws.neon.tech/neondb?sslmode=require
```

Everything touches the database through `src/lib/pg.ts`, which runs on the
server only. No database credential is exposed to the browser, and the app
builds without the variable because pages are rendered on request.

### 6. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Unauthenticated visitors
are redirected to `/login`.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `node migrate.js` | Rebuild the Neon schema (destructive; fresh databases only) |
| `node seed.js` | Create the development accounts and import the first parcel |

## Security model

- **Authentication:** email and password. The password is compared with the
  bcrypt hash in `public.profiles`; the server then writes an opaque token to
  the `public.sessions` table and sets it as an HTTP-only `session_token`
  cookie (7-day expiry, `SameSite=Lax`, `Secure` in production).
- **Authorization:** every request resolves the cookie against `sessions` and
  joins `profiles` on the server. The role and active state come from the
  database, never from browser-supplied metadata.
- **Defence in depth:** the route-group layout guards the shell, every page
  guards itself again, and `/reports` uses the dedicated `requireAdmin()` guard.
  Server Actions repeat the check because they are public endpoints.
- **RLS caveat:** the app connects with the database owner role, which bypasses
  RLS. Runtime protection comes from the server-side guards, the query `WHERE`
  clauses, and the guard/audit triggers, which every application write passes
  through. The policies and column grants still apply to any client that
  connects as the restricted `authenticated` role.
- **Parcels:** `parcels` has RLS for active users. Signed-in users may select,
  insert, and update business columns; the database sequence assigns the parcel
  number, and column grants stop a client from choosing it or rewriting
  `created_by`/timestamps. There is no delete privilege.
- **Expenses:** `expenses` mirrors the parcel protections. Signed-in users may
  select, insert, and update business columns; `created_by` is pinned to the
  calling user by the insert policy; the guard trigger rejects identity edits
  and archive changes from operators. There is no delete privilege.
- **Archive:** only the owner can call the archive/restore actions, and the
  database trigger rejects archive-state changes from operators even if they
  call the database with a forged user id.
- **Activity log:** written only by a `SECURITY DEFINER` trigger. Signed-in
  users have no insert grant; only the owner may select entries.
- **No public registration:** there is no sign-up or password-reset UI.
  Accounts are provisioned by the owner in `public.profiles`.
- **Session handling:** the session token is opaque, random, and stored
  server-side. The browser holds only the HTTP-only cookie; no database
  credential ever reaches it.

### Manual checks

Once `DATABASE_URL` points at the Neon database and the seed has run, verify:

1. Signed out, `/dashboard`, `/parcels`, `/parcels/new`, `/expenses`,
   `/expenses/new`, and `/expenses/1` redirect to `/login`.
2. The admin signs in, sees **Reports & Accounting**, and can open `/reports`.
3. The operator signs in and does **not** see Reports; opening `/reports`
   directly redirects to `/dashboard`.
4. Setting the operator's `is_active` to `false` blocks sign-in and shows the
   access screen for an existing session.
5. The operator books a parcel. The detail page shows a `VT-` number, the
   amounts in INR, and the booking date in India Standard Time.
6. Submitting an empty or invalid form shows field errors and keeps the entered
   values.
7. The operator edits the parcel. The parcel number and creation date do not
   change.
8. The operator sees no activity timeline and no archive controls on the detail
   page.
9. The owner archives the parcel. It shows as archived, the edit page refuses
   changes, and the activity timeline records the archive.
10. The owner restores the parcel and can edit it again.
11. `/parcels` lists the newest booking first, shows the parcel number, route,
    sender, receiver, phones, amounts, payment badge, and booking date, and each
    row opens the detail page.
12. Searching by parcel number, a phone number, a route, and a date range each
    narrow the register; an impossible search shows the no-match state and a
    working **Clear filters** link.
13. The operator filters by payment status and date, but sees no **Records**
    selector and cannot reach the archived view through the URL. The operator
    still has no Reports link.
14. The owner switches the view to **Archived** and sees only archived parcels,
    then to **Active and archived** to see both.
15. With more than 20 matching parcels, **Next** and **Previous** preserve the
    active filters. Opening a page number past the end lands on the last real
    page.
16. The register and its filters fit a 390 px viewport without horizontal
    scrolling.
17. The operator records an expense. The detail page shows the amount in INR,
    the category badge, and the India Standard Time date, and the register
    total increases by that amount.
18. Submitting the expense form with an empty description, a zero or negative
    amount, or a pasted value such as `1,200` is validated correctly
    (commas and the rupee sign are accepted and stripped).
19. The operator sees no archive controls, activity timeline, or **Records**
    selector on expense pages, and `/expenses?view=archived` renders the active
    register for them.
20. The owner archives an expense. It leaves the active register, appears in
    the archived view, is excluded from the active total, and the timeline
    records `expense.archived`.
21. The owner restores the expense and can edit it again.
22. Filtering `/expenses` by category and date range updates both the row list
    and the filtered total; the empty-filter state offers a working
    **Clear filters** link.

## Current limitations

- The expense register has no per-category breakdown or export; it shows one
  filtered total. Category analysis lives in the owner-only reports.
- Search is a case-insensitive `ILIKE` over text columns, not ranked or
  fuzzy matching. It is fine for a business of this size and will need a
  trigram or full-text index if the registers grow large.
- The registers load one page of 20 rows at a time and show a count, but there
  is no column sorting, CSV export, or bulk action.
- Archiving does not ask for or store a reason.
- Parcel numbers are not reused after an archive, which is intentional.
- There is no user-management UI; accounts and roles are managed in
  `public.profiles` (see **Create the accounts**).
- Login has no rate limiting. Add an application-level limiter before exposing
  the app broadly.
- No automated test suite exists yet. Validation uses `npm run lint`,
  `npm run typecheck`, and `npm run build`.
- Backups are not configured by this repository. Enable Neon's point-in-time
  restore or schedule `pg_dump` exports before real data is entered.
- Live creation, listing, and two-role checks require a provisioned Neon
  database and a seeded account.

## Deployment

The app can run on Vercel or any Node.js host:

1. Set `DATABASE_URL` to the pooled Neon connection string in the host's
   environment settings.
2. Deploy with `npm run build`.
3. Run `node migrate.js` and `node seed.js` once against the production
   database (or apply the schema and accounts another way).
4. Change the seeded development passwords before real use.

## Reports & Accounting

`/reports` is owner-only and sits behind the `requireAdmin()` guard; operators
are redirected to `/dashboard?notice=admin-only`.

- **Profit summary cards**: Total Collection, Driver Payable, Total Expenses,
  Net Profit — all INR-formatted, filtered by the supplied date range.
- **Two register tables** side by side (parcels + expenses), both filterable
  by date range, category, and search term, each with independent pagination
  (20 per page, page state clamped to actual data).
- **Activity history**: last 20 entries from `activity_log`, admin-only, written
  by a `SECURITY DEFINER` trigger.
- **CSV export** is not built yet; rows and activity data can be exported with
  SQL against Neon or a BI tool.
- Search term sanitisation is identical to the parcel and expense registers.
- The page is responsive at 390 px and 1280 px viewports.
