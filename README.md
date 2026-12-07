# Reptile UVB Mesh Screen Attenuation & Ferguson Zone Dataset

A lightweight, zero-dependency JavaScript calculation module (`uvb-mesh-attenuation.mjs`) and JSON dataset (`uvb-dataset.json`) for estimating effective reptile basking UV Index (UVI) through commercial terrarium mesh screens and wire guards.

## Problem Solved
Linear T5 HO lamps (Arcadia ProT5 6%, 12%, 14%, ShadeDwellerPro 7%, and Zoo Med ReptiSun T5 HO 5.0 / 10.0) publish open-air Solarmeter 6.5 measurements, while wire safety guards and top screen lids block **15% to 60% of UVB** depending on wire gauge, hole pitch, and finish. Keepers without a $250 Solarmeter 6.5 frequently mount high-output tubes either dangerously close in open air or too high over heavy-gauge PVC/screen lids.

## Live Interactive Cross-Section Tools (Free, Ad-Free)
- **Visual UVB × Mesh Distance Calculator & 1200×630 Setup Card:** https://terrariumcalc.com/tools/uvb-distance/
- **Companion Basking Heat Lamp Wattage Calculator:** https://terrariumcalc.com/tools/heat-lamp-wattage/
- **2D Enclosure Layout Blueprint & Existing-Tank Fit Planner:** https://terrariumcalc.com/tools/enclosure-size/

## Verified Mesh & Guard Blockage Presets
Compiled from published reptile lighting literature (Baines et al., 2016 *JZAR* UV-Tool), manufacturer specifications, and community Solarmeter 6.5 measurements:
- `0%` (`T = 1.00`) — Bare interior vivarium mount (no guard or screen obstruction)
- `15%` (`T = 0.85`) — Arcadia LampGuardPro wire safety cage / 1/2-inch wide hardware mesh
- `25%` (`T = 0.75`) — 1/4-inch (6.4 mm) galvanized hardware cloth
- `35%` (`T = 0.65`) — Standard woven screen tops (Exo Terra, Zoo Med, newer Zen Habitats Meridian)
- `45%` (`T = 0.55`) — Heavy-gauge screens (Dubia.com enclosures, legacy Zen Habitats, Repti Zoo)
- `60%` (`T = 0.40`) — Dense punched-metal or fine fly-screen lids

## Calculation Model & Lamp-Specific Minimum Clearances
1. **Open-air distance curve (`d` = bulb face to reptile's back at basking height):** Log-log (power-law) interpolation between published Solarmeter 6.5 reference distances (`30–60 cm` for Arcadia ProT5; `25–45 cm` for ShadeDwellerPro 7%), never extrapolated outside tested bounds.
2. **Far-field mesh attenuation (`≥ 10–15 cm` below screen):**
   `effective_uvi(d) = open_air_uvi(d) * (1 - mesh_blockage_pct / 100)`
   *(For Zoo Med LF-70..79 zone-band charts, mesh shifts target bands closer by the inverse-square factor `sqrt(1 - mesh_blockage_pct / 100)`.)*
3. **Lamp-class minimum safe clearances (bulb to animal's back):**
   - `10 in (25 cm)` — Arcadia ShadeDwellerPro 7% (8W)
   - `12 in (30 cm)` — Arcadia ProT5 6% / Zoo Med ReptiSun T5 HO 5.0 (and over-mesh physical floor for ProT5 12% / ReptiSun 10.0)
   - `16 in (40 cm)` — Recommended open-air (`0%` mesh) floor for Arcadia ProT5 12% Desert (`UVI 8.5` at 12 in open air)
   - `17–18 in (42–45 cm)` — Recommended open-air (`0%` mesh) floor for Arcadia ProT5 14% Dragon (`UVI 10.5` at 12 in open air; `12–18 in` over 35–45% mesh)

## Quick ESM Usage
```js
import fs from "node:fs";
import { effectiveUviAt, mountingWindowForZone } from "./uvb-mesh-attenuation.mjs";

const data = JSON.parse(fs.readFileSync("./uvb-dataset.json", "utf8"));
const proT5_12 = data.lamps.find((l) => l.id === "arcadia-prot5-12");

// Bearded Dragon (Zones 3-4: 3.0-6.0 UVI) at 15 in (38 cm) under 35% mesh
console.log(effectiveUviAt(proT5_12, 38, 35).toFixed(2)); // -> 4.23 UVI
console.log(mountingWindowForZone(proT5_12, data.zones, [3, 4], true, 0.65));
// -> { status: "ok", cmMin: 30, cmMax: 45, inMin: 12, inMax: 18, uviMid: 4.3, ... }
```

*Always verify final basking UVI at the height of the animal's back with a Solarmeter 6.5, account for dust buildup and off-center viewing angles, and replace T5 HO tubes every 12 months.*

## License
MIT License — free for non-profit reptile rescues, herpetological societies, and breeders to audit, reference, or link in care sheets.