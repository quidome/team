# 0037 – Tasks and ideas in Vikunja

**Status**: replaced by [0038](0038-tasks-and-ideas-in-youtrack.md)
**Date**: 2026-12-30

## Context
The backlog and the ideas were lists in `docs/backlog.md` and `docs/ideas.md`. The date "before about
13 December 2026" of a change passed without a signal, and the progress of that change was only on
its branch. The infrastructure repositories already keep their tasks in Vikunja with the `veans`
CLI (`gitops-lab`, decision 0002).

## Decision
- The backlog and the ideas are in Vikunja, in their own project, Team Coordinator, not in the
  project Platform of the infrastructure repositories.
- Agents use `veans` as the user `bot-team`. `.veans.yml` (project, view and column IDs, no secrets)
  is in git; the token of the bot is not. `.claude/settings.json` runs `veans prime` at the start of
  a session and before each context summary.
- Specs, the log of each change, decisions, product documents and releases stay in `docs/`.
- This is a trial for this repository. The skill `product-workflow` does not change; the exception
  is in `AGENTS.md`.

## Options considered
| Option | For | Against |
|--------|-----|---------|
| Vikunja for tasks and ideas (chosen) | Due dates and reminders, ideas from the phone, status that does not depend on a branch | One more service; not in the git history |
| Files in `docs/` | One place, works without a network | No reminders; progress can stay on a branch |
| Everything in Vikunja, also specs | One tool | Specs are reviewed and changed together with the code |

## Consequences
- `docs/backlog.md` and `docs/ideas.md` only point to Vikunja, because other documents link to them.
- Each workstation needs the token of `bot-team` (`veans login`).
- When the platform is down, agents cannot reach the tasks.
