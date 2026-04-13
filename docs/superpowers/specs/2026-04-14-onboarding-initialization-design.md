# Onboarding Initialization Design

Date: 2026-04-14
Product: Local Music Remixer
Status: Draft for review

## Summary

Replace the current blocked bootstrap card with a dedicated first-run onboarding flow. The new flow is a hard gate: users must complete machine detection, installation planning, and initial model download before the main application is unlocked.

The onboarding experience is split into two steps:

1. Machine detection
2. Installation confirmation and download

The system should:

- detect machine capability, with GPU/VRAM as a key recommendation input
- default to the disk with the most free space
- automatically create a unified app root directory on that disk
- allow the user to override the default target directory
- recommend one of several real model bundles
- allow the user to switch to a different bundle
- perform dependency installation and model download inside the onboarding flow
- persist the final installation layout for later runtime use

The visual system should move toward `shadcn/ui` primitives for cards, progress, radio groups, selects, dialogs, and form layout.

## Goals

- Make first-run setup feel like a deliberate device installer instead of an error recovery flow.
- Remove ambiguity about where models, songs, caches, and databases are stored.
- Recommend an installation plan automatically based on the machine.
- Support real multi-model bundle selection on day one.
- Show visible progress during dependency installation and model download.
- Prevent entry into the main app until onboarding is complete.

## Non-Goals

- Full cloud fallback design
- Post-install model marketplace
- Fine-grained per-file install customization for normal users
- Directory migration UX in this phase
- Multi-user profile support

## User Decisions Captured

- Use a dedicated onboarding route instead of the current homepage blocking panel.
- Split onboarding into two steps:
  1. machine detection
  2. installation confirmation
- Default to the disk with the largest available free space.
- Automatically create a unified app root directory, but allow the user to choose a different custom directory.
- Offer real multiple model bundles in the first version.
- Recommend bundles by machine class, with VRAM as a key signal.
- Present installation options as bundle cards:
  `light`, `standard`, `high quality`
- Lock the app until onboarding is fully completed.
- Keep the onboarding presentation text-first; no browser companion is needed.

## Current Problems

The existing startup flow is optimized around runtime repair, not first-run setup:

- bootstrapping is shown as a blocking card inside the main shell
- the settings page is carrying installation detail that belongs in first-run setup
- the current runtime DTOs do not model install location or selected model bundle
- model storage currently assumes a single cache path
- dependency installation and download progress are treated as repair status instead of onboarding state

This makes the first-run experience feel accidental and hides important decisions from the user.

## Proposed Information Architecture

### Route Structure

Add a dedicated onboarding route, for example `/onboarding`.

Startup entry rule:

- if onboarding is incomplete, route to `/onboarding`
- if onboarding is complete, route normally into the application shell

The homepage blocking panel remains only as a defensive fallback if runtime state becomes invalid after onboarding.

### Primary States

The onboarding flow should use its own state machine, not the current repair-only state:

- `idle`
- `detecting`
- `reviewing_machine`
- `configuring_install`
- `installing`
- `completed`
- `failed`

### Step Structure

#### Step 1: Machine Detection

Purpose:

- inspect the current machine
- classify hardware capability
- select a recommended installation bundle
- select a recommended disk target

Displayed data:

- chip / CPU summary
- GPU type
- usable VRAM or unified-memory-derived estimate
- system memory
- available disks and free space
- recommended machine class
- recommended model bundle

Primary actions:

- `Continue`
- `Re-scan machine`

This page should be read-only apart from re-scanning. Users do not choose install options yet.

#### Step 2: Installation Confirmation

Purpose:

- confirm install location
- show default app root directory
- allow custom directory override
- show bundle cards and advanced model details
- launch installation

Displayed sections:

- installation destination
- generated directory structure
- bundle selection
- advanced model detail drawer or expandable section
- estimated size summary
- final install plan summary

Primary actions:

- `Back`
- `Start Download and Install`

## Storage Design

### Default Disk Selection

The default storage target is the mounted disk with the largest free space that passes minimum writeability checks.

### Default Directory Layout

When a disk is selected, the app automatically generates a root directory:

`Local Music Remixer/`

Suggested subdirectories:

- `models/`
- `library/`
- `db/`
- `cache/`
- `logs/`

Example:

`/Volumes/ExternalSSD/Local Music Remixer/`

The user can switch from the auto-generated default to a custom directory picker.

### Persisted Installation Configuration

Persist a local onboarding/install config containing:

- onboarding completion flag
- selected disk identifier
- selected root path
- derived paths for models, library, db, cache, logs
- selected bundle id
- installed bundle ids
- last hardware inspection payload
- installation timestamp

This config should be stored locally and loaded at startup before routing.

## Model Bundle Design

### Bundle Presentation

Step 2 should present three top-level bundle cards:

- `Light`
- `Standard`
- `High Quality`

Each card should display:

- recommended badge if applicable
- target machine class
- estimated storage footprint
- suggested VRAM range
- expected quality / speed tradeoff

### Advanced Details

An advanced section expands below the selected card and shows the actual model components included in that bundle. The simple bundle choice is the primary UX; model-level detail is secondary.

### Recommendation Logic

Recommendation should use a machine profile with VRAM as a core input:

- CPU-only or low-end devices recommend `Light`
- mid-tier Apple Silicon or moderate VRAM devices recommend `Standard`
- high-memory / high-VRAM devices recommend `High Quality`

For Apple Silicon, unified memory can be mapped into an estimated usable local-generation tier rather than exposed as raw marketing numbers alone.

The exact thresholds should live in a backend-owned bundle registry so UI, recommendation, and install execution all read from the same source of truth.

## Installation Flow

Once the user confirms installation:

1. create the app root directory and subdirectories
2. create or sync the Python environment
3. install inference dependencies
4. download the selected model bundle
5. initialize the local database and storage metadata
6. validate runtime readiness
7. mark onboarding complete

### Installation Screen

Do not navigate away from onboarding. The second step transitions into an installation mode with:

- one total progress bar
- a current stage label
- stage list cards
- per-stage status icons
- model download progress details

Recommended stage list:

- create app directories
- create Python environment
- install inference dependencies
- download model bundle
- initialize local database
- validate installation

### Progress Expectations

Visible progress is required.

At minimum:

- total percentage
- current stage
- current message
- model download file-level progress or component-level progress

If byte-level progress is not available everywhere, the UX must still expose stable stage progress and file-count progress.

## Error Handling and Recovery

Errors should be stage-specific and resumable.

Examples:

- directory creation failure stays on install configuration and highlights path/permission issues
- insufficient space blocks install start and asks the user to choose another disk
- Python environment creation failure stops at that stage with retry
- dependency install failure stops at that stage with retry
- model download failure resumes from the download stage where possible

Do not reset the entire onboarding flow unless the user changes the install root or selected bundle in a way that invalidates the plan.

If the app closes during installation, the next launch should return to onboarding and restore:

- completed stages
- chosen directory
- chosen bundle
- most recent machine inspection snapshot

## UI Direction

Use `shadcn/ui` as the component foundation for the new onboarding flow.

Relevant primitives:

- Card
- Progress
- Radio Group
- Select
- Dialog
- Collapsible or Accordion
- Form controls

The onboarding page should feel like a local installer:

- strong hierarchy
- explicit system feedback
- concise recommendation language
- zero ambiguity about storage consequences

The current blocked panel and settings repair card should not remain the primary initialization surface.

## Backend Architecture

### Rust Responsibilities

Rust should own:

- machine inspection
- disk enumeration and free-space ranking
- installation plan generation
- onboarding state machine
- persisted install configuration
- startup route gating
- installation stage aggregation

### Python Responsibilities

Python should own:

- environment bootstrap internals
- model download execution
- model-layout validation
- inference worker process after onboarding completes

Rust should orchestrate onboarding. Python should execute install and inference subtasks.

## Data Contracts

Introduce dedicated onboarding contracts instead of overloading runtime repair DTOs.

Suggested DTO groups:

- machine inspection summary
- disk candidate list
- model bundle registry
- installation plan
- onboarding progress state
- persisted install configuration

This keeps onboarding separate from steady-state runtime health.

## Testing Strategy

### Frontend

- onboarding route gating
- step 1 machine summary rendering
- step 2 disk selection and custom directory override
- bundle recommendation and manual switching
- installation progress rendering
- stage-specific error rendering

### Rust

- machine classification rules
- disk ranking and default selection
- installation plan generation
- onboarding state transitions
- completion gate persistence

### Python

- bundle download plan resolution
- stage event emission
- model directory validation
- resumable download behavior

### End-to-End

Smoke flow:

1. launch app in uninitialized state
2. route to onboarding
3. finish machine detection
4. confirm installation plan
5. observe installation progress
6. finish onboarding
7. enter main application

## Open Implementation Notes

- The existing runtime repair flow should be reduced to a fallback support path after onboarding exists.
- The current model path helper should evolve from a single fixed cache location to a persisted install-root-based layout.
- Existing startup logic should gate shell access on onboarding completion before runtime refresh begins.
- Bundle metadata should come from one backend-owned registry to avoid UI/backend drift.
