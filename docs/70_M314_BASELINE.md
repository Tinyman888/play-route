# M3.1.4 baseline and owner acceptance

The protected starting point is `ad76fea` on `feat/m313-hardware-refinement`, with a clean checkout and the responsive DeckLink rows and direction confirmation hotfix. The work proceeds on `feat/m314-professional-routing`. The standard preview remained M3.1.3 at port 4317 while the baseline ran. A Git bundle and the installed build were captured separately. User project storage remains at `play-route.local.v1`.

The owner accepted Integrated Master UAT for M3.1.1–M3.1.3 at **61/61 PASS**, with zero failures and zero untested. Equipment Library & Catalog 7/7, Workstation & Preset Management 8/8, Physical Ports & Inline Configuration 10/10, Cable Creation & Connection Management 9/9, Smart Converter & Fiber 9/9, Passive Connector Adaptation 7/7, Appearance, Motion & Usability 11/11. M3.1 owner acceptance remains **26/26 PASS**. Overall owner disposition is PASS WITH NOTES.

The separate M3.1.4 requests cover abrupt structural node changes, unexpected Device Identity dismissal, Library drag feedback, oversized mapping columns, independent cable overlap, direct port dragging, and readability of complex broadcast topology.

## Routing finding

The old router scores node-clear channels by Manhattan distance and bend cost. Its eight-unit spread applies only to cables sharing an ordered device pair and side pair. It has no reservations for occupied cable segments. The two independent cable pairs in the synthetic baseline both received x=386 for the same 200-unit vertical interval. Both were marked routed. The unsmoothed vertices already overlap, so neither the six-unit corner rounding nor SVG stroke styling caused the overlap. Hit testing, cable rendering and pulse rendering already share rounded geometry. The cache already checks changed device bounds, and pointer drags use provisional paths.

The owner's Predator League diagram was used for reference. Its distributed input rows, staggered bends, and parallel paths around dense hardware informed synthetic examples. The private image and event assignments stay outside the repository and delivery.

TypeScript and the complete baseline suite were rerun on the installed preview using isolated Chrome profiles. Fresh performance workload measurements use the same loopback application and 10/50/100/200 devices. Raw baseline data are retained in the local engineering evidence directory.
