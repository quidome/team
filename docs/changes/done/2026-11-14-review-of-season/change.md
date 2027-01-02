---
title: Review of the page "Season"
type: review
stage: done
closure: review build + accept      # set by /design
created: 2026-11-14
---

# Review of the page "Season"

Does the page "Season" still work well now that the start page holds the open items? Its purpose
becomes: find, plan and correct any event of the season, not a list of things to do; its layout
follows.

## Log
| Date | Stage | Note |
|------|-------|------|
| 2026-11-14 | idea | created by /vision from the ideas list (review of "Season", with the lines of 2026-10-25, 2026-10-27 and 2026-11-10) |
| 2026-11-14 | discover | ready for Discover as a review of current behaviour; after the change "Schedule not entered for each half season" |
| 2027-01-01 | discover | purpose confirmed with the coordinator: find an event, then correct or plan it; not a work list. Filters Team and Type, and a jump to a month; no filter for attention. `functional.md` drafted, spec review next (TEAM-2) |
| 2027-01-01 | discover | spec review: story 3 did not serve (the lighter rows were wrong for past duty games); corrected with the other notes, second review next |
| 2027-01-01 | discover | second spec review: every story serves; its notes S8–S12 settled in the spec. Waits for the approval of the coordinator, and the words "Ours" and "Not ours" for `/vision` |
| 2027-01-01 | design | the coordinator approved the spec and the words "Ours" and "Not ours"; ready for Design |
| 2027-01-01 | design | the coordinator agreed on the architecture, the details, the five steps and the closure `review accept`; `technical.md` drafted, waits for approval |
| 2027-01-01 | implement | the coordinator approved `technical.md`; ready for Implement. Closure `review accept`: the change is mostly what the coordinator sees and does, which the checks judge only in part |
| 2027-01-01 | implement | all five steps built; the trial of the opening passed on the phone of the coordinator. Closure raised to `review build + accept`: step 5 met two surprises (the scroll position after a reload, a late font; see Deviations) |
| 2027-01-02 | implement | both reviews done: accepted with notes. R1 (= A1), R2, R3, R7 (the architecture) and R8 fixed; A2 ("Back" after "Add training") fixed too, the coordinator agreed; next the check on the phone |
| 2027-01-02 | close | the coordinator checked the page on the phone: it works well. All five steps and the review fixes are merged (pull requests 24 to 30) |
| 2027-01-02 | done | product documents, architecture and decision 0041 updated; "Back" after "Change" of a training's date goes to YouTrack as a small issue |
