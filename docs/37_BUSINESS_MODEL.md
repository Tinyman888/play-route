# Play Route business model

## Owner-approved policy

Play Route is **freemium**. Future edition names are **Play Route Free** and **Play Route Pro**. Free must be genuinely useful for professional work. Permanent guest access covers the core editor and ownership of local data. Local creation, editing, saving, recovery, import and basic export stay available without sign-in. Signing out or losing a subscription must leave locally owned projects recoverable and exportable.

All [101 independent requirements](28_FINAL_FEATURE_REQUIREMENTS.md) remain in the engineering baseline with their acceptance criteria and milestones. The edition ideas below describe future policy decisions. Technical limits that protect data integrity and performance remain engineering safeguards. The current milestone has no commercial tier limits or checkout dependency.

## Proposed edition direction

| Edition | Proposed direction |
| --- | --- |
| Play Route Free | Core editor, equipment library, basic intelligent cable routing, local project management, offline editing, custom equipment, basic diagram exports and portable backups |
| Play Route Pro | Expanded cloud storage, advanced sharing, extended history, advanced export options, custom report templates, team-oriented workflows, advanced commissioning and priority support |

Cloud, sharing, versions, teams, reports, exports and commissioning already have independently specified base requirements. The owner can review complementary commercial extensions without changing what the baseline ships.

| Proposed commercial extension | Existing area | Scope boundary |
| --- | --- | --- |
| Expanded storage and retention | PROJECT-008, PROJECT-012, PROJECT-013 | Additional cloud capacity/history beyond an approved baseline. Local backup and recovery stay available |
| Advanced sharing and team operations | SHARE-001 through SHARE-004 | Additional organizational workflows or options beyond existing roles, share scope and revocation |
| Advanced output and custom report templates | EXPORT-001 through EXPORT-007 | Optional additional formatting/templates beyond the existing PNG/PDF/SVG and standard reports |
| Advanced commissioning and priority support | EDGE-008, SIGNAL-002, UI-005 | Workflow and support extensions beyond existing verification and feedback requirements |

## Future entitlement boundary

Keep the command, document, local storage and export layers independent of pricing. If commercial capabilities are later approved, a policy adapter receives a capability and context and can explain access to optional, approved services. Local core actions resolve independently of session or entitlement lookup. Cloud ownership, public-link scope and role checks remain separate from commercial policy. A paid edition cannot bypass project permissions. Account or entitlement timeouts must leave local work accessible, with a clear status for any optional remote operation. Keep billing state and tokens out of portable project files.

Pricing, billing provider, subscription periods, usage limits and final feature allocation require explicit owner approval. The boundary is specified for future maintainability. Subscriptions, billing integrations and payments are deferred. [Infrastructure and approval gates](38_INFRASTRUCTURE_PLAN.md)
