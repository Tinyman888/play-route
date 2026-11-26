# M1.4.2 A.1 · Motion Design Lab and approval gate

**Verdict: PASS WITH NOTES for the isolated lab.** Owner motion approval is pending. The approved master order currently stops before production integration. The normal editor is M1.4.1.

## Baseline and owner feedback

M1.4.1 owner UAT was **10 of 13**. Resize and text layout, anchors, complete Full Mode, Undo/Redo and Reset, size persistence, separate canvas captions, manual caption visibility, directional pulse smoothness and Reduced Motion passed. The remaining issues are the visual quality of glow and trail, the feel of Locate and Fit, and overall UI and motion quality. [Traceability](../data/m1-4-2-motion-lab.json)

The editor production build was byte-identical after recompilation. The restored Windows ZIP passed a separate Chrome smoke test from an alternate port. The editor baseline was rechecked from `5f97f59ec26d270ac9fea3f7a72ef15e3d640a9d`. Type checking, 39 logic tests, and 30 Chrome browser tests passed. A complete Git bundle of that local branch was verified before creating the lab branch. An isolated Esports Lab replay showed three moving marks, two highlighted endpoints, and no enlarged endpoint row content in the editor. Its old camera equation and durations were inspected in source. The owner's subjective assessment remains authoritative for aesthetics. [Baseline probe](../labs/motion-design/evidence/baseline-and-lab-probe.json)

The fresh 200-device/400-cable editor recording read 1115.1 ms import, 219.3 ms selection, p95 13.9 ms pan, 41.5 ms drag, and 41.6 ms selected pulse. This is a separate workload and includes current scheduling variation. The new small lab numbers below should not be compared directly with editor stress numbers. [All four workload sizes](../labs/motion-design/evidence/editor-baseline.json)

## Prototype and recommendation

| Preset | Speed | Glow | Trail | Endpoint content | Default camera |
|---|---:|---:|---:|---:|---|
| Technical | 330 px/s | 30% | 26 px | 1.05× | Balanced |
| Premium | 280 px/s | 64% | 62 px | 1.07× | Glide |
| Cinematic | 245 px/s | 90% | 100 px | 1.10× | Glide |
| Reduced | Static | Static route | None | 1× | Immediate |

**Recommendation for owner review: Premium, Glide, native CSS UI transitions, and the luminous SVG trail.** The lead remains distinguishable from the base wire, the corner remains legible, and two focused rows draw attention without moving their port centers. Native transitions are coherent for this interaction. Motion for React remains a tested option if the owner prefers the spring on port text or the panel's exit motion.

An independent Intensity slider adjusts the moving light and endpoint halo. Set it to zero to stop both while keeping the connection selected. The lab provides three selectable routes from CG Main to an ATEM with exact SVG attachments. Quadratic corners are sampled by the SVG renderer. Layered static glow fades in/out on the selected wire. The moving beam uses normalized dashes and distance-derived duration on the same path. The bright lead is followed by overlapping strips at successively lower opacity. The reference uses three native SVG moving marks on the same rounded paths to isolate the visual choice. It is a reconstruction of the M1.4.1 pulse character, while the original editor uses three transform elements on its preliminary polyline.

Endpoint content scales inside its own group. Separate static anchor circles preserve positions. Source and destination halos use a 590 ms one-shot with a 110 ms destination stagger. Glow fades over 260 ms, row wash over 210 ms, and native row scale over 230 ms. The spring/opacity candidate uses actual Motion for React components. Camera positions interpolate in world space, and zoom uses a multiplicative interpolation. Balanced uses sine easing, Glide uses quintic smoothstep, and Quick uses cubic smoothstep. Anchor placement is exact at the end. Pointer pan or wheel cancels camera travel. Reduced and OS Reduce suppress moving beams, scaling, halos and camera tweening.

## Technology evaluation

- **Native SVG/CSS** drives both continuous cable prototypes. No per-frame React state updates are needed for the beam. The camera updates one SVG group outside React render state, and settles its zoom readout on completion.
- **Motion for React 14.14.0**, MIT, was installed only in this isolated lab. The published peer range includes React 19, and the local 19.3.1 build was exercised. The A/B control runs a spring on the same endpoint content and crossfades the selection panel.
- GSAP evaluation was conditional on a requirement that the native options could not meet. The isolated prototype demonstrated all current motion targets, so no additional animation library was added. Production dependency selection remains an approval decision.
- The lab bundle includes both candidates. Timings compare runtime on the same loaded bundle, rather than comparing download or parse costs. Vite's client-directive notices for Framer Motion were informational. The static client passed browser tests. [Motion installation](https://motion.dev/docs/react-installation) · [Motion transitions](https://motion.dev/docs/react-transitions) · [MIT license](https://github.com/motiondivision/motion/blob/main/LICENSE.md) · [SVG path geometry](https://www.w3.org/TR/SVG2/paths.html)

## Preliminary A/B performance

Chrome 158 headless at 1440×900 on the same Windows machine. Each treatment ran three times in rotated order, with fresh private browser contexts. Per treatment there were 480 idle pulse, 315 selection and 510 camera frame intervals. Measurements include browser scheduling.

| Lab option | Idle p95 | Switching p95 | Camera p95 | Highest measured camera interval |
|---|---:|---:|---:|---:|
| Reference pulse + CSS | 7.0 ms | 7.0 ms | 7.0 ms | 55.6 ms |
| Luminous trail + CSS | 7.0 ms | 7.0 ms | 7.0 ms | 13.9 ms |
| Luminous trail + Motion | 7.0 ms | 7.0 ms | 7.0 ms | 7.1 ms |
| Reduced | 7.0 ms | 7.0 ms | 7.0 ms | 7.2 ms |

No long tasks were recorded in these short windows. The reference camera outliers are single-machine observations and do not establish a causal difference. This confirms no measurable p95 difference between UI techniques in the lab, not a density or cross-browser performance result. The next integration needs equivalent dense editor verification before a production decision. [Raw results and individual passes](../labs/motion-design/evidence/lab-measurement.json)

## Scope and acceptance

Eight automated lab checks passed. They cover the rounded geometry, three separate routes, all presets, adjustable animation, deselection, both endpoint transition engines, exact camera stops and manual interruption, Light/Dark interaction, 390 px layout, OS Reduced Motion, no IndexedDB/localStorage and loopback-only requests. The studio used illustrative port inventories rather than complete equipment profiles. The two themes preview contrast and motion in the lab. The production appearance system belongs to A.2.

Preview `http://127.0.0.1:4341/`. The editor stays at `http://127.0.0.1:4317/` with its existing origin and database. Restart via the Windows lab launcher or the [lab setup](../labs/motion-design/README.md). The next instruction is **MOTION DESIGN APPROVED. CONTINUE MASTER SCOPE.** Then execute A.2, M2.1, M2.2, and M3.1 in order. [Project status](../PROJECT_STATUS.md)
