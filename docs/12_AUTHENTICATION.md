# Authentication

**OBSERVED.** Guest access opens /app without credentials. Landing /#auth offers email/password modes and a Google entry. In-app Sign In opens an auth modal. The sampled landing sign-in placeholder indicated six characters and editor sign-in placeholder indicated eight. Treat those as presentation text. The actual requirement was not exercised. E07, E08.

**DOCUMENTED.** The privacy page names Supabase Auth and Google sign-in. Session cookie and inactivity language is a public disclosure. The sign-in provider callback, login failure, registration, verification mail, logout, recovery and guest migration require authorized follow-up. No target credential or authorization header was captured. [Reference privacy policy](https://broadcasttopology.com/privacy)

**PROPOSED.** Use a managed OIDC provider or an independently hosted identity service, with guest-first local drafts. Keep auth status separate from draft sync state. Cloud features depend on a validated session and ownership checks. Handle account-disabled, expired-session and offline states with recoverable local work. Offer explicit import/merge when signing in with guest drafts. Test email verification, session expiry, sign-out in two tabs, and accessibility/focus on the sign-in flow with an owned test account.
