/**
 * Reptile UVB Mesh Screen Attenuation & Ferguson Zone Helper
 * Zero-dependency ESM module matching https://terrariumcalc.com/tools/uvb-distance/
 * License: MIT
 */

const round1 = (n) => Math.round(n * 10) / 10;
const round2 = (n) => Math.round(n * 100) / 100;

export const cmToIn = (cm) => round1(cm / 2.54);
export const inToCm = (inches) => round1(inches * 2.54);

/**
 * Open-air UVI at one distance (cm) from a published manufacturer curve.
 * Uses log-log (power-law) interpolation between published Solarmeter 6.5 points
 * and never extrapolates below minCm or above maxCm.
 */
export function openAirUviAt(lamp, cm) {
  if (!lamp || lamp.kind !== "curve" || !lamp.points || !lamp.points.length) {
    return null;
  }
  if (lamp.minCm == null || lamp.maxCm == null) return null;
  if (cm < lamp.minCm || cm > lamp.maxCm) return null;

  const pts = lamp.points;
  let i = 0;
  while (i < pts.length - 1 && cm > pts[i + 1].cm) i++;

  if (cm === pts[i].cm || i === pts.length - 1) {
    return pts[i].uvi;
  }
  const d1 = pts[i].cm;
  const u1 = pts[i].uvi;
  const d2 = pts[i + 1].cm;
  const u2 = pts[i + 1].uvi;
  return Math.exp(
    Math.log(u1) +
      ((Math.log(cm) - Math.log(d1)) / (Math.log(d2) - Math.log(d1))) *
        (Math.log(u2) - Math.log(u1))
  );
}

/**
 * Far-field effective basking UVI through a mesh screen or wire guard.
 * Applies geometric attenuation factor (1 - blockPct / 100) at fixed distance cm.
 */
export function effectiveUviAt(lamp, cm, blockPct = 0) {
  const openUvi = openAirUviAt(lamp, cm);
  if (openUvi == null) return null;
  const transmission = 1 - blockPct / 100;
  return openUvi * transmission;
}

/**
 * Recommended mounting distance range (cm & in) that places the basking spot
 * inside the target Ferguson zone(s) for a given lamp and mesh transmission.
 */
export function mountingWindowForZone(
  lamp,
  zones,
  zoneIds,
  mesh = false,
  transmission = 0.65
) {
  const target = zones.filter((z) => zoneIds.includes(z.id));
  const zoneMin = Math.min(...target.map((z) => z.min));
  const zoneMax = Math.max(...target.map((z) => z.max));

  if (lamp.kind === "bands" && lamp.bands) {
    const picked = zoneIds
      .map((id) => lamp.bands[String(id)])
      .filter(Boolean);
    const near = Math.min(...picked.map((b) => b[0]));
    const far = Math.max(...picked.map((b) => b[1]));
    const mult = mesh ? Math.sqrt(transmission) : 1;
    return {
      status: "ok",
      cmMin: Math.round(near * mult * 2.54),
      cmMax: Math.round(far * mult * 2.54),
      inMin: Math.round(near * mult),
      inMax: Math.round(far * mult),
      uviMid: null,
      maxUvi: null,
      zoneMin,
      zoneMax,
    };
  }

  const minCm = lamp.minCm ?? 0;
  const maxCm = lamp.maxCm ?? 0;
  const steps = Math.max(0, Math.round((maxCm - minCm) * 10));
  const factor = mesh ? transmission : 1;
  let first = null;
  let last = null;

  for (let i = 0; i <= steps; i++) {
    const d = Math.round(minCm * 10 + i) / 10;
    const raw = openAirUviAt(lamp, d);
    if (raw == null) continue;
    const u = raw * factor;
    if (u >= zoneMin - 1e-9 && u <= zoneMax + 1e-9) {
      if (first == null) first = d;
      last = d;
    }
  }

  if (first != null && last != null) {
    const cmMin = Math.round(first);
    const cmMax = Math.round(last);
    const mid = (cmMin + cmMax) / 2;
    const midRaw = openAirUviAt(lamp, mid);
    return {
      status: "ok",
      cmMin,
      cmMax,
      inMin: Math.round(cmMin / 2.54),
      inMax: Math.round(cmMax / 2.54),
      uviMid: midRaw == null ? null : round1(midRaw * factor),
      maxUvi: null,
      zoneMin,
      zoneMax,
    };
  }

  const atMax = (openAirUviAt(lamp, maxCm) ?? 0) * factor;
  const atMin = (openAirUviAt(lamp, minCm) ?? 0) * factor;
  const tooStrong = atMax > zoneMax;
  return {
    status: tooStrong ? "too_strong" : "too_weak",
    cmMin: null,
    cmMax: null,
    inMin: null,
    inMax: null,
    uviMid: null,
    maxUvi: round2(tooStrong ? atMax : atMin),
    zoneMin,
    zoneMax,
  };
}