---
title: Faster checks
type: technical
stage: done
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
| 2026-12-31 | design | the browser tests before a push only when the behaviour of a page changes; else GitHub runs them (`CLAUDE.md`) |
| 2026-12-31 | design | measured in a copy (table below): joining the test files halves the rebuild, but does not make the run faster; the run is slow because of library code without optimization and the disk writes of PostgreSQL |
| 2026-12-31 | implement | the coordinator approved the three steps of `technical.md`; built on the branch `faster-checks` |
| 2026-12-31 | implement | merged (#23). On GitHub the run of the Rust tests went from 81 s to 30 s; "Check" took 481 s in that run, because all libraries compiled again. The time with saved libraries: not measured yet, about 5 to 5.5 minutes expected (398 s before) |
| 2026-12-31 | done | closed: architecture, `README.md`, decision 0040. "Check" stays one job (coordinator): with auto-merge nobody waits for it |

## Measurements (2026-12-31, 8 cores)
Rebuild of all tests after an edit in the server crate, and the run of the 352 tests of the joined
program (29 of the 38 server test files; the 9 log files need their own process, see
`LogBuffer`). All tests passed in each variant.

| Variant | Rebuild | Run, local PostgreSQL | Run, PostgreSQL in memory without fsync |
|---|---|---|---|
| Now (38 programs) | 17–18.5 s | 82 s (all 778 tests) | – |
| 29 files joined in one program | 9.4–9.7 s | 69 s (all 778 tests: 76–85 s) | 38–41 s |
| + `rsa` and `num-bigint-dig` at `opt-level = 3` | – | 63 s | 36 s |
| + all libraries at `opt-level = 1` (instead of the line above) | 8.1–8.4 s | 50 s | 18 s |

- Processor time of the test program: 168 s without optimized libraries, 19 s with them.
- Cost: compiling all libraries with `opt-level = 1` took 278 s, once after each change of the
  toolchain or many libraries (a clean server build now: 140 s). Not measured: the effect on GitHub,
  and the joined files without optimized libraries against today's files with them.
