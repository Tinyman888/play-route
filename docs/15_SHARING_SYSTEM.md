# Sharing

**OBSERVED.** Guest SHARE opens Cloud Diagrams with an auth prompt and a close action. E09.

**DOCUMENTED.** The landing says read-only viewers can pan, zoom and select devices for detail. Viewer URL, link generation, edit restrictions, scopes, revocation, expiry, visibility and live versus snapshot semantics are open. No unauthorized or third-party projects were visited. E01, E00.

**PROPOSED.** An owner creates read-only capability links with an optional expiration and explicit live or pinned-revision policy. Persist only a digest of a strong random token. Verify link status on every fetch. The viewer receives a narrow public projection without owner-private fields or tokens. The client uses a viewer role without graph mutation actions and the server enforces the same policy. Revoke immediately, prevent token leakage in logs and referrers, and include viewer metadata and expiration states. Test revoked, expired and malformed links, race conditions during revision update, and an attempted edit through a viewer authorization context using the independent app’s own tests.
