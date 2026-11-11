# CAD handoff status

These millimeter-based Blender/GLB meshes remain visualization prototypes, not production CAD. The current builder reserves separate shoulder areas for center/halo/multiple-stone layouts and uses matching blind stone seats. Center galleries have radial stem bridges; halo baskets have gallery links and two shoulder supports; side galleries have support bridges. All fourteen builder profiles now have fitted display mounts; the seven procedural profiles have their own band-following supports and backed accent pods.

To manufacture, a jewelry CAD designer must rebuild/convert the selected assembly as watertight metal solids, boolean-union intended metal contacts, inspect stone pavilion clearance and actual girdle bearings, verify every connected metal feature, and apply alloy/process-specific minimum dimensions, finishing allowances, shrinkage, and setting tolerances. Keep gemstones separate from the metal. Joining mesh objects alone does not create a manufacturing solid. No strength, casting, or production certification has been performed.

Editable inspection assemblies: projects/connected-halo.blend and projects/connected-five-stone.blend. Source generators preserve numeric millimeters; GLB interchange unit conversion must be checked explicitly in the receiving CAD application. Real stone dimensions must replace placeholders before stone seats are finalized.

## Validation performed

- Application production build and four assembly regression tests pass.
- 64 representative head/layout versus accent combinations pass triangle-intersection clearance checks.
- 492 seat-floor rays pass across 60 matched band configurations.
- Mesh contact graph checks cover center settings, six additional layouts, and all accent styles; profile checks identified and repaired knife-edge channel roots and vintage decorative beads conflicting with seat cuts.

Contact checks establish intersecting mesh surfaces, not fused solids or mechanical strength. Reference-gallery designs are display references; this update applies to selectable builder components. The seven added procedural band profiles are documented in `SUPPORTED_BANDS.md`. Their representative contact/collision checks establish display connections, not fused manufacturing solids.

The builder now generates center holders on demand from `src/proceduralSetting.js`, rather than loading saved per-size setting GLBs. Current runtime geometry inspection exports are in `procedural-samples/`; see `STULLER_SAMPLES.md` for source dimensions and constraints. These procedural meshes also require CAD solid conversion and manufacturing verification.

## Current handoff procedure

1. Prepare the versioned configuration, printable specification, screenshot and assembled preview internally from the customer's saved selections. The customer interface permits screenshot downloads only. The internal specification contains the ring dimensions, stone identity and source snapshot; verify these with the supplier before making a seat. A protected staff export service still needs staff authentication/backend integration.
2. Import the preview GLB using meters, then convert the receiving document to millimeters. The export applies a 0.001 root transform to geometry originally authored in millimeters. Check the stated inner diameter and stone measurements with the CAD application's measurement tool; do not discard the root transform.
3. Rebuild or convert the metal as solids in the jeweler's selected CAD system. Keep gemstones as separate reference bodies. Fuse intended metal intersections, remove interior duplicate faces and confirm the metal is a closed connected solid. Merely merging draw calls or mesh objects does not accomplish this.
4. Design actual stone bearings from the supplied girdle/pavilion measurements. Review protective tips, prong stock, gallery clearance, access for setting tools, polishing access and band fit. Obtain alloy/process-specific minimum dimensions, shrinkage and finishing allowances from the manufacturer rather than treating display dimensions as approved tolerances.
5. Compare calculated solid volume/weight with the quote assumptions. Update costs and send the customer an approved drawing/specification before manufacture.
6. Have the CAD designer and manufacturer approve a representative first article, casting/printing trial and stone-setting result. Record their approval and the final manufacturing file/version before accepting production orders.

The customer builder has local save/share of selections and screenshot downloads only. GLB, JSON and printable specification download controls were removed at the owner's request; manufacturing handoff files must be prepared internally. It does not deliver requests to a business, reserve inventory, verify certificates, or approve an exported file for manufacture. See `../IMPLEMENTATION_PLAN.md` for the remaining dependencies and current validation record. Historical checks above apply to the earlier asset assemblies; new procedural layouts have their own validation record in that plan.
