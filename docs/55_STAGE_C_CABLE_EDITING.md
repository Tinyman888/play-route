# M2.2 Multiple cable selection and colors

Click or press Enter on a cable to select it. Shift-click or Shift+Enter toggles one cable in the current selection. The most recently added cable is the primary. Escape, an empty-canvas click or Clear selection ends the selection. A plain click can still cycle overlapping routes. Selection is workspace state and does not create project revisions.

Single selection keeps the endpoints, label editor, signal profile, color and route status. Multiple selection shows the count, common or mixed signals, and common or mixed effective colors. The same color picker is available for headers and cable editing. One Apply color or Reset selected colors action creates one Undo entry. Reset restores each selected signal's own theme color.

The optional `Cable.color` field stores a normalized six-digit sRGB hex value in the existing v4 project format. Older v4 and legacy projects use their usual signal colors. Portable JSON import maintains cable identities and accepts valid overrides. The signal, compatibility rules, connector roles and occupancy remain the same.

Every selected wire gets a static highlight and both endpoints participate in Focus Mode. The primary cable receives the native luminous trail and expensive glow. Bidirectional primary connections can run a paired trail. Reduced Motion keeps selection legible with static strokes. Color overrides retain their stored value across appearance changes, with a separate contrasting stroke for cable visibility.
