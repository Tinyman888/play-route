# Research log

| Order | Activity | Result / follow-up |
| --- | --- | --- |
| 1 | Public root, robots and sitemap | Root returned 200. Sitemap listed only root. Browser was needed for the rendered page. |
| 2 | Playwright with separate Chrome contexts | Landings captured at three desktop, one tablet and one mobile viewport. |
| 3 | Follow visible navigation | Confirmed guest editor, auth section, legal/info pages and feedback modal. Terms page captured with other navigation. |
| 4 | Initial guest control sampling | Opened Share, Sign In, theme, validation, Reports, Library and Add Device. File automation timed out. No project mutations or submissions. |
| 5 | Read the Terms text and stop | Section 4 expressly restricts reverse engineering, scraping and systematic extraction. The queued guest setup script exited before opening a page because Playwright's local recording helper was missing. It was never rerun against the reference. |
| 6 | Limit evidence retention | Documented public UX and kept selected screenshots. Moved shipped resource inspection, raw DOM/network captures and target automation outside the handoff. No catalog or source code in the package. |
| 7 | Offline routing experiment | Tested hand-authored geometry and sparse sizes. Measurements apply only to the prototype. |
| 8 | Engineering handoff and validation | Produced a proposed architecture, schemas, test fixtures, acceptance criteria and parity matrix. Full parity remains unvalidated. |
