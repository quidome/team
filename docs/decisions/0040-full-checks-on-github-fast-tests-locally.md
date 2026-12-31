# 0040 – The full set of checks on GitHub, fast tests locally

**Status**: valid
**Date**: 2026-12-31
**Change**: [2026-12-31-faster-checks](../changes/done/2026-12-31-faster-checks/)

## Context
The full set of checks (6 to 7 minutes) ran locally before each commit and again on GitHub for the
pull request. The Rust tests took about 80 s: most of it was library code without optimization
(168 s of processor time) and the disk writes of PostgreSQL, because each test makes its own
database. Each of the 38 server test files was a program of its own.

## Decision
- **The full set runs only on GitHub, for the pull request.** Locally: the tests of the changed part
  while working; lint and all Rust tests before a push; the browser tests of a page only when its
  behaviour changes. The sets are in `CLAUDE.md`.
- **`main` requires Check, Build and Changes** (a ruleset); a skipped Build counts as passed. Admins
  can bypass it, because documents are pushed to `main` directly. Auto-merge is allowed.
- **The libraries compile with `opt-level = 1`**; the crates of the workspace do not.
- **The tests have their own PostgreSQL**, in memory and without safety for a crash
  (`postgres-test`; `TEST_DATABASE_URL`). The database of `just serve` stays on disk. The queries are
  still checked against `DATABASE_URL`.
- **The server tests are one program**, except the 9 files that read the log.
- **"Check" stays one job**, and the runs on `main` after a merge stay as they are.

## Options considered
| Option | For | Against |
|--------|-----|---------|
| Full set only on GitHub (chosen) | No double wait; one place decides | A browser test can fail after the push |
| Full set locally before each commit | Errors show earlier | 6 to 7 minutes for each change, twice |
| Split "Check" in two jobs | About 4 minutes (estimate) | Two setups and compiles; with auto-merge nobody waits |
| No checks on `main` for content that passed | Less work for GitHub | Weakens "release only checked images" (decision 0010); nobody waits for it |
| `fsync` off on the local database | One server | A crash can destroy the local data |
| cargo-nextest | The log tests could join too | One more tool; the run is fast enough |

## Consequences
- `just test` takes 20 to 26 s, before about 80 s (8 cores). On GitHub the run went from 81 s to 30 s.
- All libraries compile again after a change of the toolchain or the profile: about 5 minutes, once
  on each computer; on GitHub until a run on `main` has saved them.
- Agents work with the account of an admin, so for them the written rule in `CLAUDE.md` is the
  protection, not the ruleset.
