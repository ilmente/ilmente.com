# 0001. Record architecture decisions

- **Status:** Accepted
- **Date:** 2026-12-12

## Context

The site is being rebuilt from scratch, and many of the decisions are still being discussed. We need a place where each decision, the reasons for it and the alternatives are written down, so the discussion can point to something concrete.

## Decision

We keep Architecture Decision Records (ADRs) in `docs/adr/`, one file per decision, numbered in order. Each starts from [`template.md`](template.md).

- A new idea starts as **Proposed**. It becomes **Accepted** once agreed.
- An accepted ADR is not rewritten. A new ADR replaces it, and the old one is marked **Superseded**.
- When a feature is removed with nothing in its place, its ADR is marked **Superseded** and gets a dated "Removed" section saying what went and what stays (as [0008](0008-cv-single-source-ai-and-print.md) did). Small facts that drift (names, lists, examples) are corrected in place.
- [`README.md`](README.md) lists every ADR with its status.

## Consequences

Every non-trivial change refers to an ADR. Open questions live in the ADRs, in a "Later" list, rather than in chat history.
