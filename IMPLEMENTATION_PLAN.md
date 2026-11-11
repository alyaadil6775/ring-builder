# Ring builder implementation plan

Started: October 5, 2026. Work in priority order. `[x]` means implemented and checked; `[ ]` remains open. External dependencies are stated explicitly. This is the continuing checklist for this project.

## 1. Ring sizing and a consistent geometry model
- [x] US sizes and direct inner circumference input, with diameter displayed.
- [x] Resize the band and its fitted accents together without enlarging stone dimensions.
- [x] Keep center and satellite supports attached at the selected radius and thickness.
- [x] Regression checks at minimum, middle, and maximum supported sizes.

Sizing reference: [GIA international ring size chart](https://4cs.gia.edu/en-us/blog/how-to-determine-ring-size-tips-and-ring-size-chart/). Chart dimensions are nominal rounded values. Actual finger fit requires a jeweler, especially for wide bands.

## 2. Compatibility and collision prevention
- [x] Central validation for bands, dimensions, stone shapes, layouts, and holder options.
- [x] Reserve shoulder areas from the actual layout footprint.
- [x] Disable unsupported combinations with a useful reason; reject invalid shared/imported designs.
- [x] Check finite geometry, attachment anchor radii and rejection of missing/invalid dimensions.
- [x] Triangle-intersection review of 30 representative new procedural layouts across all ten shapes. Tests cover center-holder/neighbor stones, center/neighbor stones and neighboring stone pairs; this is not an exhaustive manufacturing clearance proof.
- [ ] Production-specific minimum thickness and bearing tolerances approved by a jeweler. **External dependency:** alloy, casting process, finishing allowance and real stone fit.

## 3. Shape-aware halos and side-stone layouts
- [x] Generate halo arrangements around all ten supported outlines.
- [x] Adapt three-stone, five-stone and graduated arrangements to the center footprint.
- [x] Support north/south and east/west center orientation.
- [x] Adjust or disallow shoulder accents when there is no safe space.
- [x] Review oval halo in both orientations, minimum/maximum bands and heart five-stone views; retain approximate-geometry labeling.

## 3a. Fit the formerly preview-only band families
- [x] Add center and layout mounts for tapered, split shank, twisted, rope, bypass, open and sculpted organic profiles.
- [x] Merge split shoulders into a solid lower shank; attach both rails to the basket.
- [x] Bridge open/bypass ends and follow actual strand positions for twisted/rope mounts.
- [x] Add backed pavé, micro-pavé and bezel shoulder pods where supported; retain per-profile accent restrictions.
- [x] Check 21 representative full assemblies for band/holder/layout/seat contact and gemstone collisions; add three regression tests.
- [ ] Engineer channel, shared-prong, bar, flush and scalloped seats on the new profiles, where their dimensions permit them.

Implementation/capability notes: `blender/SUPPORTED_BANDS.md`. These are fitted visual assemblies, not approved production solids.

## 4. Stone information and provider readiness
- [x] Show source ID, type, grades, cut, certification fields and snapshot date.
- [x] Distinguish unavailable data from verified values; mark availability as unverified.
- [x] Preserve original measurements and currency uncertainty in exports.
- [ ] Connect live provider inventory, pricing currency, availability and certification verification. **External dependency:** provider access and confirmed business rules.

## 5. Save, share and design handoff
- [x] Save drafts and named designs locally; restore safely and delete individually.
- [x] Share a versioned configuration URL with validated fields.
- [x] Internal specification generator preserves selections, dimensions, source IDs and image; customer file-download controls removed.
- [x] Restrict customer downloads to screenshots. Removed GLB exporter and JSON/specification download controls from the customer app.
- [ ] Protected staff-only manufacturing export workflow. **External dependency:** chosen staff authentication/backend; keep production models outside the customer deployment.
- [ ] Deliver quote requests to the business / sync saved designs across accounts. **External dependency:** chosen backend and business destination.

## 6. Pricing that identifies assumptions
- [x] Karat selection, geometric band-weight estimate and configurable pricing policy.
- [x] Separate metal, labor, setting, accents, layout, stone and tax amounts.
- [x] Never silently interpret unspecified database currency or availability as verified.
- [x] Missing rates produce a quote-required result instead of a fabricated final price.
- [ ] Calibrate alloy densities, manufacturing weights, labor, margins and taxes against actual quotes; connect live stone prices. **External dependency:** supplier/business inputs and calibration examples.

## 7. Mobile usability and preview reliability
- [x] Touch-sized controls, narrow-screen layout, keyboard focus and accessible status.
- [x] Preset front/top/side/reset views and image capture.
- [x] Loading / failed-preview states, retry and WebGL-unavailable handling.
- [x] Browser checks at the default desktop viewport and 390 px width, including no horizontal overflow.
- [ ] Check pinch/orbit, performance and WebGL recovery on actual touch devices. **External dependency:** representative phones/tablets.

## 8. Production CAD workflow
- [x] Mark every exported preview as a visualization needing CAD review.
- [x] Document conversion to fused watertight solids, real bearings and manufacturing allowances.
- [ ] Jewelry CAD designer reviews representative exports and first manufacturing sample. **External dependency:** designer, CAD tool, alloy/process requirements and actual stones.
- [ ] Production acceptance / casting trial / setting verification before accepting manufacturing orders.

## Validation log
October 5, 2026:
- Production build passes. The Three.js bundle currently triggers the size advisory; code splitting/device performance remains follow-up work.
- Nineteen automated regression tests pass. Checks cover catalog validation, nominal sizes 3/7/13, circumference conversion, unchanged shoulder-stone dimensions, share/save round trips, malformed drafts, unknown pricing currency and escaped printable notes.
- Geometry generation checks cover more than 100 valid shape/layout/orientation combinations across all ten database shapes.
- Browser walkthrough: rounded band, pave shoulders, oval halo, both orientations, front/top/reset views, sizes 3 and 13, local save and share link. No browser console errors during the reviewed flow.
- Downloaded GLB, versioned JSON and printable HTML specification. GLB root matrix is 0.001 and metadata declares meters; the embedded specification retains millimeter measurements and CAD review status.
- Desktop and 390 px viewport checks pass; actual-device testing remains open.
- Blender checks: all 30 representative halo/hidden-halo/five-stone configurations pass with no tested intersections. The heart halo cleft required true contour offsets, wider clearance and omission of crowded melee positions. Results: `blender/layout-checks/results.json`.
- Evidence: `blender/renders/workflow/oval-halo-builder.jpg` and `oval-halo-preview.glb`.

No production approvals have been obtained. Source currency, real prices, live inventory, business delivery backend, and manufacturing validation remain open.

Customer model protection update: customers retain local saved selections and configuration share links, but have no 3D, JSON or specification download controls. Browser rendering still delivers display meshes and procedural geometry; it cannot guarantee protection against extraction. Keep production CAD and high-detail master models on a protected server or in the internal Blender workspace. True no-geometry delivery requires a server-rendered viewer or image-based preview, a separate architecture choice.

Fitted band update (October 5): all fourteen profiles now support center holders and layouts. Seven new procedural band families use profile-specific mounts and backed accent pods. Blender contact/collision checks passed for 21 representative assemblies, including renewed split-shank checks after making its lower shank solid. Manufacturing approval remains external.

- [x] Save seven private Blender inspection scenes and finished renders; review split shank, open, and rope in the customer builder. Browser console reported no errors; screenshot remains the only customer file download.

## October 8 — Generated material estimates

- [x] Measure transformed metal geometry in mm³, excluding gemstones. Integrate disconnected shells separately to prevent opposite winding from canceling volumes.
- [x] Convert volume to grams using editable alloy densities; include the generated assembly in metal cost and casting allowance. Remove manual additional holder weight from the UI.
- [x] Add Platinum 950/cobalt and sterling silver 925, non-gold labels, rendering colors, saved designs and share compatibility.
- [x] Test known solid volumes, transformed meshes, opposite winding, gemstone exclusions, analytic torus agreement, alloy persistence and pricing.
- [ ] Replace summed intersecting mesh volumes with watertight boolean-unioned CAD volumes for manufacturing accuracy. Current UI explicitly labels this limitation.

Density reference: https://www.stuller.com/metals-comparison-charts/ (representative gold and platinum alloys). Sterling 925 uses a representative 10.35 g/cm³ preset; confirm the production supplier alloy and override as needed. No commodity rates are assumed.

- [x] Add 18k gold-plated sterling silver: silver core density, gold-colored finish, configurable coating thickness (2.5 µm initial assumption), estimated coating volume from summed metal surface area, and a separate plating fee. This is a finish option; the core is never priced as solid gold. Coating estimates include all model surfaces and require supplier calibration.

## October 8 — Fixed customer pricing policy

- [x] Remove all customer pricing controls; preserve standard metal, karat and ring-design choices.
- [x] Use supplier alloy densities, fixed platinum 950/cobalt and sterling 925 presets, and standard gold fineness labels (417/585/750). Sterling density updated to 10.36 g/cm³ from the Peter W Beck supplier catalogue. Densities are alloy-specific reference values, not universal purity standards.
- [x] Fixed USD 200 labor + USD 200 mold; include only modeled core metal cost. Exclude stones, plating charges, setting/accent/layout fees, tax and casting allowances for now.
- [x] Customer drafts/share links cannot override the pricing policy or density. Internal USD/alloy-gram metal rates are configured in src/pricingPolicy.js; no rates have been invented, so unknown metal cost remains quote-required.

## October 8 — Market metal and counted stone pricing

- [x] Add dated Monex spot snapshot (2026-10-08, source 10:31 AM): gold $4,134, silver $59.20, platinum $1,645 per troy ounce. Convert using 31.1034768 g/troy oz; apply alloy fineness and modeled metal grams. Show date/source/rate in customer estimate. Snapshot is not a live feed; alloying metal value, coatings and supplier premiums remain excluded.
- [x] Include selected center stone sourcePrice in USD per user instruction; synthetic examples retain clearly labeled sample prices.
- [x] Count actual non-center gemstone shells in accent/layout geometry, calculate estimated carats from modeled volume and diamond density, and apply a size-tiered temporary lab-grown melee benchmark. Includes halos and side stones; hiding the center does not change its price.
- [x] Isolate temporary stone pricing in src/stonePricing.js for later live lookup; benchmark source https://trilliantdiamondsllc.com/pages/melee-lab-diamonds . Density/carat reference https://www.gia.edu/diamond .
- [ ] Replace metal snapshot and melee benchmark with supplier/live feeds.

## October 8 — Gem appearance

- [x] Use faceted physical materials with diamond IOR 2.42, transmission, dispersion and per-stone thickness. Add HDR studio panels for reflected facet contrast. Apply to center and accent stones without modifying their geometry or pricing classification. Production build and material/volume preservation checks passed.
- [ ] Verify the updated appearance in the browser and capture a screenshot; browser control timed out during this change.
