# Testing and QA

> For the current local build, see [M3.1.4.1 verification](../81_M3141_VERIFICATION.md) and the [consolidated delta UAT](../82_M3141_OWNER_CHECKLIST.md). This page preserves M1.4 handoff verification.

The migrated M1.4 application ran from `D:\Main Repo Folder\Play Route`. The tested toolchain was Windows 11 Pro, Node 26.8.1, npm 11.19.0 and desktop Chrome. Dependency restoration used the committed npm lockfile.

| Check | Result from the migrated workspace |
|---|---|
| Clean dependency restore | Passed using `npm.cmd ci` |
| Type checking | Passed |
| Vitest | 37 passed |
| Packaged Chrome Playwright | 27 passed |
| Production Vite build | Passed. The existing Lucide bundler directives remain informational. |
| Lint | No lint command is configured. |
| Normal startup | Workspace-relative launcher served the built site at `http://127.0.0.1:4317/`. |
| Legacy and local persistence | v1–v4 reader tests, saved and reopened Chrome profile, same-origin isolated M1.3 → M1.4 migration. |

The browser suite verifies guest and read-only entry, typed patching, local save and failure paths, archive import, Undo/Redo, reviewed hardware, large Full Mode inventory, signal mapping and labels, Port Notes, colors, cable motion, Device Builder and My Equipment. The same-origin replay saved an M1.3 fixture first, then verified unchanged IDs, position, viewport, 11 devices, 10 cables, alias, personal library profile, and theme under M1.4. The replay used a temporary browser profile.

[Migration QA summary](../../app/evidence/handoff-m14/migrated-qa-summary.json) · [Browser report](../../app/evidence/handoff-m14/migrated-browser.json) · [Original M1.4 methods and limits](../48_M1_4_QA_AND_PERFORMANCE.md)

A clean GitHub clone is verified independently of the authoritative working copy. The final owner delivery records the actual remote HEAD, tag and clean-clone results. Historical performance measurements remain labeled with their original conditions. [Recovery guide](13_RECOVERY_GUIDE.md)

The Phase 1 script under `scripts/validation/validate-handoff.py` is an archived packaging check for the original 27-doc and 22-screenshot bundle. Its historical criteria apply to that archive. Use the app's npm checks to verify the current repository.
