# Codebase map

Paths are relative to the permanent repository root. Validate changes through the normal UI and the graph commands.

| Subsystem | Entry and important dependencies | Tests and invariants |
|---|---|---|
| Entry and shell | `app/index.html`, `app/src/main.tsx`, `app/src/App.tsx`, `app/src/ui/primitives.tsx`, `app/src/product-config.json` | `tests/browser/editor.spec.ts`. Guest local path is primary. Preserve document opening, project pages and accessible controls. |
| Canvas and hits | `app/src/ui/Canvas.tsx`, `app/src/domain/geometry.ts`, `app/src/styles.css` | `tests/domain.test.ts`, browser editor/motion. Same geometry for SVG endpoints, hits and snap. Current paths are orthogonal previews. |
| Patch table and ports | `app/src/ui/PatchBody.tsx`, `app/src/ui/NodeHeading.tsx`, `app/src/domain/patch-layout.ts`, `app/src/domain/port-view.ts` | `patch-layout.test.ts`, `browser/patch-table.spec.ts`. Full always renders every physical interface. Column order and outer anchors are fixed by the approved semantics. |
| Motion | `app/src/motion.tsx`, Canvas pulse path, CSS | `browser/motion.spec.ts`. Point interpolation follows the displayed cable. Motion preferences and Reduced Motion matter even when the path is selected. |
| Graph commands and compatibility | `app/src/domain/model.ts`, `app/src/domain/commands.ts`, `app/src/domain/hardware.ts` | `domain.test.ts`, `hardware.test.ts`, `annotations.test.ts`. Maintain stable IDs, capacity, direction, connector checks, profile rules and explicit review on affected cables. |
| Equipment catalog | `app/src/ui/Equipment.tsx`, `app/src/ui/HardwareDetail.tsx`, `app/src/domain/catalog.ts`, `app/src/domain/manufacturers.ts`, `data/equipment/` | `hardware.test.ts`, `browser/hardware.spec.ts`. Source metadata, review status and actual socket inventories are model-specific. |
| Workstations | `app/src/ui/WorkstationBuilder.tsx`, `app/src/domain/workstation.ts`, `app/src/ui/DeviceImpact.tsx` | `hardware.test.ts`, `browser/hardware.spec.ts`. Installed component keys and port IDs stay traceable across edits. |
| Device Builder and My Equipment | `app/src/ui/DeviceBuilder.tsx`, `app/src/ui/Equipment.tsx`, `app/src/domain/custom-equipment.ts`, `app/src/persistence.ts` | `custom-equipment.test.ts`, `browser/device-builder.spec.ts`. Profile revisions and placed snapshots are separate. Profile backup is separate from project export. |
| Annotations, mapping and colors | `app/src/domain/mapping.ts`, `app/src/domain/header-color.ts`, `app/src/ui/Inspector.tsx`, `app/src/ui/AnnotationDialogs.tsx`, `app/src/ui/PatchBody.tsx` | `annotations.test.ts`, `browser/patch-table.spec.ts`, `esports.test.ts`. Derive immediate mapping from graph paths. Retain user-authored text and cable ID through presentation changes. |
| State, storage and recovery | `app/src/store.ts`, `app/src/persistence.ts`, `app/src/domain/portable.ts`, `data/schemas/` | `storage.test.ts`, `domain.test.ts`, `browser/editor.spec.ts`, `app/scripts/verify-local-upgrade.mjs`. Transaction/revision checks, portable validation, v1–v4 reading, IndexedDB origin and preference continuity. |
| Build and test | `app/package.json`, `app/package-lock.json`, `app/vite.config.ts`, `app/tsconfig.json`, `app/vitest.config.ts`, `app/playwright.config.ts`, `Serve-Play-Route.ps1` | Run through npm in `app/`. `app/experiments/` and `scripts/validation/` are independent studies. Runtime app remains local. |

Test filenames without the full prefix refer to `app/tests/`. [Architecture](03_ARCHITECTURE_AND_STACK.md) · [QA](06_TESTING_AND_QA.md)
