# Season

What it does **now**, for the coordinator. Updated at each /close that changes it.

## Purpose
The coordinator finds any event of a season in one place (an event is a training or a game), and
then corrects or plans it: the games of the team, the home games of other club teams, and the
training days and trainings. It is not a list of things to do: that is the
[start page](start-page.md) with its open items.

## Behaviour
- The start page links to "Season", first in the line "Season · Attendance · Duties · Report · More".
- **Which events.** All games of the team (home and away), all home games of other club teams, and every training day and training of the season. Away games of other club teams are not shown. The games come from the team chosen for that season; without a chosen team there are no games.
- **One list**, earliest date first, with a heading per week, Monday to Sunday ("Week 44 · 26 Oct – 1 Nov"), and within it per date ("Sat 31 Oct"). A week without events has no heading. Within a date: known start times in time order, then those not known; at the same time a training comes before a game.
- **It opens at today.** In the current season the line "Today · Fri 1 Jan" (Dutch date) is the first line below the top part, also when today has no event; the past is above it. A reload opens at today again. An earlier season has no "Today" line and opens at its first event.
- **The top part** is two lines: the season, "Add training" and "Back"; then the lists "Team", "Type" and "Month". It stays in view while the list scrolls; on a low screen (a phone held sideways) it scrolls away. On a narrow phone "Add training" is "+".
- **"Team"**: "Ours", "Not ours" or "All teams". **Ours**: the games of the team, the trainings and training days, and each other game where the team has a table or referee place, or has a record (a player on a place, an answer, or a number of drivers the coordinator set). **Not ours**: every other game.
- **"Type"**: "All types", "Games" or "Trainings". An event shows only when it fits both lists. Trainings are always ours: "Not ours" while "Trainings" is on sets "All types", and "Trainings" while "Not ours" is on sets "Ours".
- After a change of filter the list stays at the date in view: the next event on or after that date is the first line.
- **"Month"** jumps to the first event of a month, or to "Today" (only in the current season). It has the months with an event under the filters, hides nothing, and shows the month in view while the list scrolls. The chosen place is always the first line, also near the end of the list.
- **Each visit**, and each choice of another season, opens with "Ours" and "All types". A return from a training or a game opened on "Season" ("Back", the browser's back, or after "Delete training"), also from a training just added, shows the same filters and the same place; a game that no longer fits the filters is gone from the list.
- **The rows** are those of the [start page](start-page.md): a game of the team in orange ("Home game against …", "Away game at …", with the hall and town), another game with places of the team with a blue bar, any other game with the two teams and no bar, a training without a bar. Each row tells what the start page tells: the places with their players, "Not played", "Checked", "extra", and what changed. The count of who comes shows on a coming game of the team with at least one answer or extra player. A game no longer in the game list is crossed out while its change is in the [list of changes](list-of-changes.md); in an earlier season it is hidden.
  - "Schedule not entered" shows while the committee's schedule of a home game of the club is not entered, but not on a past game without a place of the team.
  - **Lighter** (grey): an event with nothing left to do. Today and later: the rule of the start page. Before today: every event, except a training day not opened, and a training, a game of the team or a duty game that is not checked; the same events as the open items, in every season. A cancelled training, a game marked "Not played" and a game that left the game list are lighter.
- A tap on a game opens its page ([duties](duties.md)); a tap on a training opens it (a training day that is not opened becomes a training, see [trainings and attendance](trainings-and-attendance.md)).
- **"Cancel"** on a training day that is not opened cancels it without opening it. A cancelled training always shows, as "Cancelled".
- **"Add training"** (only in the current season) adds a training on a date of the season without a training: the times are filled in from a weekly training on that day of the week, or typed.
- **Season choice**, when there is more than one season: the season in the top part is a list with the current season, and the earlier seasons with a chosen team, roles, weekly trainings or trainings. The season is in the address (`/season?season=2025-2026`), so a reload keeps it.

## Errors and limits
Messages, hints and the form of "Add training" show below the top part and stay in view.
- No team chosen in the current season: the trainings, and "Choose the team to see its games." with a link to the start page.
- A season with no events: "No games or trainings in 2026-2027 yet."
- A season with no training days and no trainings: "No training days or trainings this season. Add a weekly training in Settings." (not while "Games" or "Not ours" is on).
- No event fits the filters: "No events of the team in 2026-2027.", "No games of the team in …", "No games of other teams in …", "No games in …" or "No trainings in …", below the line "Today".
- An address with a season that cannot be read (`?season=abc`): "This season cannot be read." with "Current season".
- After "Change" of the date of a training, "Back" opens "Season" at today with the first filters.
- The page waits for its font, at most 1 second, so that the list does not move after it opens.

## Interface
- Screen: `/season` (with `?season=` for another season), linked from the start page (`/`).
- Server address (needs a login): `GET /api/season?season=`: the season, the current season, today and its week (`today_week`), the first and last day of the season, the seasons to choose, whether the games show (`shown`, `team_needed`, `none`), the club and team of the season's choice, and the events in two parts (`coming`, `past`). Each event has its ISO week (number, Monday, Sunday), a game (with its places) or a training row, `look` (`normal` or `lighter`), `ours`, and for a game of the team `side` (`home` or `away`) and `opponent`. The page joins the two parts and filters.
- The rules: the order is `team_core::season_events`; which games show is `team_core::schedule`, which training rows show is `team_core::season_list`; `team_core::event_look` and `team_core::is_ours` (decision 0041).
