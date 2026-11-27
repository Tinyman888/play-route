# M3.1.3 Stage A · Equipment discovery

The audit found four distinct ATEM profiles in the manufacturer shelf. Canonical IDs contain the M/E count and format. The HD profiles list SDI up to 3G; the 4K profiles list rates up to 12G. Two different variants can look alike when a one-line title drops the ending. The generic templates and user equipment shelves are separate. No duplicated canonical ATEM row was identified. [Blackmagic Design specifications](https://www.blackmagicdesign.com/products/atemconstellation/techspecs)

The Library gives priority to a functional name, with a wrapping manufacturer and exact-model subtitle. Variants such as 2 M/E HD and 2 M/E 4K appear in the first line. Secondary details come from the catalog sockets. Existing profile IDs, instance names, favorite IDs and placement paths are retained. Saved equipment continues to show the user's own name.

Offline search matches normalized words across functional identity, manufacturer, model, ports, capabilities and saved names. Manufacturer ordering remains deterministic. TX and RX require exact tokens. A search for fiber and TX can also find a documented distribution device with an optional optical TX slot.

Verification before this checkpoint: TypeScript passed, all 58 existing logic checks passed, seven existing Library/Hardware/Workstation Chrome checks passed, and the new search/variants/favorites browser check passed on retry after scoping its fiber assertion to FE1121.
