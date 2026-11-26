# Equipment library

**OBSERVED.** Guest Library tab exposed search, refresh and save-selected-device controls. It showed Loading during the sample and a normal REST request failed at DNS resolution from the research browser. A catalog could be available from other environments or sessions. E12, E14.

**DOCUMENTED.** Landing copy advertises 200+ devices and gives illustrative category and model examples. Exact inventory, manufacturers, hierarchy, duplicate models, model variants, port metadata, source of truth, insertion and template save/reuse remain unresolved. E01, E12.

**PROPOSED.** Build an independent catalog with manufacturer documentation, model SKU/region/firmware, template revision, review status and normalized port prototypes. Record the review date and official source URL at the row level. Expand repeated prototype ports to deterministic instance IDs within a template revision, then allocate new instance IDs on insert. Represent optional modules and shared capabilities explicitly. Port count by signal must distinguish physical sockets from channels carried by that socket. Index normalized manufacturer, model, aliases and categories, then allow signal/connector facets. Keep private org/user templates permission-scoped.

The [seed equipment file](../data/equipment/synthetic-templates.json) contains fictional devices and no product claims. [Schema](../data/schemas/topology.schema.json)
