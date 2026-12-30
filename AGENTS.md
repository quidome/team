# Team Project Agent Context

This repository contains the `team` project (a team coordinator tool).

## Status

The project started over in October 2026. The old SvelteKit/TypeScript app is removed; its
history is in `docs/changes/done/2026-09-20-mvp/` and its behaviour scenarios are in `features/`
(reference only). The new product is a Rust backend with a Svelte front end; see `docs/vision.md`
and `docs/decisions/`.

## Project knowledge

Product, architecture and planning knowledge lives in this repository under `docs/`. The notes
that used to be in the Obsidian vault (`projects/team/` in the Dev vault) are copied as history
to `docs/changes/done/2026-09-20-mvp/`; read them only when asked or when a stage needs the
history.

Do not invent product requirements or technical decisions when the documents leave them open.

## Dev environment

The Nix dev shell is already loaded. Run cargo and other tools directly. Never run
`nix develop` or `nix build` with `path:.`. If a tool is missing, ask me; do not start a new
shell.

(`path:.` copies the whole directory into `/nix/store`, readable by every user: `target/`,
`node_modules/`, `.git` and `.env` with its secrets.)

Load the settings from `.env` with `set -a && . ./.env && set +a`, with no `nix develop` around
it. `just` loads `.env` by itself (`set dotenv-load`).

## Way of working
This project uses the product way of working (skill `product-workflow`).
Team and roles: `.claude/team.md`. Word list: @docs/language.md
Living documents: docs/vision.md, docs/architecture.md, docs/product/. Open changes: docs/changes/.
Do not read docs/changes/done/ unless asked.

## Tasks and ideas
The backlog and the ideas are in Vikunja (project Team Coordinator), not in this repository
(decision 0037). Agents use the `veans` CLI as the user `bot-team`; `veans prime` prints its
commands. Where a skill of the product way of working says `docs/backlog.md` or `docs/ideas.md`,
use Vikunja:

- Labels: `idea` (nobody decided to do it yet), `change` (has a folder in `docs/changes/`), `small`
  (a fix with nothing to decide). Give each new task one of them (`veans create ... --label idea`).
  A filter needs the label ID: `veans list --filter 'labels in 34'` (32 change, 33 small, 34 idea).
- A line added to the backlog or the ideas list = a new task in the column To-Do.
- An idea that becomes a change: replace the label `idea` with `change`, and link the change folder.
- The stage and the log of a change stay in its `change.md`; the task has the link, the branch and
  the date it is needed, and does not repeat the stage.
- Work started: `veans claim #NN`. Work finished: move the task to In Review. Only the coordinator
  closes a task.
- Specs, decisions, product documents and releases stay in `docs/`.
- If Vikunja is not reachable, say so, go on from the text the user gives, and update the task later.
