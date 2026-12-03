# Frontend Reliability and Performance Implementation Plan

> **For agentic workers:** Native execution via the approved implementation plan. Steps use checkbox syntax for tracking.

**Goal:** Integrate all pending topics, repair learning/progress behavior, and improve accessibility and measured rendering performance without breaking offline use.

**Architecture:** Retain classic scripts and add pure, testable CourseState rules. Use the topic registry for navigation and completion checks.

**Tech Stack:** HTML, CSS, JavaScript, Node.js node:test.

**Spec:** README.md, CONTRIBUTING.md, and the approved audit.

## Tasks

- [ ] Add failing renderer/state tests and integrate six pending topics.
- [ ] Normalize saved progress, repair daily quests/streaks/reset, and separate report rendering.
- [ ] Generate navigation from the registry and complete every topic's completion path.
- [ ] Prevent duplicate game rewards, preserve writing, and fix Memory Match restart.
- [ ] Add keyboard/dialog accessibility, contrast fixes, and safe user-name rendering.
- [ ] Remove redundant initialization, apply measured CSS/DOM optimizations, and update documentation.

## Verification

Run `npm test`, `npm run check:all`, and browser smoke tests for topic rendering, completion, daily review, reset, game double-submit, writing persistence, keyboard access, printing, and console errors.
