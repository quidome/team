# The schedule

What it does **now**, for the coordinator. Updated at each /close that changes it.

## Purpose
The coordinator sees the games that matter, from the game list, and stops keeping the schedule in
the sheet: all games of the team, and the home games of other club teams, where players of the
team can have table and referee duties. The games show on
[Season](season.md), together with the trainings, each with its [duty places](duties.md); the
games of the team of the next two weeks also show in the list of events on the [start page](start-page.md).

## Behaviour
- **Which games.** All games of the team, home and away, and the home games of other club teams. Away games of other club teams are kept, but not shown. The games of a season are those of the team chosen for that season; without a chosen team there are no games.
- On "Season" the lists "Team" (ours, not ours) and "Type" choose the games.
- **Order.** Earliest date first; within a date, games with a known start time first in time order, then those without one.
- Each game shows the start time. A game of the team is orange and shows "Home game against …" or "Away game at …" with the hall and town; any other game shows the two teams (its hall and town are on its page).
- A start time of 00:00 in the game list shows "time not known yet". No results are shown.
- A game that is no longer in the game list is shown crossed out, with "no longer in the game list", while its change is in the [list of changes](list-of-changes.md). After "seen", or when its date has passed, it is hidden, unless it is kept for its duties or answers. A gone game with no change (for example gone in the first reading after a choice) is hidden at once. In an earlier season gone games are hidden.
- A game with a place that names a team, or with drivers set above 0, stays shown also when it is gone or no longer in the schedule (for example home and away swapped), with what changed ([duties](duties.md)). It is "ours" when the team has a place or a record there, not when only another club team has a place.
- A tap on a game opens its page, with its duty places.
- After a good reading on the page "Game list", the new games show at the next visit of "Season".
- Choosing a team reads the game list at once.
- An earlier season's games are on "Season" through its season choice. A renamed hall shows its newest name, also for earlier seasons.

## Errors and limits
- No game fits the lists of "Season": one line says so ("No games of other teams in 2026-2027.").

## Interface
- Screens: [Season](season.md) (`/season`) and the list of events on the [start page](start-page.md) (`/`).
- Server addresses (need a login): `GET /api/season` (the games with the trainings of a season) and `GET /api/start` (the list of events, `next`). Each game has its reason ("team", "duty", or "kept" for a game kept for its duties or answers), whether it is still in the game list, its places, and for a coming game of the team the count of [who comes](game-attendance.md).
- The rule for which games show is `team_core::schedule`, with the games of `team_core::kept_games`.
