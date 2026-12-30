---
title: Schedule not entered for each half season
type: feature
stage: done
closure: review build   # set by /design: the change can hide reminders without anyone seeing it
created: 2026-11-14
---

# Schedule not entered for each half season

The open item "schedule not entered" counts the home games of a half
season only when enough club teams have their competition for that half, so a home game of one
early team (MSE 1 in January) gives no reminder; then every home game of that half counts, not
only the next 27 days. A club team counts for a half season when one of its competitions has its first game in that half; with home games of the second half the item says how many club teams are known ("second half: 3 of 4 teams known"). The page "Season" does not change, and the list for each club team is parked.

## Log
| Date | Stage | Note |
|------|-------|------|
| 2026-11-14 | idea | created by /vision from the ideas list (lines of 2026-11-14 about the half season and the list for each club team) |
| 2026-11-14 | discover | idea ready for discovery; needed before about 13 December 2026, when the 27-day window reaches the January home games of MSE 1 |
| 2026-11-14 | design | functional spec approved after two spec reviews (serves, with notes); rule: a club team counts for a half season when one of its competitions has its first game in that half; text "· second half: 3 of 4 teams known" |
| 2026-11-14 | implement | technical spec approved: a story in 3 steps; closure review build (a wrong rule hides reminders silently) |
| 2026-12-30 | implement | all 3 steps done, checks pass; build review: no bug, one missing test added (R1); the coordinator accepts the limit of the count with a postponed game (R2) |
| 2026-12-30 | done | closed: start page document, architecture and decision 0039 updated |
