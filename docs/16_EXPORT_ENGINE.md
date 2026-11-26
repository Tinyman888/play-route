# Export and reports

**OBSERVED.** Desktop PNG and PDF controls exist. The Reports dialog exposes Cable Schedule, Bill of Materials, Patch List and Label Report tabs and actions for CSV and PDF. Its cable schedule empty state prompts for devices and connections. A BOM count of one was displayed in the empty sample. The underlying row meaning is unknown. E02, E13.

**UNKNOWN.** Actual bytes, PNG resolution/DPI, output framing, transparent or solid background, text/font embedding, cable fidelity, page orientation/dimensions, clipping, margins, grid, file naming, watermark, multi-page output, SVG/JSON availability and export at different zooms. No export was run.

**PROPOSED.** Build a renderer from a frozen graph revision plus output settings. Derive crop bounds from nodes, labels and cable paths. PNG uses explicit scale, alpha/background, stable fonts and memory budget before rasterization. PDF maps world geometry to printable page sizes with a fit or tiled option and an explicit margin. Prefer vector paths and text after font permissions are checked. Use the same route geometry and visual constraints across exports. Versioned JSON is a portable graph data output with a separate validation flow.

Generate report rows from the graph and selected project/page scope. Cable schedule joins endpoint IDs and includes cable ID, device codes and ports, transport and optional length. BOM groups a stable catalog/asset key with quantity. Patch list respects physical endpoint ordering. Labels use stable cable and endpoint IDs. Escape formula-leading spreadsheet fields, CSV quoting and Unicode, and verify report counts and round-trip. [Acceptance](23_ACCEPTANCE_CRITERIA.md)
