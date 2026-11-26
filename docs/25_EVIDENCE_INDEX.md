# Evidence index

Repository handoff note. The historic file paths and confidence ratings below are retained. Third-party screenshots and copied discovery files are available only in the existing local release archives. The handoff deliberately excludes them from GitHub. [Archive boundaries](handoff/13_RECOVERY_GUIDE.md)

Investigation date 2026-11-26 (Asia/Bangkok). Steps describe prior observations or the local study. Further reference reproduction requires an authorized scope. Evidence IDs cited by the parity matrix refer to the entries below.

## E00

**Terms boundary**

| Field | Detail |
| --- | --- |
| Finding ID | E00 |
| Feature ID | All restricted follow-up |
| Observed behavior | Terms section 4 restricts reverse engineering, scraping and systematic extraction. Target investigation stopped when the text was read. |
| Reproduction steps | Follow Terms from the landing footer and read section 4. |
| Evidence file | [research/screenshots/terms.png](../research/screenshots/terms.png) |
| Source URL | [Reference page](https://broadcasttopology.com/terms) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED |
| Limitations | The terms screen had been captured earlier in a batch. No additional target tests after reading the restriction. |
| Independent implementation proposal | Use written operator permission for further prescribed research or work from an independent brief. |

## E01

**Landing, guest entry and public claims**

| Field | Detail |
| --- | --- |
| Finding ID | E01 |
| Feature ID | UI-001, UI-002, UI-008, ROUTE-001, LIBRARY-003 |
| Observed behavior | Landing loads with Editor CTA, consent banner and auth anchor. Routing, devices, exports, storage and viewer statements are documented claims. |
| Reproduction steps | Open root and inspect visible landing controls and product claims. |
| Evidence file | [research/screenshots/desktop-1920.png](../research/screenshots/desktop-1920.png) |
| Source URL | [Reference page](https://broadcasttopology.com/) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED for observed controls; DOCUMENTED for product copy |
| Limitations | Consent dismissed via Decline in one context. Claims about diagram behavior are not runtime results. |
| Independent implementation proposal | Define and accept the independent product features against fixtures. |

## E02

**Guest editor shell**

| Field | Detail |
| --- | --- |
| Finding ID | E02 |
| Feature ID | AUTH-001, PROJECT-001, CANVAS-001, EDGE-003, EXPORT-001, SHORTCUT-001 |
| Observed behavior | Guest /app opens empty with Add Device, toolbar, page strip, minimap and inspector. Initial readout is 80%. Undo/redo titles identify keyboard keys. |
| Reproduction steps | From landing choose Open the Editor or open the discovered /app URL in a fresh context. |
| Evidence file | [research/screenshots/editor-1920.png](../research/screenshots/editor-1920.png) |
| Source URL | [Reference page](https://broadcasttopology.com/app) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED |
| Limitations | No populated graph or export was tested. |
| Independent implementation proposal | Use responsive editor regions and graph-focused commands. |

## E03

**Public information routes**

| Field | Detail |
| --- | --- |
| Finding ID | E03 |
| Feature ID | UI-003, AUTH-005 |
| Observed behavior | Privacy, Terms and Advertise pages opened from public links. Privacy names Supabase, Vercel and Google. |
| Reproduction steps | Follow footer links in a guest window. |
| Evidence file | [research/screenshots/privacy.png](../research/screenshots/privacy.png) |
| Source URL | [Reference page](https://broadcasttopology.com/privacy) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED for navigation; DOCUMENTED for provider declarations |
| Limitations | Data handling claims were not independently audited. |
| Independent implementation proposal | Use independent identity and infrastructure. |

## E04

**Feedback dialog**

| Field | Detail |
| --- | --- |
| Finding ID | E04 |
| Feature ID | UI-004, UI-005 |
| Observed behavior | Feedback opens a form with type, message and optional email. |
| Reproduction steps | Click Feedback on the landing page. |
| Evidence file | [research/screenshots/feedback.png](../research/screenshots/feedback.png) |
| Source URL | [Reference page](https://broadcasttopology.com/) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED for opening and fields |
| Limitations | Submission and server validation not tested. |
| Independent implementation proposal | Use a dialog with clear validation and optional contact field. |

## E05

**Theme controls**

| Field | Detail |
| --- | --- |
| Finding ID | E05 |
| Feature ID | UI-006, UI-007 |
| Observed behavior | Theme menu offers System, Light and Dark. |
| Reproduction steps | Open System from the desktop guest header. |
| Evidence file | [research/screenshots/panel-theme.png](../research/screenshots/panel-theme.png) |
| Source URL | [Reference page](https://broadcasttopology.com/app) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED for menu contents |
| Limitations | Theme selection effects and persistence not tested. |
| Independent implementation proposal | Keep theme preferences user-scoped. |

## E06

**Responsive shell and empty geometry**

| Field | Detail |
| --- | --- |
| Finding ID | E06 |
| Feature ID | UI-009, CANVAS-001, CANVAS-007 |
| Observed behavior | Five viewport samples show different header sizes and off-canvas panels at small widths. The desktop empty scene has a world SVG and separate minimap SVG. |
| Reproduction steps | Open the guest editor in desktop 1280, 1920, 2560, tablet and phone contexts. Record empty state rectangles. |
| Evidence file | [research/evidence/viewport-measurements.csv](../research/evidence/viewport-measurements.csv) |
| Source URL | [Reference page](https://broadcasttopology.com/app) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED in tested contexts |
| Limitations | Headless Chrome simulation. Single load per size. No gesture or hardware testing. |
| Independent implementation proposal | Use world-space graph geometry and accessible responsive navigation. |

## E07

**Landing auth mode**

| Field | Detail |
| --- | --- |
| Finding ID | E07 |
| Feature ID | AUTH-002, AUTH-004, AUTH-005 |
| Observed behavior | Landing auth anchor shows email/password, sign-in and signup toggles, Google affordance and a guest link. |
| Reproduction steps | Select landing Sign In, then select Sign Up. |
| Evidence file | [research/screenshots/signup.png](../research/screenshots/signup.png) |
| Source URL | [Reference page](https://broadcasttopology.com/#auth) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED for controls |
| Limitations | No email submission or provider sign-in. |
| Independent implementation proposal | Separate identity flow from local project access. |

## E08

**Editor auth dialog**

| Field | Detail |
| --- | --- |
| Finding ID | E08 |
| Feature ID | AUTH-003, AUTH-004, AUTH-006 |
| Observed behavior | Opening editor SIGN IN shows auth tabs, Google affordance and email/password inputs. |
| Reproduction steps | Select SIGN IN in the guest app. |
| Evidence file | [research/screenshots/panel-signin.png](../research/screenshots/panel-signin.png) |
| Source URL | [Reference page](https://broadcasttopology.com/app) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED for UI entry |
| Limitations | No authenticated state or sessions tested. |
| Independent implementation proposal | Keep auth redirect and offline work as different concerns. |

## E09

**Guest cloud gate**

| Field | Detail |
| --- | --- |
| Finding ID | E09 |
| Feature ID | PROJECT-008, SHARE-001, SHARE-002 |
| Observed behavior | Opening SHARE as a guest yields Cloud Diagrams and authentication entry points. |
| Reproduction steps | Select SHARE while signed out. |
| Evidence file | [research/screenshots/panel-share.png](../research/screenshots/panel-share.png) |
| Source URL | [Reference page](https://broadcasttopology.com/app) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED for gate |
| Limitations | Signed-in dashboard and viewer were not investigated. |
| Independent implementation proposal | Use explicit owner permissions and view-only capabilities. |

## E10

**Custom device dialog**

| Field | Detail |
| --- | --- |
| Finding ID | E10 |
| Feature ID | NODE-001, NODE-002, NODE-005 |
| Observed behavior | Dialog contains short code, full name, type, color, capture cards and group selection. |
| Reproduction steps | Select Add Device on the blank canvas. |
| Evidence file | [research/screenshots/panel-add.png](../research/screenshots/panel-add.png) |
| Source URL | [Reference page](https://broadcasttopology.com/app) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED for form controls |
| Limitations | No reference item committed. |
| Independent implementation proposal | Allocate graph IDs at validated commit and persist command atomically. |

## E11

**Empty validation state**

| Field | Detail |
| --- | --- |
| Finding ID | E11 |
| Feature ID | SIGNAL-002, SIGNAL-004 |
| Observed behavior | CLEAN opens Signal validation, displaying empty findings and Warn on unconnected outputs. |
| Reproduction steps | Select CLEAN on the blank canvas. |
| Evidence file | [research/screenshots/panel-validation.png](../research/screenshots/panel-validation.png) |
| Source URL | [Reference page](https://broadcasttopology.com/app) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED in empty state |
| Limitations | No populated validation case. |
| Independent implementation proposal | Define validation severity, reason and affected endpoints. |

## E12

**Library sample**

| Field | Detail |
| --- | --- |
| Finding ID | E12 |
| Feature ID | LIBRARY-001, LIBRARY-002, SIGNAL-003 |
| Observed behavior | Library opened with search, save selected device, refresh and Loading. The observed REST lookup hit a DNS error. |
| Reproduction steps | Open Library as a guest. The pre-stop sample recorded the loading view and failed request metadata. |
| Evidence file | [research/screenshots/panel-library.png](../research/screenshots/panel-library.png) |
| Source URL | [Reference page](https://broadcasttopology.com/app) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED for sampled failure and controls |
| Limitations | Catalog recovery elsewhere, retry and authenticated availability unresolved. |
| Independent implementation proposal | Build own data and give fetch errors a clear retry state. |

## E13

**Report dialog**

| Field | Detail |
| --- | --- |
| Finding ID | E13 |
| Feature ID | EXPORT-004, EXPORT-005 |
| Observed behavior | Reports shows four tabs and CSV/PDF actions. The cable schedule empty state prompts for devices and connections. |
| Reproduction steps | Open Reports in the empty guest editor. |
| Evidence file | [research/screenshots/panel-reports.png](../research/screenshots/panel-reports.png) |
| Source URL | [Reference page](https://broadcasttopology.com/app) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED for dialog and empty state |
| Limitations | No generated files. Report contents and BOM count interpretation unknown. |
| Independent implementation proposal | Derive report rows from the authored graph and check against joins. |

## E14

**Network outline**

| Field | Detail |
| --- | --- |
| Finding ID | E14 |
| Feature ID | LIBRARY-002, LIBRARY-003, AUTH-005 |
| Observed behavior | Normal document, assets, font and analytics requests were observed. Library equipment lookup was the sampled application request and failed at DNS. |
| Reproduction steps | Navigate ordinarily and open Library in a guest context. Compare metadata only. |
| Evidence file | [research/network/public-request-outline.md](../research/network/public-request-outline.md) |
| Source URL | [Reference page](https://broadcasttopology.com/app) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED within sampled requests |
| Limitations | No request bodies, raw header values or private IDs in deliverable. |
| Independent implementation proposal | Use only independently designed API contracts. |

## E15

**Storage key snapshot**

| Field | Detail |
| --- | --- |
| Finding ID | E15 |
| Feature ID | UI-002, PROJECT-009 |
| Observed behavior | One localStorage consent key appeared after Decline. Empty context snapshots showed no project key or IndexedDB database list items. |
| Reproduction steps | Dismiss landing consent then open empty editor. Inspect key names and lengths without retaining values. |
| Evidence file | [research/storage/guest-storage-summary.md](../research/storage/guest-storage-summary.md) |
| Source URL | [Reference page](https://broadcasttopology.com/app) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED for snapshot |
| Limitations | No diagram change. Cannot infer project persistence. |
| Independent implementation proposal | Use a local transaction and test durable restore with independent fixtures. |

## E16

**File attempt**

| Field | Detail |
| --- | --- |
| Finding ID | E16 |
| Feature ID | PROJECT-005, PROJECT-006, PROJECT-007 |
| Observed behavior | FILE control is visible. The sampled click did not complete before its timeout. |
| Reproduction steps | Open the guest editor and attempt FILE in the initial panel run. |
| Evidence file | [research/evidence/research-log.md](../research/evidence/research-log.md) |
| Source URL | [Reference page](https://broadcasttopology.com/app) |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED for visibility and attempt |
| Limitations | Failure could be overlay, target or timing. Menu contents still unknown. |
| Independent implementation proposal | Use implementation-defined File actions and test without overlays. |

## E17

**Independent router feasibility**

| Field | Detail |
| --- | --- |
| Finding ID | E17 |
| Feature ID | ROUTE-001 through ROUTE-007 |
| Observed behavior | Offline A* returned deterministic valid paths or explicit unreachable results for 23 authored cases. |
| Reproduction steps | Run python scripts/validation/routing-study.py from the package root. |
| Evidence file | [research/experiments/routing-results.json](../research/experiments/routing-results.json) |
| Source URL | Local synthetic study |
| Investigation date | 2026-11-26 |
| Confidence | VERIFIED for scope of the experiment |
| Limitations | No reference algorithm, lane assignment or responsiveness measured. |
| Independent implementation proposal | Benchmark visibility graph, lane assignment and revision-aware routing independently. |

## Supplemental captures

- Landing example layouts at [1280 × 720](../research/screenshots/desktop-1280.png), [2560 × 1440](../research/screenshots/desktop-2560.png), [tablet](../research/screenshots/tablet.png) and [phone](../research/screenshots/mobile.png).
- Editor example layouts at [1280 × 720](../research/screenshots/editor-1280.png), [2560 × 1440](../research/screenshots/editor-2560.png), [tablet](../research/screenshots/editor-tablet.png) and [phone](../research/screenshots/editor-mobile.png).
- [Advertising page](../research/screenshots/advertise.png), [robots](../research/discovery/robots.txt), [sitemap](../research/discovery/sitemap.xml) and [chronological research log](../research/evidence/research-log.md).
