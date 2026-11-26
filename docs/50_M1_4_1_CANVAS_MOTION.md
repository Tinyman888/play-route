# M1.4.1 · Canvas and motion refinement

The owner authorized a focused continuation of M1.4 after UAT returned 12/15. Codex is the active agent. The [original handoff tag](https://github.com/Tinyman888/play-route/tree/m1.4-handoff) still identifies the previous GitHub checkpoint. [Current status](../PROJECT_STATUS.md) · [QA and owner checklist](51_M1_4_1_QA_AND_ACCEPTANCE.md)

## Resize and patch geometry

Select an equipment node in Select mode. Drag the right-edge handle along the header for width, or the bottom-right handle for width and height. The related endpoint nodes also show handles while a cable is selected so the connection can stay selected during a resize. With keyboard focus on a handle, arrow keys change the corresponding dimensions by 8 world units, or 32 with Shift. An in-progress resize is cancelled by Escape or lost pointer capture. **Reset Size** in Inspector restores automatic sizing.

The pointer delta is divided by the scale at gesture start. The top and left origin stays fixed. Width and height are applied directly. The selected device, port handles, magnetic targets and SVG cables all consume the same layout from `app/src/domain/patch-layout.ts`. Row positions account for preceding wrapped content. Left and right anchors stay on their respective boundaries. Explicit top and bottom ports and their hit regions use their edge coordinates. During the gesture, existing incident-wire recalculation receives the preview device and keeps the other wire objects. The current orthogonal route strategy still applies.

The layout allocates separate column widths based on demand from physical names, aliases, components and connection references. Rows reserve vertical room for wrapped text and multiple references. The same track widths position the columns and their headers. Full retains all physical ports, with expandable world dimensions and no internal scrolling. Fitting a large device can reduce the zoom. Separate neighboring equipment can still overlap in world space after expansion. Resize leaves nearby positions unchanged.

## Document contract

An optional `Device.nodeSize` stores the desired width and, after a corner resize, desired height in world units. The optional field extends project v4. The existing database name, storage origin, import envelope, and schema reader for v1–v4 are preserved. Old diagrams use automatic dimensions. The field belongs to the device instance and stays with that device after hardware profile revision. My Equipment profile files retain their existing schema.

One resize command is recorded after pointer release. It affects the device size while preserving its ID, position, ports and cable references. Undo and Redo include sizes. The chosen size is shared across Compact, Connected and Full. Each mode can enlarge the displayed size to fit required rows or edge banks. Reset Size restores automatic size for every mode. M1.4 can open a v4 export but does not retain this new optional field when it saves. Keep an M1.4.1 export before rolling back.

## Cable presentation

The bottom-bar Cable Labels setting shows explicit cable labels or names where there is room, preferring a custom label. Signal Labels remain in their node and Inspector fields and propagate to the directly connected source reference. Cable ID remains available in Inspector. Caption placement avoids equipment and other captions. Use Inspector to read the complete name or label when a caption is omitted or shortened. The existing visibility preference remains local per project and follows portable exports.

## Motion audit and decision

| Aspect | M1.4 behavior | M1.4.1 implementation |
|---|---|---|
| Direction | One dot traversed every route in 1,650 ms. | One bright lead and two delayed trailing highlights follow cumulative path length. The useful speed target is 250 world units/s, with a 640–4,800 ms duration range. |
| Geometry changes | Updating the keyframe path cancelled and recreated the flight. The reverse pass rebuilt its reversed point list on parent renders. | Reuse animation objects, change keyframes when route points change and preserve the current phase as duration changes. Calculate the reverse path only when a bidirectional route changes. |
| Selection | A dashed stroke and static emphasis. | A solid selected core, restrained outer stroke and two brief endpoint halos. Anchors also retain a static outline. |
| Rendering | Caption generation examined automatically derived labels across the graph. | Caption placement considers only explicit names and labels. Selected animation uses native transform and opacity outside the SVG and is paused when the path is entirely outside the camera. Hidden documents and Reduced disable traversal. |
| Navigation | Camera used one 310 ms cubic ease-out. | Click to Locate uses a 460 ms exponential ease-out. Fit uses the same easing over 520 ms. Direct drags and resize do not animate their geometry separately. |

Motion uses native Web Animations API, CSS and the existing SVG renderer. Each flying highlight animates transform and opacity, with keyframes placed along the exact rendered polyline. The lead direction is the source-to-destination order. A configured bidirectional connection preserves a separate pulse in the reverse direction. Selected pulse duration uses path length. The ramp at the beginning and end applies to opacity. The SVG stroke retains the clickable path. No SVG blur filter is required. Per-frame traversal writes no React or Zustand state.

CSS tokens use 110 ms for fast feedback, 180 ms for normal selection/focus, 185 ms for Enhanced selection changes, 240 ms for panels and a shared ease-out curve. The endpoint halo lasts 420 ms. Glow, flow, focus, snapping and smooth viewport remain independently configurable. Enhanced increases emphasis. In-app Reduced or OS Reduced leaves meaningful static highlighting and disables moving traversal and animated camera interpolation. Pulses depict planned connections.

Motion for React was evaluated against the actual React 19.3.1 package. Its documented requirement is React 18.2 or higher, its package advertises React 19 peer support, and the library is MIT. Native APIs satisfy the current requirements without an additional runtime dependency. GSAP and Anime.js were also unnecessary for this path. [Motion installation](https://motion.dev/docs/react-installation) · [Motion package and license](https://github.com/motiondivision/motion/blob/main/packages/motion/package.json) · [SVG path geometry](https://www.w3.org/TR/SVG/latest/paths.html) · [CSS Motion Path](https://www.w3.org/TR/motion-1/)

## Verification boundaries

Windows desktop Chrome is the verified build and timing platform. The automated suite also covers touch editing at 390 px and 768 px. M1.4.1 added pointer and keyboard resize coverage on desktop Chrome. The release remains an interactive Windows-compatible browser preview. No native installer or M2 stage is released.
