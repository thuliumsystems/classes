# 3D Weapon Models — GLB Drop-in Contract

`js/viewer.js` already loads `.glb` files via `GLTFLoader` whenever a module's `"asset"` in `data/catalog.json` does **not** start with `"procedural:"`.

## How to replace a procedural model with a realistic `.glb`

1. Export the weapon from Blender as `.glb` (glTF Binary, Y-up, metres, PBR Metallic-Roughness).
2. Orient the weapon:
   - `+X` = muzzle direction
   - `+Y` = up
   - `+Z` = weapon's right side (toward the default camera)
3. Name each top-level removable/interactive group `part_*` matching the keys in `data/modules/<weapon>-fieldstrip.json`:
   - **M240B**: `part_receiver`, `part_stock`, `part_spring`, `part_bolt`, `part_trigger`, `part_cover`, `part_feedtray`, `part_barrel`
   - **M249**: `part_receiver`, `part_stock`, `part_buffer`, `part_bolt`, `part_cover`, `part_feedtray`, `part_barrel`, `part_trigger`, `part_forearm`
4. Set each `part_*` node's origin to its natural pivot (e.g., front hinge for `part_cover` and `part_feedtray` so they swing open during the Clear / 4-point safety check).
5. Everything not named `part_*` (e.g., `bipod`) stays as static scenery.
6. Place the file at `esb/trainer/models/m240b.glb` (or `m249.glb`) and change `"asset"` in `data/catalog.json` from `"procedural:m240b"` to `"models/m240b.glb"`.

`viewer.js` automatically enables cast/receive shadows and environment reflections on every mesh in the loaded `.glb`.
