# Sanitized public request outline

The browse samples were taken on 2026-11-26 before the stop. Only categories and relevant statuses are retained here.

| Trigger | Method / kind | Sample observation |
| --- | --- | --- |
| Public landing | GET document | HTTP 200 |
| Guest /app | GET document and asset requests | Editor rendered |
| Normal load | GET script, stylesheet and font resources | Same-origin asset bundle references, Google font stylesheet, Vercel analytics script |
| Guest Library | GET equipment REST resource at Supabase | Chromium reported `net::ERR_NAME_NOT_RESOLVED`. Status and response unavailable |

Application endpoint internals, provider project identifier, request payloads, credential-bearing data and third-party response content are excluded. Request retries and server behavior cannot be inferred.
