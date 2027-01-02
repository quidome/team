# 0041 – The server says for each event what is lighter and what is ours

**Status**: valid
**Date**: 2027-01-02
**Change**: [2026-11-14-review-of-season](../changes/done/2026-11-14-review-of-season/)

## Context
"Season" and the start page show the same events. A row is lighter when nothing is left to do for
it, and "Season" can show only the events that are ours. The start page had a rule for lighter, made
for events of today and later. For a past duty game it said the opposite of the open items: with all
places filled but not checked it was lighter, while the start page asked for its check.

## Decision
- **The core decides, the server sends, the pages only show and filter.** Each event of `GET /api/season` and `GET /api/start` has `look` (`team_core::event_look`) and `ours` (`team_core::is_ours`), both in `output/event_row.rs`.
- **A past event is normal exactly when an open item can ask for it.** `event_look` and the open items use the same tests (`needs_check` for a game, `SeasonRow::needs_opening` and `needs_check` for a training), and a test compares them over every kind and state.
- **A record makes a game ours.** `team_core::has_record` (drivers above 0, a player on a place, an answer) is the one rule, used by `is_ours` and `kept_games`.

## Options considered
| Option | For | Against |
|--------|-----|---------|
| The server sends `look` and `ours` (chosen) | One rule, tested in the core; the two pages and the open items cannot disagree | Two more fields for each event |
| The page works them out | No change of the server | A second copy of the rules, in TypeScript (against decisions 0001 and 0022) |
| The server filters | Less data | A request for each tap on a filter |

## Consequences
- A new kind of check, or a new open item for a past event, goes into the shared tests; then the rows follow.
- A new reason to keep a game for the team goes into `has_record`.
