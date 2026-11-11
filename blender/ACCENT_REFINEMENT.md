# Accent seating refinement

References: [GIA side-stone settings](https://4cs.gia.edu/en-us/blog/side-stone-settings-for-engagement-rings/) explains recessed bead seats and channel rows; [GIA prong benchmarks](https://www.gia.edu/gia-website/bench-tip-avoid-stone-loss-with-quality-assurance-benchmarks) illustrates bearings, gallery placement, crown contact, and consistent polished prongs. The geometry is a visual interpretation, not manufacturing validation.

Changes include symmetric shoulder rows, radial orientation of stones and hardware, actual boolean-cut blind bearing/pavilion pockets with solid metal floors, small four-bead pavé seats, finer micro-pavé beads, forked shared prongs between adjacent stones, solid channel walls and separator bars, fitted bezel lips, recessed flush seats, and shallow scalloped reliefs. Three/five-stone and graduated arrangements use connected side baskets with clearance from the 6.5 mm sample center. Through-band light openings were removed at the user's request.

Regenerate reference rings with `build_variations.py`, matched builder bands with `build_fitted_bands.py`, and component overlays with `extract_components.py`. Then run `contact_sheets.py` to update previews. `render_accent_details.py` creates macro inspection views.

The staged builder supports eight accent types on rounded, flat, soft-square, wide, reverse-tapered, vintage, and knife-edge bands. Matched seats use fixed native width and 1.3 mm nominal thickness; dimension sliders are locked while accents are selected. Other profiles remain available as plain bands until dedicated fit rules are developed.
