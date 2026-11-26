# Reference technology evidence

| Subject | Confidence | Evidence and boundary |
| --- | --- | --- |
| HTML document and SVG in empty editor | VERIFIED | The public empty editor DOM had a main surface, a positioned world div, a large SVG inside the world and a separate minimap SVG. E02, E06 |
| Vercel and Vercel Web Analytics | HIGH CONFIDENCE | Site privacy disclosure identifies hosting and analytics. The normal load included a Vercel analytics script request. E03, E14 |
| Supabase Auth and database | HIGH CONFIDENCE | The site's privacy notice names both. The Library request attempted a Supabase REST resource. Runtime authentication and database semantics remain unverified. E03, E12, E14 |
| Google sign-in | VERIFIED for UI entry; HIGH CONFIDENCE for intended OAuth | Named in the disclosure and visible in two auth entry points. No provider redirect or callback tested. E03, E07, E08 |
| CSS and fonts | VERIFIED on sampled DOM | CSS-driven shell, dimensions in E06. The page advertised Geist, JetBrains Mono and Space Grotesk resources. Rendered fallback depends on load. E06, E14 |
| React, build tooling and client component composition | UNKNOWN for the clean-room handoff | Shell rendering and same-page overlays establish behavior only. Framework internals were excluded when target investigation stopped. |
| Next.js, React Flow, Zustand, Redux, Tailwind, D3, Konva, Fabric, Pixi, TypeScript | UNKNOWN | No accepted evidence establishes active role, absence or version. |
| WebGL, Canvas 2D, workers and export libraries | UNKNOWN | Empty SVG structure cannot resolve populated rendering or export internals. |
| Routing implementation and backend schema | UNKNOWN | UI and public claims give no algorithm or backend schema guarantee. |

Scope is limited to public behavior and provider disclosures. The upstream software and providers are not dependencies of the proposed app. [Reference privacy policy](https://broadcasttopology.com/privacy)
