# Functional spec: Review of the page "Season"

**Status**: approved
**Change**: docs/changes/2026-11-14-review-of-season
**Date**: 2027-01-01

## Context
"Season" is the page where the coordinator finds any game or training of a season, to look at it,
correct it or plan it. The start page has another job: it shows what needs the coordinator now (the
open items) and what comes until the Sunday of next week.

"Season" was made before the start page had open items, so it still does three jobs: find events,
plan trainings, and be a work list. This change gives it one job: **find an event**, and act on it
from there. The coordinator opens it a few times a season, on a phone: to look up a game in three
weeks, to correct the attendance of last month, to add or cancel a training.

## Current behaviour
- From the top: the title, the season choice, the card "Game list" (the button "Read the game list" and the result of the last reading), "Add training", 8 labels in three groups (What, When, Duties), the switch "Show cancelled", and then the events.
- Labels of one group add to the list, labels of different groups narrow it, and a group with no label on shows everything.
- The page opens with "Coming": all games of the team, all home games of other club teams (also those without places of the team), and all trainings.
- "Past" is a second part below "Coming", with the newest date first.
- The rows are cards; the start page has flat rows.

## Analysis
| What | Opinion |
|---|---|
| The top takes too much space | Must change. The coordinator (2027-01-01): more than half of the screen is the game list and the labels. |
| The labels | Must change. The coordinator: annoying and not intuitive. The rules (add, narrow, nothing on = everything) cannot be seen on the page. |
| The labels of Duties ("Entered", "Not entered", "Open places") | Must go. They make a work list; the open items of the start page do that work. |
| All home games of the club at the opening | Must change. Most events the coordinator looks for concern the team. |
| "Coming" and "Past" in opposite orders | Must change. The date is a place in the list, not a choice of what shows. |
| The game list on this page | Must move. The tool reads it every night; the coordinator seldom does it by hand. |
| Headings for each week and date, a tap opens the event, a return keeps the place | Right as it is. |
| "Add training", and "Cancel" on a training day | Right as it is: planning belongs here. |

## User stories

### Story 1: Find an event in one list
**As the** coordinator, **I want to** see the season as one list in date order that opens at today,
**so that** I find a coming or a past event in the same way.

#### Acceptance criteria
- [ ] All events of the season are in one list, earliest date first, under the headings for each week and date as now. The parts "Coming" and "Past" are gone.
- [ ] The current season opens at today: the line "Today · Fri 1 Jan" is the first line below the top part, also when today has no event. Earlier events and the heading of its week are above it, later events below it.
- [ ] An earlier season opens at its first event and has no "Today" line.
- [ ] The list "Month" has the months of the season with an event under the filters that are on, and in the current season "Today" as its first choice. A choice moves the list to the first event of that month (or to the "Today" line). It hides nothing. A choice of the month that already shows also moves the list to its first event.
- [ ] The chosen place is always the first line below the top part, also near the end of the list: when few or no events follow, the space below them stays empty.
- [ ] While the coordinator scrolls, "Month" shows the month of the first event in view; at the "Today" line it shows "Today"; with no event below the top part it shows the month of the last event.
- [ ] The top part is at most two lines: the title with the season, "Add training" and "Back"; then the lists "Team", "Type" and "Month". It stays in view while the list scrolls.
- [ ] On a phone of 390 by 844 pixels, the list starts at most 200 pixels from the top of the screen. On a phone of 320 pixels wide nothing is cut off and the page does not scroll sideways: the title shows only the season, "Add training" is a button "+" (a screen reader says "Add training"), and "Month" has short names ("Jan").
- [ ] On a low screen (a phone held sideways) the top part scrolls away with the list, so the events have the room.
- [ ] With more than one season, the season in the title is a choice. The season stays in the address, so a reload keeps it.
- [ ] Every message and hint of the page (a failed "Cancel", "Choose the team to see its games.", the line that points to Settings) and the form of "Add training" are in view when they appear, also when the page is at today.

#### Errors and edge cases
- No events in the season: "No games or trainings in 2026-2027 yet." as now.
- No event today or later: the "Today" line is the last line of the list.
- "Today" follows the Dutch date, as on the start page.

### Story 2: Choose what shows
**As the** coordinator, **I want to** choose between our events and the others, and between games and
trainings, **so that** I see only the events I look for.

#### Acceptance criteria
- [ ] The list "Team" has "Ours", "Not ours" and "All teams". The list "Type" has "All types", "Games" and "Trainings". One choice is on in each list, and the page always shows which one.
- [ ] An event shows only when it fits both choices.
- [ ] **Ours**: each game of the team; each training and training day; each other game where the team has a table or referee place; and each other game where a player of the team still has a duty or an answer (for example a game that left the schedule), or that is kept for the number of drivers the coordinator set.
- [ ] **Not ours**: every other game that "Season" shows now: the home games of other club teams without a place of the team, and a game that left the schedule and is kept only because a place names another club team.
- [ ] Each visit, and each choice of another season, opens with "Ours" and "All types".
- [ ] Trainings are always ours. A choice of "Not ours" while "Trainings" is on sets Type to "All types"; a choice of "Trainings" while "Not ours" is on sets Team to "Ours".
- [ ] After a change of filter the list stays at the same date: the first event in view is the first one on or after the date that was in view, or the last event when none follows. At the "Today" line the list stays at "Today".
- [ ] A return from a game or a training ("Back", the browser's back, or after "Delete training") shows the same filters and the same place. A game that no longer fits the filters is gone from the list (for example with "Not ours" on, after the coordinator gave a place of it to the team).
- [ ] The 8 labels and the switch "Show cancelled" are gone.

#### Errors and edge cases
- No event fits: one line says so, for example "No games of other teams in 2026-2027." or "No trainings in 2026-2027.".
- A season without trainings keeps the line that points to Settings. It does not show while "Games" or "Not ours" is on.
- No team chosen in the current season: the trainings show, with "Choose the team to see its games." as now.
- A home game of another club team whose schedule is not entered has no places yet, so it is "Not ours" until the coordinator enters a place for the team.

### Story 3: Rows that look like the start page
**As the** coordinator, **I want to** read the same kind of row on both pages, **so that** I see at
once what an event is and whether something is left to do.

#### Acceptance criteria
- [ ] The rows are those of the start page: a game of the team with the orange background and bar ("Home game against …", "Away game at …"); another game with places of the team with the blue bar and the two teams; a training without a bar.
- [ ] Any other game (a game that is "Not ours", or is ours only through an answer) has the two teams and no bar.
- [ ] **Lighter, today or later**: the rule of the start page (a training that is checked or cancelled; a game marked "Not played"; a game of the team that is checked; another game whose places of the team are all filled and whose schedule is entered), and also a duty game that is checked. The start page follows this addition too.
- [ ] **Lighter, before today**: every event that does not ask for attention. Normal are only: a training day not opened, a training not checked, a game of the team not checked, and a duty game not checked, each with the conditions of its open item (so not a cancelled training, a game marked "Not played", or a game that left the game list). Filled places do not matter here. This holds in every season, also where the start page has no open items for it.
- [ ] A cancelled training always shows, as "Cancelled".
- [ ] A past game without a place of the team does not show "Schedule not entered".
- [ ] All else a row tells now stays: the hall and town of a game of the team, the count of who comes, the places with their players, "Not played", "Checked", "extra", what changed, and "no longer in the game list".
- [ ] "Cancel" stays on a training day that is not opened.

#### Errors and edge cases
- A cancel that fails shows its message, as now.

### Story 4: The game list under "More"
**As the** coordinator, **I want to** find the game list away from my events, **so that** it takes no
space on a page that I use for something else.

#### Acceptance criteria
- [ ] "More" has the link "Game list" to a page of its own, with all that the card shows now: "Read the game list", the result line, "Last read", a failed reading, the held-back warning with "These games are really gone", and "may be out of date".
- [ ] The open items "The last reading of the game list was held back." and "The games may be out of date since …" on the start page open this page.
- [ ] "Back" returns to the page it was opened from: "More" or the start page.
- [ ] "Season" shows nothing of the game list. After a reading, the next visit to "Season" shows the new games.

#### Errors and edge cases
- No team chosen for the current season: the page says "Choose the team first." with a link to the start page, and has no button.

### Story 5: Work through an open item without losing the place
**As the** coordinator, **I want to** return to the open list of an open item, **so that** I can enter
the schedule of the referee committee for many games in a row.

This story replaces the label "Not entered" of "Season".

#### Acceptance criteria
- [ ] The coordinator opens the list of games of an open item on the start page, opens a game from it, and returns ("Back" or the browser's back): the same list is open, at the same place on the page.
- [ ] A game that is done meanwhile is gone from the list, and the count of the item is right.
- [ ] This holds for each open item with a list of games.
- [ ] A new visit to the start page opens with all lists closed, as now.

#### Errors and edge cases
- The item is gone, or has one game left and so no list: the start page shows as at a new visit.

## Interface
```
2026-2027 ▾                     +   Back
[ Ours ▾ ] [ All types ▾ ] [ Today ▾ ]
-----------------------------------------
 Today · Fri 1 Jan
 Sat 2 Jan
  14:30  Home game against ...
Week 1 · 4 Jan – 10 Jan
 Tue 5 Jan
  19:45  Training            Not opened
```
"More": Team · Players · Settings · Game list.

## Consistency
- The rows, and the rule for lighter, are those of the start page.
- A return that keeps the place works on "Season" now; the start page gets the same.
- The tool never locks a past event (`docs/product/principles.md`): each one is still one tap away.

## What changes for existing users
- No stored data changes.
- A single failed nightly reading shows only under "More" (now also on "Season"). After 3 nights without a good reading the start page warns, as now.
- The labels "Entered", "Not entered" and "Open places" are gone. Games soon with open places are open items on the start page. So are coming home games without a schedule, for a half season in which more than 2 club teams have a competition that starts in it. Before that the referee committee has no schedule; such a game is on "Season" with "All teams" or "Not ours" (a home game of the team with "Ours"). All coming open places are in the duty overviews.
- The setting "Show cancelled" of each phone is no longer used.

## Warnings from architect and engineer
- **[Steve]** A season has a few hundred events. Opening at today with the past above it must not jump or flicker on a phone.
- **[Steve]** The top part, the header of the app and the date headings all stay in view while scrolling. Together they must leave enough room for the events, also when the phone is held sideways or the text is large.
- **[Bruce]** Whether an event is lighter is known now only for the events of the start page, of today or later. "Season" needs it for every event. The part for past events must come from the rules of the open items, or the pages will differ.
- **[Bruce]** "Ours" depends on the team of the chosen season, not on the team of now.
- **[Bruce]** A return to the start page loads the open items again, so the list can be shorter than before. The place must still be sensible.

## Not in scope
- A filter for events that need attention: the start page does this.
- "Add training" in an earlier season (TEAM-26).
- Where "Checked" is on the page of a game (TEAM-40).
- The list of home games and the last game for each club team (TEAM-46).
- "Back" on the other pages under "More" (TEAM-45).
- The page "Attendance".

## Open questions
None. The coordinator approved the words "Ours" and "Not ours" on 2027-01-01 (`docs/language.md`).
The list of changes keeps its words "Possible duty games".

## Spec review
<Filled in by `/review spec` (a fresh agent). One row per user story. Design does not start
without this table. A "does not serve" row sends the spec back to Discover.>

| Story | What the user is doing here | Verdict | Note |
|---|---|---|---|
| 1 Find an event in one list | Looking up one game or training, weeks ahead or back, on a phone | serves – note | One list with a jump by month fits "find". Three criteria do not work as written: S2, S3, S4. |
| 2 Choose what shows | Hiding what does not matter for this search, mostly the other teams' games | serves – note | Two lists with one visible choice each are clear, and "Ours" fits what the coordinator mostly looks for. Small gaps: S5, S6. |
| 3 Rows that look like the start page | Seeing what an event is and whether its record is complete | does not serve | The shared rows are right. The rule for lighter is not: for past duty games it says the opposite of the open items (S1). A small correction is enough. |
| 4 The game list under "More" | Reading the game list by hand, seldom, or solving a held-back reading | serves – note | Frees the space, and the open items still lead there. One signal gets weaker: S7. |
| 5 Work through an open item without losing the place | Copying the committee's schedule, many games in a row | serves | Replaces the work list that "Season" loses, at the place where that work now starts. |

Reviewed 2027-01-01. The spec fits the vision: each page shows only what its work needs.

**To correct before Design**
- **S1 (story 3): the start page's rule for lighter is wrong for past duty games.** That rule was made for events of today or later. For a duty game it looks only at filled places and the entered schedule, never at "Checked". So on "Season" a past duty game with all places filled but not checked is lighter ("nothing left to do"), while the start page has it as the open item "Duty game … not checked". The reverse also happens: a checked duty game with an open place stays normal, although "checked" means it no longer asks for attention. The warning of Bruce asks for the same rule on every event, so Design would build this faithfully. Say what lighter means for a past duty game, for example: lighter when it is checked. *Checked: trace of `event_look` and `duty_games_not_checked` in `crates/core/src/output/start_page.rs`, and `start-page.md`; not run.*
- **S2 (story 1): "Today" cannot always be the first line.** When few or no events follow today (June, or a filter with few events), the list is too short to scroll that far. The spec itself says that "Today" can be the last line of the list. The same holds for a jump to the last months, after which "Month" would show an earlier month than the one chosen. The sketch also has the week heading above "Today". Say what the coordinator sees in these cases. *Checked: reading the criteria against each other.*

**Notes for Discover or Design**
- **S3 (story 1): choosing the month that already shows.** "Month" follows the scrolling. At 20 January it shows "January", and choosing "January" to go to its first event may do nothing, because the choice does not change. *Checked: reasoning about a normal pull-down list; not run.*
- **S4 (stories 1 and 3): messages and the "Add training" form can be out of view.** They are now at the top of the page, above the events. When the page opens at today, that place is above all past events. The spec keeps the message of a failed "Cancel" "as now", so the coordinator may not see it; the same goes for the form, "Choose the team to see its games." and the line about Settings. Say that they show in view. *Checked: `web/src/routes/season/+page.svelte`.*
- **S5 (story 2): a game can leave the filter while it is open.** With "Not ours" on, the coordinator gives a place to the team; on return the game is "Ours" and gone from the list. `season.md` says this for the labels of now; the spec does not say it for the filters. *Checked: reading.*
- **S6 (story 2): two kinds of games are not fully described.** A game kept only because a place names another club team falls under "every other game", but not under the description after it. A game that is "Ours" only through an answer has no places, so story 3 gives it no bar or other look. *Checked: trace of `kept_games` in `crates/core/src/contribution/duties.rs`.*
- **S7 (story 4): one failed nightly reading is no longer noticed.** Now it shows when the coordinator opens "Season"; after this change only under "More", until the open item comes after 3 nights. Probably fine, but name it under "What changes for existing users". *Checked: `read-the-game-list.md`.*

**Statements that are not correct**
- "Coming games without a schedule … are open items on the start page": only for a half season in which more than 2 club teams have a competition that starts in it. Before that, such a game is found only on "Season", with "All" or "Not ours". *Checked: `schedule_not_entered` and `HalfSeasons::ready`.*
- "The words 'possible duty game' leave the screens": the list of changes still has the filter "Possible duty games" and the line "No changes of possible duty games not seen." *Checked: search for "possible duty" in `web/src` (`lib/schedule.ts`, `lib/changes.ts`).*
- "Ours" and "Not ours" are new words on a screen, and "Ours" is more than the team games: it includes the duty games. Ask `/vision` about them together with "possible duty game". *Checked: `docs/language.md`.*

**Corrected on 2027-01-01 after this review:** S1–S7 and the three statements above. The verdict of
story 3 is from before the correction.

Not checked: whether the top part fits in 200 pixels and at 320 pixels wide, and the TEAM issues under "Not in scope".

### Second review (2027-01-01, a fresh agent, after the corrections)

This table is the current verdict; the one above is history.

| Story | What the user is doing here | Verdict | Note |
|---|---|---|---|
| 1 Find an event in one list | Looking up one game or training, weeks ahead or back, on a phone | serves – note | S2, S3 and S4 are solved. The fixed top part does not fit a small phone as described (S8), and two edge cases are open (S9). |
| 2 Choose what shows | Hiding what does not matter for this search, mostly the other teams' games | serves – note | S5 is solved, S6 for the most part: one rare game has no clear place (S10). The word "All" is unclear on its own (S11). |
| 3 Rows that look like the start page | Seeing what an event is and whether its record is complete | serves | S1 is solved: for an event before today, normal now means the same as the open items. |
| 4 The game list under "More" | Reading the game list by hand, seldom, or solving a held-back reading | serves | S7 is named. The open items still lead there, and "Back" goes to where the coordinator came from. |
| 5 Work through an open item without losing the place | Copying the committee's schedule, many games in a row | serves | Replaces the work list that "Season" loses. |

The spec fits the vision: "each page shows only what that work needs". No row sends it back to
Discover.

**Notes for Discover or Design**
- **S8 (story 1): the top part is too wide for 320 pixels.** Of the 320, 288 can be used. The first line needs about 330 with "Season 2026-2027" at 16 pixels, "Add training" and "Back", and about 315 with "+ Training". The three lists need about the same with "Not ours", "All types" and "September". So "at most two lines" and "nothing is cut off" cannot both hold with these words. Say what gives way on a small phone: shorter words ("Sept"), or a third line. The sketch says "+ Training", the criterion "Add training": choose one. Also, the top part "stays in view" without exception, while Steve's warning is about a phone held sideways, where the header, the top part and a date heading take about half of the height: the coordinator's complaint again. Let Design release it there. *Checked: text widths measured in a browser with the system font (the tool uses Inter); padding, arrows, gaps and heights are estimates from the components of now.*
- **S9 (story 1 and 2): nothing follows.** "Month" shows the month of the first event in view, and a change of filter goes to the first event on or after the date in view. Neither says what happens when there is no such event, for example at "Today" in late June. Suggestion: "Month" shows the month of the place itself, and the list goes to its end. It is also not said whether another season in the title starts with "Ours" and "All types" again, as the labels do now. *Checked: reading the criteria against each other; `season/+page.svelte` for the labels.*
- **S10 (story 2 and 3): a game kept only for its number of drivers.** A game that left the schedule stays on "Season" when drivers are set above 0, also without a player. By the text it is "Not ours" (no table or referee place, no player), but the description there names only places of another club team; and when it is past, the code sees driver places of the team, so the row could get the blue bar. Rare. Suggestion: "Ours". *Checked: trace of `kept_games` and `has_team_places` in `crates/core/src/contribution/duties.rs`; not run.*
- **S11 (story 2): "All" says not of what.** The lists have no visible name in the sketch, so the line can read "All · All types · January". "All teams" is clear and matches "All types". *Checked: reading.*
- **S12 (story 1): the sketch does not follow the criterion.** It has the heading of the week above "Today" as the first line; the criterion says "Today" is the first line and that heading is above it, out of view. Correct the sketch, or Design may follow the wrong one. *Checked: reading.*
- **The words "Ours" and "Not ours"** are on the screen in this change, and only the Vision stage adds words. Answer that open question before Design. The question about "possible duty games" in the list of changes can wait. *Checked: `docs/language.md`.*

**Statements checked**: the condition of the open item for games without a schedule (`schedule_not_entered`), coming open places in the duty overviews (`messages.md`), the conditions of the four open items for past events (`start_page.rs`, `training.rs`): all correct. Not checked: the TEAM issues under "Not in scope", and the 200 pixels on a real phone.

**Settled on 2027-01-01 after the second review:** S8–S12 are in the criteria and the sketch. The
coordinator approved the words "Ours" and "Not ours".
