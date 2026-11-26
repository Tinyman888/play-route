# Site map

The root is the sole URL declared by the [public sitemap](../research/discovery/sitemap.xml). The [robots file](../research/discovery/robots.txt) allows public crawling, while section 4 of the Terms restricts the requested investigation. Discovery followed visible links and controls. [Terms](https://broadcasttopology.com/terms)

| Page or state | Entry and authentication | Main components and actions | Verification |
| --- | --- | --- | --- |
| `/` | Direct visit, guest | Landing, editor entry, signup CTA, illustrative demo, feedback, footer and consent | OBSERVED, [E01](25_EVIDENCE_INDEX.md#e01) |
| `/#auth` | Landing Sign In or Get Free Access, guest | Email/password, form mode switch, Google entry, skip link to /app | OBSERVED, [E07](25_EVIDENCE_INDEX.md#e07) |
| `/app` | Landing Open the Editor, skip link or direct visit, guest | Header, page strip, library/device tabs, canvas, toolbar, minimap and inspector | OBSERVED, [E02](25_EVIDENCE_INDEX.md#e02) |
| `/app`, sign-in overlay | Guest SIGN IN button | Email, password, signup, Google | OBSERVED, [E08](25_EVIDENCE_INDEX.md#e08) |
| `/app`, cloud overlay | Guest SHARE button | Sign-in gate for cloud diagrams | OBSERVED, [E09](25_EVIDENCE_INDEX.md#e09) |
| `/privacy` | Landing footer or consent link, guest | Privacy disclosure, provider disclosures, contact and Back | OBSERVED, [E03](25_EVIDENCE_INDEX.md#e03) |
| `/terms` | Landing footer, guest | Terms, acceptable use and Back | OBSERVED, [E00](25_EVIDENCE_INDEX.md#e00) |
| `/advertise` | Landing footer, guest | Advertising information, contact and Back | OBSERVED, [E03](25_EVIDENCE_INDEX.md#e03) |
| `/`, feedback overlay | Landing Feedback button, guest | Feedback type, message, optional email and send | OBSERVED, [E04](25_EVIDENCE_INDEX.md#e04) |

The auth anchor changes the fragment and the editor path changes to /app. The empty editor gives a visible Add Device entry. Library loading was visible, with a DNS failure in the sampled environment. There is no observed viewer URL, help route, account settings, dashboard URL, error-page route or public editable demo. The landing diagram and statistics are an illustration and marketing copy. Query parameters, back navigation semantics, fallback routing and redirects after login remain unresolved.
