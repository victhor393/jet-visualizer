'use strict';

function drawWindow(cx, cy, styleKey, s, fillCol, strokeCol, attrs) {
  const ws = WIN_SPECS[styleKey] || WIN_SPECS.airliner_sm;
  const w = ws.w * s;
  const h = ws.h * s;
  const rx = Math.min(ws.r * s, w / 2);
  const ry = Math.min(ws.r * s, h / 2);
  return `<rect x="${(cx - w / 2).toFixed(2)}" y="${(cy - h / 2).toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="${rx.toFixed(2)}" ry="${ry.toFixed(2)}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.78" ${attrs}/>`;
}

// =========================================================================
// 6. STRICTLY CONVEX G1-LOFTED NOSE, COCKPIT & UPSWEPT TAILCONE BUILDERS
// =========================================================================
function buildSideFuselageAndNose(ac, ox, crownY, s, theme, winCY) {
  const fusL = calcFusLen(ac) * s;
  const H = ac.fusH * s;
  const bellyY = crownY + H;
  const nl = ac.noseLen * s;
  const tl = ac.tailLen * s;
  const tailStartX = ox + fusL - tl;
  const fusTipX = ox + fusL;
  const apuMidY = crownY + H * (ac.isUnderwing ? 0.27 : 0.31);
  const apuHalfH = H * 0.042;

  const f = theme.winFill;
  const st = theme.fuseStroke;

  // Crisp window-frame mullion color: pure fuselage-white in light/livery themes, crisp blueprint stroke in dark CAD themes
  const isLightSurface = theme.livery || theme.fuseFill === '#ffffff' || theme.fuseFill === '#f8fafc';
  const mull = isLightSurface ? theme.fuseFill : theme.fuseStroke;
  const mullOp = isLightSurface ? '0.95' : '0.75';

  // Realistic long aerodynamic upswept rear fuselage + blunt APU exhaust nozzle at fusTipX
  const tailAndBellyBack = [
    `L ${tailStartX.toFixed(1)} ${crownY.toFixed(1)}`,
    `C ${(tailStartX + tl * 0.56).toFixed(1)} ${crownY.toFixed(1)}, ${(fusTipX - tl * 0.16).toFixed(1)} ${(apuMidY - apuHalfH - H * 0.03).toFixed(1)}, ${fusTipX.toFixed(1)} ${(apuMidY - apuHalfH).toFixed(1)}`,
    `L ${fusTipX.toFixed(1)} ${(apuMidY + apuHalfH).toFixed(1)}`,
    `C ${(fusTipX - tl * 0.26).toFixed(1)} ${(apuMidY + apuHalfH + H * 0.18).toFixed(1)}, ${(tailStartX + tl * 0.36).toFixed(1)} ${bellyY.toFixed(1)}, ${tailStartX.toFixed(1)} ${bellyY.toFixed(1)}`
  ].join(' ');

  // Helper: taut, sleek aerodynamic lower chin sweeping from flat belly (just ahead of nose gear) into tight radome cap
  const buildChin = (tipY, chinR = 0.075, flatStartF = 0.78) =>
    `L ${(ox + nl * flatStartF).toFixed(1)} ${bellyY.toFixed(1)} ` +
    `C ${(ox + nl * (flatStartF * 0.46)).toFixed(1)} ${bellyY.toFixed(1)}, ${ox.toFixed(1)} ${(tipY + H * chinR).toFixed(1)}, ${ox.toFixed(1)} ${tipY.toFixed(1)} Z`;

  // Helper: strictly convex G1-continuous aerodynamic ogive (monotonic decreasing slope: ∞ -> s1 -> s2 = s2 -> s3 -> 0)
  // Guarantees zero inflection dents or steps for smooth-crown noses (Gulfstream G-VII/G-VIII & Airbus A220)
  const buildContinuousOgive = (tipFrac, tipR, jx, jy, midSlope, crownX) => {
    const tipY = crownY + H * tipFrac;
    const c2x = jx * 0.44;
    const c2y = jy + midSlope * (jx - c2x);
    const d1x = jx + (crownX - jx) * 0.34;
    const d1y = Math.max(0.03, jy - midSlope * (d1x - jx));
    const d2x = jx + (crownX - jx) * 0.68;
    const upper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * tipR).toFixed(1)}, ${(ox + nl * c2x).toFixed(1)} ${(crownY + H * c2y).toFixed(1)}, ${(ox + nl * jx).toFixed(1)} ${(crownY + H * jy).toFixed(1)} ` +
      `C ${(ox + nl * d1x).toFixed(1)} ${(crownY + H * d1y).toFixed(1)}, ${(ox + nl * d2x).toFixed(1)} ${crownY.toFixed(1)}, ${(ox + nl * crownX).toFixed(1)} ${crownY.toFixed(1)} ` +
      `L ${(ox + nl).toFixed(1)} ${crownY.toFixed(1)}`;
    return { tipY, upper };
  };

  // Helper: taut conical radome + crisp raked flat windshield + smooth brow transition (Falcon, CRJ, ERJ, E-Jet)
  const buildSteppedVisorNose = (tipFrac, tipR, ws0x, ws0y, ws1x, ws1y, crownX = 0.84) => {
    const tipY = crownY + H * tipFrac;
    const wsSlope = (ws0y - ws1y) / (ws1x - ws0x);
    // Taut gently-convex conical radome deck (no pug-nose puffiness)
    const radC2x = ws0x * 0.54;
    const radC2y = tipFrac - (tipFrac - ws0y) * 0.64;
    const browRun = Math.min((crownX - ws1x) * 0.44, 0.12);
    const b1x = ws1x + browRun;
    const b1y = Math.max(0.0, ws1y - wsSlope * browRun * 0.72);
    const upper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * tipR).toFixed(1)}, ${(ox + nl * radC2x).toFixed(1)} ${(crownY + H * radC2y).toFixed(1)}, ${(ox + nl * ws0x).toFixed(1)} ${(crownY + H * ws0y).toFixed(1)} ` +
      `L ${(ox + nl * ws1x).toFixed(1)} ${(crownY + H * ws1y).toFixed(1)} ` +
      `C ${(ox + nl * b1x).toFixed(1)} ${(crownY + H * b1y).toFixed(1)}, ${(ox + nl * (crownX - 0.08)).toFixed(1)} ${crownY.toFixed(1)}, ${(ox + nl * crownX).toFixed(1)} ${crownY.toFixed(1)} ` +
      `L ${(ox + nl).toFixed(1)} ${crownY.toFixed(1)}`;
    return { tipY, upper };
  };

  // Helper: builds crisp multi-pane cockpit glazing whose front edge hugs the exact outer windshield slope
  const buildFlushCockpit = (ws0x, ws0y, ws1x, ws1y, topF, sillF, endX, aftKickF, mullXs, glassFill = f, mullCol = mull) => {
    const inset = 0.018; // thin structural windshield frame parallel to outer skin
    const tBot = (ws0y - sillF) / (ws0y - ws1y);
    const tTop = (ws0y - topF) / (ws0y - ws1y);
    const xBotF = ox + nl * (ws0x + (ws1x - ws0x) * tBot + inset);
    const xTopF = ox + nl * (ws0x + (ws1x - ws0x) * tTop + inset);
    const xEnd = ox + nl * endX;
    const yTop = crownY + H * topF;
    const ySill = crownY + H * sillF;
    const yAftBot = ySill - H * aftKickF;
    const xKickStart = aftKickF > 0.005 ? (ox + nl * (endX - 0.11)) : xEnd;

    let g = `<path d="M ${xBotF.toFixed(1)} ${ySill.toFixed(1)} ` +
      `L ${xTopF.toFixed(1)} ${yTop.toFixed(1)} ` +
      `L ${(xEnd - nl * 0.015).toFixed(1)} ${(yTop + H * 0.008).toFixed(1)} ` +
      `L ${xEnd.toFixed(1)} ${yAftBot.toFixed(1)} ` +
      (aftKickF > 0.005 ? `L ${xKickStart.toFixed(1)} ${ySill.toFixed(1)} ` : '') +
      `Z" fill="${glassFill}" stroke="${st}" stroke-width="0.75"/>`;

    for (const mx of mullXs) {
      const xT = ox + nl * mx.t;
      const xB = ox + nl * mx.b;
      g += `<line x1="${xT.toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${xB.toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mullCol}" stroke-width="1.15" opacity="${mullOp}"/>`;
    }
    return g;
  };

  const radomeSeam = (frac, topFrac, botFrac) => {
    const sx = ox + nl * frac;
    const yT = crownY + H * topFrac;
    const yB = crownY + H * botFrac;
    return `<path d="M ${sx.toFixed(1)} ${yT.toFixed(1)} Q ${(sx + 1.8).toFixed(1)} ${((yT + yB) / 2).toFixed(1)}, ${(sx + 0.4).toFixed(1)} ${yB.toFixed(1)}" fill="none" stroke="${st}" stroke-width="0.65" opacity="0.34"/>`;
  };

  const p = ac.noseProfile;
  let noseUpper = '';
  let noseLower = '';
  let cockpit = '';
  let details = '';

  if (p === 'gulf_g7' || p === 'gulf_g8') {
    // 1. GULFSTREAM: Strictly convex unbroken Gulfstream ogive + contour-hugging curved 2-pane panoramic glazing
    const isG8 = p === 'gulf_g8';
    const og = buildContinuousOgive(isG8 ? 0.63 : 0.62, 0.065, 0.30, 0.31, 0.80, 0.90);
    noseUpper = og.upper;
    noseLower = buildChin(og.tipY, 0.085, 0.80);

    const yTop = crownY + H * 0.16;
    const ySill = crownY + H * 0.345;
    const xBF = ox + nl * 0.295, xTF = ox + nl * 0.515, xEnd = ox + nl * 0.77;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} ` +
      `Q ${(ox + nl * 0.39).toFixed(1)} ${(yTop + H * 0.035).toFixed(1)}, ${xTF.toFixed(1)} ${yTop.toFixed(1)} ` +
      `L ${(xEnd - nl * 0.05).toFixed(1)} ${yTop.toFixed(1)} ` +
      `Q ${(xEnd + nl * 0.01).toFixed(1)} ${(yTop + H * 0.02).toFixed(1)}, ${xEnd.toFixed(1)} ${(ySill - H * 0.04).toFixed(1)} ` +
      `Q ${(xEnd - nl * 0.015).toFixed(1)} ${ySill.toFixed(1)}, ${(xEnd - nl * 0.06).toFixed(1)} ${ySill.toFixed(1)} Z" fill="${f}" stroke="${st}" stroke-width="0.75"/>` +
      `<line x1="${(ox + nl * 0.545).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.50).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.2" opacity="${mullOp}"/>`;
    details = radomeSeam(0.21, 0.42, 0.88);
  }

  else if (p === 'falcon_6x') {
    // 2. FALCON 6X: Sleek pointed conical radome + crisp raked 3-pane Falcon visor + skylight bar
    const sn = buildSteppedVisorNose(0.63, 0.055, 0.35, 0.37, 0.57, 0.11, 0.84);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.075, 0.76);
    cockpit = buildFlushCockpit(0.35, 0.37, 0.57, 0.11, 0.16, 0.37, 0.77, 0.015, [
      { t: 0.55, b: 0.50 },
      { t: 0.67, b: 0.65 }
    ]);
    details = radomeSeam(0.22, 0.46, 0.88) +
      `<line x1="${(ox + nl * 0.96).toFixed(1)}" y1="${(crownY + 1.1).toFixed(1)}" x2="${(ox + nl * 1.10).toFixed(1)}" y2="${(crownY + 1.1).toFixed(1)}" stroke="${theme.accent}" stroke-width="1.8" opacity="0.85"/>`;
  }

  else if (p === 'falcon_8x') {
    // 3. FALCON 900/2000/7X/8X: Elongated pointed Mirage-heritage radome + classic 3-pane raked Falcon visor
    const sn = buildSteppedVisorNose(0.64, 0.05, 0.38, 0.37, 0.60, 0.11, 0.86);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.07, 0.78);
    cockpit = buildFlushCockpit(0.38, 0.37, 0.60, 0.11, 0.16, 0.37, 0.79, 0.015, [
      { t: 0.58, b: 0.53 },
      { t: 0.69, b: 0.67 }
    ]);
    details = radomeSeam(0.24, 0.46, 0.88);
  }

  else if (p === 'falcon_10x') {
    // 4. FALCON 10X: Long high-speed conical nose + flush 3-pane Rafale-heritage visor with kicked aft sill
    const sn = buildSteppedVisorNose(0.64, 0.05, 0.37, 0.35, 0.60, 0.10, 0.88);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.07, 0.80);
    const glassCol = isLightSurface ? f : '#030917';
    cockpit = buildFlushCockpit(0.37, 0.35, 0.60, 0.10, 0.15, 0.35, 0.79, 0.04, [
      { t: 0.57, b: 0.52 },
      { t: 0.68, b: 0.66 }
    ], glassCol, mull);
    details = radomeSeam(0.23, 0.45, 0.88);
  }

  else if (p === 'praetor') {
    // 5. PRAETOR / ERJ-550: Sharp slender Embraer shark-nose cone + raked 3-pane windshield with kicked aft sill
    const sn = buildSteppedVisorNose(0.63, 0.05, 0.36, 0.37, 0.57, 0.11, 0.83);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.07, 0.76);
    cockpit = buildFlushCockpit(0.36, 0.37, 0.57, 0.11, 0.16, 0.37, 0.77, 0.045, [
      { t: 0.55, b: 0.50 },
      { t: 0.66, b: 0.65 }
    ]);
    details = radomeSeam(0.22, 0.46, 0.88);
  }

  else if (p === 'erj145') {
    // 6. ERJ-135 / 140 / 145XR: Classic pointed Embraer regional dart radome + crisp ~34° flat 3-pane windshield
    const sn = buildSteppedVisorNose(0.62, 0.05, 0.37, 0.38, 0.57, 0.11, 0.81);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.07, 0.75);
    cockpit = buildFlushCockpit(0.37, 0.38, 0.57, 0.11, 0.16, 0.38, 0.76, 0.01, [
      { t: 0.55, b: 0.51 },
      { t: 0.66, b: 0.66 }
    ]);
    details = radomeSeam(0.22, 0.47, 0.88);
  }

  else if (p === 'crj') {
    // 7. CRJ200 / CRJ700 / CRJ900: Rounded-oval Challenger radome + unmistakable ~38° windshield break & flat cockpit roof
    const sn = buildSteppedVisorNose(0.59, 0.095, 0.31, 0.38, 0.51, 0.10, 0.72);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.11, 0.72);
    cockpit = buildFlushCockpit(0.31, 0.38, 0.51, 0.10, 0.15, 0.38, 0.74, 0.01, [
      { t: 0.49, b: 0.45 },
      { t: 0.62, b: 0.62 }
    ]);
    details = radomeSeam(0.19, 0.45, 0.88);
  }

  else if (p === 'e195_e2') {
    // 8. E175 / E195-E2 / F70 / BAe 146: Parabolic airliner radome + ~35° flat windshield & pentagonal aft pane
    const sn = buildSteppedVisorNose(0.59, 0.095, 0.34, 0.34, 0.54, 0.09, 0.76);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.115, 0.74);
    cockpit = buildFlushCockpit(0.34, 0.34, 0.54, 0.09, 0.14, 0.34, 0.73, 0.05, [
      { t: 0.51, b: 0.47 },
      { t: 0.62, b: 0.62 }
    ]);
    details = radomeSeam(0.20, 0.43, 0.88);
  }

  else if (p === 'boeing_767_777') {
    // Widebody Boeing 767 / 777 / 777X: crisp tapered conical radome + classic ~36° 6-pane flat windshield & brow
    const sn = buildSteppedVisorNose(0.57, 0.085, 0.36, 0.34, 0.56, 0.10, 0.78);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.105, 0.76);
    cockpit = buildFlushCockpit(0.36, 0.34, 0.56, 0.10, 0.145, 0.335, 0.75, 0.015, [
      { t: 0.52, b: 0.48 },
      { t: 0.63, b: 0.62 }
    ]);
    details = radomeSeam(0.22, 0.42, 0.88);
  }

  else if (p === 'boeing_787') {
    // Widebody Boeing 787: sleek continuous aerodynamic ogive + large 4-pane panoramic windshield
    const og = buildContinuousOgive(0.59, 0.085, 0.30, 0.28, 0.78, 0.86);
    noseUpper = og.upper;
    noseLower = buildChin(og.tipY, 0.105, 0.76);
    const yTop = crownY + H * 0.145;
    const ySill = crownY + H * 0.33;
    const xBF = ox + nl * 0.27, xTF = ox + nl * 0.50, xEnd = ox + nl * 0.74;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} ` +
      `Q ${(ox + nl * 0.37).toFixed(1)} ${(yTop + H * 0.03).toFixed(1)}, ${xTF.toFixed(1)} ${yTop.toFixed(1)} ` +
      `L ${xEnd.toFixed(1)} ${(yTop + H * 0.01).toFixed(1)} L ${xEnd.toFixed(1)} ${(ySill - H * 0.035).toFixed(1)} ` +
      `L ${(ox + nl * 0.62).toFixed(1)} ${ySill.toFixed(1)} Z" fill="${f}" stroke="${st}" stroke-width="0.75"/>` +
      `<line x1="${(ox + nl * 0.54).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.50).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.2" opacity="${mullOp}"/>`;
    details = radomeSeam(0.20, 0.40, 0.88);
  }

  else if (p === 'boeing_747') {
    // Boeing 747: pointed lower nosecone + raised upper-deck hump & elevated flight deck + smooth aft S-fairing
    const hump = ac.hump || { riseFt: 5.3, endFt: 74, fairLenFt: 24 };
    const humpH = (hump.riseFt || 5.3) * s;
    const humpCrownY = crownY - humpH;
    const humpEndX = Math.min(tailStartX - 18 * s, ox + (hump.endFt || 74) * s);
    const humpFairEndX = Math.min(tailStartX - 2 * s, humpEndX + (hump.fairLenFt || 24) * s);
    const tipY = crownY + H * 0.62;
    const ws0x = ox + nl * 0.40, ws0y = crownY + H * 0.14;
    const ws1x = ox + nl * 0.62, ws1y = humpCrownY + humpH * 0.18;
    const humpPeakX = ox + nl * 0.90;

    noseUpper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * 0.11).toFixed(1)}, ${(ox + nl * 0.18).toFixed(1)} ${(crownY + H * 0.25).toFixed(1)}, ${ws0x.toFixed(1)} ${ws0y.toFixed(1)} ` +
      `L ${ws1x.toFixed(1)} ${ws1y.toFixed(1)} ` +
      `C ${(ox + nl * 0.72).toFixed(1)} ${humpCrownY.toFixed(1)}, ${(ox + nl * 0.82).toFixed(1)} ${humpCrownY.toFixed(1)}, ${humpPeakX.toFixed(1)} ${humpCrownY.toFixed(1)} ` +
      `L ${humpEndX.toFixed(1)} ${humpCrownY.toFixed(1)} ` +
      `C ${(humpEndX + (humpFairEndX - humpEndX) * 0.48).toFixed(1)} ${humpCrownY.toFixed(1)}, ${(humpEndX + (humpFairEndX - humpEndX) * 0.56).toFixed(1)} ${crownY.toFixed(1)}, ${humpFairEndX.toFixed(1)} ${crownY.toFixed(1)}`;
    noseLower = buildChin(tipY, 0.105, 0.78);

    // Elevated upper-deck 747 flight deck windows hugging the hump brow
    const yTop = humpCrownY + humpH * 0.26;
    const ySill = crownY + H * 0.08;
    const xBF = ox + nl * 0.43, xTF = ox + nl * 0.60, xEnd = ox + nl * 0.84;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} L ${xTF.toFixed(1)} ${yTop.toFixed(1)} L ${xEnd.toFixed(1)} ${(yTop + humpH * 0.05).toFixed(1)} L ${xEnd.toFixed(1)} ${(ySill - humpH * 0.04).toFixed(1)} Z" fill="${f}" stroke="${st}" stroke-width="0.75"/>` +
      `<line x1="${(ox + nl * 0.62).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.57).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.15" opacity="${mullOp}"/>` +
      `<line x1="${(ox + nl * 0.73).toFixed(1)}" y1="${(yTop + 0.5).toFixed(1)}" x2="${(ox + nl * 0.72).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.15" opacity="${mullOp}"/>`;
    details = radomeSeam(0.22, 0.36, 0.88);
  }

  else if (p === 'airbus_widebody') {
    // Airbus A300 / A310 / A330 / A340 / A350: rounded Airbus radome + flat horizontal sill & angled 6th window
    const sn = buildSteppedVisorNose(0.58, 0.115, 0.31, 0.34, 0.52, 0.095, 0.75);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.125, 0.74);
    const glassCol = ac.banditMask ? (isLightSurface ? f : '#030917') : f;
    const maskStroke = ac.banditMask ? '#0f172a' : st;
    cockpit = buildFlushCockpit(0.31, 0.34, 0.52, 0.095, 0.145, 0.34, 0.73, 0.045, [
      { t: 0.49, b: 0.45 },
      { t: 0.60, b: 0.60 }
    ], glassCol, mull);
    if (ac.banditMask) {
      cockpit = `<g stroke="${maskStroke}" stroke-width="1.35">${cockpit}</g>`;
    }
    details = radomeSeam(0.18, 0.42, 0.88);
  }

  else if (p === 'airbus_a380') {
    // Airbus A380: full-height double-deck oval nose + low-set mid-deck cockpit & towering smooth forehead
    const tipY = crownY + H * 0.64;
    const ws0x = ox + nl * 0.24, ws0y = crownY + H * 0.46;
    const ws1x = ox + nl * 0.46, ws1y = crownY + H * 0.24;
    noseUpper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * 0.11).toFixed(1)}, ${(ox + nl * 0.10).toFixed(1)} ${(crownY + H * 0.49).toFixed(1)}, ${ws0x.toFixed(1)} ${ws0y.toFixed(1)} ` +
      `C ${(ox + nl * 0.34).toFixed(1)} ${(crownY + H * 0.35).toFixed(1)}, ${(ox + nl * 0.40).toFixed(1)} ${(crownY + H * 0.28).toFixed(1)}, ${ws1x.toFixed(1)} ${ws1y.toFixed(1)} ` +
      `C ${(ox + nl * 0.60).toFixed(1)} ${(crownY + H * 0.07).toFixed(1)}, ${(ox + nl * 0.78).toFixed(1)} ${crownY.toFixed(1)}, ${(ox + nl).toFixed(1)} ${crownY.toFixed(1)}`;
    noseLower = buildChin(tipY, 0.125, 0.76);

    const yTop = crownY + H * 0.345;
    const ySill = crownY + H * 0.465;
    const xBF = ox + nl * 0.25, xTF = ox + nl * 0.40, xEnd = ox + nl * 0.62;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} L ${xTF.toFixed(1)} ${yTop.toFixed(1)} L ${xEnd.toFixed(1)} ${(yTop + H * 0.008).toFixed(1)} L ${xEnd.toFixed(1)} ${(ySill - H * 0.025).toFixed(1)} L ${(ox + nl * 0.52).toFixed(1)} ${ySill.toFixed(1)} Z" fill="${f}" stroke="${st}" stroke-width="0.75"/>` +
      `<line x1="${(ox + nl * 0.41).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.37).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.15" opacity="${mullOp}"/>` +
      `<line x1="${(ox + nl * 0.51).toFixed(1)}" y1="${(yTop + 0.4).toFixed(1)}" x2="${(ox + nl * 0.51).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.15" opacity="${mullOp}"/>`;
    details = radomeSeam(0.16, 0.51, 0.89);
  }

  else if (p === 'mcdonnell_dc10_md11') {
    // McDonnell Douglas DC-10 / MD-11: taut slightly-drooped nosecone + steep raked 6-pane Douglas cockpit
    const sn = buildSteppedVisorNose(0.61, 0.075, 0.36, 0.36, 0.57, 0.105, 0.78);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.095, 0.75);
    cockpit = buildFlushCockpit(0.36, 0.36, 0.57, 0.105, 0.15, 0.355, 0.76, 0.015, [
      { t: 0.53, b: 0.49 },
      { t: 0.65, b: 0.64 }
    ]);
    details = radomeSeam(0.22, 0.44, 0.88);
  }

  else if (p === 'lockheed_l1011') {
    // Lockheed L-1011 TriStar: refined lower-tipped sculpted nose + curved panoramic 6-pane flight deck
    const sn = buildSteppedVisorNose(0.62, 0.085, 0.34, 0.345, 0.56, 0.10, 0.80);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.095, 0.76);
    cockpit = buildFlushCockpit(0.34, 0.345, 0.56, 0.10, 0.145, 0.34, 0.76, 0.03, [
      { t: 0.52, b: 0.48 },
      { t: 0.64, b: 0.63 }
    ]);
    details = radomeSeam(0.21, 0.43, 0.88);
  }

  else {
    // 9. A220-300: Strictly convex continuous 787/CSeries dolphin nose + contour-hugging wraparound bandit-mask cockpit
    const og = buildContinuousOgive(0.59, 0.095, 0.28, 0.27, 0.76, 0.84);
    noseUpper = og.upper;
    noseLower = buildChin(og.tipY, 0.115, 0.74);
    const glassCol = isLightSurface ? f : '#030917';
    const yTop = crownY + H * 0.145;
    const ySill = crownY + H * 0.335;
    const xBF = ox + nl * 0.255, xTF = ox + nl * 0.475, xEnd = ox + nl * 0.72;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} ` +
      `Q ${(ox + nl * 0.35).toFixed(1)} ${(yTop + H * 0.035).toFixed(1)}, ${xTF.toFixed(1)} ${yTop.toFixed(1)} ` +
      `L ${xEnd.toFixed(1)} ${(yTop + H * 0.01).toFixed(1)} ` +
      `L ${xEnd.toFixed(1)} ${(ySill - H * 0.048).toFixed(1)} ` +
      `L ${(ox + nl * 0.61).toFixed(1)} ${ySill.toFixed(1)} Z" fill="${glassCol}" stroke="${st}" stroke-width="0.75"/>` +
      `<line x1="${(ox + nl * 0.495).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.455).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.15" opacity="${mullOp}"/>` +
      `<line x1="${(ox + nl * 0.61).toFixed(1)}" y1="${(yTop + 0.4).toFixed(1)}" x2="${(ox + nl * 0.61).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.15" opacity="${mullOp}"/>`;
    details = radomeSeam(0.18, 0.39, 0.88);
  }

  const d = `${noseUpper} ${tailAndBellyBack} ${noseLower}`;
  return { d, cockpit, details, tailTipY: apuMidY, fusTipX, tailStartX };
}

// =========================================================================
// 7. SIDE PROFILE AIRCRAFT RENDERER
// =========================================================================
function drawSideAircraft(ac, datumX, groundY, s, theme, opts = {}) {
  const isGhost = !!opts.isGhost;
  const ghostColor = opts.ghostColor || '#f59e0b';
  const chainData = buildCabinChain(ac);
  const vr = getVerticalRatios(ac);
  const ws = WIN_SPECS[ac.winStyle] || WIN_SPECS.airliner_sm;
  const nm = NOSE_META[ac.noseProfile] || { tag: ac.noseProfile };

  const L = ac.len * s;
  const fusLPx = calcFusLen(ac) * s;
  const H = ac.fusH * s;
  const gearH = ac.gearH * s;
  const bellyY = groundY - gearH;
  const crownY = bellyY - H;
  const winCY = crownY + H * vr.winCYRatio;
  const floorY = crownY + H * vr.floorRatio;

  const wingCenterPx = chainData.wingCenterFt * s;
  let ox = datumX;
  if (state.align === 'tail') ox = datumX - L;
  else if (state.align === 'wing') ox = datumX - wingCenterPx;
  const overallTailX = ox + L;
  const fusTipX = ox + fusLPx;
  const wingX = ox + wingCenterPx;

  const fillCol = isGhost ? 'none' : theme.fuseFill;
  const strokeCol = isGhost ? ghostColor : theme.fuseStroke;
  const famCol = FAMILY_COLORS[ac.family] || theme.accent;
  const clipId = `clip-s-${ac.id}-${isGhost ? 'g' : 'p'}-${Math.round(groundY)}`;

  const fuse = buildSideFuselageAndNose(ac, ox, crownY, s, theme, winCY);
  const nl = ac.noseLen * s;
  const tl = ac.tailLen * s;

  // True-to-scale Empennage anchored cleanly on top of fuselage tailcone while reaching overallTailX (ac.len)
  const finH = ac.finAboveCrown * s;
  const finTopY = crownY - finH;
  const finRootPx = ac.finRoot * s;
  const finTipPx = ac.finTip * s;
  const sweepDx = Math.tan((ac.finSweep * Math.PI) / 180) * finH;

  let finTipTrailX, finTipLeadX, finRootLeadX, finRootTrailX;
  if (ac.tailType === 't-tail') {
    finTipTrailX = overallTailX - 1.8 * s;
    finTipLeadX = finTipTrailX - finTipPx;
    finRootLeadX = finTipLeadX - sweepDx;
    finRootTrailX = Math.min(fusTipX - 1.0 * s, finRootLeadX + finRootPx);
  } else if (ac.tailType === 'cruciform' || ac.tailType === 'trijet-cruciform') {
    finTipTrailX = overallTailX - 0.6 * s;
    finTipLeadX = finTipTrailX - finTipPx;
    finRootLeadX = finTipLeadX - sweepDx;
    finRootTrailX = Math.min(fusTipX - 0.8 * s, finRootLeadX + finRootPx);
  } else {
    finRootTrailX = fusTipX - 2.4 * s;
    finRootLeadX = finRootTrailX - finRootPx;
    finTipLeadX = finRootLeadX + sweepDx;
    finTipTrailX = finTipLeadX + finTipPx;
  }
  const dorsalX = finRootLeadX - 4.2 * s;
  // Seamless spine Y at finRootTrailX: seat cleanly inside upper tailcone when solid, exact spine when ghost
  const spineAtFinTrailY = isGhost ? (crownY + H * 0.22) : (fuse.tailTipY - H * 0.01);

  let out = `<g class="ac-side ac-clickable${isGhost ? ' ghost-layer' : ''}" data-id="${ac.id}" ${isGhost ? `opacity="${state.ghostOpacity}"` : ''}>`;
  out += `<defs><clipPath id="${clipId}"><path d="${fuse.d}"/></clipPath></defs>`;

  // 1. Vertical Tail Fin (cleanly terminated along upper spine so Ghost Overlay has zero interior bleed!)
  const finFill = isGhost ? 'none' : (state.layers.livery && theme.livery ? theme.tailColor : famCol);
  const finOp = isGhost ? 1 : (state.layers.livery && theme.livery ? 0.92 : 0.78);
  out += `<path d="M ${dorsalX.toFixed(1)} ${(crownY + 0.6).toFixed(1)} ` +
         `Q ${(finRootLeadX - 0.6 * s).toFixed(1)} ${(crownY - 0.2 * s).toFixed(1)}, ${(finRootLeadX + sweepDx * 0.14).toFixed(1)} ${(crownY - finH * 0.14).toFixed(1)} ` +
         `L ${finTipLeadX.toFixed(1)} ${finTopY.toFixed(1)} L ${finTipTrailX.toFixed(1)} ${finTopY.toFixed(1)} ` +
         `L ${finRootTrailX.toFixed(1)} ${spineAtFinTrailY.toFixed(1)} L ${dorsalX.toFixed(1)} ${(crownY + 0.8).toFixed(1)} Z" ` +
         `fill="${finFill}" fill-opacity="${finOp}" stroke="${strokeCol}" stroke-width="${isGhost ? 1.5 : 1.15}" ${isGhost ? 'stroke-dasharray="5,3"' : ''}/>`;
  if (!isGhost) {
    out += `<line x1="${(finTipTrailX - finTipPx * 0.30).toFixed(1)}" y1="${(finTopY + 1).toFixed(1)}" x2="${(finRootTrailX - (finRootTrailX - finRootLeadX) * 0.26).toFixed(1)}" y2="${(spineAtFinTrailY - 1).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.8" opacity="0.55"/>`;
  }

  // 2. Tri-jet Dorsal #2 Center Engine (Falcon rear-fuselage S-duct OR wing-trijet S-duct / straight-through banjo)
  const isWingTrijet = ac.engLayout === 'wing-trijet';
  const isWideSDuct = isWingTrijet && ac.centerEngMount === 's-duct';
  const isBanjoMount = isWingTrijet && ac.centerEngMount === 'straight-through';
  if (ac.tailType === 'trijet-cruciform' || isWideSDuct) {
    const intakeH = isWideSDuct ? (ac.nacOD * 0.86 * s) : (2.5 * s);
    const intakeX = finRootLeadX - (isWideSDuct ? 4.8 * s : 3.2 * s);
    const nozHalf = isWideSDuct ? (ac.nacOD * 0.32 * s) : (1.0 * s);
    out += `<path d="M ${intakeX.toFixed(1)} ${(crownY - intakeH).toFixed(1)} C ${(intakeX + 5.0 * s).toFixed(1)} ${(crownY - intakeH).toFixed(1)}, ${(finRootLeadX + 4.0 * s).toFixed(1)} ${(crownY - intakeH * 0.20).toFixed(1)}, ${(fusTipX - 1.5 * s).toFixed(1)} ${(fuse.tailTipY - nozHalf * 1.05).toFixed(1)} L ${fusTipX.toFixed(1)} ${(fuse.tailTipY - nozHalf).toFixed(1)} L ${fusTipX.toFixed(1)} ${(fuse.tailTipY + nozHalf).toFixed(1)} L ${intakeX.toFixed(1)} ${(crownY + 0.8).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="1.15" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    if (!isGhost) {
      out += `<ellipse cx="${intakeX.toFixed(1)}" cy="${(crownY - intakeH * 0.50).toFixed(1)}" rx="${(intakeH * 0.24).toFixed(1)}" ry="${(intakeH * 0.46).toFixed(1)}" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="0.85"/>`;
    }
  }

  // 3. Fuselage Barrel, Lofted Nose & APU Exhaust Port
  out += `<path d="${fuse.d}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${isGhost ? 1.65 : 1.35}" ${isGhost ? 'stroke-dasharray="5,3"' : ''}/>`;
  if (!isGhost) {
    out += `<line x1="${fusTipX.toFixed(1)}" y1="${(fuse.tailTipY - H * 0.035).toFixed(1)}" x2="${(fusTipX - 1.1 * s).toFixed(1)}" y2="${(fuse.tailTipY - H * 0.025).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.9" opacity="0.7"/>`;
  }

  // 4. Horizontal Stabilizer + T-Tail Bullet Pod Fairing
  const drawHStab = (hY, lX, tX, thick) => {
    const len = tX - lX, hT = thick * s;
    return `<path d="M ${lX.toFixed(1)} ${hY.toFixed(1)} Q ${(lX + len * 0.28).toFixed(1)} ${(hY - hT * 0.72).toFixed(1)}, ${tX.toFixed(1)} ${(hY + hT * 0.05).toFixed(1)} L ${tX.toFixed(1)} ${(hY + hT * 0.22).toFixed(1)} Q ${(lX + len * 0.30).toFixed(1)} ${(hY + hT * 0.68).toFixed(1)}, ${lX.toFixed(1)} ${hY.toFixed(1)} Z" fill="${isGhost ? 'none' : theme.wingFill}" stroke="${strokeCol}" stroke-width="1.05" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
  };
  if (ac.tailType === 't-tail') {
    const bulletL = finTipLeadX - 2.0 * s;
    const bulletT = overallTailX;
    out += drawHStab(finTopY + 0.35 * s, bulletL, bulletT, 1.25);
  } else if (ac.tailType === 'cruciform' || ac.tailType === 'trijet-cruciform') {
    const frac = ac.tailType === 'trijet-cruciform' ? 0.32 : 0.38;
    const hY = crownY - finH * frac;
    const fLead = finRootLeadX + sweepDx * frac;
    const fTrail = finRootTrailX + (finTipTrailX - finRootTrailX) * frac;
    out += drawHStab(hY, fLead - 1.0 * s, Math.min(overallTailX, fTrail + 1.8 * s), 1.05);
  } else {
    out += drawHStab(fuse.tailTipY + 0.2 * s, fusTipX - tl * 0.50, overallTailX, 1.2);
  }

  // Ventral Fuel Tank Canoe (Praetor 600 ONLY — deleted on ERJ-550)
  if (!isGhost && ac.ventralCanoe) {
    const cX1 = ox + (chainData.wingLE - 3.5) * s;
    const cX2 = ox + (chainData.wingTE + 5.0) * s;
    out += `<path d="M ${cX1.toFixed(1)} ${bellyY.toFixed(1)} Q ${(cX1 + (cX2 - cX1) * 0.5).toFixed(1)} ${(bellyY + 1.25 * s).toFixed(1)}, ${cX2.toFixed(1)} ${bellyY.toFixed(1)} Z" fill="${theme.wingFill}" stroke="${strokeCol}" stroke-width="0.95"/>`;
  }

  // Tail Skid (G9000, G9500, Falcon 80X, Falcon 130X-ER)
  if (!isGhost && ac.tailSkid) {
    const skX = fuse.tailStartX + 1.5 * s;
    out += `<path d="M ${skX.toFixed(1)} ${(bellyY - 0.2).toFixed(1)} L ${(skX + 2.4 * s).toFixed(1)} ${(bellyY + 0.85 * s).toFixed(1)} L ${(skX + 4.0 * s).toFixed(1)} ${(bellyY - 0.4).toFixed(1)}" fill="none" stroke="#f59e0b" stroke-width="1.5"/>`;
  }

  // Stretch Plugs Overlay
  if (!isGhost && state.layers.stretchPlugs && ac.stretchPlugs) {
    out += `<g clip-path="url(#${clipId})">`;
    ac.stretchPlugs.forEach(p => {
      const px = ox + p.x * s;
      const pw = p.w * s;
      const plugLenTxt = fmtLen(p.w, 1);
      const sideTag = /AFT/i.test(p.lbl || '') ? 'AFT' : 'FWD';
      const hudBody = `Station ${fmtLen(p.x, 1)} – ${fmtLen(p.x + p.w, 1)}<br/>Plug Length: +${plugLenTxt} (${sideTag})`;
      out += `<rect class="bay-hover" data-hud-title="${ac.name} • Stretch Plug" data-hud-body="${hudBody}" x="${px.toFixed(1)}" y="${crownY.toFixed(1)}" width="${pw.toFixed(1)}" height="${H.toFixed(1)}" fill="#10b981" fill-opacity="0.18" stroke="#10b981" stroke-width="1" stroke-dasharray="3,2"/>`;
    });
    out += `</g>`;
  }

  // Livery Cheatlines clipped cleanly inside fuselage
  if (!isGhost && state.layers.livery && theme.livery) {
    const cTop = crownY + H * vr.cheatTopRatio;
    const cH = H * (vr.cheatBotRatio - vr.cheatTopRatio);
    out += `<g clip-path="url(#${clipId})">`;
    out += `<rect x="${ox.toFixed(1)}" y="${cTop.toFixed(1)}" width="${fusLPx.toFixed(1)}" height="${(cH * 0.62).toFixed(1)}" fill="${theme.cheat1}" opacity="0.9"/>`;
    out += `<rect x="${ox.toFixed(1)}" y="${(cTop + cH * 0.68).toFixed(1)}" width="${fusLPx.toFixed(1)}" height="${(cH * 0.32).toFixed(1)}" fill="${theme.cheat2}" opacity="0.85"/>`;
    out += `</g>`;
  }

  // Distinct Cockpit Glazing & Nose Details (clipped strictly inside fuselage outline!)
  if (!isGhost) {
    out += `<g clip-path="url(#${clipId})">${fuse.cockpit}${fuse.details}</g>`;
  }

  // 5. Wing-to-Body Fairing Canoe, Airfoil Root & Canted Wingtip/Sharklet
  const wLE = ox + chainData.wingLE * s;
  const wTE = ox + chainData.wingTE * s;
  const wChord = wTE - wLE;
  const wRootTopY = crownY + H * vr.wingRootTopRatio;
  if (!isGhost) {
    const fLE = wLE - 2.4 * s;
    const fTE = wTE + 3.2 * s;
    if (ac.isHighWing) {
      // High-mounted shoulder wing fairing & anhedral wing (BAe 146 / Avro RJ)
      const hwTopY = crownY - H * 0.14;
      const hwBotY = crownY + H * 0.10;
      out += `<path d="M ${fLE.toFixed(1)} ${(crownY + H * 0.04).toFixed(1)} ` +
        `Q ${(wLE + wChord * 0.36).toFixed(1)} ${hwTopY.toFixed(1)}, ${fTE.toFixed(1)} ${(crownY + H * 0.03).toFixed(1)} ` +
        `L ${wTE.toFixed(1)} ${hwBotY.toFixed(1)} L ${wLE.toFixed(1)} ${hwBotY.toFixed(1)} Z" ` +
        `fill="${theme.wingFill}" stroke="${strokeCol}" stroke-width="0.95" opacity="0.96"/>`;
    } else {
      // Smooth belly wing-to-body fairing canoe
      out += `<path d="M ${fLE.toFixed(1)} ${(bellyY - H * 0.04).toFixed(1)} ` +
        `Q ${(wLE + wChord * 0.32).toFixed(1)} ${(wRootTopY - H * 0.02).toFixed(1)}, ${fTE.toFixed(1)} ${(bellyY - H * 0.05).toFixed(1)} ` +
        `Q ${(wLE + wChord * 0.50).toFixed(1)} ${(bellyY + H * 0.07).toFixed(1)}, ${fLE.toFixed(1)} ${(bellyY - H * 0.04).toFixed(1)} Z" ` +
        `fill="${theme.wingFill}" stroke="${strokeCol}" stroke-width="0.95" opacity="0.94"/>`;
      // Cambered airfoil root section + swept wingtip/sharklet (on underwing jets where it clears rear nacelles cleanly)
      if (ac.isUnderwing) {
        const halfOutFt = (ac.span - ac.fusW) * 0.5;
        const tipSweepPx = Math.tan((ac.wingSweep * Math.PI) / 180) * halfOutFt * s;
        const tipX = wLE + tipSweepPx;
        const tipC = ac.wingTipChord * s;
        const tipY = bellyY - (ac.fusH * 0.14 + Math.tan((5.5 * Math.PI) / 180) * halfOutFt) * s;
        out += `<path d="M ${wLE.toFixed(1)} ${(bellyY - H * 0.12).toFixed(1)} L ${tipX.toFixed(1)} ${tipY.toFixed(1)} L ${(tipX + tipC).toFixed(1)} ${(tipY + H * 0.02).toFixed(1)} L ${wTE.toFixed(1)} ${(bellyY - H * 0.05).toFixed(1)} Z" fill="${theme.wingFill}" fill-opacity="0.55" stroke="${strokeCol}" stroke-width="0.85"/>`;
        if (ac.wingtips !== 'raked' && ac.wingtips !== 'none') {
          const wlH = 3.8 * s;
          out += `<path d="M ${tipX.toFixed(1)} ${tipY.toFixed(1)} L ${(tipX + tipC * 0.55).toFixed(1)} ${(tipY - wlH).toFixed(1)} L ${(tipX + tipC * 1.05).toFixed(1)} ${(tipY - wlH).toFixed(1)} L ${(tipX + tipC).toFixed(1)} ${(tipY + H * 0.02).toFixed(1)} Z" fill="${famCol}" fill-opacity="0.65" stroke="${strokeCol}" stroke-width="0.8"/>`;
        }
      } else {
        // Crisp cambered root airfoil chord line inside wing-to-body fairing for rear-engine jets
        out += `<path d="M ${wLE.toFixed(1)} ${(bellyY - H * 0.05).toFixed(1)} Q ${(wLE + wChord * 0.34).toFixed(1)} ${(wRootTopY - H * 0.05).toFixed(1)}, ${wTE.toFixed(1)} ${(bellyY - H * 0.04).toFixed(1)} Q ${(wLE + wChord * 0.38).toFixed(1)} ${(bellyY + H * 0.01).toFixed(1)}, ${wLE.toFixed(1)} ${(bellyY - H * 0.05).toFixed(1)} Z" fill="${theme.surface2}" stroke="${strokeCol}" stroke-width="0.85"/>`;
      }
    }
  }

  // 6. UNIFIED CHAIN DOORS, EXITS & AUTHENTIC FAMILY WINDOWS
  if (!isGhost) {
    const doorTopY = crownY + H * vr.doorTopRatio;
    const doorH = H * (vr.doorBotRatio - vr.doorTopRatio);
    const exitTopY = crownY + H * vr.exitTopRatio;
    const exitH = H * (vr.exitBotRatio - vr.exitTopRatio);
    const doorWPx = ac.doorW * s;
    const exitStroke = state.layers.exitSpacing ? '#f43f5e' : strokeCol;

    for (const it of chainData.items) {
      const cxPx = ox + it.cx * s;
      const lpStr = it.leftPillar !== null ? (isMetric() ? `${(it.leftPillar * FT_TO_M).toFixed(2)} m` : `${it.leftPillar.toFixed(2)} ft`) : '—';
      const rpStr = it.rightPillar !== null ? (isMetric() ? `${(it.rightPillar * FT_TO_M).toFixed(2)} m` : `${it.rightPillar.toFixed(2)} ft`) : '—';
      const hudAttrs = `class="bay-hover" data-ac="${ac.name}" data-bay="${it.label}" data-nose="${nm.tag}" data-sta="${it.cx.toFixed(2)}" data-wspec="${ws.desc}" data-lp="${lpStr}" data-rp="${rpStr}"`;

      const isGulfstream = ac.winStyle === 'gulf_oval';
      if (it.isDoor) {
        out += `<rect x="${(cxPx - doorWPx / 2).toFixed(2)}" y="${doorTopY.toFixed(2)}" width="${doorWPx.toFixed(2)}" height="${doorH.toFixed(2)}" rx="${(doorWPx * 0.16).toFixed(2)}" fill="${theme.fuseFill}" stroke="${exitStroke}" stroke-width="${state.layers.exitSpacing ? 1.25 : 0.9}" ${hudAttrs}/>`;
        out += `<line x1="${(cxPx + doorWPx * 0.16).toFixed(2)}" y1="${(doorTopY + doorH * 0.62).toFixed(2)}" x2="${(cxPx + doorWPx * 0.30).toFixed(2)}" y2="${(doorTopY + doorH * 0.62).toFixed(2)}" stroke="${strokeCol}" stroke-width="0.9"/>`;
        if (!ac.isVip && !isGulfstream) {
          const pW = doorWPx * 0.32;
          const pH = Math.min(ws.h * s * 0.72, doorH * 0.28);
          out += `<rect x="${(cxPx - pW / 2).toFixed(2)}" y="${(winCY - pH / 2).toFixed(2)}" width="${pW.toFixed(2)}" height="${pH.toFixed(2)}" rx="${(pW * 0.35).toFixed(2)}" ry="${(pW * 0.35).toFixed(2)}" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="0.7" ${hudAttrs}/>`;
        }
      } else if (it.tok === 'E') {
        if (isGulfstream) {
          const sqSize = ws.w * s * 1.24;
          out += `<rect x="${(cxPx - sqSize / 2).toFixed(2)}" y="${(winCY - sqSize / 2).toFixed(2)}" width="${sqSize.toFixed(2)}" height="${sqSize.toFixed(2)}" rx="2.5" fill="none" stroke="${exitStroke}" stroke-width="${state.layers.exitSpacing ? 1.3 : 0.9}" ${hudAttrs}/>`;
        } else {
          const hatchW = Math.max(ws.w * s * 1.18, 2.0 * s);
          out += `<rect x="${(cxPx - hatchW / 2).toFixed(2)}" y="${exitTopY.toFixed(2)}" width="${hatchW.toFixed(2)}" height="${exitH.toFixed(2)}" rx="2" fill="none" stroke="${exitStroke}" stroke-width="${state.layers.exitSpacing ? 1.3 : 0.9}" ${hudAttrs}/>`;
        }
        out += drawWindow(cxPx, winCY, ac.winStyle, s, theme.winFill, strokeCol, hudAttrs);
      } else {
        out += drawWindow(cxPx, winCY, ac.winStyle, s, theme.winFill, strokeCol, hudAttrs);
      }
    }

    // 6a. Optional Upper-Deck Doors & Windows (747 hump or A380 full double-deck)
    if (ac.upperDeck && chainData.upperItems && chainData.upperItems.length) {
      const ud = ac.upperDeck;
      const uWinStyle = ud.winStyle || ac.winStyle;
      const uws = WIN_SPECS[uWinStyle] || ws;
      const uWinCY = crownY + H * (ud.winCYRatio ?? (ac.hump ? -0.14 : 0.25));
      const uDoorW = (ud.doorW || ac.doorW) * s;
      const uDoorTopY = ud.doorTopRatio !== undefined ? (crownY + H * ud.doorTopRatio) : (uWinCY - uws.h * s * 1.4);
      const uDoorBotY = ud.doorBotRatio !== undefined ? (crownY + H * ud.doorBotRatio) : (uWinCY + uws.h * s * 2.1);
      const uDoorH = Math.max(uws.h * s * 2.4, uDoorBotY - uDoorTopY);

      for (const it of chainData.upperItems) {
        const cxPx = ox + it.cx * s;
        const lpStr = it.leftPillar !== null ? (isMetric() ? `${(it.leftPillar * FT_TO_M).toFixed(2)} m` : `${it.leftPillar.toFixed(2)} ft`) : '—';
        const rpStr = it.rightPillar !== null ? (isMetric() ? `${(it.rightPillar * FT_TO_M).toFixed(2)} m` : `${it.rightPillar.toFixed(2)} ft`) : '—';
        const hudAttrs = `class="bay-hover" data-ac="${ac.name}" data-bay="${it.label}" data-nose="${nm.tag}" data-sta="${it.cx.toFixed(2)}" data-wspec="${uws.desc}" data-lp="${lpStr}" data-rp="${rpStr}"`;

        if (it.isDoor) {
          out += `<rect x="${(cxPx - uDoorW / 2).toFixed(2)}" y="${uDoorTopY.toFixed(2)}" width="${uDoorW.toFixed(2)}" height="${uDoorH.toFixed(2)}" rx="${(uDoorW * 0.16).toFixed(2)}" fill="${theme.fuseFill}" stroke="${exitStroke}" stroke-width="${state.layers.exitSpacing ? 1.25 : 0.9}" ${hudAttrs}/>`;
          const pW = uDoorW * 0.32;
          const pH = Math.min(uws.h * s * 0.72, uDoorH * 0.30);
          out += `<rect x="${(cxPx - pW / 2).toFixed(2)}" y="${(uWinCY - pH / 2).toFixed(2)}" width="${pW.toFixed(2)}" height="${pH.toFixed(2)}" rx="${(pW * 0.35).toFixed(2)}" ry="${(pW * 0.35).toFixed(2)}" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="0.7" ${hudAttrs}/>`;
        } else {
          out += drawWindow(cxPx, uWinCY, uWinStyle, s, theme.winFill, strokeCol, hudAttrs);
        }
      }
    }
  }

  // 6b. Detailed CAD Landing Gear (drawn behind outboard underwing nacelles so outboard cowlings naturally occlude inboard main-gear struts)
  if (!isGhost) {
    const ngX = ox + nl * 0.72;
    const mgX = wingX + 2.2 * s;
    const wheelR = getWheelRadiusFt(ac) * s;
    const ngR = wheelR * 0.82;
    const ngTopY = bellyY - H * 0.04;
    const ngCY = groundY - ngR;
    const mgCY = groundY - wheelR;

    out += `<line x1="${(ox - 10).toFixed(1)}" y1="${groundY.toFixed(1)}" x2="${(overallTailX + 10).toFixed(1)}" y2="${groundY.toFixed(1)}" stroke="${theme.border}" stroke-width="1"/>`;

    out += `<line x1="${ngX.toFixed(1)}" y1="${ngTopY.toFixed(1)}" x2="${ngX.toFixed(1)}" y2="${ngCY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.5"/>`;
    out += `<line x1="${(ngX + 2.6).toFixed(1)}" y1="${ngTopY.toFixed(1)}" x2="${ngX.toFixed(1)}" y2="${(ngTopY + (ngCY - ngTopY) * 0.56).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.95" opacity="0.85"/>`;
    out += `<polyline points="${ngX.toFixed(1)},${(ngTopY + (ngCY - ngTopY) * 0.42).toFixed(1)} ${(ngX - 2.3).toFixed(1)},${(ngTopY + (ngCY - ngTopY) * 0.58).toFixed(1)} ${ngX.toFixed(1)},${(ngTopY + (ngCY - ngTopY) * 0.74).toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="0.85"/>`;
    out += `<circle cx="${ngX.toFixed(1)}" cy="${ngCY.toFixed(1)}" r="${ngR.toFixed(1)}" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="1.15"/>`;
    out += `<circle cx="${ngX.toFixed(1)}" cy="${ngCY.toFixed(1)}" r="${(ngR * 0.46).toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="0.85"/>`;

    out += `<line x1="${mgX.toFixed(1)}" y1="${bellyY.toFixed(1)}" x2="${mgX.toFixed(1)}" y2="${mgCY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.9"/>`;
    out += `<line x1="${(mgX - 3.4).toFixed(1)}" y1="${bellyY.toFixed(1)}" x2="${mgX.toFixed(1)}" y2="${(bellyY + (mgCY - bellyY) * 0.58).toFixed(1)}" stroke="${strokeCol}" stroke-width="1.1" opacity="0.85"/>`;
    out += `<polyline points="${mgX.toFixed(1)},${(bellyY + (mgCY - bellyY) * 0.40).toFixed(1)} ${(mgX + 2.6).toFixed(1)},${(bellyY + (mgCY - bellyY) * 0.56).toFixed(1)} ${mgX.toFixed(1)},${(bellyY + (mgCY - bellyY) * 0.72).toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="0.9"/>`;
    const bogieWheels = ac.mainBogie || 2;
    if (bogieWheels >= 4) {
      // Multi-axle main gear bogie truck (4-wheel tandem or 6-wheel triple-axle)
      const axles = bogieWheels >= 6 ? 3 : 2;
      const bR = wheelR * 0.76;
      const bCY = groundY - bR;
      const spacing = bR * 2.35;
      const startX = mgX - ((axles - 1) * spacing) / 2;
      out += `<line x1="${startX.toFixed(1)}" y1="${bCY.toFixed(1)}" x2="${(startX + (axles - 1) * spacing).toFixed(1)}" y2="${bCY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.8"/>`;
      for (let i = 0; i < axles; i++) {
        const wx = startX + i * spacing;
        out += `<circle cx="${wx.toFixed(1)}" cy="${bCY.toFixed(1)}" r="${bR.toFixed(1)}" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="1.15"/>`;
        out += `<circle cx="${wx.toFixed(1)}" cy="${bCY.toFixed(1)}" r="${(bR * 0.46).toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="0.8"/>`;
      }
    } else {
      out += `<circle cx="${mgX.toFixed(1)}" cy="${mgCY.toFixed(1)}" r="${wheelR.toFixed(1)}" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="1.25"/>`;
      out += `<circle cx="${mgX.toFixed(1)}" cy="${mgCY.toFixed(1)}" r="${(wheelR * 0.48).toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="0.9"/>`;
    }

    if (state.layers.tailstrike) {
      out += `<line x1="${mgX.toFixed(1)}" y1="${groundY.toFixed(1)}" x2="${(fuse.tailStartX + tl * 0.10).toFixed(1)}" y2="${bellyY.toFixed(1)}" stroke="#f43f5e" stroke-width="1" stroke-dasharray="3,2" opacity="0.85"/>`;
    }
  }

  // 7. Sculpted Aerodynamic Turbofan Nacelles & Pylons (single pod, dual-pod quads, & wing-trijet #2 banjo mount)
  const isRearGTF = !ac.isUnderwing && ac.nacOD >= 7.0;
  const nacFill = isGhost ? 'none' : (isRearGTF ? '#f59e0b' : theme.surface2);
  const nacFillOp = isGhost ? 1 : (isRearGTF ? 0.22 : 1);
  const nacStroke = isGhost ? ghostColor : (isRearGTF ? '#f59e0b' : strokeCol);
  const nacLBase = (ac.nacOD * s) * (ac.nacOD >= 7.0 ? 1.95 : 2.28);

  const drawSideNacPod = (px, py, pH, pL, pylonHtml) => {
    let seg = pylonHtml || '';
    const lipX = px + pL * 0.09;
    const aftTopY = py + pH * 0.10;
    const aftBotY = py + pH * 0.90;
    const cowlingD = `M ${px.toFixed(1)} ${(py + pH * 0.14).toFixed(1)} ` +
      `Q ${(px + pL * 0.04).toFixed(1)} ${py.toFixed(1)}, ${(px + pL * 0.36).toFixed(1)} ${py.toFixed(1)} ` +
      `C ${(px + pL * 0.68).toFixed(1)} ${py.toFixed(1)}, ${(px + pL * 0.88).toFixed(1)} ${(aftTopY - pH * 0.03).toFixed(1)}, ${(px + pL).toFixed(1)} ${aftTopY.toFixed(1)} ` +
      `L ${(px + pL).toFixed(1)} ${aftBotY.toFixed(1)} ` +
      `C ${(px + pL * 0.88).toFixed(1)} ${(aftBotY + pH * 0.03).toFixed(1)}, ${(px + pL * 0.68).toFixed(1)} ${(py + pH).toFixed(1)}, ${(px + pL * 0.36).toFixed(1)} ${(py + pH).toFixed(1)} ` +
      `Q ${(px + pL * 0.04).toFixed(1)} ${(py + pH).toFixed(1)}, ${px.toFixed(1)} ${(py + pH * 0.84).toFixed(1)} Z`;
    seg += `<path d="${cowlingD}" fill="${nacFill}" fill-opacity="${nacFillOp}" stroke="${nacStroke}" stroke-width="${isRearGTF ? 1.4 : 1.15}" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    if (!isGhost) {
      seg += `<line x1="${lipX.toFixed(1)}" y1="${(py + pH * 0.03).toFixed(1)}" x2="${lipX.toFixed(1)}" y2="${(py + pH * 0.97).toFixed(1)}" stroke="${nacStroke}" stroke-width="0.85" opacity="0.72"/>`;
      seg += `<line x1="${(px + pL * 0.56).toFixed(1)}" y1="${(py + 0.6).toFixed(1)}" x2="${(px + pL * 0.56).toFixed(1)}" y2="${(py + pH - 0.6).toFixed(1)}" stroke="${nacStroke}" stroke-width="0.65" opacity="0.45"/>`;
      const nozL = pL * 0.17;
      seg += `<path d="M ${(px + pL).toFixed(1)} ${(py + pH * 0.22).toFixed(1)} L ${(px + pL + nozL).toFixed(1)} ${(py + pH * 0.34).toFixed(1)} L ${(px + pL + nozL).toFixed(1)} ${(py + pH * 0.66).toFixed(1)} L ${(px + pL).toFixed(1)} ${(py + pH * 0.78).toFixed(1)} Z" fill="#64748b" fill-opacity="0.72" stroke="${nacStroke}" stroke-width="0.85"/>`;
      seg += `<polygon points="${(px + pL + nozL).toFixed(1)},${(py + pH * 0.40).toFixed(1)} ${(px + pL + nozL * 1.48).toFixed(1)},${(py + pH * 0.50).toFixed(1)} ${(px + pL + nozL).toFixed(1)},${(py + pH * 0.60).toFixed(1)}" fill="#94a3b8" opacity="0.8"/>`;
    }
    return seg;
  };

  if (ac.isUnderwing && ac.engCount === 4) {
    // 4-engine underwing jet: draw inboard pod first, then swept outboard pod in front
    const nxIn = ox + ac.nacX * s;
    const dIn = (ac.span * 0.5) * 0.34;
    const dOut = (ac.span * 0.5) * 0.58;
    const nxOut = ac.nacXOut ? (ox + ac.nacXOut * s) : (nxIn + Math.tan((ac.wingSweep * Math.PI) / 180) * (dOut - dIn) * s);
    if (ac.isHighWing) {
      const nacH = ac.nacOD * s;
      const nyIn = crownY + H * 0.18;
      const nyOut = nyIn + Math.tan((2.2 * Math.PI) / 180) * (dOut - dIn) * s;
      const pylIn = isGhost ? '' : `<path d="M ${(nxIn + nacLBase * 0.25).toFixed(1)} ${(nyIn + nacH * 0.08).toFixed(1)} L ${(wLE + wChord * 0.15).toFixed(1)} ${(crownY + H * 0.06).toFixed(1)} L ${(wLE + wChord * 0.50).toFixed(1)} ${(crownY + H * 0.06).toFixed(1)} L ${(nxIn + nacLBase * 0.85).toFixed(1)} ${(nyIn + nacH * 0.12).toFixed(1)} Z" fill="${theme.wingFill}" stroke="${strokeCol}" stroke-width="0.8"/>`;
      out += drawSideNacPod(nxIn, nyIn, nacH, nacLBase, pylIn);
      out += drawSideNacPod(nxOut, nyOut, nacH, nacLBase, '');
    } else {
      const gIn = getUnderwingNacGeom(ac, 0.34);
      const gOut = getUnderwingNacGeom(ac, 0.58);
      const nacH = gIn.nacVertFt * s;
      const nyIn = bellyY - gIn.nacTopAboveBellyFt * s;
      const nyOut = bellyY - gOut.nacTopAboveBellyFt * s;
      const mkPyl = (px, py, g) => {
        if (isGhost) return '';
        const pSweepPx = Math.tan((ac.wingSweep * Math.PI) / 180) * g.dOut * s;
        const pWingLEX = wLE + pSweepPx;
        const pWingY = bellyY - g.wingRiseFt * s;
        return `<path d="M ${(px + nacLBase * 0.28).toFixed(1)} ${(py + nacH * 0.06).toFixed(1)} L ${pWingLEX.toFixed(1)} ${(pWingY - H * 0.02).toFixed(1)} L ${(pWingLEX + wChord * 0.30).toFixed(1)} ${(pWingY + H * 0.02).toFixed(1)} L ${(px + nacLBase * 0.88).toFixed(1)} ${(py + nacH * 0.18).toFixed(1)} Z" fill="${theme.wingFill}" stroke="${strokeCol}" stroke-width="0.85"/>`;
      };
      out += drawSideNacPod(nxIn, nyIn, nacH, nacLBase, mkPyl(nxIn, nyIn, gIn));
      out += drawSideNacPod(nxOut, nyOut, nacH, nacLBase, mkPyl(nxOut, nyOut, gOut));
    }
  } else {
    const uwGeom = (ac.isUnderwing && !ac.isHighWing) ? getUnderwingNacGeom(ac, 0.30) : null;
    const nacH = (uwGeom ? uwGeom.nacVertFt : ac.nacOD) * s;
    const nx = ox + ac.nacX * s;
    const ny = !ac.isUnderwing
      ? (crownY + H * 0.16 - (isRearGTF ? nacH * 0.14 : 0))
      : (ac.isHighWing ? (crownY + H * 0.18) : (bellyY - uwGeom.nacTopAboveBellyFt * s));
    let pyl = '';
    if (!isGhost) {
      if (ac.isHighWing) {
        pyl = `<path d="M ${(nx + nacLBase * 0.25).toFixed(1)} ${(ny + nacH * 0.08).toFixed(1)} L ${(wLE + wChord * 0.15).toFixed(1)} ${(crownY + H * 0.06).toFixed(1)} L ${(wLE + wChord * 0.50).toFixed(1)} ${(crownY + H * 0.06).toFixed(1)} L ${(nx + nacLBase * 0.85).toFixed(1)} ${(ny + nacH * 0.12).toFixed(1)} Z" fill="${theme.wingFill}" stroke="${strokeCol}" stroke-width="0.8"/>`;
      } else if (ac.isUnderwing) {
        const pSweepPx = Math.tan((ac.wingSweep * Math.PI) / 180) * uwGeom.dOut * s;
        const pWingLEX = wLE + pSweepPx;
        const pWingY = bellyY - uwGeom.wingRiseFt * s;
        pyl = `<path d="M ${(nx + nacLBase * 0.28).toFixed(1)} ${(ny + nacH * 0.06).toFixed(1)} L ${pWingLEX.toFixed(1)} ${(pWingY - H * 0.02).toFixed(1)} L ${(pWingLEX + wChord * 0.34).toFixed(1)} ${(pWingY + H * 0.02).toFixed(1)} L ${(nx + nacLBase * 0.88).toFixed(1)} ${(ny + nacH * 0.18).toFixed(1)} Z" fill="${theme.wingFill}" stroke="${strokeCol}" stroke-width="0.85"/>`;
      } else {
        pyl = `<path d="M ${(nx + nacLBase * 0.24).toFixed(1)} ${(ny + nacH * 0.86).toFixed(1)} L ${(nx + nacLBase * 0.84).toFixed(1)} ${(ny + nacH * 0.82).toFixed(1)} L ${(nx + nacLBase * 0.90).toFixed(1)} ${(ny + nacH * 0.98).toFixed(1)} L ${(nx + nacLBase * 0.32).toFixed(1)} ${(ny + nacH * 0.98).toFixed(1)} Z" fill="${theme.wingFill}" opacity="0.65"/>`;
      }
    }
    out += drawSideNacPod(nx, ny, nacH, nacLBase, pyl);
  }

  // Straight-through tail-mounted #2 engine banjo pod (DC-10 / MD-11) mounted across vertical fin root
  if (isBanjoMount) {
    const bH = ac.nacOD * s;
    const bL = nacLBase * 1.12;
    const bX = finRootLeadX - bL * 0.14;
    const bY = crownY - bH * 0.88;
    out += drawSideNacPod(bX, bY, bH, bL, '');
  }

  // 8. CAD Overlays: Window & Floor Datum Guides
  if (!isGhost && state.layers.datumGuides) {
    out += `<line x1="${(ox + nl * 0.40).toFixed(1)}" y1="${winCY.toFixed(2)}" x2="${(fusTipX - tl * 0.45).toFixed(1)}" y2="${winCY.toFixed(2)}" stroke="#22d3ee" stroke-width="0.75" stroke-dasharray="4,2" opacity="0.85"/>`;
    out += `<line x1="${(ox + nl * 0.80).toFixed(1)}" y1="${floorY.toFixed(2)}" x2="${(fusTipX - tl * 0.55).toFixed(1)}" y2="${floorY.toFixed(2)}" stroke="#10b981" stroke-width="0.7" stroke-dasharray="2,3" opacity="0.75"/>`;
  }

  // 9. CAD Overlay: Nose Profile Callout Badge (positioned cleanly above Part 25 exit-spacing dimensions)
  if (!isGhost && state.layers.noseCallouts) {
    const bx = ox + 2;
    const by = crownY - 36;
    const bw = nm.tag.length * 5.8 + 14;
    out += `<g opacity="0.95">` +
      `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="16" rx="4" fill="${theme.surface}" stroke="${famCol}" stroke-width="1"/>` +
      `<text x="${(bx + 7).toFixed(1)}" y="${(by + 11.2).toFixed(1)}" fill="${theme.text}" font-size="9.5" font-weight="600" font-family="monospace">${nm.tag}</text>` +
      `</g>`;
  }

  // 10. CAD Overlays: Part 25 Exit Spacing & Wingbox CG Dimensions
  const drawExitGapRow = (gaps, gy) => {
    gaps.forEach(g => {
      const x1 = ox + g.x1 * s;
      const x2 = ox + g.x2 * s;
      const ok = g.dist <= 60.0;
      const col = ok ? '#38bdf8' : '#f43f5e';
      if (x2 - x1 > 28) {
        out += `<line x1="${x1.toFixed(1)}" y1="${gy.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${gy.toFixed(1)}" stroke="${col}" stroke-width="0.9" opacity="0.85"/>`;
        out += `<line x1="${x1.toFixed(1)}" y1="${(gy - 3).toFixed(1)}" x2="${x1.toFixed(1)}" y2="${(gy + 3).toFixed(1)}" stroke="${col}" stroke-width="0.9"/>`;
        out += `<line x1="${x2.toFixed(1)}" y1="${(gy - 3).toFixed(1)}" x2="${x2.toFixed(1)}" y2="${(gy + 3).toFixed(1)}" stroke="${col}" stroke-width="0.9"/>`;
        out += `<text x="${((x1 + x2) / 2).toFixed(1)}" y="${(gy - 3).toFixed(1)}" fill="${col}" font-size="8.5" text-anchor="middle" font-family="monospace">${g.lbl}</text>`;
      }
    });
  };
  if (!isGhost && state.layers.exitSpacing) {
    const topClearY = crownY - (ac.hump ? ((ac.hump.riseFt || 5.3) * s) : 0);
    if (chainData.exitGaps.length) drawExitGapRow(chainData.exitGaps, topClearY - 6);
    if (chainData.upperExitGaps && chainData.upperExitGaps.length) drawExitGapRow(chainData.upperExitGaps, topClearY - 20);
  }

  if (!isGhost && state.layers.dimensions) {
    const wingFusPct = (chainData.wingCenterFt / calcFusLen(ac)) * 100;
    const dy = groundY + 12;
    out += `<polygon points="${wingX.toFixed(1)},${(bellyY + 2).toFixed(1)} ${(wingX - 3.5).toFixed(1)},${(bellyY + 8).toFixed(1)} ${(wingX + 3.5).toFixed(1)},${(bellyY + 8).toFixed(1)}" fill="${theme.accent}" opacity="0.9"/>`;
    out += `<text x="${wingX.toFixed(1)}" y="${dy.toFixed(1)}" fill="${theme.muted}" font-size="8.8" text-anchor="middle" font-family="monospace">Wing @ ${wingFusPct.toFixed(1)}% Fus (${fmtLen(calcFusLen(ac))} fus / ${fmtLen(ac.len)} OA)</text>`;
  }

  out += `</g>`;
  return { svg: out, ox, tailX: overallTailX, wingX };
}

// =========================================================================
// 8. TOP-DOWN PLANFORM NOSE & FUSELAGE BUILDER (TRUE FUSLEN & SCULPTED NACELLES)
// =========================================================================
function buildTopFuselageAndNose(ac, ox, cy, s, theme, isGhost, strokeCol, fillCol) {
  const fusL = calcFusLen(ac) * s;
  const halfW = (ac.fusW * s) / 2;
  const nl = ac.noseLen * s;
  const tl = ac.tailLen * s;
  const fusTipX = ox + fusL;
  const p = ac.noseProfile;

  // Vertical-tangent radome tip (x=ox) expanding smoothly into constant fuselage barrel
  let tipR = 0.32, c2 = 0.56;
  if (p === 'crj' || p === 'airbus_widebody' || p === 'airbus_a380') { tipR = 0.38; c2 = 0.48; }
  else if (p === 'falcon_6x' || p === 'falcon_8x' || p === 'falcon_10x') { tipR = 0.28; c2 = 0.60; }
  else if (p === 'praetor' || p === 'erj145' || p === 'boeing_747') { tipR = 0.27; c2 = 0.58; }
  else if (p === 'e195_e2' || p === 'a220' || p === 'boeing_767_777' || p === 'boeing_787' || p === 'mcdonnell_dc10_md11' || p === 'lockheed_l1011') { tipR = 0.35; c2 = 0.52; }

  const d = `M ${ox.toFixed(1)} ${cy.toFixed(1)} ` +
    `C ${ox.toFixed(1)} ${(cy - halfW * tipR).toFixed(1)}, ${(ox + nl * c2).toFixed(1)} ${(cy - halfW).toFixed(1)}, ${(ox + nl).toFixed(1)} ${(cy - halfW).toFixed(1)} ` +
    `L ${(fusTipX - tl).toFixed(1)} ${(cy - halfW).toFixed(1)} ` +
    `C ${(fusTipX - tl * 0.42).toFixed(1)} ${(cy - halfW).toFixed(1)}, ${(fusTipX - tl * 0.10).toFixed(1)} ${(cy - halfW * 0.20).toFixed(1)}, ${fusTipX.toFixed(1)} ${(cy - halfW * 0.08).toFixed(1)} ` +
    `L ${fusTipX.toFixed(1)} ${(cy + halfW * 0.08).toFixed(1)} ` +
    `C ${(fusTipX - tl * 0.10).toFixed(1)} ${(cy + halfW * 0.20).toFixed(1)}, ${(fusTipX - tl * 0.42).toFixed(1)} ${(cy + halfW).toFixed(1)}, ${(fusTipX - tl).toFixed(1)} ${(cy + halfW).toFixed(1)} ` +
    `L ${(ox + nl).toFixed(1)} ${(cy + halfW).toFixed(1)} ` +
    `C ${(ox + nl * c2).toFixed(1)} ${(cy + halfW).toFixed(1)}, ${ox.toFixed(1)} ${(cy + halfW * tipR).toFixed(1)}, ${ox.toFixed(1)} ${cy.toFixed(1)} Z`;

  let svg = `<path d="${d}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${isGhost ? 1.6 : 1.3}" ${isGhost ? 'stroke-dasharray="5,3"' : ''}/>`;
  if (!isGhost) {
    const gx = ox + nl * (p === 'crj' ? 0.36 : 0.44);
    const gw = nl * 0.22;
    svg += `<path d="M ${(gx + gw).toFixed(1)} ${(cy - halfW * 0.72).toFixed(1)} Q ${gx.toFixed(1)} ${cy.toFixed(1)}, ${(gx + gw).toFixed(1)} ${(cy + halfW * 0.72).toFixed(1)} L ${(gx + gw * 1.45).toFixed(1)} ${(cy + halfW * 0.78).toFixed(1)} Q ${(gx + gw * 0.65).toFixed(1)} ${cy.toFixed(1)}, ${(gx + gw * 1.45).toFixed(1)} ${(cy - halfW * 0.78).toFixed(1)} Z" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="0.7"/>`;
  }
  return svg;
}

function drawTopAircraft(ac, datumX, centerY, s, theme, opts = {}) {
  const isGhost = !!opts.isGhost;
  const ghostColor = opts.ghostColor || '#f59e0b';
  const chainData = buildCabinChain(ac);
  const L = ac.len * s;
  const fusLPx = calcFusLen(ac) * s;
  const halfW = (ac.fusW * s) / 2;
  const halfSpan = (ac.span / 2) * s;
  const famCol = FAMILY_COLORS[ac.family] || theme.accent;

  const wingCenterPx = chainData.wingCenterFt * s;
  let ox = datumX;
  if (state.align === 'tail') ox = datumX - L;
  else if (state.align === 'wing') ox = datumX - wingCenterPx;
  const overallTailX = ox + L;
  const fusTipX = ox + fusLPx;
  const wingX = ox + wingCenterPx;

  const fillCol = isGhost ? 'none' : theme.fuseFill;
  const strokeCol = isGhost ? ghostColor : theme.fuseStroke;

  let out = `<g class="ac-top ac-clickable${isGhost ? ' ghost-layer' : ''}" data-id="${ac.id}" ${isGhost ? `opacity="${state.ghostOpacity}"` : ''}>`;

  // 1. Wings with Yehudi trailing-edge break & distinct wingtip geometry
  const rootC = ac.wingRootChord * s;
  const tipC = ac.wingTipChord * s;
  const sweepAft = Math.tan((ac.wingSweep * Math.PI) / 180) * (halfSpan - halfW);
  const wLeadX = wingX - rootC * 0.44;
  const wTrailX = wLeadX + rootC;
  const tLeadX = wLeadX + sweepAft;
  const tTrailX = tLeadX + tipC;

  const wingHalf = (dir) => {
    const yRoot = centerY + dir * (halfW * 0.78);
    const yKink = centerY + dir * (halfW + (halfSpan - halfW) * 0.30);
    const xKinkTrail = wTrailX + (tTrailX - wTrailX) * (ac.isUnderwing ? 0.14 : 0.22);
    const yTip = centerY + dir * halfSpan;
    if (ac.wingtips === 'raked') {
      const rStart = centerY + dir * (halfSpan * 0.86);
      const rLead = wLeadX + sweepAft * 0.86;
      return `<path d="M ${wLeadX.toFixed(1)} ${yRoot.toFixed(1)} L ${rLead.toFixed(1)} ${rStart.toFixed(1)} Q ${(tLeadX + 2).toFixed(1)} ${(yTip - dir * 2).toFixed(1)}, ${(tLeadX + tipC * 0.85).toFixed(1)} ${yTip.toFixed(1)} L ${(tTrailX + 2.2).toFixed(1)} ${yTip.toFixed(1)} L ${xKinkTrail.toFixed(1)} ${yKink.toFixed(1)} L ${wTrailX.toFixed(1)} ${yRoot.toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${isGhost ? 1.5 : 1.15}" ${isGhost ? 'stroke-dasharray="5,3"' : ''}/>`;
    }
    return `<path d="M ${wLeadX.toFixed(1)} ${yRoot.toFixed(1)} L ${tLeadX.toFixed(1)} ${yTip.toFixed(1)} L ${(tTrailX + (ac.wingtips === 'blended' || ac.wingtips === 'sharklet' ? 1.5 : 0)).toFixed(1)} ${yTip.toFixed(1)} L ${xKinkTrail.toFixed(1)} ${yKink.toFixed(1)} L ${wTrailX.toFixed(1)} ${yRoot.toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${isGhost ? 1.5 : 1.15}" ${isGhost ? 'stroke-dasharray="5,3"' : ''}/>`;
  };
  out += wingHalf(-1) + wingHalf(1);

  // 2. Sculpted Engine Nacelles & Pylons in Top-Down View
  const nacW = ac.nacOD * s;
  const nacL = nacW * (ac.nacOD >= 7.0 ? 1.95 : 2.25);
  const nacStroke = isGhost ? ghostColor : (ac.nacOD >= 7.0 && !ac.isUnderwing ? '#f59e0b' : strokeCol);
  const drawTopNac = (nx, nyCenter) => {
    const y0 = nyCenter - nacW / 2;
    return `<path d="M ${nx.toFixed(1)} ${(y0 + nacW * 0.16).toFixed(1)} Q ${(nx + nacL * 0.08).toFixed(1)} ${y0.toFixed(1)}, ${(nx + nacL * 0.38).toFixed(1)} ${y0.toFixed(1)} C ${(nx + nacL * 0.72).toFixed(1)} ${y0.toFixed(1)}, ${(nx + nacL * 0.90).toFixed(1)} ${(y0 + nacW * 0.10).toFixed(1)}, ${(nx + nacL).toFixed(1)} ${(y0 + nacW * 0.15).toFixed(1)} L ${(nx + nacL).toFixed(1)} ${(y0 + nacW * 0.85).toFixed(1)} C ${(nx + nacL * 0.90).toFixed(1)} ${(y0 + nacW * 0.90).toFixed(1)}, ${(nx + nacL * 0.72).toFixed(1)} ${(y0 + nacW).toFixed(1)}, ${(nx + nacL * 0.38).toFixed(1)} ${(y0 + nacW).toFixed(1)} Q ${(nx + nacL * 0.08).toFixed(1)} ${(y0 + nacW).toFixed(1)}, ${nx.toFixed(1)} ${(y0 + nacW * 0.84).toFixed(1)} Z" fill="${fillCol}" stroke="${nacStroke}" stroke-width="1.2"/>`;
  };
  if (!ac.isUnderwing) {
    const nx = ox + ac.nacX * s;
    const nyOff = halfW + 1.15 * s;
    if (!isGhost) {
      const pL1 = nx + nacL * 0.20, pT1 = nx + nacL * 0.72;
      const pL2 = nx + nacL * 0.30, pT2 = nx + nacL * 0.80;
      out += `<polygon points="${pL1.toFixed(1)},${centerY.toFixed(1)} ${pL2.toFixed(1)},${(centerY - nyOff).toFixed(1)} ${pT2.toFixed(1)},${(centerY - nyOff).toFixed(1)} ${pT1.toFixed(1)},${centerY.toFixed(1)}" fill="${theme.wingFill}" stroke="${strokeCol}" stroke-width="0.8"/>`;
      out += `<polygon points="${pL1.toFixed(1)},${centerY.toFixed(1)} ${pL2.toFixed(1)},${(centerY + nyOff).toFixed(1)} ${pT2.toFixed(1)},${(centerY + nyOff).toFixed(1)} ${pT1.toFixed(1)},${centerY.toFixed(1)}" fill="${theme.wingFill}" stroke="${strokeCol}" stroke-width="0.8"/>`;
    }
    out += drawTopNac(nx, centerY - nyOff - nacW / 2);
    out += drawTopNac(nx, centerY + nyOff + nacW / 2);
  } else if (ac.engCount === 4) {
    const nxIn = ox + ac.nacX * s;
    const nyIn = halfSpan * 0.34;
    const nyOut = halfSpan * 0.58;
    const nxOut = ac.nacXOut ? (ox + ac.nacXOut * s) : (nxIn + Math.tan((ac.wingSweep * Math.PI) / 180) * (nyOut - nyIn));
    out += drawTopNac(nxIn, centerY - nyIn);
    out += drawTopNac(nxIn, centerY + nyIn);
    out += drawTopNac(nxOut, centerY - nyOut);
    out += drawTopNac(nxOut, centerY + nyOut);
  } else {
    const nx = ox + ac.nacX * s;
    const nyOff = halfSpan * 0.30;
    out += drawTopNac(nx, centerY - nyOff);
    out += drawTopNac(nx, centerY + nyOff);
  }

  // 3. Individualized Top-Down Fuselage & Nose (ending at fusTipX)
  out += buildTopFuselageAndNose(ac, ox, centerY, s, theme, isGhost, strokeCol, fillCol);

  // 3b. Centerline #2 Tail Engine Nacelle (wing-mounted trijets like DC-10 / MD-11 / L-1011)
  if (ac.engLayout === 'wing-trijet') {
    const cNx = fusTipX - ac.finRoot * s - nacL * (ac.centerEngMount === 's-duct' ? 0.25 : 0.10);
    out += drawTopNac(cNx, centerY);
  }

  // 4. Swept Horizontal Tailplane overhanging cleanly to overallTailX (ac.len)
  const halfHSpan = (ac.hStabSpan / 2) * s;
  const hRootC = (ac.finTip * 1.15) * s;
  const hTipC = hRootC * 0.50;
  const hSweep = halfHSpan * 0.54;
  const hTipTrailX = overallTailX;
  const hTipLeadX = hTipTrailX - hTipC;
  const hRootLeadX = hTipLeadX - hSweep;
  const hRootTrailX = hRootLeadX + hRootC;
  out += `<path d="M ${hRootLeadX.toFixed(1)} ${(centerY - 1.2).toFixed(1)} L ${hTipLeadX.toFixed(1)} ${(centerY - halfHSpan).toFixed(1)} L ${hTipTrailX.toFixed(1)} ${(centerY - halfHSpan).toFixed(1)} L ${hRootTrailX.toFixed(1)} ${(centerY - 1.2).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="1.1" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
  out += `<path d="M ${hRootLeadX.toFixed(1)} ${(centerY + 1.2).toFixed(1)} L ${hTipLeadX.toFixed(1)} ${(centerY + halfHSpan).toFixed(1)} L ${hTipTrailX.toFixed(1)} ${(centerY + halfHSpan).toFixed(1)} L ${hRootTrailX.toFixed(1)} ${(centerY + 1.2).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="1.1" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
  out += `<line x1="${(Math.min(fusTipX - ac.finRoot * s, hRootLeadX - 2 * s)).toFixed(1)}" y1="${centerY.toFixed(1)}" x2="${(Math.max(fusTipX, hRootTrailX)).toFixed(1)}" y2="${centerY.toFixed(1)}" stroke="${isGhost ? ghostColor : (theme.livery ? theme.tailColor : famCol)}" stroke-width="2.4"/>`;

  out += `</g>`;
  return { svg: out, halfSpan };
}

// =========================================================================
// 8B. SIDE CABIN CUTAWAY RENDERER (1:1 SEAT PITCH COMPARISON)
// =========================================================================
function drawSideCabin(ac, datumX, bellyY, s, theme, accentCol, ghostAc) {
  const chainData = buildCabinChain(ac);
  const vr = getVerticalRatios(ac);
  const L = ac.len * s;
  const fusLPx = calcFusLen(ac) * s;
  const H = ac.fusH * s;
  const crownY = bellyY - H;
  const winCY = crownY + H * vr.winCYRatio;
  const floorY = crownY + H * vr.floorRatio;
  const cabHPx = Math.min((ac.cabH / 12) * s, floorY - crownY - Math.max(1.8, 0.30 * s));
  const ceilY = floorY - cabHPx;
  const wingCenterPx = chainData.wingCenterFt * s;

  let ox = datumX;
  if (state.align === 'tail') ox = datumX - L;
  else if (state.align === 'wing') ox = datumX - wingCenterPx;

  const fuse = buildSideFuselageAndNose(ac, ox, crownY, s, theme, winCY);
  const clipId = `clip-scab-${ac.id}-${Math.round(bellyY)}`;
  const fusLenFt = calcFusLen(ac);
  const aftBulkheadFt = fusLenFt - ac.tailLen * 0.52;
  const aftBulkheadX = ox + aftBulkheadFt * s;
  const cockpitWallX = ox + (ac.l1X - 1.3) * s;

  let out = `<g class="ac-clickable" data-id="${ac.id}">`;
  out += `<defs><clipPath id="${clipId}"><path d="${fuse.d}"/></clipPath></defs>`;

  // Optional faint vertical fin silhouette outline behind tailcone for instant type recognition
  const overallTailX = ox + L;
  const finH = Math.min(ac.finAboveCrown * s * 0.42, 42);
  const finRootPx = ac.finRoot * s;
  const sweepDx = Math.tan((ac.finSweep * Math.PI) / 180) * finH;
  const finTrailX = Math.min(ox + fusLPx - 1.2 * s, overallTailX - 1.8 * s);
  const finLeadX = finTrailX - finRootPx;
  out += `<path d="M ${finLeadX.toFixed(1)} ${(crownY + 2).toFixed(1)} L ${(finLeadX + sweepDx).toFixed(1)} ${(crownY - finH).toFixed(1)} L ${(finTrailX + sweepDx * 0.65).toFixed(1)} ${(crownY - finH).toFixed(1)} L ${finTrailX.toFixed(1)} ${(crownY + 4).toFixed(1)} Z" fill="none" stroke="${theme.muted}" stroke-width="0.9" stroke-dasharray="3,2" opacity="0.28"/>`;

  // Base cutaway fuselage shell
  out += `<path d="${fuse.d}" fill="${theme.surface}" fill-opacity="0.92" stroke="${accentCol}" stroke-width="1.65"/>`;

  // Clipped interior cutaway details
  out += `<g clip-path="url(#${clipId})">`;

  // Underfloor zone & wingbox carry-through
  const wingLEPx = ox + chainData.wingLE * s;
  const wingTEPx = ox + chainData.wingTE * s;
  out += `<rect x="${ox.toFixed(1)}" y="${floorY.toFixed(1)}" width="${fusLPx.toFixed(1)}" height="${(bellyY - floorY + 2).toFixed(1)}" fill="${theme.bg}" fill-opacity="0.55"/>`;
  out += `<rect x="${wingLEPx.toFixed(1)}" y="${(floorY + 1).toFixed(1)}" width="${Math.max(8, wingTEPx - wingLEPx).toFixed(1)}" height="${Math.max(4, bellyY - floorY - 1).toFixed(1)}" fill="${theme.wingFill}" stroke="${theme.muted}" stroke-width="0.8" opacity="0.7"/>`;

  // Overhead ceiling & luggage bin line
  const binBotY = ceilY + Math.min(1.25 * s, cabHPx * 0.22);
  out += `<line x1="${cockpitWallX.toFixed(1)}" y1="${ceilY.toFixed(1)}" x2="${aftBulkheadX.toFixed(1)}" y2="${ceilY.toFixed(1)}" stroke="${theme.muted}" stroke-width="0.7" stroke-dasharray="2,2" opacity="0.55"/>`;

  // Cockpit bulkhead & aft pressure bulkhead
  out += `<line x1="${cockpitWallX.toFixed(1)}" y1="${crownY.toFixed(1)}" x2="${cockpitWallX.toFixed(1)}" y2="${floorY.toFixed(1)}" stroke="${theme.muted}" stroke-width="1.2" opacity="0.7"/>`;
  out += `<path d="M ${aftBulkheadX.toFixed(1)} ${crownY.toFixed(1)} Q ${(aftBulkheadX + 2.2 * s).toFixed(1)} ${(crownY + H * 0.5).toFixed(1)}, ${aftBulkheadX.toFixed(1)} ${bellyY.toFixed(1)}" fill="none" stroke="${theme.muted}" stroke-width="1.4" opacity="0.75"/>`;

  // Subtle pilot seat silhouette inside flight deck
  const pilotX = ox + ac.noseLen * 0.56 * s;
  out += `<path d="M ${(pilotX + 0.5 * s).toFixed(1)} ${(floorY - 0.1 * s).toFixed(1)} L ${(pilotX + 0.9 * s).toFixed(1)} ${(floorY - 2.6 * s).toFixed(1)} L ${(pilotX + 0.3 * s).toFixed(1)} ${(floorY - 2.7 * s).toFixed(1)} L ${(pilotX - 0.1 * s).toFixed(1)} ${(floorY - 1.3 * s).toFixed(1)} L ${(pilotX - 1.2 * s).toFixed(1)} ${(floorY - 1.3 * s).toFixed(1)} L ${(pilotX - 1.2 * s).toFixed(1)} ${(floorY - 0.9 * s).toFixed(1)} L ${(pilotX + 0.1 * s).toFixed(1)} ${(floorY - 0.9 * s).toFixed(1)} Z" fill="${theme.muted}" opacity="0.45"/>`;

  // Background cabin doors & overwing exits
  const midDoors = [];
  let aftDoorFt = null;
  chainData.items.forEach(it => {
    const ix = ox + it.cx * s;
    if (it.isDoor) {
      const dw = ac.doorW * s;
      const dTop = Math.max(ceilY + 1, crownY + H * vr.doorTopRatio);
      out += `<rect x="${(ix - dw / 2).toFixed(1)}" y="${dTop.toFixed(1)}" width="${dw.toFixed(1)}" height="${(floorY - dTop).toFixed(1)}" rx="2" fill="#f43f5e" fill-opacity="0.10" stroke="#f43f5e" stroke-width="0.95" stroke-dasharray="2,2"/>`;
      if (it.tok.startsWith('L2')) {
        if (it.cx < chainData.wingCenterFt) midDoors.push(it.cx);
        else aftDoorFt = it.cx;
      }
    } else if (it.tok === 'E') {
      if (ac.winStyle === 'gulf_oval') {
        const sq = WIN_SPECS.gulf_oval.w * s * 1.24;
        out += `<rect x="${(ix - sq / 2).toFixed(1)}" y="${(winCY - sq / 2).toFixed(1)}" width="${sq.toFixed(1)}" height="${sq.toFixed(1)}" rx="2" fill="#f43f5e" fill-opacity="0.09" stroke="#f43f5e" stroke-width="0.8" stroke-dasharray="2,2"/>`;
      } else {
        const ew = 1.9 * s;
        const eTop = crownY + H * vr.exitTopRatio;
        const eBot = crownY + H * vr.exitBotRatio;
        out += `<rect x="${(ix - ew / 2).toFixed(1)}" y="${eTop.toFixed(1)}" width="${ew.toFixed(1)}" height="${(eBot - eTop).toFixed(1)}" rx="2" fill="#f43f5e" fill-opacity="0.09" stroke="#f43f5e" stroke-width="0.8" stroke-dasharray="2,2"/>`;
      }
    }
  });

  // Cabin seats at true 1:1 seat pitch (All-Y, C/Y, or F/Y)
  const drawSeat = (seatBackX, facingRight = false, isPrem = false) => {
    const dir = facingRight ? 1 : -1; // -1 = facing left (toward nose)
    const col = isPrem ? '#a855f7' : accentCol;
    const panY = floorY - (isPrem ? 1.55 : 1.45) * s;
    const topY = Math.max(ceilY + 0.35 * s, floorY - (isPrem ? 3.85 : 3.65) * s);
    const legBaseX = seatBackX + dir * (isPrem ? 0.72 : 0.55) * s;
    const backTopX = seatBackX - dir * (isPrem ? 0.62 : 0.42) * s;
    const panFrontX = seatBackX + dir * (isPrem ? 1.85 : 1.45) * s;
    const thick = Math.max(isPrem ? 2.2 : 1.8, (isPrem ? 0.46 : 0.36) * s);
    let seatSvg =
      `<line x1="${legBaseX.toFixed(1)}" y1="${floorY.toFixed(1)}" x2="${legBaseX.toFixed(1)}" y2="${panY.toFixed(1)}" stroke="${col}" stroke-width="1.05" opacity="0.75"/>` +
      `<path d="M ${backTopX.toFixed(1)} ${topY.toFixed(1)} L ${(backTopX + dir * thick).toFixed(1)} ${topY.toFixed(1)} L ${(seatBackX + dir * thick).toFixed(1)} ${(panY - thick * 0.7).toFixed(1)} L ${panFrontX.toFixed(1)} ${(panY - thick * 0.7).toFixed(1)} L ${panFrontX.toFixed(1)} ${(panY + thick * 0.45).toFixed(1)} L ${seatBackX.toFixed(1)} ${(panY + thick * 0.45).toFixed(1)} Z" fill="${col}" fill-opacity="${isPrem ? 0.56 : 0.42}" stroke="${col}" stroke-width="0.95"/>`;
    if (isPrem) {
      // Subtle legrest / recline kick-out for Business/First seats
      seatSvg += `<line x1="${panFrontX.toFixed(1)}" y1="${(panY + thick * 0.35).toFixed(1)}" x2="${(panFrontX + dir * 0.38 * s).toFixed(1)}" y2="${(floorY - 0.55 * s).toFixed(1)}" stroke="${col}" stroke-width="1.15" opacity="0.8"/>`;
    }
    return seatSvg;
  };

  const cl = calcCabinLayout(ac);
  const pitchFt = state.seatPitch / 12;
  let premSeatFt = [];
  let ySeatFt = [];
  let dividerXFt = null;
  let seatPositionsFt = [];
  let cabinStartFt = ac.l1X + ac.doorW + 1.2;

  if (ac.isVip) {
    const vipSpacing = 4.6;
    const clubPairs = Math.max(2, Math.floor((aftBulkheadFt - cabinStartFt - 5.0) / (vipSpacing * 2)));
    for (let p = 0; p < clubPairs; p++) {
      const x1 = cabinStartFt + p * vipSpacing * 2 + 1.5;
      const x2 = x1 + vipSpacing;
      if (x2 + 1.5 < aftBulkheadFt - 2.0) {
        out += drawSeat(ox + x1 * s, true, true);
        out += drawSeat(ox + x2 * s, false, true);
        seatPositionsFt.push(x1, x2);
      }
    }
  } else {
    const seatLimitFt = aftDoorFt ? (aftDoorFt - ac.doorW * 0.65) : (aftBulkheadFt - 0.6);
    const midDoorFt = midDoors.length ? midDoors[0] : null;
    const midGap = midDoorFt ? (ac.doorW + 0.7) : 0;
    const pPitchFt = cl.premPitchIn / 12;
    const hasSplit = cl.premRows > 0 && cl.yRows > 0;
    const dividerFt = hasSplit ? 1.5 : 0;
    const totalSeatSpan = cl.premRows * pPitchFt + dividerFt + cl.yRows * pitchFt + midGap;
    cabinStartFt = Math.max(ac.l1X + ac.doorW * 0.55, Math.min(cabinStartFt, seatLimitFt - totalSeatSpan - 0.5));

    let curFt = cabinStartFt + (cl.premRows > 0 ? 1.8 : 1.4);
    let jumpedMid = false;
    const checkMidDoor = (x) => {
      if (midDoorFt && !jumpedMid && x > midDoorFt - ac.doorW * 0.65) {
        jumpedMid = true;
        return Math.max(x, midDoorFt + ac.doorW * 0.5 + 1.6);
      }
      return x;
    };

    // 1. Premium Cabin (C or F — partial split or full-cabin All-C / All-F)
    if (cl.premRows > 0) {
      const premStartZoneX = ox + (cabinStartFt + 0.1) * s;
      for (let i = 0; i < cl.premRows; i++) {
        curFt = checkMidDoor(curFt);
        if (curFt + 0.6 > seatLimitFt) break;
        premSeatFt.push(curFt);
        seatPositionsFt.push(curFt);
        curFt += pPitchFt;
      }
      if (premSeatFt.length > 0) {
        const premEndFt = premSeatFt[premSeatFt.length - 1] + 1.15;
        const endPx = ox + premEndFt * s;
        out += `<rect x="${premStartZoneX.toFixed(1)}" y="${(ceilY + 1).toFixed(1)}" width="${Math.max(4, endPx - premStartZoneX).toFixed(1)}" height="${(floorY - ceilY - 1).toFixed(1)}" fill="#a855f7" fill-opacity="0.08"/>`;
        premSeatFt.forEach(ft => { out += drawSeat(ox + ft * s, false, true); });
        if (hasSplit) {
          dividerXFt = premEndFt;
          out += `<line x1="${endPx.toFixed(1)}" y1="${(binBotY + 1).toFixed(1)}" x2="${endPx.toFixed(1)}" y2="${floorY.toFixed(1)}" stroke="#a855f7" stroke-width="1.8" opacity="0.9"/>`;
          curFt = dividerXFt + 1.65;
        }
      }
    }

    // 2. Economy Cabin (Y)
    for (let i = 0; i < cl.yRows; i++) {
      curFt = checkMidDoor(curFt);
      if (curFt + 0.6 > seatLimitFt) break;
      out += drawSeat(ox + curFt * s, false, false);
      ySeatFt.push(curFt);
      seatPositionsFt.push(curFt);
      curFt += pitchFt;
    }
  }

  // Overhead luggage bins over seated zone
  if (seatPositionsFt.length >= 2) {
    const bX1 = ox + (seatPositionsFt[0] - 1.4) * s;
    const bX2 = ox + (seatPositionsFt[seatPositionsFt.length - 1] + 0.9) * s;
    out += `<rect x="${bX1.toFixed(1)}" y="${ceilY.toFixed(1)}" width="${Math.max(8, bX2 - bX1).toFixed(1)}" height="${(binBotY - ceilY).toFixed(1)}" rx="1.5" fill="${accentCol}" fill-opacity="0.12" stroke="${accentCol}" stroke-width="0.7" opacity="0.65"/>`;
  }

  // Aft galley / lavatory block behind last seat row (or behind aft L2 door if present)
  if (seatPositionsFt.length > 0) {
    const aftZoneStartFt = aftDoorFt ? (aftDoorFt + ac.doorW * 0.55) : (seatPositionsFt[seatPositionsFt.length - 1] + 1.4);
    const aftZoneStart = ox + aftZoneStartFt * s;
    const aftZoneW = aftBulkheadX - aftZoneStart - 1.5;
    if (aftZoneW > 8) {
      out += `<rect x="${aftZoneStart.toFixed(1)}" y="${(ceilY + 1).toFixed(1)}" width="${aftZoneW.toFixed(1)}" height="${(floorY - ceilY - 1).toFixed(1)}" fill="${theme.muted}" fill-opacity="0.14" stroke="${theme.muted}" stroke-width="0.75" stroke-dasharray="2,2"/>`;
      if (aftZoneW > 26) {
        out += `<text x="${(aftZoneStart + aftZoneW / 2).toFixed(1)}" y="${((ceilY + floorY) / 2 + 3).toFixed(1)}" fill="${theme.muted}" font-size="8" font-family="monospace" text-anchor="middle">LAV/GAL</text>`;
      }
    }
  }

  // Cabin floor deck line
  out += `<line x1="${(ox + ac.noseLen * 0.30 * s).toFixed(1)}" y1="${floorY.toFixed(1)}" x2="${aftBulkheadX.toFixed(1)}" y2="${floorY.toFixed(1)}" stroke="${theme.fuseStroke}" stroke-width="1.8" opacity="0.9"/>`;

  // Flight deck windows
  out += fuse.cockpit;
  out += `</g>`;

  // Optional dashed ghost fuselage outline of comparison aircraft aligned on same datumX & floorY
  let topBoundY = crownY;
  let botBoundY = bellyY;
  if (ghostAc) {
    const gChain = buildCabinChain(ghostAc);
    const gVr = getVerticalRatios(ghostAc);
    const gL = ghostAc.len * s;
    const gH = ghostAc.fusH * s;
    let gOx = datumX;
    if (state.align === 'tail') gOx = datumX - gL;
    else if (state.align === 'wing') gOx = datumX - gChain.wingCenterFt * s;
    const gCrownY = floorY - gH * gVr.floorRatio;
    const gBellyY = gCrownY + gH;
    topBoundY = Math.min(topBoundY, gCrownY);
    botBoundY = Math.max(botBoundY, gBellyY);
    const gFuse = buildSideFuselageAndNose(ghostAc, gOx, gCrownY, s, theme, gCrownY + gH * gVr.winCYRatio);
    out += `<path d="${gFuse.d}" fill="none" stroke="#f59e0b" stroke-width="1.25" stroke-dasharray="5,3" opacity="${(state.ghostOpacity * 0.85).toFixed(2)}"/>`;
  }

  // Seat pitch callout brackets (premium + economy when split, or single All-Y)
  const drawPitchBracket = (ft1, ft2, label, col) => {
    const px1 = ox + ft1 * s;
    const px2 = ox + ft2 * s;
    const by = topBoundY - 7;
    return `<line x1="${px1.toFixed(1)}" y1="${by.toFixed(1)}" x2="${px2.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${col}" stroke-width="1.1"/>` +
      `<line x1="${px1.toFixed(1)}" y1="${(by - 3).toFixed(1)}" x2="${px1.toFixed(1)}" y2="${(by + 3).toFixed(1)}" stroke="${col}" stroke-width="1.1"/>` +
      `<line x1="${px2.toFixed(1)}" y1="${(by - 3).toFixed(1)}" x2="${px2.toFixed(1)}" y2="${(by + 3).toFixed(1)}" stroke="${col}" stroke-width="1.1"/>` +
      `<text x="${((px1 + px2) / 2).toFixed(1)}" y="${(by - 4).toFixed(1)}" fill="${col}" font-size="9" font-family="monospace" text-anchor="middle">${label}</text>`;
  };
  if (!ac.isVip) {
    if (premSeatFt.length >= 2) {
      out += drawPitchBracket(premSeatFt[0], premSeatFt[1], `${fmtIn(cl.premPitchIn)} ${cl.code}`, '#a855f7');
    } else if (premSeatFt.length === 1) {
      out += `<text x="${(ox + premSeatFt[0] * s).toFixed(1)}" y="${(topBoundY - 10).toFixed(1)}" fill="#a855f7" font-size="9" font-family="monospace" text-anchor="middle">${fmtIn(cl.premPitchIn)} ${cl.code}</text>`;
    }
    if (ySeatFt.length >= 2) {
      out += drawPitchBracket(ySeatFt[0], ySeatFt[1], `${fmtPitch()} Y`, accentCol);
    }
  }

  // Cabin header & footer readouts (clear of dashed ghost fuselage envelope)
  const hdrY = topBoundY - 25;
  const paxSummary = ac.isVip
    ? `VIP Club (${ac.maxPax} pax max)`
    : (cl.premRows > 0 && cl.yRows > 0
      ? `${cl.premPax}${cl.code} (${cl.premLayout} @ ${fmtIn(cl.premPitchIn)}) + ${cl.yPax}Y (${ac.layout} @ ${fmtPitch()}) = ${cl.total} pax`
      : (cl.premRows > 0
        ? `${premSeatFt.length} rows × ${cl.premLayout} = ${cl.premPax}${cl.code} (All-${cl.code} @ ${fmtIn(cl.premPitchIn)})`
        : `${ySeatFt.length} rows × ${ac.layout} = ${cl.total} pax @ ${fmtPitch()}`));
  out += `<text x="${Math.max(18, ox).toFixed(1)}" y="${hdrY.toFixed(1)}" fill="${theme.text}" font-size="12.5" font-weight="700">${ac.name} <tspan fill="${accentCol}" font-size="10.5" font-weight="600" font-family="monospace">• ${paxSummary}</tspan></text>`;
  out += `<text x="${Math.max(18, ox).toFixed(1)}" y="${(botBoundY + 15).toFixed(1)}" fill="${theme.muted}" font-size="9.5" font-family="monospace">Usable Cabin ${fmtLen(ac.usableCab)} • Headroom ${fmtIn(ac.cabH)} • Width ${fmtIn(ac.cabW)} • Fus ${fmtLen(fusLenFt)} (${fmtLen(ac.len)} OA)</text>`;

  out += `</g>`;
  return out;
}

