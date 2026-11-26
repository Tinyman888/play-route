# Play Route Motion Design Lab

This approval preview uses a separate Vite project, a synthetic CG Main → ATEM diagram and a local server at [127.0.0.1:4341](http://127.0.0.1:4341/). The normal Play Route editor is served separately on port 4317. The lab opens no project files and uses no browser storage.

## Open on Windows

If a build is present, double-click `Buka Motion Design Lab.cmd`. The launcher needs Node.js on PATH. It opens the local preview in the default browser. Press Ctrl+C in its console to stop the lab.

From source, run these commands in this folder:

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run preview
```

Development with hot reload is available through `npm.cmd run dev` while the built preview is stopped. This folder has a separate dependency lockfile. The editor build in `app/` has no lab route or dependency.

## Compare

Select any cable on the diagram or in **Connection**. Switch between **Technical**, **Premium**, **Cinematic**, and **Reduced**. The presets set speed, glow, trail length, navigation easing and row-scale strength. Fine-tune intensity, speed, glow, trail and endpoint emphasis. Use **Locate source**, **Locate destination** and **Fit diagram**. Drag or scroll to interrupt the camera. Theme and renderer comparisons only affect the lab.

**UI transitions** toggles actual native CSS vs Motion for React on the same row and detail panel. **Cable pulse** compares the continuous SVG trail and the three-mark reference inspired by M1.4.1 on the same SVG geometry.

## Verify and record

Run `npm.cmd test` after building the lab. The browser suite needs desktop Chrome. The built preview is started by Playwright if needed. `npm.cmd run measure` records the four comparisons into `test-results/lab-measurement.json` or the path supplied in `PLAY_ROUTE_LAB_MEASURE`. `node tests/capture.mjs` captures browser screenshots and recordings with the Playwright FFmpeg helper. The capture folder defaults to `test-results/capture` and can be set with `PLAY_ROUTE_LAB_CAPTURE`. Both scripts accept `PLAY_ROUTE_LAB_URL`.

[Technical decision and evidence](../../docs/52_M1_4_2_MOTION_DESIGN_LAB.md) · [Distribution licenses](THIRD_PARTY_NOTICES.md)
