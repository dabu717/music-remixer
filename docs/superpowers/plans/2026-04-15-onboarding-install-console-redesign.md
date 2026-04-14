# Onboarding Install Console Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the onboarding install screen into a current-stage installation console with real download telemetry for the model download step.

**Architecture:** Extend the bootstrap/install progress payload to carry structured download telemetry, then redesign the onboarding install UI into a top overview, active-stage hero panel, and compact timeline. Keep non-download stages on the same hero framework while only expanding detailed metrics for `download_models`.

**Tech Stack:** React, TypeScript, Tailwind, Vitest, Rust serde models, Python bootstrap hooks

---

### Task 1: Add structured install telemetry contracts

**Files:**
- Modify: `src/features/onboarding/onboarding.types.ts`
- Modify: `src-tauri/src/services/install_runner.rs`
- Test: `src/features/onboarding/pages/OnboardingPage.test.tsx`
- Test: `src-tauri/tests/install_runner_tests.rs`

- [ ] Add optional download telemetry types to the frontend and Rust install progress models.
- [ ] Keep the existing `message` field as the generic fallback for non-download stages.
- [ ] Add tests that prove telemetry fields survive into the onboarding page and Rust progress structs.

### Task 2: Emit real download telemetry from Python bootstrap

**Files:**
- Modify: `python/ace_worker/ace_worker/bootstrap.py`
- Test: `python/ace_worker/tests/test_bootstrap_bundles.py`

- [ ] Add structured download telemetry to emitted bootstrap events.
- [ ] For Hugging Face downloads, emit current file name, completed/total file counts, estimated byte rate, and ETA using the available progress hooks plus repo file metadata.
- [ ] For ModelScope downloads, emit the same telemetry using `ProgressCallback`.
- [ ] Keep source switching intact for `modelscope` and `huggingface`.

### Task 3: Parse telemetry through the Tauri install runner

**Files:**
- Modify: `src-tauri/src/services/install_runner.rs`
- Test: `src-tauri/tests/install_runner_tests.rs`

- [ ] Parse optional telemetry from bootstrap JSON lines.
- [ ] Preserve existing stage mapping and error propagation.
- [ ] Keep non-JSON lines as generic install messages.

### Task 4: Redesign the install page into overview + hero + timeline

**Files:**
- Modify: `src/features/onboarding/components/InstallProgressStep.tsx`
- Modify: `src/features/onboarding/components/InstallStageList.tsx`
- Modify: `src/components/ui/progress.tsx`
- Modify: `src/index.css`
- Test: `src/features/onboarding/pages/OnboardingPage.test.tsx`

- [ ] Replace the equal-weight card list with a compact overview header, active hero panel, and timeline.
- [ ] Style the screen to follow `DESIGN.md`: graphite surfaces, teal active accent, restrained success state, mono metadata, thin instrumentation-style progress bars.
- [ ] Show detailed telemetry only when the active stage is `download_models`.
- [ ] Keep the screen responsive by stacking hero above timeline on narrow widths.

### Task 5: Verify end-to-end behavior

**Files:**
- Test: `src/features/onboarding/pages/OnboardingRoute.test.tsx`
- Test: `src/features/onboarding/pages/OnboardingPage.test.tsx`
- Test: `src-tauri/tests/install_runner_tests.rs`
- Test: `python/ace_worker/tests/test_bootstrap_bundles.py`

- [ ] Confirm onboarding route still renders installation progress from polled events.
- [ ] Run targeted red/green cycles for frontend, Rust, and Python tests.
- [ ] Run repo verification: `pnpm test`, `pnpm typecheck`, `cargo test --all-targets --all-features`, `uv run pytest`.
