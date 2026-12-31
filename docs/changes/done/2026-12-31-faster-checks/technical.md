# Technical spec: Faster checks

**Status**: done
**Size**: story
**Change**: docs/changes/2026-12-31-faster-checks
**Date**: 2026-12-31

## Objective
Shorten the wait for the Rust tests, locally and on GitHub, without leaving out a test.

## Current state
Each of the 38 files in `crates/server/tests/` is its own program, all libraries are compiled
without optimization, and each database test makes and drops a database on a PostgreSQL that writes
to disk. The measurements are in `change.md`.

## Steps

### Step 1: optimized libraries
`Cargo.toml`: `[profile.dev.package."*"] opt-level = 1`. The crates of the workspace do not change.

### Step 2: a test database in memory
- `compose.yaml`: a second service `postgres-test` on port 5433, data on tmpfs, with `fsync`,
  `synchronous_commit` and `full_page_writes` off. The database of `just serve` stays on disk.
- `Justfile`: `just test [arguments of cargo test]` compiles with `DATABASE_URL` (the queries are
  checked against the migrated database) and runs with `TEST_DATABASE_URL` (default: port 5433).
  `just db-up` starts both. `check-rust` uses `just test`.
- GitHub: the one PostgreSQL of "Check" holds nothing to keep, so it gets the same settings, and
  `TEST_DATABASE_URL` is its address.

### Step 3: one program for the server tests
`crates/server/tests/server/main.rs` with a module for each of the 29 files; the 9 files that read
the log (`logs.rs`, `*_logs.rs`) stay programs of their own (see `LogBuffer`).

## Decisions
| Decision | Reason | Decision record? |
|----------|--------|------------------|
| The full set of checks runs only on GitHub; small sets locally | It ran twice for each change | Yes, 0040 at Close |
| A test database without durability, separate from the local data | The disk writes were more than half of the run | Yes, in 0040 |

## Not in scope
- The browser tests; splitting the job "Check" (decide after the measurement on GitHub).
- cargo-nextest: a process for each test would let the log tests join, but adds a tool.

## Test plan
The same 778 tests pass, and the number stays the same.

## Progress
- [x] Step 1 (2026-12-31)
- [x] Step 2 (2026-12-31)
- [x] Step 3 (2026-12-31; all 778 tests pass, `just test` takes 20–26 s, before about 80 s; the first compile of all libraries took 298 s)
- [x] All checks pass on GitHub (run 52957758032 of pull request #23)

## Deviations
- 2026-12-31 (step 2): the doc tests of `crates/server` are off (`doctest = false`). There were none,
  and compiling them checked the queries against the test database, which has no tables.

## Review findings
