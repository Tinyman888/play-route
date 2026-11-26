# Infrastructure and deployment

The source backup is private at [Tinyman888/play-route](https://github.com/Tinyman888/play-route) and uses default branch `main`. The repo is for source recovery. Deployments and cloud infrastructure stay within the owner gates.

| Boundary | Current plan or state |
|---|---|
| Local preview | Windows PowerShell + browser, loopback only at `http://127.0.0.1:4317/`. IndexedDB and local storage remain in the user's browser profile. |
| Future domain | `playmedia.my.id` under Rumahweb. `https://playroute.playmedia.my.id` is the approved future app address, with separate DNS authorization. |
| Future hosting | Vercel preferred. Account, commercial use, budget, policy and rollout approval remain open. |
| Future database and auth | Supabase preferred, with separate plan, region, access, retention and costs approval. |
| Future Windows | Tauri/Rust pending validation. Local browser preview is the current delivery. |

Core guest use stays permanent and independent of accounts or subscriptions. Freemium allocation needs commercial approval. The work at this checkpoint uses the existing authenticated account via its credential manager. If Hermes cannot access the private repository, ask the owner for ordinary authorized account access. Use the local Git bundle for code recovery if needed.

[Product infrastructure decision record](../38_INFRASTRUCTURE_PLAN.md) · [Recovery](13_RECOVERY_GUIDE.md)
