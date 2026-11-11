# Smooth solitaire and head connections — October 26, 2026

The starting reference is the compact four-prong solitaire visible in the
[Marc Robinson builder](https://www.marcrobinsonjewelers.com/apps/custom-ring-builder/).
Its flowing basket and compact band junction replace the previous exterior
support arms as the default direction. Geometry is built locally; no competitor
mesh or texture is used.

Real-ring references consulted include the side view of
[Brilliant Earth's Elle solitaire](https://www.brilliantearth.com/Morganite-Elle-Solitaire-Ring-White-Gold-BE1D332-MGMZ9X7OV3/),
[Gage's Emma solitaire](https://gagediamonds.com/emma-solitaire-setting/), and
[With Clarity's six-prong cathedral basket](https://www.withclarity.com/products/six-prong-cathedral-basket-engagement-ring).
The last illustrates why cathedral arches belong to their own style.

## Construction

The follow-up refinement thickens the nominal prong radius from 0.23 to 0.36 mm
at a 6.5 mm stone, with fuller hooked tips and a shared claw root. For unaccented
rounded-band solitaires (four, six, standard claw and rounded
prong), band, claw bodies and gallery are extracted as a single smooth-union
surface. A low filleted foot removes the old intersecting band/basket shells.
It is cached across material changes and shared by the workshop and main builder.
The Junction camera provides a front close-up of this join.

This unified surface currently excludes pointed cuts needing protective V tips,
specialty heads, accented bands and multi-stone layouts. Those keep their dedicated
construction, with thicker prongs. The connectivity test verifies one connected
surface across representative four/six/rounded-prong designs and ring sizes,
preserved finger bore (within 0.08 mm extraction tolerance), finite normals,
and clearance between the shared foot and stone culet. This surface is still a
visual mesh, not production CAD.

Prongs now fit around the entire faceted stone envelope, including the crown and
hooked tips. The former global-handle fitter was removed because it could bow
stems far away from the stone. A bounded, C2-continuous cubic B-spline now follows
the actual faceted stone meridian, with monotone height and a compact radial
envelope. Petal stems, upright basket posts and crossing trellis stems have
separate construction rules. A full-length smooth taper uses a style-specific
base radius and a 0.24× claw tip. The latest reference
keeps over 90% of the base radius halfway along the prong, then converges faster
near the crown. A continuous polynomial profile keeps both slope and curvature continuous
through this change in taper rate. An exact boolean subtraction
cuts matching bearing faces. The cutter comes from the same
stone vertices and orientation; it has no scale padding at the contact faces.
The unified metal also receives this complete stone-seat subtraction, replacing
the previous pavilion-only clearance as the upper-hook fit mechanism.

Double-claw and eight-prong heads use analytic sweeps instead of the unified
voxel surface so their smaller tips do not fragment. Petal galleries sit higher
against the pavilion; basket, cathedral, trellis and bezel settings keep their
lower frame galleries. Six/eight/paired heads use slimmer gauges than the fuller
four-claw body. Rounded and V-prong styles retain their different terminal forms.
The workshop includes per-style review buttons, Macro and Crown cameras.

Independent triangle/convex-volume clipping tests verify no penetration beyond
0.00002 mm numerical tolerance, including metal edges crossing a stone when the
triangle's vertices all lie outside it. They also require a contact seat for
each prong. Representative cases include all 13 adjustable heads, rotated oval,
emerald, pear and marquise. `three-bvh-csg` supplies the boolean operation;
`three-mesh-bvh` is pinned to its supported API version.

- Continuous band profiles grow a shallow outer crown into the basket root.
  The loft fades smoothly down the shoulders and preserves the inner finger bore.
  Basic claws curve from that root toward the stone instead of adding outside arms.
- Open and bypass band ends sweep directly into the basket root, with tapered
  sections replacing the previous separate capped connector tubes.
- Split, twisted, rope and other procedural bands use curved saddle
  links anchored to their actual rail positions, including both split rails.
- Cathedral alone keeps raised shoulders connected to its lower gallery.
- Peg head retains a center stem and broad saddle contacts. The peg alone is not
  treated as the complete support. See
  [Stuller's peg-style head guidance](https://www.stuller.com/articles/view/mounting-the-peg-style-head).
- Rotation is applied consistently to the head and stone; cathedral gallery
  attachment targets use the same rotated contour.
- Halo rails use short curved bridges from the head gallery. The outer row of
  a double halo bridges to the inner row instead of adding tall shank posts.
  Hidden-halo height follows the actual pavilion facets, including step cuts,
  with clearance for the small stones above their rail.

## Coverage

Adjustable heads: four prong, six prong, bezel, eight prong, claw prong, double
claw, rounded prong, V-prong, partial bezel, basket, cathedral, peg head, trellis.
Four prong and claw prong intentionally share the traditional claw construction.

Flush and tension-style remain complete fixed reference models, with controls
and captions identifying this. They do not gain adjustable head connections.
Other complete reference layouts also retain their original geometry.

The workshop now exposes head, band, size, orientation, metal, halo and three-stone
presets. These use the main builder's assembly, not separate presentation meshes.
Changing the selected stone preserves all adjustable head choices.

## Verification and limits

The connection matrix covers 13 heads × 3 ring sizes × 4 stone shapes × 2
orientations × 4 band profiles × 3 layouts (3,744 configurations). Tests check
validation, actual rail anchors, finite paths, retained selections and absence of
fixed-reference substitution. Rendered geometry checks cover the crown reaching
the head root, preserved finger diameter, finite normals and variant differences.
Existing assembly, seams, sizing, spacing, materials, persistence, pricing and
volume tests are also run. Production build retains the existing large inventory
chunk warning.

These are visual meshes with overlapping contact regions, not boolean-fused
manufacturing solids. The smooth appearance does not establish joint strength,
alloy tolerances, minimum wall dimensions or casting suitability. Production CAD
needs fused solids, bearing cuts, joint fillets and a jeweler's dimensional review.
Further pavé refinement and physical-device performance work remain separate.
