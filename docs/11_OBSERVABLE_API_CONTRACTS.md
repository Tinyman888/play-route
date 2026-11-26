# Observable requests and proposed API

## Reference observations

| Trigger | Request outline | Sample result and boundary |
| --- | --- | --- |
| Open public site and directly enter guest /app | GET document and same-origin JS/CSS resources | Browser opened both; public root HTTP 200. No persisted response bodies in this package |
| Site loads fonts and analytics | GET stylesheet/font assets and normal analytics script request | Provider families disclosed or visible. No identities retained |
| Open Library tab | GET Supabase REST equipment resource | DNS resolution failure in sampled environment; response, auth policy, retries and mutation structures unknown |
| Sign In/Share overlays | UI opens the guest gate | No authorized authenticated request or token examined |
| Project CRUD, sharing and export | Unknown | No action-generated requests inspected after Terms stop |

[E14](25_EVIDENCE_INDEX.md#e14) records this outline. Request paths in the independent proposal below belong to a future application.

## Proposed own API v1

| Operation | Request and precondition | Success / conflicts |
| --- | --- | --- |
| GET /v1/projects | Owner/coauthor session, cursor and bounded limit | 200 titles, modified timestamps and cursors |
| POST /v1/projects | Session and idempotency key; title and optional imported validated document | 201 stable ID, version and ETag |
| GET /v1/projects/{projectId} | Read role | 200 document and ETag |
| PUT /v1/projects/{projectId} | Edit role, If-Match, operation ID, validated snapshot payload | 200 new revision/ETag; 412 stale revision, 422 invalid graph |
| DELETE /v1/projects/{projectId} | Owner role and If-Match | 204 with idempotent deletion semantics and defined retention |
| GET /v1/projects/{projectId}/versions/{revision} | Read role and revision belongs to project | 200 immutable snapshot |
| GET /v1/templates | Public or authorized scope, query and pagination | 200 normalized template summaries and revision IDs |
| POST /v1/projects/{projectId}/shares | Owner role, read-only policy, optional expiry and pinned revision | 201 once-disclosed token and owner-visible link ID |
| DELETE /v1/projects/{projectId}/shares/{shareId} | Owner role and link belongs to project | 204 revocation |
| GET /v1/shared/{token} | Valid unexpired read-only capability | 200 scoped view payload; 404 absent/revoked/expired; rate limited |

Portable JSON comes from the documented schema. Exports can be generated locally; a future async job for high-resolution export can use the same immutable snapshot. Standardize errors as `{code,message,requestId,fieldIssues}`. Use 401 for missing login where appropriate, policy-aware 403/404 for unauthorized resources, 413 for oversized payloads and 429 with bounded retry. An accepted idempotency key maps to the same request content and result. The server validates roles, graph constraints and conflict preconditions within the same transaction.
