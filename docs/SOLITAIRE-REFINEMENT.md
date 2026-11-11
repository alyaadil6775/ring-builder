# Solitaire refinement — October 26, 2026

Open `#/quality` from the builder's **Model workshop** link to inspect the first
refined set: round four-claw, oval six-claw, round six-claw, and emerald bezel.
These use the same assembly and viewer modules as the main builder.

## Implemented

- Variable-section, tapered claw geometry with smooth section normals and closed
  ends, replacing constant-width tubes and overlapping spherical prong caps.
- Continuous softened gallery rails and tapered basket bridges.
- Beveled bezel rim with support ribs connecting the rim to the lower basket.
- Separate emerald/Asscher step-cut topology, preserving the selected dimensions.
- Procedural center stones for both sample and database selections so they share
  the updated geometry rather than loading older sample GLBs.
- Custom colorless-diamond material using convex facet-plane intersections, six
  internal bounces, total internal reflection, and RGB exit dispersion. It uses
  our own generated studio environment, with no competitor assets or paid SDK.
- Physical-material fallback for colored/other gems, small accents, unsupported
  facet counts, or insufficient fragment-uniform capacity.
- Retained sharp environment texture for diamond optics, separate from the PMREM
  texture used by metals. Warmer backdrop, polished metal, subtle floor shadows.
- Render invalidation for model, camera, and viewport changes instead of drawing
  continuously while idle. Trackball damping remains active during interaction.
- Detail camera and responsive framing; workshop presets, metal selection and
  image download for visual inspection.

## Verification

Geometry/optics tests cover outward normals, section seams, finite surfaces,
convex plane containment, local/world transforms, dimensional bounds, and
multiple stone sizes and holder types. Existing assembly, design workflow,
gemstone, volume, side-stone, and spacing checks passed during this iteration.
The production build passed. The existing large bundled inventory still produces
a large-chunk warning.

Browser checks covered all four workshop presets, hero/detail views, yellow and
white gold, and absence of captured shader/runtime errors. Screenshots are under
`C:/Users/alyaa/Repos/Dukaan/site/work/ring-builder-audit/screenshots`.

## Limits and remaining refinements

This is a first visual refinement, not manufacturing CAD. Components intersect
visually and are not boolean-unioned solids. Diamond optics trace a convex volume
and environment, not the full scene or measured supplier-specific facet angles.
The oval still uses a representative elongated brilliant topology. Fancy-cut
families other than emerald/Asscher retain their earlier approximations. Fixed
reference models have not been remodeled. Integrated shoulder/head transitions
have since been revised in [HEAD-CONNECTIONS.md](HEAD-CONNECTIONS.md).
Further halo/pavé refinement and real iOS/Android performance testing remain.

No environment files were accessed. The standalone Vite configuration explicitly
disables environment-file loading.
