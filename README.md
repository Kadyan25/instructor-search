# Instructor Search

Instructor Search finds instructors for a school class. The admin enters the class subject, grade, weekday, start and end time, date range and school location. The app returns instructors who teach the subject, teach that grade, and have a free window covering the whole class. Results are ordered by how close each instructor is to the school.

The app also lets the admin add, edit and delete instructors.

Typed requests such as `robotics grade 5 monday 2pm sacramento` fill the search form. This uses fixed rules and typo matching. No AI service is called.

Live demo: https://instructor-search.vercel.app

## Tech stack

- Next.js 16 (App Router) and React 19, written in TypeScript
- Tailwind CSS 4
- Prisma 6 with PostgreSQL
- Zod 4 for input validation, used by both the browser and the server
- ExcelJS, used only by the seed script to read the sample workbook
- Vitest for unit tests and Playwright for end-to-end tests

## How to run

You need Node.js 20.9 or later and a PostgreSQL database.

1. Install dependencies. This also runs `prisma generate` through the `postinstall` script.

   ```bash
   npm install
   ```

2. Copy the example environment file.

   ```bash
   cp .env.example .env.local
   ```

   Set both values in `.env.local`:
   - `DATABASE_URL`: the connection string the app uses at runtime.
   - `DATABASE_URL_UNPOOLED`: a direct connection string. Prisma uses it for schema changes (`directUrl`).

3. Create the tables.

   ```bash
   npm run db:push
   ```

4. Load the sample data.

   ```bash
   npm run db:seed
   ```

   **Warning:** the seed deletes every instructor and subject in the database, including instructors added in the app. It then reloads them from `data/Whizara_Instructor_Sample_Database.xlsx`. Running it again does not create duplicates. Run it from the project root, because the workbook path is relative to the current folder.

5. Start the app.

   ```bash
   npm run dev
   ```

   Open http://localhost:3000. The search page is at `/`. The instructor list is at `/instructors`.

Other scripts:

- `npm run build` runs `prisma generate` and then `next build`.
- `npm start` serves the production build.
- `npm run lint` runs ESLint.

### Tests

- `npm test` runs the Vitest unit tests in `tests/unit`. They cover the matching rules and the typed-request parser. They do not need a database.
- `npm run test:e2e` runs the Playwright tests in `tests/e2e` in Chromium. Playwright starts `npm run dev` unless a server is already running on port 3000. These tests need the seeded database and change its data. The add, edit and delete test creates an instructor named `E2E Test Instructor` and deletes it at the end. A failed run can leave that instructor behind. If Chromium is not installed for Playwright, run `npx playwright install chromium` once.

## Database structure

The data model is in `prisma/schema.prisma`.

| Model | Fields | Notes |
|---|---|---|
| `Instructor` | id, externalId, name, email, street, city, state, zip | `externalId` is the workbook ID, such as `INS-001`. Only the seed sets it. `email` is unique. `state` defaults to `CA`. |
| `Subject` | id, name | `name` is unique. Many-to-many with `Instructor`. Prisma creates the join table. |
| `GradeBand` | id, minGrade, maxGrade, instructorId | Grade 0 is kindergarten (K). |
| `Availability` | id, day, startMinute, endMinute, instructorId | A weekly window. It repeats every week. |
| `Booking` | id, title, day, startMinute, endMinute, startDate, endDate, instructorId | The sample timetable. Only the seed writes bookings. |

Details:

- `day` is the weekday name, Monday to Sunday.
- Times are minutes after midnight, from 0 to 1439, in California local time. 2:00 PM is stored as 840.
- `startDate` and `endDate` on a booking are date-only columns.
- `GradeBand`, `Availability` and `Booking` rows are deleted with their instructor.

## Matching approach

The matching rules and ranking are in `services/matching.ts`. This is a pure function. It takes the instructor list and the search, and returns the results. It does not touch the database.

### Rules

An instructor appears only if all four rules pass:

1. **Subject.** The instructor teaches the subject. Names match ignoring letter case.
2. **Grade.** One of the instructor's grade bands contains the grade. Band 3-5 contains grades 3, 4 and 5.
3. **Weekly window.** One availability window on the same weekday starts at or before the class start and ends at or after the class end. Two windows are never joined.
4. **Sample timetable.** No booking clashes with the class. A clash needs the same weekday, overlapping times and overlapping date ranges. Times are start-inclusive and end-exclusive. A class from 3 to 4 PM does not clash with one from 4 to 5 PM.

The search dates only matter for rule 4. Weekly windows repeat, so the dates do not filter by window.

### Ranking

Location never removes an instructor. It only sets the order.

1. **Same ZIP.** The instructor's ZIP equals the school ZIP.
2. **Same city.** The city name matches, ignoring case.
3. **Nearby.** No distance is available, because the school city is not in the coordinate table, and the first three ZIP digits match.
4. **Other area.** Everyone else.

Within a tier, the closer instructor comes first. Distance is the straight-line distance in miles between city centres, rounded to a whole mile. Instructors without a distance come after those with one. Ties are sorted by name, A to Z.

Each result card lists why it matched: subject, grade band, the free window, the lack of a clash, and the location reason.

### Typed request (quick fill)

The parser is in `services/parse-query.ts`. It reads one typed sentence and fills the form fields it recognises. It does not submit the form.

- **Subject, city and weekday** are matched with typo tolerance. Each run of words in the sentence is compared with each candidate. Words of up to 3 letters must match exactly. Words of up to 6 letters allow 1 typo. Longer words allow 2. Two swapped neighbouring letters count as one typo. Subjects come from the database, cities from the coordinate table, and weekdays from the day list.
- **Grade, times, dates and ZIP** are matched only with fixed patterns. They are never fuzzy matched, so `1` and `10` stay different grades.
  - Grade: `grade 5`, `5th grade`, `grades 3-5` (the first number is used) and `kindergarten` (K). Values outside 0 to 12 are ignored.
  - Time: `2pm`, `2:30 pm`, `2-3pm`, `9:30am to 11am` and `at 2`. Hours 1 to 7 with no am or pm are read as PM. Other hours are read as written. A single start time gives a 60-minute class.
  - Dates: `Jan 1, 2027` or `2027-01-01`. The first date is the start and the second is the end.
  - ZIP: the first 5-digit number in the sentence.
- Unrecognised words are ignored. Only the fields found are filled.

### Search directly

**Search directly** runs a search from the typed sentence without using the form (`services/chat-search.ts`). It is not 100% accurate, and the page says so.

- Recognised details filter the results. Anything left out counts as "any", and the page lists it.
- At least one of subject, grade, day, time or location is required.
- A ZIP without a city is placed near a known city using its first three digits, and the result says the location is approximate.
- ZIPs outside California are ignored with a note.
- Booked classes exclude an instructor only when both day and time are given.

## Validation

- **Search** (`searchSchema` in `lib/validation.ts`): all nine fields are required. The end time must be after the start time. The end date must be on or after the start date. The date range must include the chosen weekday. The ZIP must be 5 digits. Unknown fields are rejected.
- **Instructor** (`instructorSchema`): name, street and city are required. The email must be valid and at most 160 characters. The state is always `CA`. The ZIP must be 5 digits. An instructor needs at least one subject (up to 20) and one grade band (up to 13). A band's highest grade cannot be below its lowest. Each availability window ends after it starts. Up to 40 windows are allowed.
- The search form runs the search schema in the browser before it sends the request. The instructor form checks only blank times in the browser. The server runs the full instructor schema.
- The server returns a 400 with field errors when validation fails. An email that is already used returns a 409.

## Walkthrough

Use this to check the app by hand. Start with the seeded database.

1. Open http://localhost:3000. The page shows **Find instructors for a class**.
2. In **Describe the class**, type `robotics grade 5 monday 2pm sacramento`. Click **Fill form from description**. The chips read: Subject: Robotics, Grade: 5, Day: Monday, Starts: 2:00 PM, Ends: 3:00 PM, City: Sacramento.
3. Check the **Class requirements** form. Subject is Robotics, Grade is 5, Weekday is Monday, Start time is 14:00, End time is 15:00 and School city is Sacramento. The typed request does not set the dates or the ZIP.
4. Enter **Start date** 2027-01-01, **End date** 2027-07-01 and **School ZIP** 95814. Click **Search instructors**.
5. Three cards appear, in this order:
   1. **Ava Martinez**. Badge: Same ZIP, 0.0 mi away. Why it matched: Teaches Robotics; Grade 5 is within 3-5; Free Monday 1:00 PM to 6:00 PM; No clash with booked classes; Same ZIP code (95814).
   2. **Lucas Kim**. Badge: Same city, 0.0 mi away.
   3. **Mia Johnson**. Badge: Other area, 69.0 mi away. Reason: About 69 miles from the school.

   Sophia Williams and Charlotte Nguyen do not appear. Neither is available on Mondays.
6. Look at the **Sample timetable** section on Ava's card. It lists `Sample: Grade 4 Robotics: Monday 4:00 PM - 5:00 PM (2027-01-04 to 2027-06-11)`.
7. Set **Sort by** to **Name (A-Z)**. The order stays Ava, Lucas, Mia.
8. In the filters above the cards, set **City** to Oakland. Only Mia Johnson shows, and the count reads **Showing 1 of 3**. Click **Clear filters**. All three cards return.
9. Set **Start time** to 16:00 and **End time** to 17:00. Click **Search instructors**. Ava Martinez and Mia Johnson are gone. Each has a sample class on Monday from 4:00 to 5:00 PM: Ava's is `Sample: Grade 4 Robotics` and Mia's is `Sample: Grade 6 Game Design`. Lucas Kim is the only result.
10. Open **Instructors**. Filter by subject, grade or city, then reset. In the text filter, type `Ava`. Click **Edit** on Ava Martinez. Change the Start time of her Monday row to 16:00. Click **Save instructor**.
11. Go back to **Search**. The form does not keep its values after navigation. Use the typed request again, then enter the same dates and ZIP. Set the time to 14:00 to 15:00 and search. Ava Martinez is gone. Lucas Kim and Mia Johnson remain, because the search now starts after her edited window.

## Assumptions

- **The sample timetable is made up.** The workbook has no bookings. The seed adds seven bookings to seven instructors: INS-001, INS-002, INS-003, INS-006, INS-008, INS-009 and INS-012. Each title starts with `Sample:`. Each one runs from 4 January 2027 to 11 June 2027.
- **There is no login.** Anyone who can reach the app can add, edit and delete instructors. The create, update and delete API routes check no password or session.
- **INS-007 ZIP.** The address cell ends in 92109, but the ZIP column says 92101. The app uses 92101.
- **Seed data format.** The address cell holds `city,street,state`, which differs from its header. Subjects and grade bands are split on commas and semicolons, so a subject name cannot contain either character. Times such as `1:00 PM` are parsed.
- **Distance is approximate.** It is the straight-line distance between city-centre coordinates for 20 California cities. It is not a driving distance. A city outside that table gets no distance.
- **Window edges.** A class fits a window when the window starts at or before the class start and ends at or after the class end. Clashes use start-inclusive, end-exclusive times.
- **Dates.** The start and end dates do not decide availability, because weekly windows repeat. They matter only for sample bookings.
- **One window per class.** A class must fit inside a single window. Windows that touch are not joined.
- **California only.** The state is fixed to CA. Times are California local time, and the app does no time zone conversion.
- **No caching.** Each search reads all instructors from the database.
- **Seed resets data.** `npm run db:seed` deletes all instructors and subjects before it loads the workbook.
- **Subjects match by name.** Matching ignores letter case. On the instructor form, a new subject that differs only by case from an existing one reuses the existing name.

## Project layout

```
app/
  page.tsx                  Search page (/)
  instructors/page.tsx      Instructor management page (/instructors)
  api/
    options/                GET: subject names
    search/                 POST: run a search
    parse-query/            POST: typed request to form values
    instructors/            GET: list, POST: create
    instructors/[id]/       GET, PUT (replace), DELETE: one instructor
components/
  search/                   Search form, typed request box, results, sort and filters
  instructors/              Management page, instructor form, list and cards
services/
  matching.ts               Matching rules and ranking (pure)
  locations.ts              City coordinates and distance
  parse-query.ts            Typed request rules
  fuzzy.ts                  Typo-tolerant word matching
  instructors.ts            Database reads and writes (Prisma)
lib/
  validation.ts             Zod schemas
  types.ts                  Shared types and the weekday list
  format.ts                 Time and grade formatting
  api.ts                    Route helpers: JSON errors and body parsing
  db.ts                     Prisma client
prisma/
  schema.prisma             Data model
  seed.ts                   Loads the workbook into the database
data/                       Sample workbook used by the seed
tests/unit/                 Vitest tests (matching and parser)
tests/e2e/                  Playwright tests
scripts/traceability.mjs    Writes docs/requirements-traceability.xlsx (docs/ is git-ignored)
```
