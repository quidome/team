# 0039 – Schedule not entered for each half season

**Status**: valid
**Date**: 2026-12-30
**Change**: [2026-11-14-schedule-per-half-season](../changes/done/2026-11-14-schedule-per-half-season/)

## Context
The referee committee makes its schedule once for each half season, for the home games of all club
teams, and only when the club teams have their games for that half. The open item "schedule not
entered" looked 27 days ahead, game by game. It asked too early (the January home games of a senior
team, whose one competition is known from September) and showed too little (not the whole half that
waits for a schedule).

## Decision
- **A half season is ready when more than 2 club teams count for it** (the coordinator's rule).
  1 January splits the season, by the Dutch date of a game. A club team counts for a half when one
  of its competitions has its first game in that half; only games still in the game list count, also
  a game marked "Not played".
- **The open item holds every coming home game without a schedule of the halves that are ready**,
  with no date limit, and none of a half that is not ready.
- **With a home game of the second half the item has a count**: "3 of 4 teams known". Known = the
  club teams that count for the second half; the others wait: they have games in the first half and
  none in the second.
- **The name of a competition is its key**, within one season. The source gives each number one name
  and each name one number in the four seasons seen, so there is no competition number and no
  migration.
- **Nothing is stored**: `team_core::half_seasons` works it out from the stored games at each load,
  so a game that moves or leaves the game list changes the item at the next reading.
- **"Open places" keeps its 27 days**: a place gets a player only after the schedule is entered.

## Options considered
| Option | For | Against |
|--------|-----|---------|
| The first game of a competition decides the half (chosen) | A senior team never makes the second half ready; uses only dates | A competition that goes on after 1 January is not seen as new |
| Every club team with a game in the half counts | Simple | A senior team counts for the second half from September |
| The words "1e Helft" and "2e Helft" in the competition name | Direct | The source does not promise them |
| Keep the 27 days | No change | Too early and too narrow |

## Consequences
- The open item and the label "Not entered" on "Season" show different games on purpose: "Season"
  shows every home game without a schedule, the open item only those the coordinator can act on.
  This is an exception to decision 0022 (one number for one fact); the review of "Season" decides
  about the label.
- A near home game in a half that is not ready gives no reminder.
- Known limit, accepted by the coordinator on 2026-12-30: when a first-half game of a youth team
  moves to after 1 January, that team has games in both halves and is in neither number until its
  second half is known. The text can say "3 of 3" while a fourth team still waits. Which games the
  item holds does not change.
- A club team that withdrew after the first half stays "waiting".
- The threshold is fixed, not a setting.
