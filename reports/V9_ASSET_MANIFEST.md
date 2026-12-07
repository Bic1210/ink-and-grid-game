# INK & GRID V9 — Asset Pipeline & License Manifest

## 1. Tool & External Account Audit
- **Local Blender CLI (`blender`)**: Not installed (`Get-Command blender` exited with code 1).
- **Connected Plugin Accounts (`list_plugin_accounts`)**: Only `gdrive` connected; Spline and Meshy accounts are not authenticated.
- **Selected Pipeline**: 100% original, deterministic, local procedural Three.js modeling + cached `BufferGeometry` & `MeshStandardMaterial` + React + CSS/SVG UI, zero external unverified assets or paid downloads.

## 2. Procedural 3D Asset Manifest (`studio-export/src/engine/sceneBuilders.ts` & `VoxelSculptureStage.tsx`)
| Asset | Geometry / Technique | Materials | License / Origin |
| --- | --- | --- | --- |
| `daily` (`buildStripedGable`) | Bevelled `ExtrudeGeometry` rounded box & curved gable, `CylinderGeometry` chimney/dormer, `SphereGeometry` knob, `PlaneGeometry` contact shadow | `cream`, `cobalt`, `terracotta`, `ochre`, `sage`, `stone`, `doorway`, `windowGlow`, `contactShadow` | Original (MIT) |
| `multiplayer` (`buildArchPavilion`) | `LatheGeometry` bell dome, `CylinderGeometry` drum & columns, bevelled arch portico | `terracotta`, `cobalt`, `cream`, `ochre`, `sage`, `stone`, `windowGlow`, `contactShadow` | Original (MIT) |
| `solo` (`buildModularBlock`) | Stacked bevelled `ExtrudeGeometry` volumes, recessed portal & glowing picture windows | `ochre`, `cream`, `sage`, `cobalt`, `terracotta`, `stone`, `doorway`, `windowGlow` | Original (MIT) |
| `community` (`buildConnectedVillage`) | Twin cottages + skybridge + porch + tree | `cream`, `ochre`, `cobalt`, `terracotta`, `sage`, `stone`, `doorway`, `windowGlow`, `wood` | Original (MIT) |
| `studio` (`buildWhimsicalTower`) | `CylinderGeometry` tower + `LatheGeometry` curved spire + animated 4-blade windmill rotor | `cobalt`, `ochre`, `cream`, `sage`, `terracotta`, `stone`, `doorway`, `windowGlow` | Original (MIT) |
| `residents` (7 world citizens) | Multi-part `SphereGeometry` torso/head/limbs/hat + `parcel` / `backpack` / `palette` props + contact shadow (`1.38×` scale) | `cobalt`, `terracotta`, `sage`, `ochre`, `cream`, `blush`, `doorway`, `contactShadow` | Original (MIT) |
| `VoxelSculptureStage` | Dynamic 3D voxel relief generated directly from solved `solution` / `finalBoard` grids + `CylinderGeometry` pedestal + `OrbitControls` | `OWNER_COLORS` (`#1844B8`, `#D85A32`, `#6F9D95`, `#DFC662`) + `#FAF7F2` plinth | Original (MIT) |
