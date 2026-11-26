# Keyboard shortcuts and micro-interactions

**OBSERVED.** Desktop Undo/Redo tooltips show Ctrl+Z and Ctrl+Y. The editor offers Edit and Draw. A page tab tooltip describes double-click rename and drag reorder. Signal validation and some toolbar help titles were visible. E02, E11.

**UNKNOWN.** Actual keydown outcomes, label/input conflict, Ctrl+Shift+Z, Command variants, Delete/Backspace, Escape, Space, Ctrl+C/V/D/A, arrows, Shift/Alt, wheel, middle button, touch gestures, focus ring, cancellation, port hover, snap feedback, invalid cable feedback and segment handle visibility. An Escape was sent between some panel captures, then the page reloaded. This sequence cannot establish that Escape closed each panel.

**PROPOSED.** Bind graph shortcuts with scoped focus. Text inputs, browser-owned shortcuts and active dialogs keep their native semantics. Escape cancels active cable drawing or drag before dismissing an overlay. Avoid dependence on color or hover alone. For keyboard wiring, users must be able to focus a source port, start a link, traverse compatible targets, commit, cancel and hear status changes. Pair macOS and Windows tests for platform-specific modifiers.
