# Tracking Backend Reliability Implementation Plan

> **For agentic workers:** Native execution via the approved implementation plan. Steps use checkbox syntax for tracking.

**Goal:** Make optional tracking idempotent, atomic, safe against stored injection, and consistent with local-first frontend behavior.

**Architecture:** Separate server construction from startup, seed topics from registry.js, batch writes in transactions, and sync stable answer-event IDs through a local outbox.

**Tech Stack:** Node.js, node:test, PostgreSQL, pg.

**Spec:** backend/README.md, backend/schema.sql, and the approved audit.

## Tasks

- [ ] Add testable server construction, unique student upserts, topic seeding, and correct summaries.
- [ ] Validate request bodies and methods; make sync atomic with parameterized batched writes.
- [ ] Add answer event IDs and a retry-safe browser outbox for answers, stars, and topics.
- [ ] Render dashboard values with textContent and document local/public deployment boundaries.

## Verification

Run backend unit/HTTP tests, all frontend checks, and a Neon smoke test only if credentials are available. Do not claim production-safe public ingestion without authentication.
