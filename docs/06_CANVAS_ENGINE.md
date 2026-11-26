# Canvas engine

**OBSERVED.** Empty desktop editor starts at an 80% readout and shows a grid, minimap and controls labeled Fit, 100%, Map, Auto Layout and S/M/L. The diagram world and SVG shared their CSS rectangle. E02, E06.

**UNKNOWN.** Pan input and limits, focal-point zoom, fit bounds and padding, touch gestures, viewport persistence, snap increment and modifiers, marquee, drag preview, selection, keyboard movement, layering, resizing, duplication, copy/paste, undo behavior and context menus. The empty DOM cannot establish world units or behavior at populated extremes.

## Proposed coordinate contract

Store device geometry, port anchors and manual pins in world units. Maintain viewport translation in CSS pixels and a positive scale. Map screen coordinates with `screen = origin + translation + world * scale`; invert by subtracting origin and translation, then dividing by scale. In a zoom-at-cursor operation, solve the new translation from the pre-zoom world point. Hit-test wire strokes with a constant screen-space tolerance converted to world units. Compute export from graph world bounds independent of the editor pan and zoom.

Use pointer capture for canvas drag, scroll suppression only while handling a canvas gesture, and a cancel path that restores the pre-gesture position. During node drag keep an ephemeral offset, show immediate visuals and coalesce invalidation work. Commit one move command on release. Fit uses the visible viewport minus inspector and toolbar insets. Provide deterministic initial viewport for empty and single-node pages.

## Reproduction protocol when authorized

Create three dispersed synthetic nodes. Measure pointer and scene rectangles before and after pan, wheel zoom, Fit, reset and resize. Compare committed positions across reload. Repeat with pinch, offscreen nodes and selection. Save a screenshot and geometry table at each step. See [acceptance gates](23_ACCEPTANCE_CRITERIA.md).
