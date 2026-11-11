# Database samples and procedural holders

Ten lab-grown diamond samples are selected from the user-supplied `site/stuller.stones.db` snapshot: round, oval, emerald, princess, cushion, pear, marquise, radiant, asscher, and heart. Selection uses complete three-part millimeter measurements and preserves source identifiers, cut, grades, and snapshot dates. `depth` in the database is a percentage for diamonds; physical depth comes from the third measurement. The square sample is explicitly recorded as Princess-cut.

Source records are exported in `stuller-samples.json` and `src/stullerSamples.js`. Approximate faceted shapes use the recorded length, width, and total depth; exact outlines, facet maps, girdle thickness and real stone bearing geometry cannot be recovered from these fields. The database was opened read-only. Prices have no supplied currency, so they appear as reference values and are excluded from sample totals.

The center setting is now created in `src/proceduralSetting.js` from dimensions and shape. Prong spacing, shaft radius, outline gallery, tip protection, bezel outline and supports are generated on demand. The stone and setting rise together when depth requires pavilion clearance above the band. The active builder does not load the old size-specific center-setting GLBs. New dimensions require a stone mesh or procedural stone representation but do not require another saved prong model.

All sample shapes currently work with Solitaire. Existing halo and multi-stone components retain their round sample constraint. These remain visualization meshes requiring CAD solid conversion, real stone fitting and manufacturing validation. Inspection `.blend` files in `procedural-samples` contain exported runtime geometry, not production CAD.
