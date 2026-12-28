# Phase G — Audit: Live `/structure` vs Version Draft

## Live (`StructurePage`)

| Step | Components | Data source |
|------|------------|-------------|
| units | `DepartmentsSection` | `/companies/:id/departments` |
| jobs | `StructureJobsStep` → `JobGradesSetupPanel`, `JobsManagementSection` | `/company/jobs`, job families/levels |
| positions | `PositionsManagementSection` | `/company/positions` |
| assignments | `StructureEmployeePlacementSection` | employees list + position/job assignment APIs |
| overview | `OrgStructureOverviewPanel` | `/org-structure/overview` + employee profile options |
| versions | redirect | `/org-structure/versions` |

Completion: `useStructureStepCompletion` (Live APIs only).

## Draft (before Phase G)

| UI | Components | Data |
|----|------------|------|
| Horizontal tabs | `VersionDraftEditorTabs` | `fetchDraftContent` |
| Units/positions/relations/jobs | `VersionDraft*Section` | draft CRUD APIs |
| Assignments + Import | `VersionDraftAssignmentsSection` | partial APIs; JSON import preview |

## Reuse vs adapt

| Live component | Reuse in Draft? | Notes |
|----------------|-----------------|-------|
| `StructureFlowStepper` | Yes (mode=draft) | Hide `versions` step |
| `StructureJobsStep` | No | Uses Live job panels |
| `DepartmentsSection` | No | Live department API |
| `StructureEmployeePlacementSection` | Pattern only | Wire via `DraftPlacementAdapter` |
| `buildCompanyStructureFlow` | Yes | Input mapped from Snapshot |
| `OrgStructureOverviewPanel` | Pattern → `VersionDraftOverviewPanel` | No Live overview API |

## Draft APIs (assignments) — backend exists, UI gaps

- GET `…/draft/employees/:id/assignments`
- POST placement, position-assignments, patch, end
- POST job-assignments, change

## Phase G deliverables (implemented)

1. `StructureFlowStepper` `mode="draft"`.
2. `useDraftStructureStepCompletion` + `computeDraftStructureStepCompletion`.
3. `structure-adapters/types.ts` + `draftPlacementAdapter.ts`.
4. `VersionDraftEditorPanel` — 5-step flow (units, jobs, positions+relations, assignments, overview).
5. `VersionDraftEmployeePlacementSection` + `VersionDraftImportWizard`.
6. `mapSnapshotToStructureFlow.ts` + `VersionDraftOverviewPanel` with persons on canvas.

## Remaining gaps (post-G)

- Live `StructureEmployeePlacementSection` not refactored to shared adapter (Draft-only adapter for now).
- Unit/job/position steps still use `VersionDraft*` forms, not `DepartmentsSection` / Live job panels.
- Full patch position assignment UI (assignmentType, non-primary) — API wired partial via history end / job change.
- `VersionDraftAssignmentsSection.tsx` / `VersionDraftEditorTabs.tsx` legacy (unused).