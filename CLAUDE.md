# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project knowledge

@AGENTS.md

## Commands

The pinned Nix dev shell (Rust, sqlx-cli, Node for the front end, PostgreSQL client, just, and on Linux the mold linker) is already loaded: run the tools directly. Never use `nix develop` or `nix build` with `path:.` (see AGENTS.md, "Dev environment").

- Local database: `just db-up` / `just db-down` (PostgreSQL from `compose.yaml`); `just migrate` creates the database in `DATABASE_URL` and applies migrations
- Run the server: `just serve` (settings from `.env`, see `.env.example`)
- All checks: `just check` = `lint-ci` (actionlint, shellcheck), `api-types-check`, `check-rust` (fmt, clippy `-D warnings`, tests), `check-web` (svelte-check, lint, build), `e2e` (Playwright), `check-sqlx` (last: it forces the next compile). CI runs the same recipes.
- Images: `just images`, then `just smoke` (needs `just db-up`)
- Front end: `just web-install` once; `just dev` for the Rust server (logged in as Developer) plus the Vite dev server on port 5173
- One test: `just test -p team --test server health::readiness` (compiles against `DATABASE_URL`, runs on the test database)
- After changing an SQL query: `just prepare`, commit `.sqlx/`
- A new migration that new queries need: `sqlx migrate run` first (queries are checked against the database at compile time), then `just prepare`

Database tests use `#[sqlx::test]`; each test gets its own database. `just test` runs them on `postgres-test` (in memory, port 5433, started by `just db-up`), not on the database of `just serve`. A new test file of the server is a module in `crates/server/tests/server/main.rs`; only a test that reads the log needs its own program.

### Checks while working

Waiting for checks is about a third of the time the user waits (measured over the sessions up to 2026-10-25). So:

- While working, run only the tests of the part that changed: `just test -p team_core`, or `just test -p team --test server <file>::` for `crates/server/tests/server/<file>.rs` (the files `*logs.rs` are programs of their own: `--test <file>`). Add `cargo clippy --workspace --all-targets -- -D warnings` when the change is done.
- Browser tests, when the behaviour of a page changes: only the file of that page, `cd web && npx playwright test <name>` for `web/e2e/<name>.e2e.ts` (after `just check-web` when the front end changed).
- Before a push of code: `just lint-ci check-rust`; after a change of the front end or the API also `just api-types-check check-web`, and the browser tests of the changed page when its behaviour changes (what a tap does, what is saved, which parts show); for only a text, a number or a style, GitHub runs them; after a change of an SQL query also `just check-sqlx`, last. A change of only documents needs no code checks.
- The full set (`just check`) runs on GitHub, for the pull request. Do not run it locally, unless the user asks or GitHub cannot run it. So code goes to `main` only through a pull request with green checks ("Check", and "Build" when it runs); only documents are pushed to `main` directly.
- When the user asks to merge and the checks are not green yet, turn on auto-merge (`gh pr merge --auto --squash`) and go on with other work.
- After a push, do not watch the CI run unless the user asks; GitHub reports a failed run. Nobody waits for the runs on `main` after a merge, except before a test on the cluster or a release.

## Architecture

See `docs/architecture.md` and `docs/decisions/`. In short:

- `crates/core` (`team_core`): product rules only, no network, database or web crates (decision 0001), in six domain folders (decision 0027): `shared` (season, access), `events` (club search, game, schedule, half seasons, weekly trainings and trainings), `game_list` (comparison of readings and the open changes, guard, nightly reading), `team` (players and their roles, team choice), `contribution` (attendance at trainings and games, reasons, duties: the places, the players on them, the totals and the clashes), `output` (the start page, the events of the page "Season", the Dutch messages to copy, the report). What each may use: events only shared; game_list and team only events and shared (not each other); contribution team, events and shared; output all; shared nothing. A new module goes in one domain; `crates/core/tests/domains.rs` fails on a forbidden use. The server uses only the flat names (`team_core::X`).
- `crates/server` (`team`): settings (`config.rs`), clock and current season (`clock.rs`), database and migrations (`db.rs`), router (`app.rs`, built by `app(state)` so tests call it directly), API (`api/`), login and sessions (`auth/`), the strict reader of the game list source (`source/`, decision 0013), the stored games, the key of a game and the mark "Not played" (`games.rs`, table `games_not_played`, decision 0031), the open changes (`changes.rs`, decision 0016), the timer of the nightly reading (`nightly.rs`, decision 0017), the choice for each season (`followed_teams.rs`, decision 0012), the encryption of the player names (`cipher.rs`, key `PLAYER_NAME_KEY`, decision 0021), players and roles (`players.rs`, with the row lock of a player and the encrypted names), reasons (`reasons.rs`) and weekly trainings (`weekly_trainings.rs`, decision 0018), trainings and absences (`trainings.rs`, decision 0020), the duties of games and the players on their places (`duties.rs`, with the row lock of a game, table `duty_assignments`, decision 0023), answers and extra players at games (`game_attendance.rs`, decision 0028), the page of a game with the choice of a player and the answers (`api/games.rs`), the duty totals (`api/duties.rs`; the corrections after a game are counted in the same `duty_totals`), the messages (`api/messages.rs`, decision 0024), the events of a season (`api/season.rs`, with the loading helpers on a connection), the report of the current season in one read-only transaction (`api/report.rs`, decision 0033), the front-end files and security policy (`web.rs`), and the binary (`main.rs`: `serve` with the timer, `migrate`, `openapi`).
- `migrations/`: forward-only SQL files, compiled in (decision 0004).
- Everything under `/api` needs a session by default; only the two health routes are outside (decision 0007).
- Images: `Dockerfile` (cargo-chef) targets `runtime` and `migration`. CI stages Check, Build, Publish, Release (decision 0010): Build pushes `build-<commit>`; Publish, after Check and Build passed, names it `sha-<commit>` and `latest`; a `v*` tag names the `sha-<commit>` image again. Release steps and the cluster contract are in `README.md`.

## Rules

- No `unwrap`/`expect` outside tests (clippy denies them).
- Errors: `thiserror` enums in library code, `anyhow` only in `main.rs`.
- Logs never contain player names, secrets, cookies, codes or tokens.
