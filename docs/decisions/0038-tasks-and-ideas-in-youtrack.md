# 0038 – Tasks and ideas in YouTrack

**Status**: valid
**Date**: 2026-12-30

Replaces [0037](0037-tasks-and-ideas-in-vikunja.md).

## Context
The backlog and the ideas moved from `docs/` to Vikunja (0037). The infrastructure repositories then
moved from Vikunja to YouTrack (`gitops-lab`, decision 0008), and Vikunja will be removed.

## Decision
- The backlog and the ideas are in YouTrack, in their own project, Team Coordinator (`TEAM`).
- Agents use the MCP server of YouTrack as the user `claude-bot`. The working rules are in `AGENTS.md`.
- The rest of 0037 stays: specs, the log of each change, decisions, product documents and releases are
  in `docs/`, and the skill `product-workflow` does not change.
- The 46 open tasks were copied on 2026-12-30 and kept their numbers.

## Consequences
- `.veans.yml` and the `veans prime` hooks are removed.
- Names of players must not be in an issue: the backups of YouTrack are not encrypted yet (PLA-71).
- When the platform is down, agents cannot reach the issues.
