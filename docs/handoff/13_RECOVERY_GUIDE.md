# Independent recovery

## Source from GitHub

Clone [Tinyman888/play-route](https://github.com/Tinyman888/play-route) into an empty directory, using authorized HTTPS credentials. Confirm origin is private and resolve the annotated `m1.4-handoff` tag to its commit.

```powershell
git clone --branch main https://github.com/Tinyman888/play-route.git 'Play Route'
Set-Location 'Play Route'
git rev-parse HEAD
git rev-parse 'm1.4-handoff^{commit}'
Set-Location app
npm.cmd ci
npm.cmd run build
npm.cmd test
```

For an offline source transfer, use the handoff ZIP and its Git bundle, plus an existing npm cache or later registry access to restore dependencies. The historical `Play Route - M1.4 - Backup Lengkap.zip` remains the pre-migration backup. Keep both separately. Do not replace a healthy authoritative repository with an extracted folder. Read [startup and QA](05_DEVELOPMENT_WORKFLOW.md).

Historical Codex artifacts are under `C:\Users\KenZ\Documents\Codex\2026-11-26\files-pasted-by-the-user-master\outputs`. The old ZIP contains the prebuilt preview, M1.4 captures and clips, older published evidence, raw discovery copies and third-party historical screenshots. The GitHub repository preserves written history, original/synthetic fixtures, catalog sources, and relevant JSON QA and performance evidence. Browser captures, copied third-party evidence, generated application files, standalone recordings, raw network data, archived bundles and browser profiles are outside the remote.

## Separately back up owner data

1. Open projects using the same browser profile at `http://127.0.0.1:4317/`. That exact origin and IndexedDB database name must remain stable. Using **localhost**, a different port or a different browser profile can display a separate workspace.
2. For each personal project choose **Project → Download project**, or the toolbar Download button. Store the resulting `.btopo.json` outside Git. Use **Import project** on the home screen to restore a separate copy. Keep the original export until you have verified it.
3. For reusable custom entries choose **Equipment Library → My Equipment**, open **Manage** beside the profile, then **Export profile**. Keep every `.playroute-device.json` separately. Restore through **Import profile** in My Equipment. Project snapshots in a diagram are independent of the library's reusable profiles.
4. Theme, viewport and some browser preferences are profile-local. A clone or source archive does not export IndexedDB, personal projects, My Equipment, or browser settings. Keep recovery exports outside repo and backups intended for GitHub.

When validating migrations, use fixtures or a temporary browser profile. Do not clear the user's browser data or write sample data into their projects.

Before push, the Git history and proposed tree were reviewed for known credential formats, private exports and disallowed evidence. [Scan summary](../../app/evidence/handoff-m14/security-audit.json)
