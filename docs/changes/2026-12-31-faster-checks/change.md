---
title: Faster checks
type: technical
stage: design
closure: checks      # set by /design
created: 2026-12-31
---

# Faster checks

The job "Check" on GitHub takes about 6.5 minutes and runs every check one after the other. Shorten
the wait there and in `just check` on the computer, without leaving out a check. Issue: TEAM-44.

## Log
| Date | Stage | Note |
|------|-------|------|
| 2026-12-31 | design | created from the idea TEAM-44. Measured in the `main` run 52943709741 (398 s): setup 73 s, API types 17 s, clippy 11 s, Rust tests 142 s (compile 61 s, run 81 s, 38 test files one after the other), front end 20 s, browser tests 129 s, query data 5 s |
| 2026-12-31 | design | way of working first (coordinator): small sets locally, the full set only on GitHub for the pull request (`CLAUDE.md`, `team.md`); auto-merge on, and a ruleset on `main` that requires "Check" and "Build" (a skipped "Build" counts as passed; admins can bypass it, for documents). The runs on `main` stay as they are: nobody waits for them. The browser tests stay as they are. Open: is splitting "Check" or joining the 38 server test programs still needed? Neither is measured yet |
