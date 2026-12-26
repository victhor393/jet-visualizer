'use strict';

// =========================================================================
// FAMILY-SPECIFIC SIDE & TOP-DOWN FUSELAGE, NOSE, TAILCONE & EMPENNAGE LOFTS
// Covers all 17 regional/bizjet profiles + all 7 widebody profiles.
// =========================================================================

function buildSideFuselageAndNose(ac, ox, crownY, s, theme, winCY) {
  const fusL = calcFusLen(ac) * s;
  const H = ac.fusH * s;
  const bellyY = crownY + H;
  const nl = ac.noseLen * s;
  const tl = ac.tailLen * s;
  const tailStartX = ox + fusL - tl;
  const fusTipX = ox + fusL;
  const p = ac.noseProfile;

  // Tailcone vertical exit & APU geometry — keep upper spine nearly level into fin root
  // while letting the lower belly perform ~82-88% of the aerodynamic upsweep (no banana droop!)
  let apuFrac = ac.isUnderwing ? 0.21 : 0.25;
  let apuHalfFrac = 0.042;
  let upperDropHold = 0.72; // fraction of tailLen where upper crown stays flat before gentle cone taper
  if (p === 'douglas_dc9_717') { apuFrac = 0.23; apuHalfFrac = 0.055; upperDropHold = 0.78; }
  else if (p === 'bae_146') { apuFrac = 0.24; apuHalfFrac = 0.088; upperDropHold = 0.76; }
  else if (p === 'boeing_737' || p === 'airbus_a320') { apuFrac = 0.19; apuHalfFrac = 0.044; upperDropHold = 0.76; }
  else if (p === 'ejet' || p === 'e195_e2' || p === 'a220') { apuFrac = 0.20; apuHalfFrac = 0.042; upperDropHold = 0.74; }
  else if (p === 'dornier_328') { apuFrac = 0.20; apuHalfFrac = 0.048; upperDropHold = 0.75; }
  else if (ac.tailType === 'trijet-cruciform') { apuFrac = 0.30; apuHalfFrac = 0.095; upperDropHold = 0.68; }
  else if (p === 'boeing_747' || p === 'boeing_767_777' || p === 'boeing_787' || p === 'airbus_widebody' || p === 'airbus_a380') {
    apuFrac = 0.22; apuHalfFrac = 0.042; upperDropHold = 0.74;
  }

  const apuMidY = crownY + H * apuFrac;
  const apuHalfH = H * apuHalfFrac;

  const f = theme.winFill;
  const st = theme.fuseStroke;
  const isLightSurface = theme.livery || theme.fuseFill === '#ffffff' || theme.fuseFill === '#f8fafc';
  const mull = isLightSurface ? theme.fuseFill : theme.fuseStroke;
  const mullOp = isLightSurface ? '0.95' : '0.78';

  // Horizontal upper spine into fin root + clean upswept belly into APU cone
  const tailAndBellyBack = [
    `L ${tailStartX.toFixed(1)} ${crownY.toFixed(1)}`,
    `C ${(tailStartX + tl * upperDropHold).toFixed(1)} ${crownY.toFixed(1)}, ${(fusTipX - tl * 0.14).toFixed(1)} ${(apuMidY - apuHalfH - H * 0.015).toFixed(1)}, ${fusTipX.toFixed(1)} ${(apuMidY - apuHalfH).toFixed(1)}`,
    `L ${fusTipX.toFixed(1)} ${(apuMidY + apuHalfH).toFixed(1)}`,
    `C ${(fusTipX - tl * 0.28).toFixed(1)} ${(apuMidY + apuHalfH + H * 0.16).toFixed(1)}, ${(tailStartX + tl * 0.34).toFixed(1)} ${bellyY.toFixed(1)}, ${tailStartX.toFixed(1)} ${bellyY.toFixed(1)}`
  ].join(' ');

  // Sleek aerodynamic lower chin sweeping from flat belly into radome nose tip
  const buildChin = (tipY, chinR = 0.085, flatStartF = 0.76) =>
    `L ${(ox + nl * flatStartF).toFixed(1)} ${bellyY.toFixed(1)} ` +
    `C ${(ox + nl * (flatStartF * 0.44)).toFixed(1)} ${bellyY.toFixed(1)}, ${ox.toFixed(1)} ${(tipY + H * chinR).toFixed(1)}, ${ox.toFixed(1)} ${tipY.toFixed(1)} Z`;

  // Strictly convex G1-continuous aerodynamic ogive (Gulfstream Symmetry, A220, 787)
  const buildContinuousOgive = (tipFrac, tipR, jx, jy, midSlope, crownX) => {
    const tipY = crownY + H * tipFrac;
    const c2x = jx * 0.44;
    const c2y = jy + midSlope * (jx - c2x);
    const d1x = jx + (crownX - jx) * 0.34;
    const d1y = Math.max(0.025, jy - midSlope * (d1x - jx));
    const d2x = jx + (crownX - jx) * 0.68;
    const upper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * tipR).toFixed(1)}, ${(ox + nl * c2x).toFixed(1)} ${(crownY + H * c2y).toFixed(1)}, ${(ox + nl * jx).toFixed(1)} ${(crownY + H * jy).toFixed(1)} ` +
      `C ${(ox + nl * d1x).toFixed(1)} ${(crownY + H * d1y).toFixed(1)}, ${(ox + nl * d2x).toFixed(1)} ${crownY.toFixed(1)}, ${(ox + nl * crownX).toFixed(1)} ${crownY.toFixed(1)} ` +
      `L ${(ox + nl).toFixed(1)} ${crownY.toFixed(1)}`;
    return { tipY, upper };
  };

  // Smooth-filleted visor nose: radome flows smoothly through a radiused fillet into the raked windshield
  // and through a radiused brow into the cabin crown (eliminates harsh angular dents & "anteater" pinch!)
  const buildSmoothVisorNose = (tipFrac, tipR, ws0x, ws0y, ws1x, ws1y, crownX = 0.84, radFullness = 0.56, filletF = 0.055) => {
    const tipY = crownY + H * tipFrac;
    const wsDx = ws1x - ws0x;
    const wsDy = ws0y - ws1y;
    const wsSlope = wsDy / wsDx;
    // Start and end of the windshield-base fillet
    const f0x = ws0x - filletF;
    const f0y = ws0y + (tipFrac - ws0y) * (filletF / ws0x) * 0.72;
    const f1x = ws0x + filletF * 0.72;
    const f1y = ws0y - wsSlope * (filletF * 0.72);
    const radC2x = f0x * radFullness;
    const radC2y = f0y + (tipFrac - f0y) * 0.24;
    const browRun = Math.min((crownX - ws1x) * 0.46, 0.13);
    const b1x = ws1x + browRun;
    const b1y = Math.max(0.0, ws1y - wsSlope * browRun * 0.68);
    const upper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * tipR).toFixed(1)}, ${(ox + nl * radC2x).toFixed(1)} ${(crownY + H * radC2y).toFixed(1)}, ${(ox + nl * f0x).toFixed(1)} ${(crownY + H * f0y).toFixed(1)} ` +
      `Q ${(ox + nl * ws0x).toFixed(1)} ${(crownY + H * ws0y).toFixed(1)}, ${(ox + nl * f1x).toFixed(1)} ${(crownY + H * f1y).toFixed(1)} ` +
      `L ${(ox + nl * ws1x).toFixed(1)} ${(crownY + H * ws1y).toFixed(1)} ` +
      `C ${(ox + nl * b1x).toFixed(1)} ${(crownY + H * b1y).toFixed(1)}, ${(ox + nl * (crownX - 0.07)).toFixed(1)} ${crownY.toFixed(1)}, ${(ox + nl * crownX).toFixed(1)} ${crownY.toFixed(1)} ` +
      `L ${(ox + nl).toFixed(1)} ${crownY.toFixed(1)}`;
    return { tipY, upper };
  };

  // Multi-pane cockpit glazing whose front edge tracks the exact outer windshield slope
  const buildFlushCockpit = (ws0x, ws0y, ws1x, ws1y, topF, sillF, endX, aftKickF, mullXs, glassFill = f, mullCol = mull, notchFn = null) => {
    const inset = 0.018;
    const tBot = (ws0y - sillF) / (ws0y - ws1y);
    const tTop = (ws0y - topF) / (ws0y - ws1y);
    const xBotF = ox + nl * (ws0x + (ws1x - ws0x) * tBot + inset);
    const xTopF = ox + nl * (ws0x + (ws1x - ws0x) * tTop + inset);
    const xEnd = ox + nl * endX;
    const yTop = crownY + H * topF;
    const ySill = crownY + H * sillF;

    let pathD;
    if (notchFn) {
      pathD = notchFn(xBotF, xTopF, xEnd, yTop, ySill);
    } else {
      const yAftBot = ySill - H * aftKickF;
      const xKickStart = aftKickF > 0.005 ? (ox + nl * (endX - 0.10)) : xEnd;
      pathD = `M ${xBotF.toFixed(1)} ${ySill.toFixed(1)} ` +
        `L ${xTopF.toFixed(1)} ${yTop.toFixed(1)} ` +
        `L ${(xEnd - nl * 0.015).toFixed(1)} ${(yTop + H * 0.008).toFixed(1)} ` +
        `L ${xEnd.toFixed(1)} ${yAftBot.toFixed(1)} ` +
        (aftKickF > 0.005 ? `L ${xKickStart.toFixed(1)} ${ySill.toFixed(1)} ` : '') +
        `Z`;
    }
    let g = `<path d="${pathD}" fill="${glassFill}" stroke="${st}" stroke-width="0.78"/>`;
    for (const mx of mullXs) {
      const xT = ox + nl * mx.t;
      const xB = ox + nl * mx.b;
      const yB = mx.yB !== undefined ? (crownY + H * mx.yB) : ySill;
      g += `<line x1="${xT.toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${xB.toFixed(1)}" y2="${yB.toFixed(1)}" stroke="${mullCol}" stroke-width="1.15" opacity="${mullOp}"/>`;
    }
    return g;
  };

  const radomeSeam = (frac, topFrac, botFrac) => {
    const sx = ox + nl * frac;
    const yT = crownY + H * topFrac;
    const yB = crownY + H * botFrac;
    return `<path d="M ${sx.toFixed(1)} ${yT.toFixed(1)} Q ${(sx + 1.8).toFixed(1)} ${((yT + yB) / 2).toFixed(1)}, ${(sx + 0.4).toFixed(1)} ${yB.toFixed(1)}" fill="none" stroke="${st}" stroke-width="0.65" opacity="0.34"/>`;
  };

  let noseUpper = '';
  let noseLower = '';
  let cockpit = '';
  let details = '';

  // =========================================================================
  // REGIONAL & BUSINESS JET NOSE PROFILES (17 DISTINCT FAMILIES)
  // =========================================================================
  if (p === 'gulf_classic') {
    // Classic Gulfstream G-IV / G-V / G550: sleek aerodynamic nose + subtle brow + classic 6-pane flat windshield
    const sn = buildSmoothVisorNose(0.60, 0.075, 0.34, 0.34, 0.56, 0.11, 0.86, 0.50, 0.065);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.09, 0.78);
    cockpit = buildFlushCockpit(0.34, 0.34, 0.56, 0.11, 0.155, 0.345, 0.79, 0.015, [
      { t: 0.53, b: 0.48 },
      { t: 0.65, b: 0.64 }
    ]);
    details = radomeSeam(0.21, 0.43, 0.88);
  }

  else if (p === 'gulf_g280') {
    // Gulfstream G280 / G2800 (IAI Galaxy lineage): shorter pointed nose + distinct flat-sill 4-pane cockpit
    const sn = buildSmoothVisorNose(0.60, 0.075, 0.35, 0.36, 0.56, 0.105, 0.80, 0.52, 0.055);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.09, 0.76);
    cockpit = buildFlushCockpit(0.35, 0.36, 0.56, 0.105, 0.155, 0.36, 0.77, 0.025, [
      { t: 0.54, b: 0.50 },
      { t: 0.66, b: 0.66 }
    ]);
    details = radomeSeam(0.21, 0.44, 0.88);
  }

  else if (p === 'gulf_g7' || p === 'gulf_g8') {
    // Modern Gulfstream Symmetry (G500/G600/G700/G800/G6000-G9500): unbroken convex ogive + curved 2-pane panoramic glass
    const isG8 = p === 'gulf_g8';
    const og = buildContinuousOgive(isG8 ? 0.61 : 0.60, 0.072, 0.30, 0.30, 0.78, 0.90);
    noseUpper = og.upper;
    noseLower = buildChin(og.tipY, 0.09, 0.80);
    const yTop = crownY + H * 0.155;
    const ySill = crownY + H * 0.345;
    const xBF = ox + nl * 0.295, xTF = ox + nl * 0.515, xEnd = ox + nl * 0.78;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} ` +
      `Q ${(ox + nl * 0.39).toFixed(1)} ${(yTop + H * 0.032).toFixed(1)}, ${xTF.toFixed(1)} ${yTop.toFixed(1)} ` +
      `L ${(xEnd - nl * 0.05).toFixed(1)} ${yTop.toFixed(1)} ` +
      `Q ${(xEnd + nl * 0.01).toFixed(1)} ${(yTop + H * 0.02).toFixed(1)}, ${xEnd.toFixed(1)} ${(ySill - H * 0.04).toFixed(1)} ` +
      `Q ${(xEnd - nl * 0.015).toFixed(1)} ${ySill.toFixed(1)}, ${(xEnd - nl * 0.06).toFixed(1)} ${ySill.toFixed(1)} Z" fill="${f}" stroke="${st}" stroke-width="0.78"/>` +
      `<line x1="${(ox + nl * 0.55).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.505).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.2" opacity="${mullOp}"/>`;
    details = radomeSeam(0.21, 0.41, 0.88);
  }

  else if (p === 'falcon_6x') {
    // Falcon 6X / 60X / 75X: smooth sculpted conical radome + raked 3-pane Dassault visor + skylight accent
    const sn = buildSmoothVisorNose(0.60, 0.070, 0.35, 0.355, 0.57, 0.11, 0.84, 0.52, 0.060);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.085, 0.76);
    cockpit = buildFlushCockpit(0.35, 0.355, 0.57, 0.11, 0.155, 0.355, 0.77, 0.02, [
      { t: 0.55, b: 0.50 },
      { t: 0.67, b: 0.65 }
    ]);
    details = radomeSeam(0.22, 0.44, 0.88) +
      `<line x1="${(ox + nl * 0.94).toFixed(1)}" y1="${(crownY + 1.1).toFixed(1)}" x2="${(ox + nl * 1.09).toFixed(1)}" y2="${(crownY + 1.1).toFixed(1)}" stroke="${theme.accent}" stroke-width="1.8" opacity="0.85"/>`;
  }

  else if (p === 'falcon_8x') {
    // Falcon 900 / 2000 / 7X / 8X / 9000 / 4000 / 70X / 80X: slender Mirage-heritage nose (smooth fillet, no pinch!)
    const sn = buildSmoothVisorNose(0.61, 0.064, 0.37, 0.355, 0.59, 0.11, 0.86, 0.50, 0.065);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.080, 0.78);
    cockpit = buildFlushCockpit(0.37, 0.355, 0.59, 0.11, 0.155, 0.355, 0.79, 0.02, [
      { t: 0.57, b: 0.52 },
      { t: 0.69, b: 0.67 }
    ]);
    details = radomeSeam(0.24, 0.44, 0.88);
  }

  else if (p === 'falcon_10x') {
    // Falcon 10X / 100X / 130X: long sleek high-speed conical nose + flush Rafale-inspired 3-pane visor
    const sn = buildSmoothVisorNose(0.61, 0.062, 0.36, 0.34, 0.59, 0.10, 0.88, 0.50, 0.068);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.080, 0.80);
    const glassCol = isLightSurface ? f : '#030917';
    cockpit = buildFlushCockpit(0.36, 0.34, 0.59, 0.10, 0.145, 0.34, 0.79, 0.045, [
      { t: 0.56, b: 0.51 },
      { t: 0.68, b: 0.66 }
    ], glassCol, mull);
    details = radomeSeam(0.23, 0.43, 0.88);
  }

  else if (p === 'praetor') {
    // Embraer Praetor 600 / ERJ-550: sharp shark-nose cone + raked 3-pane visor with kicked aft sill
    const sn = buildSmoothVisorNose(0.60, 0.062, 0.35, 0.36, 0.56, 0.11, 0.83, 0.50, 0.060);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.078, 0.76);
    cockpit = buildFlushCockpit(0.35, 0.36, 0.56, 0.11, 0.155, 0.36, 0.77, 0.05, [
      { t: 0.54, b: 0.49 },
      { t: 0.66, b: 0.65 }
    ]);
    details = radomeSeam(0.22, 0.44, 0.88);
  }

  else if (p === 'erj145') {
    // Embraer ERJ-135 / 140 / 145XR: slender pointed dart nose + ~34° 4-pane cockpit with Embraer angled aft pane
    const sn = buildSmoothVisorNose(0.60, 0.062, 0.36, 0.365, 0.56, 0.11, 0.82, 0.50, 0.062);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.078, 0.76);
    cockpit = buildFlushCockpit(0.36, 0.365, 0.56, 0.11, 0.155, 0.365, 0.76, 0.03, [
      { t: 0.54, b: 0.50 },
      { t: 0.65, b: 0.65 }
    ]);
    details = radomeSeam(0.22, 0.45, 0.88);
  }

  else if (p === 'crj') {
    // Bombardier CRJ100-1000: rounder shorter Challenger radome + upright ~40° windshield & flat cockpit brow
    const sn = buildSmoothVisorNose(0.58, 0.105, 0.30, 0.37, 0.49, 0.10, 0.70, 0.58, 0.045);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.115, 0.70);
    cockpit = buildFlushCockpit(0.30, 0.37, 0.49, 0.10, 0.145, 0.37, 0.73, 0.01, [
      { t: 0.48, b: 0.44 },
      { t: 0.61, b: 0.61 }
    ]);
    details = radomeSeam(0.18, 0.44, 0.88);
  }

  else if (p === 'boeing_737') {
    // Boeing 737-600: sharp pointed conical 737 radome + crisp 6-pane Boeing V-sill (downward-kicked side window!)
    const sn = buildSmoothVisorNose(0.57, 0.075, 0.35, 0.335, 0.55, 0.095, 0.76, 0.48, 0.045);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.095, 0.74);
    cockpit = buildFlushCockpit(0.35, 0.335, 0.55, 0.095, 0.14, 0.33, 0.76, 0, [
      { t: 0.52, b: 0.48, yB: 0.33 },
      { t: 0.64, b: 0.63, yB: 0.365 }
    ], f, mull, (xBotF, xTopF, xEnd, yTop, ySill) => {
      const xDrop = ox + nl * 0.50;
      const xDeep = ox + nl * 0.64;
      const yDeep = ySill + H * 0.036;
      const yAftB = ySill + H * 0.012;
      return `M ${xBotF.toFixed(1)} ${ySill.toFixed(1)} L ${xTopF.toFixed(1)} ${yTop.toFixed(1)} ` +
        `L ${(xEnd - nl * 0.02).toFixed(1)} ${(yTop + H * 0.012).toFixed(1)} L ${xEnd.toFixed(1)} ${yAftB.toFixed(1)} ` +
        `L ${xDeep.toFixed(1)} ${yDeep.toFixed(1)} L ${xDrop.toFixed(1)} ${ySill.toFixed(1)} Z`;
    });
    details = radomeSeam(0.21, 0.42, 0.88);
  }

  else if (p === 'airbus_a320') {
    // Airbus A318 (A320 family): fuller rounded Airbus radome + horizontal flat sill & clipped-aft 6th window
    const sn = buildSmoothVisorNose(0.58, 0.125, 0.30, 0.34, 0.50, 0.095, 0.74, 0.60, 0.050);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.130, 0.72);
    cockpit = buildFlushCockpit(0.30, 0.34, 0.50, 0.095, 0.145, 0.34, 0.73, 0.052, [
      { t: 0.48, b: 0.44 },
      { t: 0.59, b: 0.59 }
    ]);
    details = radomeSeam(0.18, 0.42, 0.88);
  }

  else if (p === 'douglas_dc9_717') {
    // Boeing 717 (MD-95) & Comac C909 (DC-9/MD-80 lineage): sleek double-angle Douglas nose + rectangular 6-pane glazing
    const sn = buildSmoothVisorNose(0.61, 0.080, 0.36, 0.35, 0.56, 0.105, 0.78, 0.48, 0.055);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.095, 0.76);
    cockpit = buildFlushCockpit(0.36, 0.35, 0.56, 0.105, 0.15, 0.35, 0.77, 0.008, [
      { t: 0.53, b: 0.49 },
      { t: 0.65, b: 0.65 }
    ]);
    details = radomeSeam(0.22, 0.44, 0.88);
  }

  else if (p === 'fokker_70_100') {
    // Fokker 70 / 100 (F28 lineage): slender gently-drooped Dutch nosecone + high-set flat-sill 6-pane flight deck
    const sn = buildSmoothVisorNose(0.62, 0.082, 0.35, 0.33, 0.55, 0.095, 0.77, 0.50, 0.055);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.092, 0.75);
    cockpit = buildFlushCockpit(0.35, 0.33, 0.55, 0.095, 0.14, 0.33, 0.76, 0.015, [
      { t: 0.52, b: 0.48 },
      { t: 0.64, b: 0.64 }
    ]);
    details = radomeSeam(0.21, 0.43, 0.88);
  }

  else if (p === 'bae_146') {
    // BAe 146 / Avro RJ: short blunt chubby nose on tall 11.68' fuselage + lower-set wide 6-pane wraparound windows
    const sn = buildSmoothVisorNose(0.62, 0.135, 0.25, 0.42, 0.46, 0.16, 0.76, 0.62, 0.048);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.140, 0.68);
    cockpit = buildFlushCockpit(0.25, 0.42, 0.46, 0.16, 0.205, 0.42, 0.70, 0.025, [
      { t: 0.43, b: 0.39 },
      { t: 0.55, b: 0.55 }
    ]);
    details = radomeSeam(0.15, 0.48, 0.89);
  }

  else if (p === 'dornier_328') {
    // Dornier 328JET: clean pointed-oval commuter nose + curved high-visibility 4-pane glazing
    const sn = buildSmoothVisorNose(0.60, 0.095, 0.32, 0.37, 0.54, 0.11, 0.78, 0.56, 0.055);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.105, 0.72);
    cockpit = buildFlushCockpit(0.32, 0.37, 0.54, 0.11, 0.155, 0.37, 0.75, 0.03, [
      { t: 0.52, b: 0.48 },
      { t: 0.63, b: 0.63 }
    ]);
    details = radomeSeam(0.19, 0.45, 0.88);
  }

  else if (p === 'ejet' || p === 'e195_e2') {
    // Embraer E-Jet (E170/175/190/195 E1 & E2): sculpted parabolic radome + clean 35° windshield & pentagonal aft pane
    const sn = buildSmoothVisorNose(0.58, 0.092, 0.33, 0.335, 0.53, 0.09, 0.76, 0.54, 0.055);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.110, 0.74);
    cockpit = buildFlushCockpit(0.33, 0.335, 0.53, 0.09, 0.135, 0.335, 0.73, 0.055, [
      { t: 0.50, b: 0.46 },
      { t: 0.61, b: 0.61 }
    ]);
    details = radomeSeam(0.20, 0.42, 0.88);
  }

  // =========================================================================
  // WIDEBODY NOSE PROFILES (PRESERVED FOR widebody.html)
  // =========================================================================
  else if (p === 'boeing_767_777') {
    const sn = buildSmoothVisorNose(0.57, 0.085, 0.36, 0.34, 0.56, 0.10, 0.78, 0.50, 0.050);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.105, 0.76);
    cockpit = buildFlushCockpit(0.36, 0.34, 0.56, 0.10, 0.145, 0.335, 0.75, 0.015, [
      { t: 0.52, b: 0.48 },
      { t: 0.63, b: 0.62 }
    ]);
    details = radomeSeam(0.22, 0.42, 0.88);
  }

  else if (p === 'boeing_787') {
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

    const yTop = humpCrownY + humpH * 0.26;
    const ySill = crownY + H * 0.08;
    const xBF = ox + nl * 0.43, xTF = ox + nl * 0.60, xEnd = ox + nl * 0.84;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} L ${xTF.toFixed(1)} ${yTop.toFixed(1)} L ${xEnd.toFixed(1)} ${(yTop + humpH * 0.05).toFixed(1)} L ${xEnd.toFixed(1)} ${(ySill - humpH * 0.04).toFixed(1)} Z" fill="${f}" stroke="${st}" stroke-width="0.75"/>` +
      `<line x1="${(ox + nl * 0.62).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.57).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.15" opacity="${mullOp}"/>` +
      `<line x1="${(ox + nl * 0.73).toFixed(1)}" y1="${(yTop + 0.5).toFixed(1)}" x2="${(ox + nl * 0.72).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.15" opacity="${mullOp}"/>`;
    details = radomeSeam(0.22, 0.36, 0.88);
  }

  else if (p === 'airbus_widebody') {
    const sn = buildSmoothVisorNose(0.58, 0.115, 0.31, 0.34, 0.52, 0.095, 0.75, 0.58, 0.050);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.125, 0.74);
    const glassCol = ac.banditMask ? (isLightSurface ? f : '#030917') : f;
    const maskStroke = ac.banditMask ? '#0f172a' : st;
    cockpit = buildFlushCockpit(0.31, 0.34, 0.52, 0.095, 0.145, 0.34, 0.73, 0.045, [
      { t: 0.49, b: 0.45 },
      { t: 0.60, b: 0.60 }
    ], glassCol, mull);
    if (ac.banditMask) cockpit = `<g stroke="${maskStroke}" stroke-width="1.35">${cockpit}</g>`;
    details = radomeSeam(0.18, 0.42, 0.88);
  }

  else if (p === 'airbus_a380') {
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
    const sn = buildSmoothVisorNose(0.61, 0.075, 0.36, 0.36, 0.57, 0.105, 0.78, 0.50, 0.052);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.095, 0.75);
    cockpit = buildFlushCockpit(0.36, 0.36, 0.57, 0.105, 0.15, 0.355, 0.76, 0.015, [
      { t: 0.53, b: 0.49 },
      { t: 0.65, b: 0.64 }
    ]);
    details = radomeSeam(0.22, 0.44, 0.88);
  }

  else if (p === 'lockheed_l1011') {
    const sn = buildSmoothVisorNose(0.62, 0.085, 0.34, 0.345, 0.56, 0.10, 0.80, 0.52, 0.055);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.095, 0.76);
    cockpit = buildFlushCockpit(0.34, 0.345, 0.56, 0.10, 0.145, 0.34, 0.76, 0.03, [
      { t: 0.52, b: 0.48 },
      { t: 0.64, b: 0.63 }
    ]);
    details = radomeSeam(0.21, 0.43, 0.88);
  }

  else {
    // A220-100 / A220-300: sleek continuous dolphin ogive + dark wraparound bandit-mask cockpit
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
      `L ${(ox + nl * 0.61).toFixed(1)} ${ySill.toFixed(1)} Z" fill="${glassCol}" stroke="${st}" stroke-width="0.78"/>` +
      `<line x1="${(ox + nl * 0.495).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.455).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.15" opacity="${mullOp}"/>` +
      `<line x1="${(ox + nl * 0.61).toFixed(1)}" y1="${(yTop + 0.4).toFixed(1)}" x2="${(ox + nl * 0.61).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.15" opacity="${mullOp}"/>`;
    details = radomeSeam(0.18, 0.39, 0.88);
  }

  // Family-specific tailcone details (clipped strictly inside fuselage outline)
  if (p === 'bae_146') {
    // Iconic BAe 146 split-petal tailcone airbrake seam
    const abX = fusTipX - tl * 0.38;
    details += `<line x1="${abX.toFixed(1)}" y1="${(crownY + H * 0.10).toFixed(1)}" x2="${abX.toFixed(1)}" y2="${(bellyY - H * 0.28).toFixed(1)}" stroke="${st}" stroke-width="0.75" opacity="0.5"/>`;
    details += `<line x1="${abX.toFixed(1)}" y1="${apuMidY.toFixed(1)}" x2="${fusTipX.toFixed(1)}" y2="${apuMidY.toFixed(1)}" stroke="${st}" stroke-width="0.7" opacity="0.55"/>`;
  } else if (p === 'douglas_dc9_717') {
    // Classic DC-9 / 717 flattened screwdriver tailcone seam
    details += `<line x1="${(fusTipX - tl * 0.22).toFixed(1)}" y1="${apuMidY.toFixed(1)}" x2="${fusTipX.toFixed(1)}" y2="${apuMidY.toFixed(1)}" stroke="${st}" stroke-width="0.8" opacity="0.55"/>`;
  }

  const d = `${noseUpper} ${tailAndBellyBack} ${noseLower}`;
  return { d, cockpit, details, tailTipY: apuMidY, fusTipX, tailStartX };
}

// =========================================================================
// FAMILY-SPECIFIC VERTICAL FIN, DORSAL FILLET, T-TAIL BULLET & TRIJET S-DUCT
// =========================================================================
function buildSideEmpennage(ctx) {
  const {
    ac, crownY, H, finH, finTopY, finTipPx, finRootLeadX, finRootTrailX,
    finTipLeadX, finTipTrailX, overallTailX, fusTipX, fuse, sweepDx, tl,
    s, theme, famCol, strokeCol, fillCol, isGhost
  } = ctx;

  const p = ac.noseProfile;
  const finFill = isGhost ? 'none' : (state.layers.livery && theme.livery ? theme.tailColor : famCol);
  const finOp = isGhost ? 1 : (state.layers.livery && theme.livery ? 0.92 : 0.80);

  // Family-specific dorsal fin extension length & curvature
  const is737 = p === 'boeing_737';
  const isFalcon = p === 'falcon_6x' || p === 'falcon_8x' || p === 'falcon_10x';
  const isDC9 = p === 'douglas_dc9_717';
  const dorsalExt = (is737 ? 11.2 : (p === 'airbus_a320' || p === 'a220' ? 6.2 : (isFalcon ? 5.6 : 4.8))) * s;
  const dorsalX = finRootLeadX - dorsalExt;

  // Seat fin base cleanly inside the fuselage crown (solid) or flush on crown (ghost) to eliminate any V-notch!
  const rootBaseY = isGhost ? (crownY + H * 0.04) : (crownY + H * 0.24);
  const trailSeatY = isGhost ? (crownY + H * 0.14) : Math.min(crownY + H * 0.34, fuse.tailTipY + H * 0.03);

  let finBehind = '';

  // 1. Vertical Tail Fin with authentic dorsal fillet & tip cap
  let finPath;
  if (is737) {
    // Iconic Boeing 737 long straight-sloped triangular dorsal fin fillet
    const kX = finRootLeadX + sweepDx * 0.20;
    const kY = crownY - finH * 0.20;
    finPath = `M ${dorsalX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `L ${(finRootLeadX - 1.2 * s).toFixed(1)} ${(crownY - finH * 0.075).toFixed(1)} ` +
      `L ${kX.toFixed(1)} ${kY.toFixed(1)} ` +
      `L ${finTipLeadX.toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${finTipTrailX.toFixed(1)} ${(finTopY + 0.4 * s).toFixed(1)} ` +
      `L ${finRootTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${dorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else if (isFalcon && ac.tailType !== 't-tail') {
    // Graceful Dassault swept fin with subtly sloped/rounded tip cap
    finPath = `M ${dorsalX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `Q ${(finRootLeadX - 0.8 * s).toFixed(1)} ${(crownY - 0.3 * s).toFixed(1)}, ${(finRootLeadX + sweepDx * 0.16).toFixed(1)} ${(crownY - finH * 0.16).toFixed(1)} ` +
      `L ${(finTipLeadX - 0.3 * s).toFixed(1)} ${(finTopY + 0.7 * s).toFixed(1)} ` +
      `Q ${finTipLeadX.toFixed(1)} ${finTopY.toFixed(1)}, ${(finTipLeadX + finTipPx * 0.35).toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${finTipTrailX.toFixed(1)} ${(finTopY + 0.9 * s).toFixed(1)} ` +
      `L ${finRootTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${dorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else {
    finPath = `M ${dorsalX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `Q ${(finRootLeadX - 0.7 * s).toFixed(1)} ${(crownY - 0.25 * s).toFixed(1)}, ${(finRootLeadX + sweepDx * 0.15).toFixed(1)} ${(crownY - finH * 0.15).toFixed(1)} ` +
      `L ${finTipLeadX.toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${finTipTrailX.toFixed(1)} ${(finTopY + (ac.tailType === 't-tail' ? 0 : 0.45 * s)).toFixed(1)} ` +
      `L ${finRootTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${dorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  }

  finBehind += `<path d="${finPath}" fill="${finFill}" fill-opacity="${finOp}" stroke="${strokeCol}" stroke-width="${isGhost ? 1.5 : 1.15}" ${isGhost ? 'stroke-dasharray="5,3"' : ''}/>`;
  if (!isGhost) {
    // Rudder hinge line
    const rudTopX = finTipTrailX - finTipPx * 0.30;
    const rudBotX = finRootTrailX - (finRootTrailX - finRootLeadX) * 0.26;
    finBehind += `<line x1="${rudTopX.toFixed(1)}" y1="${(finTopY + 1.2).toFixed(1)}" x2="${rudBotX.toFixed(1)}" y2="${(crownY - 0.5).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.78" opacity="0.52"/>`;
  }

  // 2. Tri-jet Dorsal #2 S-Duct (Falcon rear trijets OR wing-trijet L-1011/777 S-duct)
  const isWingTrijet = ac.engLayout === 'wing-trijet';
  const isWideSDuct = isWingTrijet && ac.centerEngMount === 's-duct';
  if (ac.tailType === 'trijet-cruciform') {
    // Sleek sculpted Dassault S-duct fairing flowing smoothly from dorsal intake into tapered center exhaust nozzle
    const intakeH = Math.min(H * 0.34, 2.65 * s);
    const intakeX = finRootLeadX - 2.6 * s;
    const nozR = Math.min(H * 0.15, 1.15 * s);
    const ductD = `M ${intakeX.toFixed(1)} ${(crownY - intakeH).toFixed(1)} ` +
      `C ${(intakeX + 3.2 * s).toFixed(1)} ${(crownY - intakeH * 1.04).toFixed(1)}, ${(finRootLeadX + 3.8 * s).toFixed(1)} ${(crownY - intakeH * 0.55).toFixed(1)}, ${(fusTipX - 3.0 * s).toFixed(1)} ${(fuse.tailTipY - nozR * 1.15).toFixed(1)} ` +
      `L ${fusTipX.toFixed(1)} ${(fuse.tailTipY - nozR).toFixed(1)} ` +
      `L ${fusTipX.toFixed(1)} ${(fuse.tailTipY + nozR).toFixed(1)} ` +
      `L ${(fusTipX - 4.0 * s).toFixed(1)} ${(crownY + H * 0.30).toFixed(1)} ` +
      `L ${intakeX.toFixed(1)} ${(crownY + 1.2).toFixed(1)} Z`;
    finBehind += `<path d="${ductD}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="1.1" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    if (!isGhost) {
      finBehind += `<ellipse cx="${intakeX.toFixed(1)}" cy="${(crownY - intakeH * 0.48).toFixed(1)}" rx="${(0.58 * s).toFixed(1)}" ry="${(intakeH * 0.44).toFixed(1)}" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="0.8"/>`;
    }
  } else if (isWideSDuct) {
    const intakeH = ac.nacOD * 0.86 * s;
    const intakeX = finRootLeadX - 4.8 * s;
    const nozHalf = ac.nacOD * 0.32 * s;
    finBehind += `<path d="M ${intakeX.toFixed(1)} ${(crownY - intakeH).toFixed(1)} C ${(intakeX + 5.0 * s).toFixed(1)} ${(crownY - intakeH).toFixed(1)}, ${(finRootLeadX + 4.0 * s).toFixed(1)} ${(crownY - intakeH * 0.20).toFixed(1)}, ${(fusTipX - 1.5 * s).toFixed(1)} ${(fuse.tailTipY - nozHalf * 1.05).toFixed(1)} L ${fusTipX.toFixed(1)} ${(fuse.tailTipY - nozHalf).toFixed(1)} L ${fusTipX.toFixed(1)} ${(fuse.tailTipY + nozHalf).toFixed(1)} L ${intakeX.toFixed(1)} ${(crownY + 0.8).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="1.15" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    if (!isGhost) {
      finBehind += `<ellipse cx="${intakeX.toFixed(1)}" cy="${(crownY - intakeH * 0.50).toFixed(1)}" rx="${(intakeH * 0.24).toFixed(1)}" ry="${(intakeH * 0.46).toFixed(1)}" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="0.85"/>`;
    }
  }

  // 3. Horizontal Stabilizer + Sculpted T-Tail Bullet Pod (drawn over fuselage/fin)
  let hStabFront = '';
  const drawAirfoilStab = (yLead, lX, tX, thick, dropAft = 0) => {
    const len = tX - lX;
    const hT = thick * s;
    const yTrail = yLead + dropAft;
    return `<path d="M ${lX.toFixed(1)} ${yLead.toFixed(1)} ` +
      `Q ${(lX + len * 0.26).toFixed(1)} ${(yLead - hT * 0.65).toFixed(1)}, ${tX.toFixed(1)} ${(yTrail - hT * 0.12).toFixed(1)} ` +
      `L ${tX.toFixed(1)} ${(yTrail + hT * 0.18).toFixed(1)} ` +
      `Q ${(lX + len * 0.28).toFixed(1)} ${(yLead + hT * 0.68).toFixed(1)}, ${lX.toFixed(1)} ${yLead.toFixed(1)} Z" ` +
      `fill="${isGhost ? 'none' : theme.wingFill}" stroke="${strokeCol}" stroke-width="1.05" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
  };

  if (ac.tailType === 't-tail') {
    // Sleek sculpted T-tail acorn/bullet fairing seated cleanly into fin tip + raked horizontal tailplane
    const fwdOver = (isDC9 || p === 'bae_146' ? 2.8 : 2.0) * s;
    const bLead = finTipLeadX - fwdOver;
    const bTrail = Math.min(overallTailX, finTipTrailX + 1.4 * s);
    const bH = (isDC9 || p === 'bae_146' ? 1.10 : 0.88) * s;
    const bY = finTopY + bH * 0.48;
    const bulletD = `M ${bLead.toFixed(1)} ${bY.toFixed(1)} ` +
      `C ${bLead.toFixed(1)} ${(bY - bH * 0.84).toFixed(1)}, ${(bLead + (bTrail - bLead) * 0.28).toFixed(1)} ${(bY - bH * 0.88).toFixed(1)}, ${(bLead + (bTrail - bLead) * 0.56).toFixed(1)} ${(bY - bH * 0.56).toFixed(1)} ` +
      `L ${bTrail.toFixed(1)} ${(bY - bH * 0.10).toFixed(1)} ` +
      `L ${bTrail.toFixed(1)} ${(bY + bH * 0.20).toFixed(1)} ` +
      `C ${(bLead + (bTrail - bLead) * 0.45).toFixed(1)} ${(bY + bH * 0.65).toFixed(1)}, ${bLead.toFixed(1)} ${(bY + bH * 0.62).toFixed(1)}, ${bLead.toFixed(1)} ${bY.toFixed(1)} Z`;
    hStabFront += `<path d="${bulletD}" fill="${isGhost ? 'none' : fillCol}" stroke="${strokeCol}" stroke-width="0.98" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    const stabLeadX = finTipLeadX - 0.5 * s;
    const stabDrop = (isDC9 ? 0.85 : 0.55) * s;
    hStabFront += drawAirfoilStab(bY + 0.12 * s, stabLeadX, overallTailX, 0.82, stabDrop);
  } else if (ac.tailType === 'cruciform' || ac.tailType === 'trijet-cruciform') {
    const frac = ac.tailType === 'trijet-cruciform' ? 0.30 : 0.36;
    const hY = crownY - finH * frac;
    const fLead = finRootLeadX + sweepDx * frac;
    const fTrail = finRootTrailX + (finTipTrailX - finRootTrailX) * frac;
    hStabFront += drawAirfoilStab(hY, fLead - 1.2 * s, Math.min(overallTailX, fTrail + 2.0 * s), 1.0, -0.45 * s);
  } else {
    // Conventional fuselage-mounted stabilizer with subtle positive dihedral rise aft
    const stabY = fuse.tailTipY + H * 0.03;
    hStabFront += drawAirfoilStab(stabY, fusTipX - tl * 0.48, overallTailX, 1.12, -0.75 * s);
  }

  // Trijet tailcone exhaust nozzle plug on Falcon trijets (drawn over fuselage tip!)
  if (!isGhost && ac.tailType === 'trijet-cruciform') {
    const nozR = Math.min(H * 0.145, 1.12 * s);
    const nozL = 1.6 * s;
    hStabFront += `<path d="M ${fusTipX.toFixed(1)} ${(fuse.tailTipY - nozR).toFixed(1)} L ${(fusTipX + nozL).toFixed(1)} ${(fuse.tailTipY - nozR * 0.70).toFixed(1)} L ${(fusTipX + nozL).toFixed(1)} ${(fuse.tailTipY + nozR * 0.70).toFixed(1)} L ${fusTipX.toFixed(1)} ${(fuse.tailTipY + nozR).toFixed(1)} Z" fill="#64748b" fill-opacity="0.75" stroke="${strokeCol}" stroke-width="0.85"/>`;
  }

  return { finBehind, hStabFront };
}

// =========================================================================
// TOP-DOWN PLANFORM FUSELAGE & FAMILY-SPECIFIC COCKPIT GLAZING
// =========================================================================
function buildTopFuselageAndNose(ac, ox, cy, s, theme, isGhost, strokeCol, fillCol) {
  const fusL = calcFusLen(ac) * s;
  const halfW = (ac.fusW * s) / 2;
  const nl = ac.noseLen * s;
  const tl = ac.tailLen * s;
  const fusTipX = ox + fusL;
  const p = ac.noseProfile;

  let tipR = 0.32, c2 = 0.56;
  if (p === 'crj' || p === 'airbus_a320' || p === 'bae_146' || p === 'airbus_widebody' || p === 'airbus_a380') { tipR = 0.40; c2 = 0.46; }
  else if (p === 'falcon_6x' || p === 'falcon_8x' || p === 'falcon_10x') { tipR = 0.27; c2 = 0.60; }
  else if (p === 'praetor' || p === 'erj145' || p === 'boeing_737' || p === 'boeing_747' || p === 'gulf_g280') { tipR = 0.27; c2 = 0.58; }
  else if (p === 'ejet' || p === 'e195_e2' || p === 'a220' || p === 'douglas_dc9_717' || p === 'fokker_70_100' || p === 'dornier_328' || p === 'boeing_767_777' || p === 'boeing_787' || p === 'mcdonnell_dc10_md11' || p === 'lockheed_l1011') { tipR = 0.34; c2 = 0.52; }

  const tailTipW = p === 'bae_146' ? 0.14 : (p === 'douglas_dc9_717' ? 0.11 : 0.08);
  const d = `M ${ox.toFixed(1)} ${cy.toFixed(1)} ` +
    `C ${ox.toFixed(1)} ${(cy - halfW * tipR).toFixed(1)}, ${(ox + nl * c2).toFixed(1)} ${(cy - halfW).toFixed(1)}, ${(ox + nl).toFixed(1)} ${(cy - halfW).toFixed(1)} ` +
    `L ${(fusTipX - tl).toFixed(1)} ${(cy - halfW).toFixed(1)} ` +
    `C ${(fusTipX - tl * 0.40).toFixed(1)} ${(cy - halfW).toFixed(1)}, ${(fusTipX - tl * 0.10).toFixed(1)} ${(cy - halfW * 0.22).toFixed(1)}, ${fusTipX.toFixed(1)} ${(cy - halfW * tailTipW).toFixed(1)} ` +
    `L ${fusTipX.toFixed(1)} ${(cy + halfW * tailTipW).toFixed(1)} ` +
    `C ${(fusTipX - tl * 0.10).toFixed(1)} ${(cy + halfW * 0.22).toFixed(1)}, ${(fusTipX - tl * 0.40).toFixed(1)} ${(cy + halfW).toFixed(1)}, ${(fusTipX - tl).toFixed(1)} ${(cy + halfW).toFixed(1)} ` +
    `L ${(ox + nl).toFixed(1)} ${(cy + halfW).toFixed(1)} ` +
    `C ${(ox + nl * c2).toFixed(1)} ${(cy + halfW).toFixed(1)}, ${ox.toFixed(1)} ${(cy + halfW * tipR).toFixed(1)}, ${ox.toFixed(1)} ${cy.toFixed(1)} Z`;

  let svg = `<path d="${d}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${isGhost ? 1.6 : 1.3}" ${isGhost ? 'stroke-dasharray="5,3"' : ''}/>`;
  if (!isGhost) {
    const isSmoothWrap = p === 'gulf_g7' || p === 'gulf_g8' || p === 'a220' || p === 'boeing_787';
    const isBlunt = p === 'crj' || p === 'bae_146' || p === 'airbus_a320';
    const gx = ox + nl * (isBlunt ? 0.34 : 0.42);
    const gw = nl * (isSmoothWrap ? 0.24 : 0.20);
    if (isSmoothWrap) {
      svg += `<path d="M ${(gx + gw).toFixed(1)} ${(cy - halfW * 0.70).toFixed(1)} Q ${gx.toFixed(1)} ${cy.toFixed(1)}, ${(gx + gw).toFixed(1)} ${(cy + halfW * 0.70).toFixed(1)} L ${(gx + gw * 1.48).toFixed(1)} ${(cy + halfW * 0.76).toFixed(1)} Q ${(gx + gw * 0.62).toFixed(1)} ${cy.toFixed(1)}, ${(gx + gw * 1.48).toFixed(1)} ${(cy - halfW * 0.76).toFixed(1)} Z" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="0.65"/>`;
    } else {
      // Crisp angular V-windshield glazing (Boeing / Falcon / DC-9 / CRJ / ERJ / E-Jet / Airbus)
      svg += `<path d="M ${gx.toFixed(1)} ${cy.toFixed(1)} L ${(gx + gw * 0.85).toFixed(1)} ${(cy - halfW * 0.68).toFixed(1)} L ${(gx + gw * 1.42).toFixed(1)} ${(cy - halfW * 0.74).toFixed(1)} L ${(gx + gw * 0.65).toFixed(1)} ${cy.toFixed(1)} L ${(gx + gw * 1.42).toFixed(1)} ${(cy + halfW * 0.74).toFixed(1)} L ${(gx + gw * 0.85).toFixed(1)} ${(cy + halfW * 0.68).toFixed(1)} Z" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="0.65"/>`;
    }
  }
  return svg;
}
