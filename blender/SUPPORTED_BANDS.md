# Fitted sculptural band implementations

Added October 5, 2026. The customer builder now supports holders and layouts on all fourteen band families. These seven families generate their fitted display geometry at runtime, rather than borrowing the single-band shoulder assets.

| Band | Mount implementation | Supported accents |
| --- | --- | --- |
| Split shank | Two split shoulder rails merge into one solid lower shank; both rails bridge into the center basket. Satellite baskets connect to both rails. | None, pavé, micro-pavé, bezel accents |
| Tapered | Shoulder width narrows toward the head; the gallery attaches to the actual tapered body. | None, pavé, micro-pavé, bezel accents |
| Twisted | Two twisting strands carry the head; gallery and side-basket bridges follow both strand positions. Crowded accent positions are omitted. | None, pavé, micro-pavé, bezel accents |
| Rope | Braided strands support the gallery and layout posts. Crowded bead positions are omitted. | None, bezel accents |
| Bypass | Offset open shoulders bridge into the basket; halo posts anchor to the curved body. | None, pavé, micro-pavé, bezel accents |
| Open | A basket bridge joins the two open ends when a setting is selected. The assembled mount is not an adjustable open ring. | None, pavé, micro-pavé, bezel accents |
| Sculpted organic | Gallery, layout supports and accent pods follow the varying body centerline. | None, pavé, micro-pavé, bezel accents |

All seven support 4-prong, 6-prong and bezel center holders. Solitaire, halo, double halo, hidden halo, three-stone, five-stone and graduated layouts remain subject to the existing stone-size, orientation and shoulder-clearance rules.

Accents on these profiles use small backed seat pods anchored into the band, preserving the supporting metal rather than cutting through narrow wires. Actual bearings still require a jewelry CAD designer. Channel, shared-prong, bar, flush and scalloped seats require additional profile-specific engineering and remain disabled on these seven profiles; the previously fitted seven profiles retain their existing choices. Width and thickness controls are labeled as base dimensions because split/braided shoulders have a larger local envelope.

Reference for the real-world split-shoulder/cathedral mounting family: [Stuller cathedral split-shank engagement mounting](https://www.stuller.com/products/124666/20555621/?groupId=207552). This is a design-family reference, not a source of approved manufacturing dimensions or copied geometry.

Validation: 19 regression tests pass. Blender checks cover 21 representative assemblies (each new band with solitaire, halo and five-stone layouts): band/holder contact, band/layout contact, band/accent-seat contact, band/gem clearance and gemstone pair intersections. Split-shank cases were checked again after refining the lower shank. Representative results are in `supported-band-checks/results.json`; they are not exhaustive production certification.

Internal reproduction:

```powershell
node tests/exportSupportedBands.mjs
& 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' --background --python 'blender/scripts/check_supported_bands.py'
```

Customers can save screenshots and selections; no model-download control is added. Manufacturing still requires fused solids, approved alloy/process dimensions and actual stone bearings.

## Inspection artifacts

Seven editable Blender inspection scenes are saved privately under `blender/projects/supported-bands`. Finished renders and the browser review screenshot are under `blender/renders/supported-bands`. These files are not exposed through customer download controls. The browser review confirmed split-shank assembly, open shoulder connections, rope accent restrictions, and no console errors. Split-shank and bypass contact checks were repeated after their final geometry refinements.
