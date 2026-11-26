# Equipment nodes, ports and signal rules

## Reference observations

The empty canvas opens an Add Device dialog with a short code, full name, device type, color, capture-card text and group selector. MAIN is offered in the sampled project. Visible type examples include camera, switcher, router, monitor, mixer, stagebox, network and adapter. The editor exposes Edit and Draw. Its empty inspector awaits a device or connection and sidebar shows SDI/video, audio/ref, MADI/talkback and output/program label pairs. These are the visible labels, with no established mapping to a complete supported connector or transport list. E02, E10, E11.

Node creation outcomes, template identity, port editing, anchor geometry, order, cardinality, duplication, grouping and connected-device deletion remain blocked. The empty validation panel displayed no issues and an option to warn on unconnected outputs. It establishes no populated validation rules. E11.

## Proposed object lifecycle

An equipment template is a versioned library object with source provenance and port prototypes. Insertion creates an independent instance with a new ID and independent port IDs, optionally recording the template revision. Editing display labels preserves identity. Deletion and undo act as a graph transaction with incident cables. Duplication of a selected subgraph remaps cloned node and port IDs and is an explicit policy for internal edges. External endpoints stay with the original graph.

A port has a stable ID, role, connector, ordered placement, optional link count limits and supported capabilities. A capability describes medium, transport and parameters such as rate, channels, lane or media profile. Bidirectional ports resolve their endpoint role per connection. Tracing should be explicit about device-internal paths and distinguish an inferred reachability path from an engineered cable schedule.

## Compatibility proposal

Direction, physical mate and signal profile are independent checks. Resolve matching transport and profile intersection. Require explicit adapter or converter devices if a medium, connector or transport cannot mate. Set input occupancy limits per port and allow fan-out only where configured. For duplicate endpoint pairs, reject duplicate cable records unless intentional logical multiplexing is modeled. Permit graph cycles with diagnostics where relevant. An identical endpoint cannot connect to itself. Whether two distinct ports on one device may be cabled is a configurable policy for patching and loopback.

See [proposed compatibility data](../data/signals/compatibility.csv) and [Port examples](../data/ports/port-examples.json). No reference link rule was validated.
