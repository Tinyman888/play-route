# M3.1.4 · Performance comparison

Both production builds ran locally on Windows 11 Pro, AMD Ryzen 7 5700X, 16 GiB RAM, and Chrome 158.0.8127.88. The four controlled rack workloads used fresh browser contexts at 1440 × 900. A separate interaction fixture exercised actual pointer events at 1760 × 1080. Baseline means M3.1.3 hotfix `ad76fea`. The historical timings in previous reports used their original conditions.

## Four controlled workloads

Timings are in milliseconds except the post-GC JavaScript heap in MiB. Route time and selection time are one measurement from the corresponding session. Drag and resize are 20 adjacent animation frame intervals, shown as p50/p95. Long task is the maximum from navigation through the full workload.

| Devices / cables | Initial routing | Incremental routing | Cable selection | Drag p50/p95 | Resize p50/p95 | Heap after GC | Longest task |
|---|---:|---:|---:|---:|---:|---:|---:|
| 10 / 10 | 3.0 → 2.8 | 0.4 → 0.7 | 61.6 → 56.5 | 7.0/20.8 → 6.9/7.1 | 7.0/7.0 → 6.9/7.0 | 9.4 → 9.6 | 111.0 → 103.0 |
| 50 / 100 | 4.6 → 5.8 | 1.7 → 2.0 | 86.4 → 78.7 | 7.0/13.9 → 7.0/13.9 | 6.9/7.0 → 6.9/7.0 | 15.0 → 15.2 | 191.0 → 194.0 |
| 100 / 200 | 6.9 → 9.7 | 2.7 → 3.9 | 140.5 → 141.5 | 7.0/13.9 → 6.9/13.9 | 6.9/7.1 → 7.0/13.9 | 20.9 → 21.3 | 297.0 → 318.0 |
| 200 / 400 | 13.2 → 14.3 | 4.4 → 5.3 | 270.6 → 267.7 | 6.9/14.0 → 7.0/54.2 | 6.9/7.1 → 6.9/7.0 | 32.9 → 33.1 | 597.0 → 603.0 |

The 200/400 fixture routed all 400 cables on both builds. Import changed from 1,014.4 to 1,044.3 ms and its incremental edit recalculated four cables in both builds. The approved selected cable effect still animates only the primary cable in a multi-selection. The observed largest single drag frame increased from 51.4 to 111.2 ms during the combined workload.

For the repeated 200/400 comparison, each build ran one excluded warmup and eight interleaved runs of 20 controlled drag frames. The median of the eight drag p95 values was 27.8 ms on both builds. Worst frame across those runs changed from 97.2 to 76.5 ms. The combined workload and isolated repeat differ. These results still allow occasional visible pauses on dense pages.

## Real browser actions

One excluded warmup, six observed actions for each build. The table reports p50 / p95 / worst in milliseconds. Browser action timings include input dispatch and Playwright observation. The earlier connection commit uses the click workflow and M3.1.4 uses a completed native pointer drag. Both act on the same stored graph. Frame intervals cover actual pointer movement.

| Action | Baseline p50 / p95 / worst | M3.1.4 p50 / p95 / worst |
|---|---:|---:|
| Open Edit identity | 72.0 / 111.5 / 111.5 | 73.0 / 113.9 / 113.9 |
| Edit and save identity | 104.7 / 137.3 / 137.3 | 111.8 / 125.3 / 125.3 |
| Cable preview frame interval | 6.9 / 7.0 / 7.1 | 6.9 / 7.0 / 7.1 |
| Commit new connection | 69.7 / 76.3 / 76.3 | 40.8 / 47.8 / 47.8 |
| Commit direction change | 44.2 / 51.0 / 51.0 | 36.5 / 41.1 / 41.1 |
| Direction animation duration | — | 262.5 / 265.0 / 265.0 |
| Library drag frame interval | — | 7.0 / 7.0 / 7.0 |
| Library drop to visible device | 26.7 / 27.1 / 27.1 | 26.2 / 30.9 / 30.9 |
| Toggle and render adapter indicators | 34.6 / 40.8 / 40.8 | 32.2 / 35.8 / 35.8 |

Chrome supplied five animation frame samples during M3.1.4 library drag movement and none during the baseline native preview. The frame sample is descriptive. Drop timings have six comparable samples on each build. The direction motion is timed independently from the graph commit.

## Port picker and reconnect workload

Each row has eight Chrome samples on a separate reconnect fixture. Columns show p50 / p95 in milliseconds. Both production builds ran the same browser actions.

| Devices / cables | Open picker | Filter results | Commit reconnect |
|---|---:|---:|---:|
| 10 / 20 | 114.6 / 384.6 → 117.3 / 226.7 | 31.5 / 45.3 → 30.4 / 40.1 | 84.6 / 114.1 → 89.7 / 229.8 |
| 50 / 100 | 299.9 / 349.6 → 287.8 / 339.6 | 107.3 / 131.4 → 93.4 / 119.4 | 195.2 / 272.8 → 217.6 / 246.5 |
| 100 / 200 | 513.6 / 625.0 → 505.5 / 736.6 | 215.5 / 271.1 → 213.1 / 253.1 | 344.2 / 434.1 → 390.4 / 462.8 |
| 200 / 400 | 766.4 / 951.3 → 823.4 / 893.3 | 243.2 / 301.3 → 235.7 / 334.9 | 585.8 / 608.5 → 671.9 / 809.0 |

At 200/400, opening the picker still took close to a second in the slowest observed sample and reconnect commit p95 rose from 608.5 to 809.0 ms. Reconnection preview frame p95 was 7.0 ms on both builds. The synchronous module timings in the raw files come from current source under both runs and should not be interpreted as a baseline-versus-release domain comparison.

Raw JSON files are included in the backup under `Delivery/evidence`. The production benchmark, interleaved drag run, interaction timings and geometry measurements use separate fixtures and are labeled individually. Displays, OS scheduling and diagram geometry can change the results.
