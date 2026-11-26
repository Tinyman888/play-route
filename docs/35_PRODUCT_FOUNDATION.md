# Play Route by PlayMedia

This is the owner-approved product foundation, effective 2026-11-26. Read it alongside the [independent specification](27_INDEPENDENT_PRODUCT_SPECIFICATION.md), [101 product requirements](28_FINAL_FEATURE_REQUIREMENTS.md) and [build plan](33_PHASE_2_BUILD_PLAN.md).

## Identity and direction

| Decision | Value | Status |
| --- | --- | --- |
| Product name | Play Route | Owner-approved |
| Parent brand | PlayMedia | Owner-approved |
| Full brand presentation | Play Route by PlayMedia | Owner-approved |
| Internal application identifier | `play-route` | Owner-approved |
| Existing root domain | `playmedia.my.id`, registered through Rumahweb per the owner | Owner-approved |
| Application domain and future URL | `playroute.playmedia.my.id`, `https://playroute.playmedia.my.id` | Owner-approved destination |
| Default language and market | English, global | Owner-approved |
| Product category | Professional Broadcast Engineering Software | Owner-approved |
| Initial version label | `0.1.0-alpha` | Proposed |
| Tagline | Plan. Connect. Broadcast. | Proposed |
| Logo and palette | Original identity and provisional tokens | Proposed, pending final design approval |

Play Route is a professional workspace for designing broadcast systems, planning equipment and signal paths, producing installation documents, commissioning and handing off projects. Its primary users are broadcast engineers, technical producers, esports and live production teams, AV technicians, system integrators and freelance broadcast professionals.

## Product principles

| Principle | Product behavior |
| --- | --- |
| Local First | Create, edit, save, recover, import and perform basic export locally. After installation or a successful cache fill, essential editing works offline |
| Account Optional | Guest access is permanent. Auth can enable optional cloud, sharing, teams or future approved Pro features |
| User Ownership | Project data remains recoverable and exportable regardless of session state or subscription expiry. Cloud upload and sharing are explicit owner actions |
| Professional Accuracy | Use sourced, reviewed hardware claims. Explicitly report invalid connections, unresolved routes and uncertain signal paths |
| Performance First | Use the existing interaction, routing and export budgets. Keep local work independent from remote response times |
| Desktop Ready | Share graph, equipment, validation, routing and reporting logic across Browser, PWA and the future Windows wrapper |
| Privacy First | Default to local projects and disabled optional telemetry. Cloud sharing is private and scoped. Auth and entitlement failures leave local projects accessible |

The owner approved a freemium direction with future **Play Route Free** and **Play Route Pro** editions. The Free edition must remain professionally useful. Proposed commercial features are listed separately from the 101 requirements. [Business model](37_BUSINESS_MODEL.md)

Browser web is the primary delivery. Installable PWA supports offline use with cached resources. A future Tauri/Rust Windows application depends on compatibility validation and a separately authorized packaging milestone. [Infrastructure plan](38_INFRASTRUCTURE_PLAN.md)

## Engineering effect

Use [product configuration](../data/product-config.json) for application metadata and the [brand direction](36_BRAND_IDENTITY.md) for original UI design. Engineering keeps the existing IDs, acceptance criteria and milestone gates. Phase 1 documentation and original reference names remain historical. The owner authorized M1, and the [local preview](39_M1_LAPORAN_PEMILIK.md) is delivered for review.
