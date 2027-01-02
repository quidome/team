# Technical spec: Review of the page "Season"

**Status**: done
**Size**: story
**Change**: docs/changes/2026-11-14-review-of-season
**Date**: 2027-01-01

## Objective
Make "Season" the page to find an event: one list in date order that opens at today, with the
filters Team and Type and a jump to a month, in the rows of the start page; the game list moves to
"More", and the start page keeps the open list of an open item on a return.

## Requirements summary
From `functional.md` (approved 2027-01-01, two spec reviews):

1. **One list**, earliest date first, headings for each week and date. The current season opens with "Today · Fri 1 Jan" as the first line below the top part, also without events today; an earlier season at its first event. "Month" jumps (months with an event under the filters; "Today" first, only in the current season), also to the month that shows; it follows the scrolling ("Today" at the Today line; the last month when no event follows). The chosen place is always the first line: empty space below the list when needed.
2. **Top part** of two lines (season, "Add training", "Back"; Team, Type, Month) that stays in view; on a low screen it scrolls away. At 390 x 844 the list starts at most 200 px from the top; at 320 px nothing is cut off ("+" for "Add training", short month names). Messages, hints and the form of "Add training" are in view when they appear.
3. **Filters**: Team (Ours, Not ours, All teams), Type (All types, Games, Trainings); both must fit. Each visit and each other season opens with Ours and All types. "Not ours" while Trainings is on sets All types; "Trainings" while Not ours is on sets Ours. A change of filter stays at the date in view. A return from a game or training keeps filters and place. No labels, no "Show cancelled".
4. **Rows** of the start page; a game without a place of the team has no bar. **Lighter** today and later: the rule of now, and a checked duty game. Before today: all but a training day not opened, and a training, team game or duty game not checked (with the conditions of the open items). A past game without a place of the team does not show "Schedule not entered". "Cancel" stays on a training day not opened.
5. **Game list** on its own page under "More"; the two open items of the game list open it; "Back" to where it was opened from. Without a team: "Choose the team first." with a link to the start page.
6. **Start page**: a return from a game opened from the list of an open item shows that list open at the same place; a new visit has all lists closed.

## Current state
- **Core** `crates/core/src/output/start_page.rs`: `event_look(event, places, game_checked)` (only for today and later), `games_not_checked`, `duty_games_not_checked`. `season_view.rs`: `Event`, `EventKind`, `SeasonEvents { coming, past }` (`past` newest date first, time order within a date). `contribution/duties.rs`: `check_kind`, `game_checked`, `has_team_places`, `not_entered`, `kept_games`. `events/training.rs`: `not_opened`, `not_checked`.
- **Server** `api/season.rs`: `EventView` (one event), `event_view_with`, `coming_view`; `GET /api/season` answers `coming` and `past`. `api/start.rs`: `StartEvent { event, look, side, opponent }`, `start_event`, `team_side`.
- **Web**: `routes/season/+page.svelte`, `lib/season.ts` (labels, `keepForReturn`, `takeReturn` in `sessionStorage`), `Labels.svelte`, `SeasonEvents.svelte`, `EventRow.svelte`; the start page `routes/+page.svelte` (`expanded`: the open item whose list is open), `StartEventRow.svelte`, `lib/start.ts` (`openItemLink`, `gameTitle`); `ReadGameList.svelte`; `routes/more/+page.svelte`.
- "Back" on a game or training is a link (`goto`), not the browser's back, so the scroll position of the browser does not help.

## Steps
Each step is one pull request and can go live alone. Step 1 comes before step 5, which removes the
label "Not entered".

### Step 1: The start page keeps the open list
- **Goal**: requirement 6.
- **Changes**:
  - New `web/src/lib/return.ts`: `keepReturn(page, key, state)` and `takeReturn(page, key)`, once, in `sessionStorage`, generic over the state; no storage or unreadable text gives `null`. `lib/season.ts` uses it, with the same behaviour as now.
  - `routes/+page.svelte`: a tap on a game in an open list keeps `{ kind, scrollY }` under the key of the game. `afterNavigate`: a return from that game (`from.route.id` and its id) opens the list of `kind` when the item still has a list, and scrolls after `tick()`; else all lists closed, at the top. What is kept is dropped on every other visit.
- **Tests** (`start.e2e.ts`): enter the schedule of two games in a row: the list is open after each return, without the done game and with the right count; the browser's back does the same; an item with one game left shows no list; a new visit has all lists closed.

### Step 2: The game list under "More"
- **Goal**: requirement 5.
- **Changes**: new route `/game-list` (`+page.ts` loads the selection and `loadLatestReading`; `+page.svelte` has `ReadGameList`); a link "Game list" last in "More"; `openItemLink` gives `/game-list?from=start`; "Back" goes to `/` with `?from=start`, else to `/more`. Remove the card, `readings`, `reload` after a reading and its error line from "Season".
- **Tests**: move the tests of the card in `choose.e2e.ts` and `season.e2e.ts` to the page; both open items open it; "Back" to both places; without a team the line and no button; after a reading "Season" shows the new games; the page fits 320 px and is accessible.

### Step 3: The server says what is lighter and what is ours
- **Goal**: one rule for both pages.
- **Changes**:
  - Core, `start_page.rs`: one predicate for a game that must still be checked, used by `games_not_checked`, `duty_games_not_checked` and `event_look`:
    ```rust
    /// The game needs its check: it has one (`check_kind`), is in the game list, not "not played"
    /// and not checked. The caller looks at the date.
    fn needs_check(scheduled: &ScheduledGame, places: Option<&GamePlaces>, checked: bool) -> bool
    ```
    The same for a training (`events/training.rs`): a predicate on a `SeasonRow`, used by `not_opened` and `not_checked`.
  - `event_look(event, places, game_checked, today)`: before `today`, `Normal` only when the event needs to be opened or checked; from `today`, the rule of now, and a checked duty game is `Lighter`.
  - New `is_ours(event, places, has_record) -> bool`: a training; a team game; a game with a check (`check_kind`) or `has_team_places`; or `has_record` (drivers set above 0, a player on a place, or a stored answer). A game kept only because a place names another club team is not ours.
  - Move `event_look` and `is_ours` to a new module `output/event_row.rs`: they are no longer only for the start page.
  - Server: `EventView` gets `look`, `ours`, `side`, `opponent`, set in `event_view_with`; `StartEvent` goes, `next` is a list of `EventView`. `SeasonDuties::has_record(id)`. `GET /api/season` keeps `coming` and `past`.
  - `just api-types`; the start page reads the new fields.
- **Tests**: core: `event_look` for past events, each kind and state; a past event is `Normal` exactly when the open item functions have it (one test over a mixed season); `is_ours` for each reason, kept by drivers, a player, an answer, and only by another team. Server: the fields on `/api/season` for a coming, past, kept and earlier-season event; a checked duty game of today is lighter on `/api/start`. Change `item["event"]` in the tests of the server.

### Step 4: One row for both pages
- **Goal**: requirement 4.
- **Changes**: `StartEventRow.svelte` becomes `EventRow.svelte` (the old `EventRow` goes), with `onCancel`, `onGame` and `gameHref` (the address of the game: each page has its own "Back") as optional props, and `past`; no bar when the game has no places of the team; `rowPlacesText` leaves "Schedule not entered" out for a past game without a place of the team. `SeasonEvents` uses it. `gameTitle` takes an `EventView`.
- **Tests** (`season.e2e.ts`, and the tests in `checked`, `duties`, `not-played`, `game-attendance` that read a row of "Season"): a home and an away game, a duty game, a game that is not ours, a cancelled training, "Cancel"; a past duty game filled but not checked is normal, after "Mark as checked" lighter.

### Step 5: One list with filters and a jump
- **Goal**: requirements 1, 2 and 3.
- **First a trial** (not merged): a season with about 150 past events, opened at today in Chromium and on the phone of the coordinator through `just dev`. When it jumps or flickers, stop and go back to the design.
- **Changes**:
  - `lib/season.ts`: `allEvents(answer)` joins `past` and `coming` with a stable sort by date (the order within a date stays); `Filters = { team: 'ours' | 'not_ours' | 'all', type: 'all' | 'games' | 'trainings' }`; `chooseTeam` and `chooseType` with the rule for "Not ours" and "Trainings"; `visible(events, filters)`; `monthsOf(events)`; `emptyLine(filters, season)`. The labels, parts and "Show cancelled" go; `Labels.svelte` goes; `FilterToggle.svelte` stays, the list of changes uses it.
  - New `lib/place.ts`: `placeInView()` gives the key and date of the first row below the top part and its distance to it; `goTo(place)` scrolls to that row, else to the first row on or after the date, else to the last row. Used by the opening, the jump, a change of filter and the return. Every row, and the Today line, has `data-place` (key) and `data-date`.
  - Opening: `afterNavigate`, `await tick()`, `goTo`, in the same task as the first show of the list, so nothing is painted in between. The app starts on the client only, so no list from the server shows first.
  - The space below the list: a minimum height of the last part, so that each row can be the first line.
  - New `SeasonBar.svelte`: the two lines, `position: sticky` below the header of the app, only when the screen is at least 500 px high. Below it a place for messages, hints and the form of "Add training", sticky too while it has something. The date headings stick below the bar.
  - "Month" is a `<select>` whose chosen option is an empty-valued one with the name of the month in view; after a choice it goes back to it, so the same month can be chosen again. The name follows the scrolling with an `IntersectionObserver` on the date headings.
  - Each `<select>` has a label for a screen reader; "+" has the name "Add training".
- **Tests** (`season.e2e.ts`; adapt `choose`, `duties`, `checked`, `game-attendance`):
  - opens with Today as the first line: with past events, without an event today, with nothing after today (answer changed with `page.route`), and after a reload; an earlier season opens at its first event;
  - "Month": to a past and a later month, to the month that shows, back to Today, to the last month with few events; follows the scrolling;
  - filters: each choice, the two rules for "Not ours" and "Trainings", stays at the date, the empty lines, defaults at a new visit and another season;
  - return from a game and a training with "Back", the browser's back and after "Delete training": filters and place; a game that no longer fits is gone;
  - a failed "Cancel", the form and the hints are in the viewport when the page is at today;
  - the list starts at most 200 px from the top at 390 x 844; no cut-off text and no sideways scroll at 320; the bar is not sticky at 844 x 390; accessible in light and dark.

## Decisions
| Decision | Reason | Decision record? |
|----------|--------|------------------|
| The server says for each event whether it is lighter and ours; the pages only show and filter | One rule, shared with the open items; the pages cannot disagree | Yes, at Close |
| The page scrolls as a whole; it opens at today with a scroll before the first paint | Normal scrolling on a phone; loading the past on demand makes the list jump; a scroll area inside the page acts differently with the address bar | No |
| The place is an event and a date, not pixels | Stays right when a filter changes or a game is gone | No |
| `GET /api/season` keeps `coming` and `past`; the page joins them | Many server tests use them; one list brings the coordinator nothing | No |
| Filters are not in the address | As the labels now; each visit opens with the defaults | No |

## Not in scope
- A filter for attention; "Add training" in an earlier season (TEAM-26); "Checked" on the page of a game (TEAM-40); "Back" on the other pages under "More" (TEAM-45); the words of the list of changes; the page "Attendance".

## Test plan
- **Existing tests that must still pass**: all Rust tests, with `item["event"]` changed in step 3; the browser tests of the start page, duties, messages and attendance, changed only where they use the labels, the card or the rows of "Season".
- **New tests**: per step, see above.
- **By hand**: the coordinator opens "Season" on the phone: no visible jump at the opening, enough room for the events, also sideways.

## Compatibility and performance
- No migration, no change of stored data. The stored setting "Show cancelled" of a browser stays there, unused.
- A page that is open during the release of step 3 can fail to show its events until it is loaded again. Accepted: one user.
- The server works out the looks from data it already loads; no new queries.

## Progress
- [x] Step 1: the start page keeps the open list
- [x] Step 2: the game list under "More"
- [x] Step 3: the server says what is lighter and ours
- [x] Step 4: one row for both pages
- [x] Step 5: one list with filters and a jump
- [x] All checks pass
- [x] `/review build`, `/review accept`, and the check on the phone

## Deviations
- **Step 5, after a reload** SvelteKit sets the old scroll position after `afterNavigate`. The page goes to its place again in the next frame, before the browser paints.
- **Step 5, the font**: `load` of "Season" waits for the font, at most 1 second. A font that comes after the opening changes the line breaks above today and moves the list.
- **Step 5, "Month"** follows the scrolling with the scroll event and `placeInView()`, not with an `IntersectionObserver`: the headings stick, so an observer on them does not see which one is first. It is the same rule as for the filters and the return.
- **Step 5, `overflow-anchor: none`** on the page: when a message shows above the list, the list moves down by its height, and the first line stays the first line.
- **Step 5, low screen**: the top part scrolls away, but a message or the form of "Add training" still sticks below the header, so it is in view.

## Review findings
<Written by `/review`. Under each finding the builder adds a dated line: fixed (how), or not
fixed (why).>

### Build review (2027-01-01, a fresh agent)

Read: the diff `main..HEAD` (steps 2–5; step 1 as it is now in the code). Run: the tests of
`team_core`, `season::` and `start::` of the server, clippy, `cargo fmt --check`, `svelte-check`
and lint: all pass. Probes in Chromium on an own server and database with the built front end. Not
run by this review: the browser tests of the project, and a real phone.

- **R1 (bug, to fix): the line "No games of other teams in …" is out of view.** In the current season, when no event fits, the page still goes to the line "Today", and the empty line is above the list, so it is behind the top part. The coordinator sees only "Today" and an empty screen. This breaks story 1 ("every message and hint is in view") and the purpose of the empty line in story 2. The same holds for "No trainings in …" and "No games of the team in …"; an earlier season has no "Today" line, so it is not affected. The test "filters that leave no event say so" cannot see it: it checks the text, not `toBeInViewport()`. *Checked: run at 390 x 844 with no game that is not ours, "Not ours" chosen: the line is at 69–121 px, the top part ends at 169 px. `season/+page.svelte` (`no-events`), `place.ts` (`goToDate`).*
  - *2027-01-01*: fixed: the line shows below the line "Today"; the tests check that nothing covers it.
- **R2 (rule broken): the front end works out the ISO week.** `weekOf` in `web/src/lib/season.ts` repeats `Event::week` of the core, for today without an event. Decision 0022 (valid): the core gives the ISO week, "the front end only groups and formats". It is not under Deviations. Let the server give the week of today in the answer of `/api/season`, or record the exception. *Checked: reading; `weekOf` gives the right week for 5 dates around the turn of a year, so no wrong result now.*
  - *2027-01-01*: fixed: `/api/season` gives `today_week` (`iso_week` of the core); `weekOf` is gone.
- **R3 (logic in the wrong place): half of the rule "ours" is in the server.** `SeasonDuties::has_record` (`api/season.rs`) decides that drivers above 0, a player on a place or an answer makes a game ours. That is a product rule (decision 0001), and it repeats three of the four conditions of `team_core::kept_games`. A new reason to keep a game must now be added in two places, or the game is kept but "Not ours". The technical spec asked for it this way. Suggestion: one function in `contribution/duties.rs` that both use. No test covers these three reasons: the core test gets `has_record` as a given value, and the one server test that reads `ours` has only games that are ours by a place or as a team game. If `has_record` always gave `false`, that server test would still pass; step 3 asked for a test "kept by drivers, a player, an answer". *Checked: reading both functions (they agree now); search for `"ours"` in `crates/server/tests`.*
  - *2027-01-01*: fixed: `has_record` is in `contribution/duties.rs`, and `kept_games` uses it. Tests: each reason in the core; an answer, a number of drivers and a place of another team in `/api/season`.
- **R4 (sibling missed): two ways to a training lose the filters and the place.** Story 2 says that a return from a training shows both. "Add training" opens the training without `keepForReturn`, which `open` and `openGame` do call. And after "Change" to another date on the page of a training, the key of the return is the new date, so what was kept is dropped. In both cases "Back" opens "Season" with "Ours", "All types" at today. Both were so before this change. *Checked: "Add training" by a run (Trainings, March; after "Back": All types, Today); "Change" by a trace of `keyOfOrigin` and `takeReturn`, not run.*
  - *2027-01-02*: "Add training" fixed (see A2). "Change" to another date not fixed: it was so before this change.
- **R5 (note): on a low screen a change of filter can hide the filters.** The top part scrolls away there, and a change of filter that removes the first day calls `goToDate`, which puts the next day at the top. So after a choice in "Type" the coordinator must scroll up again for "Team". *Checked: run at 844 x 390, from the top of the page, "Games": the page moves 161 px and the lists are out of view.*
  - *2027-01-01*: not fixed: the spec says that the top part scrolls away on a low screen and that the list stays at the date in view.
- **R6 (note): the lists have text of 14 px below 360 px wide.** Safari on an iPhone zooms in when a field with text below 16 px gets the focus. Then the page no longer fits the width. *Checked: the size by a run at 320 px; the zoom is known behaviour of Safari, not checked on a phone.*
  - *2027-01-01*: not fixed: at 320 px the three lists do not fit with text of 16 px. For the check on the phone of the coordinator it does not matter when that phone is wider.
- **R7 (docs, for Close at the latest): `docs/architecture.md` is changed only in part.** Still false: "Each event of the list is a `StartEvent`" (this type is gone) and the "Game list" card as a source (`GET /api/start`); the bullet 'The "Game list" card … loads `/api/season` again itself' under "The page Season"; the "Game list" card at `readings.rs` and at `GET /api/readings/latest`; `event_look` under `start_page` (now `event_row`, which is not named, nor `is_ours`); "`/more` (links to Team, Players and Settings)"; "the grouping in `src/lib/start.ts`" (`groupByDate` is in `season.ts`). In `docs/product/`, `season.md`, `start-page.md`, `schedule.md`, `read-the-game-list.md`, `duties.md` and `trainings-and-attendance.md` still describe the labels, the card or "Show cancelled"; that is work for Close. *Checked: search for `StartEvent|Game list" card|Show cancelled|labels|event_look` in `docs/`, without `changes/`.*
  - *2027-01-01*: `docs/architecture.md` fixed; `docs/product/` at Close.
- **R8 (test missing): "defaults at … another season"** is in the test list of step 5, but no browser test changes a filter and then the season. It works. *Checked: search in `web/e2e/season.e2e.ts`; run: "All teams" and "Games", then 2025-2026 gives "Ours" and "All types".*
  - *2027-01-01*: fixed: a browser test.

**Right, checked by a run:** the opening at today, and after the browser's back from another season;
each choice of "Month" puts its first event on the first line and shows its name, for 4 combinations
of the filters; a change of filter goes to the next date, or to the last event when none follows.
**Right, checked by reading:** the look of a past event and the open items use the same `needs_check`;
the domains of the core; the return of the start page. **Not checked:** the reason given under
Deviations for the second scroll after a reload.

### Acceptance review (2027-01-01, a fresh agent)

**Verdict: accepted with notes.** "Season" is now the page to find an event, as the spec and the
idea meant it. One criterion is not met (A1): a small fix, to do before the merge of step 5. It
needs no change of the spec, so nothing goes back to Discover.

Run: the browser tests up to "Season" (94 pass), and probes in Chromium with the built front end on
an own server and a separate test database. The view was formed before reading Deviations; the
build review was read only after the probes.

| Story | Matches the intent? | How checked |
|---|---|---|
| 1 Find an event in one list | Yes, but for A1. The list starts at 169 px at 390 x 844; nothing is cut off at 320 px; the top part scrolls away on a low screen | runs at 5 screen sizes |
| 2 Choose what shows | Yes, but for A1; A2 is a note. A game on "Not ours" that gets a place of the team is gone on return, and is on "Ours" with the blue bar | run |
| 3 Rows that look like the start page | Yes. A past duty game with a place of the team is normal, and lighter after the check; a past game without a place is lighter, without "Schedule not entered" | run; the games kept for drivers or an answer only by reading |
| 4 The game list under "More" | Yes | browser tests, and reading |
| 5 Work through an open item | Yes, with "Back" and the browser's back, at the same place | reading the code and the browser test in `duties.e2e.ts`; "Check" of pull request 28 is green; not run here |

- **A1 – concerning deviation (the same as R1, found independently): with no event under the filters, the coordinator sees no explanation.** In the current season the page goes to the line "Today", and "No games of other teams in 2026-2027." is above it, behind the top part. What shows is "Today · Mon 12 Oct" and an empty screen, so it looks as if the page failed. This breaks story 2 ("one line says so") and story 1 ("every message and hint … in view"). The test reads only the text, so it passes. *Checked: run at 390 x 844, "Not ours" with no such game: the line is at 69–121 px, the top part ends at 169 px; the same for "Trainings" without trainings, where the hint about Settings does show.*
  - *2027-01-01*: fixed, see R1.
- **A2 – neutral drift (the same as R4): after "Add training", "Back" opens "Season" at today with "Ours" and "All types".** By its words, story 2 covers this return too. It was so before the change, and the analysis calls "Add training" right as it is. But the page now opens at today and not at a list of coming events, so a coordinator who adds some trainings in March must go back to March each time. The coordinator decides: fix it now, or a new issue. *Checked: run with "Trainings", March.*
  - *2027-01-02*: fixed, the coordinator agreed: "Add training" keeps the filters and the place.
- **A3 – neutral drift: with large text the top part does not hold its two lines.** With text of 22 px in place of 16 at 390 px wide, the title takes three lines, "All types" and "Today" are cut off in their lists, and the list starts at 287 px. The criteria name only the normal size, but Steve's warning names large text. The title could drop the word "Season" sooner. *Checked: run with a larger root font size; not with the text setting of a phone.*
  - *2027-01-01*: not fixed: outside the criteria. The check on the phone of the coordinator shows if it matters there.

**The deviations of step 5**: all five are **faithful adaptations**. The second scroll after a reload,
the wait for the font and `overflow-anchor` serve "opens at today" without a jump; "Month" by the
scroll event gives what the criterion asks; a message that sticks on a low screen is what "in view"
means. The cost of the wait for the font is at most 1 second at a first visit.

**The open questions of the idea** are all answered in the spec, and built that way: two lists in
place of a row of 5 filters, "Ours" for what "Duty games" left unclear, the past above today in
place of "Earlier weeks", no "Schedule not entered" on past games without a place of the team, and
the game list as a link in "More". The page "Attendance" stays out of scope.

**Not checked**: a real phone (the log says that the coordinator's trial of the opening passed), and
the list "Month" in Safari.
