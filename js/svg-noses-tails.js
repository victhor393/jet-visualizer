'use strict';

// =========================================================================
// FAMILY-SPECIFIC SIDE & TOP-DOWN FUSELAGE, NOSE, TAILCONE & EMPENNAGE LOFTS
// Calibrated directly against real 3-view drawings across all 17 regional/
// bizjet families + all 7 widebody families.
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

  const isWidebody = p === 'boeing_747' || p === 'boeing_767_777' || p === 'boeing_787' ||
    p === 'airbus_widebody' || p === 'airbus_a380' || p === 'mcdonnell_dc10_md11' || p === 'lockheed_l1011';
  const isFalconTri = ac.tailType === 'trijet-cruciform';
  const isFalconTwin = (p === 'falcon_6x' || p === 'falcon_8x') && !isFalconTri;
  const isRearTtail = !ac.isUnderwing && ac.tailType === 't-tail';

  // Tailcone vertical exit, upper crown taper, and long aerodynamic belly sweep
  // Real 3-views show the belly begins sweeping upward right behind the wing trailing edge
  // (~1.35-1.55× tailLen ahead of fusTipX), NOT abruptly in the last 12 ft!
  let apuFrac = ac.isUnderwing ? 0.175 : 0.28;
  let apuHalfFrac = 0.036;
  let upperDropHold = 0.58;
  let bellyExtMult = ac.isUnderwing ? 0.36 : 0.50; // extra forward extension of belly upsweep in units of tl
  let bellyLiftCtrl = 0.24; // upward pull on aft belly cubic control point

  if (isFalconTri) {
    // Falcon 900 / 7X / 8X: streamlined aft boat-tail tapering to center #2 exhaust ring
    apuFrac = 0.42; apuHalfFrac = 0.115; upperDropHold = 0.44; bellyExtMult = 0.58; bellyLiftCtrl = 0.26;
  } else if (isFalconTwin) {
    // Falcon 2000EX / 6X: sleek tapered boat-tail under cruciform fin
    apuFrac = 0.36; apuHalfFrac = 0.055; upperDropHold = 0.46; bellyExtMult = 0.56; bellyLiftCtrl = 0.25;
  } else if (p === 'gulf_classic' || p === 'gulf_g280' || p === 'gulf_g7' || p === 'gulf_g8') {
    // Gulfstream: long graceful convex belly sweep starting behind wing TE up to slender tailcone
    apuFrac = 0.27; apuHalfFrac = 0.040; upperDropHold = 0.40; bellyExtMult = 0.62; bellyLiftCtrl = 0.22;
  } else if (p === 'falcon_10x') {
    apuFrac = 0.26; apuHalfFrac = 0.042; upperDropHold = 0.42; bellyExtMult = 0.58; bellyLiftCtrl = 0.22;
  } else if (p === 'crj') {
    apuFrac = 0.28; apuHalfFrac = 0.050; upperDropHold = 0.44; bellyExtMult = 0.56; bellyLiftCtrl = 0.22;
  } else if (p === 'erj145' || p === 'praetor') {
    apuFrac = 0.26; apuHalfFrac = 0.044; upperDropHold = 0.42; bellyExtMult = 0.58; bellyLiftCtrl = 0.22;
  } else if (p === 'douglas_dc9_717' || p === 'fokker_70_100') {
    // DC-9 / 717 / C909 / Fokker: distinctive long lower tailcone sweep into flattened aft tailcone
    apuFrac = 0.28; apuHalfFrac = 0.068; upperDropHold = 0.46; bellyExtMult = 0.54; bellyLiftCtrl = 0.20;
  } else if (p === 'bae_146') {
    // BAe 146 / Avro RJ: broad blunt vertical split-petal airbrake tailcone
    apuFrac = 0.27; apuHalfFrac = 0.095; upperDropHold = 0.50; bellyExtMult = 0.48; bellyLiftCtrl = 0.20;
  } else if (p === 'dornier_328') {
    // Dornier 328JET: pointed protruding aft tailcone under T-tail
    apuFrac = 0.25; apuHalfFrac = 0.042; upperDropHold = 0.52; bellyExtMult = 0.48; bellyLiftCtrl = 0.22;
  } else if (p === 'boeing_737') {
    apuFrac = 0.165; apuHalfFrac = 0.036; upperDropHold = 0.72; bellyExtMult = 0.36; bellyLiftCtrl = 0.18;
  } else if (p === 'airbus_a320') {
    apuFrac = 0.175; apuHalfFrac = 0.044; upperDropHold = 0.70; bellyExtMult = 0.36; bellyLiftCtrl = 0.18;
  } else if (p === 'ejet' || p === 'e195_e2' || p === 'a220') {
    apuFrac = 0.185; apuHalfFrac = 0.036; upperDropHold = 0.66; bellyExtMult = 0.40; bellyLiftCtrl = 0.19;
  } else if (isWidebody) {
    apuFrac = 0.21; apuHalfFrac = 0.040; upperDropHold = 0.72; bellyExtMult = 0.28; bellyLiftCtrl = 0.18;
  }

  const apuMidY = crownY + H * apuFrac;
  const apuHalfH = H * apuHalfFrac;
  const bellySweepX = Math.max(ox + nl * 1.15, tailStartX - tl * bellyExtMult);
  const bellySpan = fusTipX - bellySweepX;

  const f = theme.winFill;
  const st = theme.fuseStroke;
  const isLightSurface = theme.livery || theme.fuseFill === '#ffffff' || theme.fuseFill === '#f8fafc';
  const mull = isLightSurface ? theme.fuseFill : theme.fuseStroke;
  const mullOp = isLightSurface ? '0.95' : '0.78';

  // Upper spine flows into tailcone; lower belly sweeps gradually & gracefully from behind the wing
  const tailAndBellyBack = [
    `L ${tailStartX.toFixed(1)} ${crownY.toFixed(1)}`,
    `C ${(tailStartX + tl * upperDropHold).toFixed(1)} ${crownY.toFixed(1)}, ${(fusTipX - tl * 0.22).toFixed(1)} ${(apuMidY - apuHalfH - H * 0.025).toFixed(1)}, ${fusTipX.toFixed(1)} ${(apuMidY - apuHalfH).toFixed(1)}`,
    `L ${fusTipX.toFixed(1)} ${(apuMidY + apuHalfH).toFixed(1)}`,
    `C ${(fusTipX - bellySpan * 0.34).toFixed(1)} ${(apuMidY + apuHalfH + H * bellyLiftCtrl).toFixed(1)}, ${(bellySweepX + bellySpan * 0.38).toFixed(1)} ${bellyY.toFixed(1)}, ${bellySweepX.toFixed(1)} ${bellyY.toFixed(1)}`
  ].join(' ');

  // Aerodynamic lower chin: mathematically G1-smooth vertical tangent at x = ox (tipDnX = 0!)
  // so noses are sleek & streamlined without any pointy paper-airplane beak corner!
  const buildChin = (tipY, tipDnR = 0.056, chinStartF = 0.96, bellyPullF = 0.44) =>
    `L ${(ox + nl * chinStartF).toFixed(1)} ${bellyY.toFixed(1)} ` +
    `C ${(ox + nl * (chinStartF * bellyPullF)).toFixed(1)} ${bellyY.toFixed(1)}, ${ox.toFixed(1)} ${(tipY + H * tipDnR).toFixed(1)}, ${ox.toFixed(1)} ${tipY.toFixed(1)} Z`;

  // Strictly convex G1-continuous aerodynamic ogive (Gulfstream G500/600/650/700, A220, 787)
  const buildContinuousOgive = (tipFrac, tipUpR, jx, jy, midSlope, crownX) => {
    const tipY = crownY + H * tipFrac;
    const c2x = jx * 0.46;
    const c2y = jy + midSlope * (jx - c2x);
    const d1x = jx + (crownX - jx) * 0.36;
    const d1y = Math.max(0.015, jy - midSlope * (d1x - jx));
    const d2x = jx + (crownX - jx) * 0.72;
    const upper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * tipUpR).toFixed(1)}, ${(ox + nl * c2x).toFixed(1)} ${(crownY + H * c2y).toFixed(1)}, ${(ox + nl * jx).toFixed(1)} ${(crownY + H * jy).toFixed(1)} ` +
      `C ${(ox + nl * d1x).toFixed(1)} ${(crownY + H * d1y).toFixed(1)}, ${(ox + nl * d2x).toFixed(1)} ${crownY.toFixed(1)}, ${(ox + nl * crownX).toFixed(1)} ${crownY.toFixed(1)} ` +
      `L ${(ox + nl).toFixed(1)} ${crownY.toFixed(1)}`;
    return { tipY, upper };
  };

  // Reference-calibrated stepped/filleted visor nose:
  // Pure convex G1-smooth radome dome (vertical tangent at x = ox, zero beak & zero duck-bill wave!)
  // flowing cleanly through a subtle fillet into the raked windshield and radiused forehead brow.
  const buildVisorNose = (tipFrac, tipUpR, ws0x, ws0y, ws1x, ws1y, crownX = 0.88, radC2F = 0.40, radC2Lift = 0.38, filletF = 0.044) => {
    const tipY = crownY + H * tipFrac;
    const wsDx = ws1x - ws0x;
    const wsDy = ws0y - ws1y;
    const wsSlope = wsDy / wsDx;
    const f0x = ws0x - filletF;
    const f0y = ws0y + (tipFrac - ws0y) * (filletF / ws0x) * 0.78;
    const f1x = ws0x + filletF * 0.72;
    const f1y = ws0y - wsSlope * (filletF * 0.72);
    const radC2x = f0x * radC2F;
    const radC2y = f0y + (tipFrac - f0y) * radC2Lift;
    const browRun = Math.min((crownX - ws1x) * 0.44, 0.12);
    const b1x = ws1x + browRun;
    const b1y = Math.max(0.0, ws1y - wsSlope * browRun * 0.65);
    const upper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * tipUpR).toFixed(1)}, ${(ox + nl * radC2x).toFixed(1)} ${(crownY + H * radC2y).toFixed(1)}, ${(ox + nl * f0x).toFixed(1)} ${(crownY + H * f0y).toFixed(1)} ` +
      `Q ${(ox + nl * ws0x).toFixed(1)} ${(crownY + H * ws0y).toFixed(1)}, ${(ox + nl * f1x).toFixed(1)} ${(crownY + H * f1y).toFixed(1)} ` +
      `L ${(ox + nl * ws1x).toFixed(1)} ${(crownY + H * ws1y).toFixed(1)} ` +
      `C ${(ox + nl * b1x).toFixed(1)} ${(crownY + H * b1y).toFixed(1)}, ${(ox + nl * (crownX - 0.06)).toFixed(1)} ${crownY.toFixed(1)}, ${(ox + nl * crownX).toFixed(1)} ${crownY.toFixed(1)} ` +
      `L ${(ox + nl).toFixed(1)} ${crownY.toFixed(1)}`;
    return { tipY, upper };
  };

  // Compact, razor-crisp multi-pane cockpit glazing inset cleanly INSIDE the fuselage nose skin
  const buildRefCockpit = (ws0x, ws0y, ws1x, ws1y, topF, sillF, endX, aftKickF, mullXs, glassFill = f, mullCol = mull, customFn = null) => {
    const inset = 0.032;
    const tBot = (ws0y - sillF) / (ws0y - ws1y);
    const tTop = (ws0y - topF) / (ws0y - ws1y);
    const xBotF = ox + nl * (ws0x + (ws1x - ws0x) * tBot + inset);
    const xTopF = ox + nl * (ws0x + (ws1x - ws0x) * tTop + inset);
    const xEnd = ox + nl * endX;
    const yTop = crownY + H * topF;
    const ySill = crownY + H * sillF;

    let pathD;
    if (customFn) {
      pathD = customFn(xBotF, xTopF, xEnd, yTop, ySill);
    } else {
      const yAftBot = ySill - H * aftKickF;
      const xKickStart = aftKickF > 0.006 ? (ox + nl * (endX - 0.080)) : xEnd;
      pathD = `M ${xBotF.toFixed(1)} ${ySill.toFixed(1)} ` +
        `L ${xTopF.toFixed(1)} ${yTop.toFixed(1)} ` +
        `L ${(xEnd - nl * 0.012).toFixed(1)} ${(yTop + H * 0.006).toFixed(1)} ` +
        `L ${xEnd.toFixed(1)} ${yAftBot.toFixed(1)} ` +
        (aftKickF > 0.006 ? `L ${xKickStart.toFixed(1)} ${ySill.toFixed(1)} ` : '') +
        `Z`;
    }
    let g = `<path d="${pathD}" fill="${glassFill}" stroke="${st}" stroke-width="0.68"/>`;
    for (const mx of mullXs) {
      const xT = ox + nl * mx.t;
      const xB = ox + nl * mx.b;
      const yB = mx.yB !== undefined ? (crownY + H * mx.yB) : ySill;
      g += `<line x1="${xT.toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${xB.toFixed(1)}" y2="${yB.toFixed(1)}" stroke="${mullCol}" stroke-width="0.92" opacity="${mullOp}"/>`;
    }
    return g;
  };

  const radomeSeam = (frac, topFrac, botFrac) => {
    const sx = ox + nl * frac;
    const yT = crownY + H * topFrac;
    const yB = crownY + H * botFrac;
    return `<path d="M ${sx.toFixed(1)} ${yT.toFixed(1)} Q ${(sx + 1.4).toFixed(1)} ${((yT + yB) / 2).toFixed(1)}, ${(sx + 0.3).toFixed(1)} ${yB.toFixed(1)}" fill="none" stroke="${st}" stroke-width="0.58" opacity="0.28"/>`;
  };

  let noseUpper = '';
  let noseLower = '';
  let cockpit = '';
  let details = '';

  // =========================================================================
  // REGIONAL & BUSINESS JET NOSE PROFILES (17 FAMILIES — 3-VIEW CALIBRATED)
  // =========================================================================
  if (p === 'gulf_classic') {
    // Gulfstream G-IV / G-V / G550: sleek G1-smooth low-tipped nose + subtle brow + slender 3-pane glass
    const sn = buildVisorNose(0.66, 0.056, 0.39, 0.36, 0.61, 0.120, 0.90, 0.40, 0.42, 0.056);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.062, 0.98, 0.44);
    cockpit = buildRefCockpit(0.39, 0.36, 0.61, 0.120, 0.185, 0.330, 0.80, 0.015, [
      { t: 0.61, b: 0.56 },
      { t: 0.71, b: 0.70 }
    ]);
    details = radomeSeam(0.24, 0.47, 0.89);
  }

  else if (p === 'gulf_g280') {
    // Gulfstream G280 / G2800: slender pointed radome + clean trapezoid 3-pane side glass
    const sn = buildVisorNose(0.66, 0.054, 0.37, 0.37, 0.58, 0.120, 0.86, 0.40, 0.40, 0.048);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.060, 0.95, 0.44);
    cockpit = buildRefCockpit(0.37, 0.37, 0.58, 0.120, 0.185, 0.335, 0.78, 0.022, [
      { t: 0.58, b: 0.54 },
      { t: 0.69, b: 0.68 }
    ]);
    details = radomeSeam(0.23, 0.47, 0.89);
  }

  else if (p === 'gulf_g7' || p === 'gulf_g8') {
    // Modern Gulfstream Symmetry (G500/G600/G650/G700/G800): razor-sleek unbroken low-tipped ogive + inset wraparound glass
    const og = buildContinuousOgive(0.67, 0.050, 0.34, 0.31, 0.84, 0.94);
    noseUpper = og.upper;
    noseLower = buildChin(og.tipY, 0.056, 1.00, 0.45);
    const yTop = crownY + H * 0.195;
    const ySill = crownY + H * 0.325;
    const xBF = ox + nl * 0.40, xTF = ox + nl * 0.58, xEnd = ox + nl * 0.80;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} ` +
      `Q ${(ox + nl * 0.48).toFixed(1)} ${(yTop + H * 0.022).toFixed(1)}, ${xTF.toFixed(1)} ${yTop.toFixed(1)} ` +
      `L ${(xEnd - nl * 0.04).toFixed(1)} ${yTop.toFixed(1)} ` +
      `Q ${(xEnd + nl * 0.008).toFixed(1)} ${(yTop + H * 0.02).toFixed(1)}, ${xEnd.toFixed(1)} ${(ySill - H * 0.032).toFixed(1)} ` +
      `Q ${(xEnd - nl * 0.015).toFixed(1)} ${ySill.toFixed(1)}, ${(xEnd - nl * 0.05).toFixed(1)} ${ySill.toFixed(1)} Z" fill="${f}" stroke="${st}" stroke-width="0.68"/>` +
      `<line x1="${(ox + nl * 0.61).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.57).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="0.98" opacity="${mullOp}"/>`;
    details = radomeSeam(0.24, 0.45, 0.89);
  }

  else if (p === 'falcon_8x') {
    // Falcon 900 / 2000 / 7X / 8X: iconic Mirage-heritage needle cone + compact stepped Dassault windshield
    const sn = buildVisorNose(0.68, 0.046, 0.42, 0.38, 0.61, 0.130, 0.88, 0.42, 0.36, 0.042);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.052, 0.98, 0.45);
    cockpit = buildRefCockpit(0.42, 0.38, 0.61, 0.130, 0.195, 0.335, 0.79, 0.015, [
      { t: 0.62, b: 0.58 },
      { t: 0.71, b: 0.70 }
    ]);
    details = radomeSeam(0.26, 0.49, 0.89);
  }

  else if (p === 'falcon_6x') {
    // Falcon 6X: sleek sculpted conical radome + compact swept 3-pane visor + signature skylight accent
    const sn = buildVisorNose(0.66, 0.050, 0.40, 0.365, 0.61, 0.120, 0.88, 0.41, 0.38, 0.048);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.056, 0.96, 0.44);
    cockpit = buildRefCockpit(0.40, 0.365, 0.61, 0.120, 0.185, 0.325, 0.78, 0.020, [
      { t: 0.61, b: 0.57 },
      { t: 0.70, b: 0.69 }
    ]);
    details = radomeSeam(0.24, 0.47, 0.89) +
      `<line x1="${(ox + nl * 0.94).toFixed(1)}" y1="${(crownY + 1.0).toFixed(1)}" x2="${(ox + nl * 1.08).toFixed(1)}" y2="${(crownY + 1.0).toFixed(1)}" stroke="${theme.accent}" stroke-width="1.6" opacity="0.80"/>`;
  }

  else if (p === 'falcon_10x') {
    // Falcon 10X: long pointed fighter-sleek radome + swept Rafale-inspired compact dark visor
    const sn = buildVisorNose(0.66, 0.048, 0.42, 0.36, 0.63, 0.115, 0.90, 0.41, 0.38, 0.050);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.054, 0.98, 0.45);
    const glassCol = isLightSurface ? f : '#030917';
    cockpit = buildRefCockpit(0.42, 0.36, 0.63, 0.115, 0.180, 0.315, 0.80, 0.038, [
      { t: 0.63, b: 0.58 },
      { t: 0.72, b: 0.70 }
    ], glassCol, mull);
    details = radomeSeam(0.25, 0.47, 0.89);
  }

  else if (p === 'praetor') {
    // Embraer Praetor 600 / ERJ-550: super sleek low-tipped shark nose + swept compact visor
    const sn = buildVisorNose(0.71, 0.044, 0.40, 0.38, 0.61, 0.125, 0.87, 0.42, 0.36, 0.046);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.048, 0.96, 0.45);
    cockpit = buildRefCockpit(0.40, 0.38, 0.61, 0.125, 0.190, 0.330, 0.77, 0.038, [
      { t: 0.60, b: 0.56 },
      { t: 0.69, b: 0.68 }
    ]);
    details = radomeSeam(0.24, 0.50, 0.90);
  }

  else if (p === 'erj145') {
    // Embraer ERJ-135 / 140 / 145: unmistakable ultra-low needle-pointed dart nose + compact steep windshield
    const sn = buildVisorNose(0.73, 0.042, 0.43, 0.39, 0.61, 0.130, 0.86, 0.42, 0.34, 0.040);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.044, 0.96, 0.46);
    cockpit = buildRefCockpit(0.43, 0.39, 0.61, 0.130, 0.195, 0.340, 0.76, 0.018, [
      { t: 0.61, b: 0.57 },
      { t: 0.69, b: 0.69 }
    ]);
    details = radomeSeam(0.25, 0.52, 0.91);
  }

  else if (p === 'crj') {
    // Bombardier CRJ100-1000: sharp conical Challenger radome + crisp flat windshield + rectangular side pane
    const sn = buildVisorNose(0.66, 0.058, 0.35, 0.39, 0.54, 0.125, 0.76, 0.40, 0.40, 0.036);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.066, 0.88, 0.42);
    cockpit = buildRefCockpit(0.35, 0.39, 0.54, 0.125, 0.195, 0.340, 0.73, 0.008, [
      { t: 0.54, b: 0.50 },
      { t: 0.64, b: 0.64 }
    ]);
    details = radomeSeam(0.21, 0.48, 0.89);
  }

  else if (p === 'boeing_737') {
    // Boeing 737-600: iconic sharp pointed conical 737 nose + compact Boeing V-sill 3-visible-pane glazing
    const sn = buildVisorNose(0.63, 0.054, 0.36, 0.365, 0.55, 0.125, 0.80, 0.40, 0.38, 0.034);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.068, 0.90, 0.42);
    cockpit = buildRefCockpit(0.36, 0.365, 0.55, 0.125, 0.202, 0.324, 0.74, 0, [
      { t: 0.54, b: 0.50, yB: 0.324 },
      { t: 0.64, b: 0.63, yB: 0.352 }
    ], f, mull, (xBotF, xTopF, xEnd, yTop, ySill) => {
      const xDrop = ox + nl * 0.52;
      const xDeep = ox + nl * 0.64;
      const yDeep = ySill + H * 0.028;
      const yAftB = ySill + H * 0.008;
      return `M ${xBotF.toFixed(1)} ${ySill.toFixed(1)} L ${xTopF.toFixed(1)} ${yTop.toFixed(1)} ` +
        `L ${(xEnd - nl * 0.015).toFixed(1)} ${(yTop + H * 0.008).toFixed(1)} L ${xEnd.toFixed(1)} ${yAftB.toFixed(1)} ` +
        `L ${xDeep.toFixed(1)} ${yDeep.toFixed(1)} L ${xDrop.toFixed(1)} ${ySill.toFixed(1)} Z`;
    });
    details = radomeSeam(0.22, 0.46, 0.89);
  }

  else if (p === 'airbus_a320') {
    // Airbus A318: fuller rounded Airbus radome + horizontal flat sill & iconic 45° chamfered aft corner
    const sn = buildVisorNose(0.62, 0.095, 0.30, 0.37, 0.50, 0.120, 0.76, 0.44, 0.44, 0.042);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.100, 0.88, 0.40);
    cockpit = buildRefCockpit(0.30, 0.37, 0.50, 0.120, 0.195, 0.325, 0.71, 0.046, [
      { t: 0.49, b: 0.46 },
      { t: 0.59, b: 0.59 }
    ]);
    details = radomeSeam(0.19, 0.45, 0.89);
  }

  else if (p === 'douglas_dc9_717') {
    // Boeing 717 (MD-95) & Comac C909: sleek Douglas pointed-oval nose + compact high-set 3-pane cockpit
    const sn = buildVisorNose(0.65, 0.062, 0.37, 0.365, 0.56, 0.130, 0.82, 0.40, 0.42, 0.042);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.072, 0.92, 0.42);
    cockpit = buildRefCockpit(0.37, 0.365, 0.56, 0.130, 0.195, 0.330, 0.75, 0.008, [
      { t: 0.56, b: 0.52 },
      { t: 0.65, b: 0.65 }
    ]);
    details = radomeSeam(0.23, 0.47, 0.89);
  }

  else if (p === 'fokker_70_100') {
    // Fokker 70 / 100: slender gently-drooped F28 nose + compact flat-sill flight deck
    const sn = buildVisorNose(0.66, 0.060, 0.37, 0.355, 0.56, 0.125, 0.82, 0.40, 0.40, 0.044);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.068, 0.92, 0.42);
    cockpit = buildRefCockpit(0.37, 0.355, 0.56, 0.125, 0.190, 0.325, 0.74, 0.012, [
      { t: 0.56, b: 0.52 },
      { t: 0.65, b: 0.65 }
    ]);
    details = radomeSeam(0.22, 0.47, 0.89);
  }

  else if (p === 'bae_146') {
    // BAe 146 / Avro RJ (calibrated directly to bae_146_200.png):
    // Sleek low-tipped sloping nose + compact arched 3-pane cockpit right ahead of L1
    const sn = buildVisorNose(0.68, 0.056, 0.34, 0.39, 0.56, 0.130, 0.84, 0.40, 0.38, 0.050);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.062, 0.90, 0.44);
    cockpit = buildRefCockpit(0.34, 0.39, 0.56, 0.130, 0.205, 0.335, 0.71, 0.020, [
      { t: 0.53, b: 0.49 },
      { t: 0.62, b: 0.62 }
    ]);
    details = radomeSeam(0.20, 0.49, 0.90);
  }

  else if (p === 'dornier_328') {
    // Dornier 328JET (calibrated to dornier_328jet.jpeg): low-slung pointed nose + flat chin + steep crisp windshield
    const sn = buildVisorNose(0.73, 0.050, 0.35, 0.39, 0.55, 0.125, 0.80, 0.40, 0.36, 0.038);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.052, 0.88, 0.44);
    cockpit = buildRefCockpit(0.35, 0.39, 0.55, 0.125, 0.195, 0.340, 0.72, 0.022, [
      { t: 0.54, b: 0.50 },
      { t: 0.63, b: 0.63 }
    ]);
    details = radomeSeam(0.21, 0.52, 0.91);
  }

  else if (p === 'ejet' || p === 'e195_e2') {
    // Embraer E-Jet (E170/175/190/195 E1 & E2): sleek pointed parabolic nose + smooth brow + compact dark visor
    const sn = buildVisorNose(0.65, 0.058, 0.35, 0.35, 0.57, 0.115, 0.84, 0.40, 0.40, 0.054);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.068, 0.94, 0.44);
    cockpit = buildRefCockpit(0.35, 0.35, 0.57, 0.115, 0.198, 0.325, 0.73, 0.042, [
      { t: 0.55, b: 0.51 },
      { t: 0.64, b: 0.64 }
    ]);
    details = radomeSeam(0.22, 0.46, 0.89);
  }

  // =========================================================================
  // WIDEBODY NOSE PROFILES (PRESERVED FOR widebody.html)
  // =========================================================================
  else if (p === 'boeing_767_777') {
    const sn = buildVisorNose(0.61, 0.068, 0.36, 0.35, 0.56, 0.110, 0.80, 0.40, 0.40, 0.046);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.078, 0.88, 0.42);
    cockpit = buildRefCockpit(0.36, 0.35, 0.56, 0.110, 0.175, 0.320, 0.74, 0.015, [
      { t: 0.54, b: 0.50 },
      { t: 0.64, b: 0.63 }
    ]);
    details = radomeSeam(0.22, 0.44, 0.89);
  }

  else if (p === 'boeing_787') {
    const og = buildContinuousOgive(0.62, 0.072, 0.32, 0.29, 0.80, 0.88);
    noseUpper = og.upper;
    noseLower = buildChin(og.tipY, 0.080, 0.88, 0.42);
    const yTop = crownY + H * 0.180;
    const ySill = crownY + H * 0.320;
    const xBF = ox + nl * 0.32, xTF = ox + nl * 0.54, xEnd = ox + nl * 0.74;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} ` +
      `Q ${(ox + nl * 0.41).toFixed(1)} ${(yTop + H * 0.022).toFixed(1)}, ${xTF.toFixed(1)} ${yTop.toFixed(1)} ` +
      `L ${xEnd.toFixed(1)} ${(yTop + H * 0.008).toFixed(1)} L ${xEnd.toFixed(1)} ${(ySill - H * 0.030).toFixed(1)} ` +
      `L ${(ox + nl * 0.62).toFixed(1)} ${ySill.toFixed(1)} Z" fill="${f}" stroke="${st}" stroke-width="0.70"/>` +
      `<line x1="${(ox + nl * 0.56).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.52).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.0" opacity="${mullOp}"/>`;
    details = radomeSeam(0.20, 0.42, 0.89);
  }

  else if (p === 'boeing_747') {
    const hump = ac.hump || { riseFt: 5.3, endFt: 74, fairLenFt: 24 };
    const humpH = (hump.riseFt || 5.3) * s;
    const humpCrownY = crownY - humpH;
    const humpEndX = Math.min(tailStartX - 18 * s, ox + (hump.endFt || 74) * s);
    const humpFairEndX = Math.min(tailStartX - 2 * s, humpEndX + (hump.fairLenFt || 24) * s);
    const tipY = crownY + H * 0.64;
    const ws0x = ox + nl * 0.40, ws0y = crownY + H * 0.14;
    const ws1x = ox + nl * 0.62, ws1y = humpCrownY + humpH * 0.18;
    const humpPeakX = ox + nl * 0.90;

    noseUpper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * 0.09).toFixed(1)}, ${(ox + nl * 0.18).toFixed(1)} ${(crownY + H * 0.26).toFixed(1)}, ${ws0x.toFixed(1)} ${ws0y.toFixed(1)} ` +
      `L ${ws1x.toFixed(1)} ${ws1y.toFixed(1)} ` +
      `C ${(ox + nl * 0.72).toFixed(1)} ${humpCrownY.toFixed(1)}, ${(ox + nl * 0.82).toFixed(1)} ${humpCrownY.toFixed(1)}, ${humpPeakX.toFixed(1)} ${humpCrownY.toFixed(1)} ` +
      `L ${humpEndX.toFixed(1)} ${humpCrownY.toFixed(1)} ` +
      `C ${(humpEndX + (humpFairEndX - humpEndX) * 0.48).toFixed(1)} ${humpCrownY.toFixed(1)}, ${(humpEndX + (humpFairEndX - humpEndX) * 0.56).toFixed(1)} ${crownY.toFixed(1)}, ${humpFairEndX.toFixed(1)} ${crownY.toFixed(1)}`;
    noseLower = buildChin(tipY, 0.088, 0.88, 0.42);

    const yTop = humpCrownY + humpH * 0.30;
    const ySill = crownY + H * 0.08;
    const xBF = ox + nl * 0.45, xTF = ox + nl * 0.61, xEnd = ox + nl * 0.82;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} L ${xTF.toFixed(1)} ${yTop.toFixed(1)} L ${xEnd.toFixed(1)} ${(yTop + humpH * 0.05).toFixed(1)} L ${xEnd.toFixed(1)} ${(ySill - humpH * 0.04).toFixed(1)} Z" fill="${f}" stroke="${st}" stroke-width="0.70"/>` +
      `<line x1="${(ox + nl * 0.63).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.59).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.0" opacity="${mullOp}"/>` +
      `<line x1="${(ox + nl * 0.72).toFixed(1)}" y1="${(yTop + 0.4).toFixed(1)}" x2="${(ox + nl * 0.71).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.0" opacity="${mullOp}"/>`;
    details = radomeSeam(0.22, 0.37, 0.89);
  }

  else if (p === 'airbus_widebody') {
    const sn = buildVisorNose(0.62, 0.088, 0.31, 0.36, 0.51, 0.115, 0.78, 0.44, 0.42, 0.046);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.094, 0.88, 0.40);
    const glassCol = ac.banditMask ? (isLightSurface ? f : '#030917') : f;
    const maskStroke = ac.banditMask ? '#0f172a' : st;
    cockpit = buildRefCockpit(0.31, 0.36, 0.51, 0.115, 0.185, 0.320, 0.72, 0.040, [
      { t: 0.50, b: 0.46 },
      { t: 0.60, b: 0.60 }
    ], glassCol, mull);
    if (ac.banditMask) cockpit = `<g stroke="${maskStroke}" stroke-width="1.25">${cockpit}</g>`;
    details = radomeSeam(0.19, 0.44, 0.89);
  }

  else if (p === 'airbus_a380') {
    const tipY = crownY + H * 0.64;
    const ws0x = ox + nl * 0.24, ws0y = crownY + H * 0.46;
    const ws1x = ox + nl * 0.46, ws1y = crownY + H * 0.24;
    noseUpper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * 0.10).toFixed(1)}, ${(ox + nl * 0.10).toFixed(1)} ${(crownY + H * 0.49).toFixed(1)}, ${ws0x.toFixed(1)} ${ws0y.toFixed(1)} ` +
      `C ${(ox + nl * 0.34).toFixed(1)} ${(crownY + H * 0.35).toFixed(1)}, ${(ox + nl * 0.40).toFixed(1)} ${(crownY + H * 0.28).toFixed(1)}, ${ws1x.toFixed(1)} ${ws1y.toFixed(1)} ` +
      `C ${(ox + nl * 0.60).toFixed(1)} ${(crownY + H * 0.07).toFixed(1)}, ${(ox + nl * 0.78).toFixed(1)} ${crownY.toFixed(1)}, ${(ox + nl).toFixed(1)} ${crownY.toFixed(1)}`;
    noseLower = buildChin(tipY, 0.112, 0.84, 0.42);

    const yTop = crownY + H * 0.355;
    const ySill = crownY + H * 0.460;
    const xBF = ox + nl * 0.26, xTF = ox + nl * 0.41, xEnd = ox + nl * 0.61;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} L ${xTF.toFixed(1)} ${yTop.toFixed(1)} L ${xEnd.toFixed(1)} ${(yTop + H * 0.008).toFixed(1)} L ${xEnd.toFixed(1)} ${(ySill - H * 0.025).toFixed(1)} L ${(ox + nl * 0.52).toFixed(1)} ${ySill.toFixed(1)} Z" fill="${f}" stroke="${st}" stroke-width="0.70"/>` +
      `<line x1="${(ox + nl * 0.42).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.38).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.0" opacity="${mullOp}"/>` +
      `<line x1="${(ox + nl * 0.51).toFixed(1)}" y1="${(yTop + 0.4).toFixed(1)}" x2="${(ox + nl * 0.51).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.0" opacity="${mullOp}"/>`;
    details = radomeSeam(0.16, 0.51, 0.89);
  }

  else if (p === 'mcdonnell_dc10_md11') {
    const sn = buildVisorNose(0.64, 0.064, 0.37, 0.365, 0.57, 0.120, 0.80, 0.40, 0.40, 0.046);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.074, 0.88, 0.42);
    cockpit = buildRefCockpit(0.37, 0.365, 0.57, 0.120, 0.185, 0.330, 0.74, 0.012, [
      { t: 0.55, b: 0.51 },
      { t: 0.65, b: 0.64 }
    ]);
    details = radomeSeam(0.22, 0.46, 0.89);
  }

  else if (p === 'lockheed_l1011') {
    const sn = buildVisorNose(0.64, 0.070, 0.35, 0.355, 0.56, 0.115, 0.82, 0.42, 0.42, 0.048);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.078, 0.88, 0.42);
    cockpit = buildRefCockpit(0.35, 0.355, 0.56, 0.115, 0.180, 0.325, 0.74, 0.025, [
      { t: 0.53, b: 0.49 },
      { t: 0.64, b: 0.63 }
    ]);
    details = radomeSeam(0.21, 0.45, 0.89);
  }

  else {
    // Airbus A220-100 / A220-300 (calibrated to airbus_a220_100.jpg):
    // Smooth streamlined dolphin ogive + cleanly inset dark 3-pane bandit-mask visor
    const og = buildContinuousOgive(0.63, 0.072, 0.31, 0.29, 0.78, 0.88);
    noseUpper = og.upper;
    noseLower = buildChin(og.tipY, 0.078, 0.92, 0.42);
    const glassCol = isLightSurface ? f : '#030917';
    const yTop = crownY + H * 0.205;
    const ySill = crownY + H * 0.328;
    const xBF = ox + nl * 0.36, xTF = ox + nl * 0.56, xEnd = ox + nl * 0.74;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} ` +
      `Q ${(ox + nl * 0.44).toFixed(1)} ${(yTop + H * 0.022).toFixed(1)}, ${xTF.toFixed(1)} ${yTop.toFixed(1)} ` +
      `L ${xEnd.toFixed(1)} ${(yTop + H * 0.008).toFixed(1)} ` +
      `L ${xEnd.toFixed(1)} ${(ySill - H * 0.036).toFixed(1)} ` +
      `L ${(ox + nl * 0.64).toFixed(1)} ${ySill.toFixed(1)} Z" fill="${glassCol}" stroke="${st}" stroke-width="0.70"/>` +
      `<line x1="${(ox + nl * 0.57).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.53).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="0.96" opacity="${mullOp}"/>` +
      `<line x1="${(ox + nl * 0.645).toFixed(1)}" y1="${(yTop + 0.3).toFixed(1)}" x2="${(ox + nl * 0.645).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="0.96" opacity="${mullOp}"/>`;
    details = radomeSeam(0.19, 0.43, 0.89);
  }

  // Family-specific tailcone details (clipped strictly inside fuselage outline)
  if (p === 'bae_146') {
    const abX = fusTipX - tl * 0.34;
    details += `<line x1="${abX.toFixed(1)}" y1="${(crownY + H * 0.10).toFixed(1)}" x2="${abX.toFixed(1)}" y2="${(bellyY - H * 0.30).toFixed(1)}" stroke="${st}" stroke-width="0.72" opacity="0.48"/>`;
    details += `<line x1="${abX.toFixed(1)}" y1="${apuMidY.toFixed(1)}" x2="${fusTipX.toFixed(1)}" y2="${apuMidY.toFixed(1)}" stroke="${st}" stroke-width="0.68" opacity="0.52"/>`;
  } else if (p === 'douglas_dc9_717') {
    details += `<line x1="${(fusTipX - tl * 0.20).toFixed(1)}" y1="${apuMidY.toFixed(1)}" x2="${fusTipX.toFixed(1)}" y2="${apuMidY.toFixed(1)}" stroke="${st}" stroke-width="0.72" opacity="0.50"/>`;
  }

  const d = `${noseUpper} ${tailAndBellyBack} ${noseLower}`;
  return { d, cockpit, details, tailTipY: apuMidY, fusTipX, tailStartX, bellySweepX };
}

// =========================================================================
// FAMILY-SPECIFIC VERTICAL FIN, DORSAL FILLET, T-TAIL BULLET & TRIJET S-DUCT
// =========================================================================
function buildSideEmpennage(ctx) {
  const {
    ac, ox, crownY, H, finH, finTopY, finTipPx, finRootLeadX, finRootTrailX,
    finTipLeadX, finTipTrailX, overallTailX, fusTipX, fuse, sweepDx, tl,
    s, theme, famCol, strokeCol, fillCol, isGhost
  } = ctx;

  const p = ac.noseProfile;
  const finFill = isGhost ? 'none' : (state.layers.livery && theme.livery ? theme.tailColor : famCol);
  const finOp = isGhost ? 1 : (state.layers.livery && theme.livery ? 0.92 : 0.80);

  const is737 = p === 'boeing_737';
  const isGulf = p === 'gulf_classic' || p === 'gulf_g280' || p === 'gulf_g7' || p === 'gulf_g8';
  const isFalcon = p === 'falcon_6x' || p === 'falcon_8x' || p === 'falcon_10x';
  const isFalconTri = ac.tailType === 'trijet-cruciform';
  const isDC9 = p === 'douglas_dc9_717';
  const isCRJ = p === 'crj';
  const isERJ145 = p === 'erj145';
  const isBAe = p === 'bae_146';

  // Family-specific dorsal fin extension length calibrated to 3-views
  let dorsalExtFt = 7.5;
  if (is737) dorsalExtFt = 15.5;
  else if (isERJ145) dorsalExtFt = 11.5;
  else if (isGulf) dorsalExtFt = 10.5;
  else if (isBAe) dorsalExtFt = 10.0;
  else if (isFalcon && !isFalconTri) dorsalExtFt = 9.5;
  else if (p === 'airbus_a320' || p === 'a220' || p === 'ejet' || p === 'e195_e2') dorsalExtFt = 8.5;
  else if (isCRJ) dorsalExtFt = 7.5;
  else if (isDC9 || p === 'fokker_70_100') dorsalExtFt = 7.8;

  // BAe 146 has an unmistakably broad vertical fin chord in side elevation (bae_146_200.png)
  const rLeadX = isBAe ? (finRootLeadX - 2.4 * s) : finRootLeadX;
  const tLeadX = isBAe ? (finTipLeadX - 1.6 * s) : finTipLeadX;
  const tTrailX = finTipTrailX;
  const rTrailX = finRootTrailX;
  const effTipPx = tTrailX - tLeadX;
  const effSweepDx = tLeadX - rLeadX;
  const dorsalX = rLeadX - dorsalExtFt * s;

  // Seat fin base cleanly inside the fuselage crown (solid) or flush on crown (ghost)
  const rootBaseY = isGhost ? (crownY + H * 0.04) : (crownY + H * 0.28);
  const trailSeatY = isGhost ? (crownY + H * 0.16) : Math.min(crownY + H * 0.42, fuse.tailTipY + H * 0.04);

  let finBehind = '';

  // 1. Vertical Tail Fin (calibrated per aircraft family!)
  let finPath;
  if (is737) {
    // Iconic Boeing 737 long straight-edged triangular dorsal fin fillet (boeing_737_600.png)
    const kX = rLeadX + effSweepDx * 0.18;
    const kY = crownY - finH * 0.18;
    finPath = `M ${dorsalX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `L ${(rLeadX - 0.6 * s).toFixed(1)} ${(crownY - finH * 0.095).toFixed(1)} ` +
      `L ${kX.toFixed(1)} ${kY.toFixed(1)} ` +
      `L ${tLeadX.toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${tTrailX.toFixed(1)} ${(finTopY + 0.35 * s).toFixed(1)} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${dorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else if (isFalconTri) {
    // Falcon 900 / 7X / 8X: swept vertical fin rising cleanly out of the flat-topped horizontal #2 S-duct!
    const sdTopY = crownY - Math.min(H * 0.37, 3.05 * s);
    const finJoinX = rLeadX + effSweepDx * ((crownY - sdTopY) / finH) - 2.4 * s;
    finPath = `M ${(finJoinX - 2.2 * s).toFixed(1)} ${(sdTopY + 0.4).toFixed(1)} ` +
      `Q ${(finJoinX + 1.4 * s).toFixed(1)} ${(sdTopY - 0.4 * s).toFixed(1)}, ${(rLeadX + effSweepDx * 0.38).toFixed(1)} ${(crownY - finH * 0.38).toFixed(1)} ` +
      `L ${(tLeadX - 0.3 * s).toFixed(1)} ${(finTopY + 0.5 * s).toFixed(1)} ` +
      `Q ${tLeadX.toFixed(1)} ${finTopY.toFixed(1)}, ${(tLeadX + effTipPx * 0.30).toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${tTrailX.toFixed(1)} ${(finTopY + 0.7 * s).toFixed(1)} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${(finJoinX - 2.2 * s).toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else if (isCRJ) {
    // Bombardier CRJ: signature delicate low horizontal dorsal AC-intake shelf forward of the swept T-tail fin
    const shelfH = H * 0.11;
    const shelfEndX = rLeadX - 1.2 * s;
    finPath = `M ${dorsalX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `Q ${dorsalX.toFixed(1)} ${(crownY - shelfH).toFixed(1)}, ${(dorsalX + 0.8 * s).toFixed(1)} ${(crownY - shelfH).toFixed(1)} ` +
      `L ${shelfEndX.toFixed(1)} ${(crownY - shelfH).toFixed(1)} ` +
      `Q ${(rLeadX + 1.0 * s).toFixed(1)} ${(crownY - shelfH - 0.35 * s).toFixed(1)}, ${(rLeadX + effSweepDx * 0.24).toFixed(1)} ${(crownY - finH * 0.24).toFixed(1)} ` +
      `L ${tLeadX.toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${tTrailX.toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${dorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else if (isFalcon && ac.tailType !== 't-tail') {
    // Falcon 2000EX / 6X: long smooth concave dorsal spine curving cleanly into swept Dassault fin
    finPath = `M ${dorsalX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `C ${(dorsalX + (rLeadX - dorsalX) * 0.65).toFixed(1)} ${(crownY - 0.1 * s).toFixed(1)}, ${(rLeadX - 0.5 * s).toFixed(1)} ${(crownY - finH * 0.04).toFixed(1)}, ${(rLeadX + effSweepDx * 0.24).toFixed(1)} ${(crownY - finH * 0.24).toFixed(1)} ` +
      `L ${(tLeadX - 0.3 * s).toFixed(1)} ${(finTopY + 0.6 * s).toFixed(1)} ` +
      `Q ${tLeadX.toFixed(1)} ${finTopY.toFixed(1)}, ${(tLeadX + effTipPx * 0.32).toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${tTrailX.toFixed(1)} ${(finTopY + 0.7 * s).toFixed(1)} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${dorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else {
    // Gulfstream, ERJ-145, 717/C909, BAe 146, D328JET, A318, A220, E-Jet:
    // Graceful concave sweeping dorsal spine flowing continuously into the swept fin leading edge
    const blendFrac = isGulf || isERJ145 ? 0.28 : 0.22;
    finPath = `M ${dorsalX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `C ${(dorsalX + (rLeadX - dorsalX) * 0.68).toFixed(1)} ${(crownY - 0.1 * s).toFixed(1)}, ${(rLeadX - 0.6 * s).toFixed(1)} ${(crownY - finH * 0.05).toFixed(1)}, ${(rLeadX + effSweepDx * blendFrac).toFixed(1)} ${(crownY - finH * blendFrac).toFixed(1)} ` +
      `L ${tLeadX.toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${tTrailX.toFixed(1)} ${(finTopY + (ac.tailType === 't-tail' ? 0 : 0.35 * s)).toFixed(1)} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${dorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  }

  finBehind += `<path d="${finPath}" fill="${finFill}" fill-opacity="${finOp}" stroke="${strokeCol}" stroke-width="${isGhost ? 1.5 : 1.12}" ${isGhost ? 'stroke-dasharray="5,3"' : ''}/>`;
  if (!isGhost) {
    // Rudder hinge line
    const rudTopX = tTrailX - effTipPx * 0.30;
    const rudBotX = rTrailX - (rTrailX - rLeadX) * 0.26;
    finBehind += `<line x1="${rudTopX.toFixed(1)}" y1="${(finTopY + 1.4).toFixed(1)}" x2="${rudBotX.toFixed(1)}" y2="${(crownY - 0.5).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.72" opacity="0.46"/>`;
  }

  // 2. Tri-jet Dorsal #2 S-Duct (Authentic long flat-topped Falcon 900/7X/8X dorsal nacelle, or widebody L-1011 S-duct)
  const isWingTrijet = ac.engLayout === 'wing-trijet';
  const isWideSDuct = isWingTrijet && ac.centerEngMount === 's-duct';
  if (isFalconTri) {
    // Calibrated directly to falcon_900ex.jpg, falcon_7x.jpg, falcon_8x.jpg:
    // Long dead-flat-topped horizontal dorsal S-duct intake starting slightly ahead of #1/#3 nacelle LE!
    const sdH = Math.min(H * 0.37, 3.05 * s);
    const sdTopY = crownY - sdH;
    const nacLeadX = ox + ac.nacX * s;
    const sdLeadX = Math.min(rLeadX - 3.6 * s, nacLeadX - 1.4 * s);
    const sdRearTopX = Math.max(rLeadX + effSweepDx * 0.25, fusTipX - 3.0 * s);
    const nozR = Math.min(H * 0.145, 1.15 * s);
    const ductD = `M ${(sdLeadX + 0.5 * s).toFixed(1)} ${sdTopY.toFixed(1)} ` +
      `L ${sdRearTopX.toFixed(1)} ${sdTopY.toFixed(1)} ` +
      `L ${fusTipX.toFixed(1)} ${(fuse.tailTipY - nozR).toFixed(1)} ` +
      `L ${fusTipX.toFixed(1)} ${(fuse.tailTipY + nozR).toFixed(1)} ` +
      `L ${sdLeadX.toFixed(1)} ${(crownY + H * 0.22).toFixed(1)} ` +
      `L ${sdLeadX.toFixed(1)} ${(sdTopY + 0.35 * s).toFixed(1)} ` +
      `Q ${sdLeadX.toFixed(1)} ${sdTopY.toFixed(1)}, ${(sdLeadX + 0.5 * s).toFixed(1)} ${sdTopY.toFixed(1)} Z`;
    finBehind += `<path d="${ductD}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="1.10" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    if (!isGhost) {
      // Crisp metallic vertical intake lip ring on dorsal #2 S-duct
      finBehind += `<line x1="${(sdLeadX + 0.85 * s).toFixed(1)}" y1="${(sdTopY + 0.5).toFixed(1)}" x2="${(sdLeadX + 0.85 * s).toFixed(1)}" y2="${(crownY - 0.2).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.85" opacity="0.72"/>`;
      finBehind += `<ellipse cx="${(sdLeadX + 0.15 * s).toFixed(1)}" cy="${(crownY - sdH * 0.50).toFixed(1)}" rx="${(0.32 * s).toFixed(1)}" ry="${(sdH * 0.44).toFixed(1)}" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="0.75"/>`;
    }
  } else if (isWideSDuct) {
    const intakeH = ac.nacOD * 0.86 * s;
    const intakeX = rLeadX - 4.8 * s;
    const nozHalf = ac.nacOD * 0.32 * s;
    finBehind += `<path d="M ${intakeX.toFixed(1)} ${(crownY - intakeH).toFixed(1)} C ${(intakeX + 5.0 * s).toFixed(1)} ${(crownY - intakeH).toFixed(1)}, ${(rLeadX + 4.0 * s).toFixed(1)} ${(crownY - intakeH * 0.20).toFixed(1)}, ${(fusTipX - 1.5 * s).toFixed(1)} ${(fuse.tailTipY - nozHalf * 1.05).toFixed(1)} L ${fusTipX.toFixed(1)} ${(fuse.tailTipY - nozHalf).toFixed(1)} L ${fusTipX.toFixed(1)} ${(fuse.tailTipY + nozHalf).toFixed(1)} L ${intakeX.toFixed(1)} ${(crownY + 0.8).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="1.15" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    if (!isGhost) {
      finBehind += `<ellipse cx="${intakeX.toFixed(1)}" cy="${(crownY - intakeH * 0.50).toFixed(1)}" rx="${(intakeH * 0.24).toFixed(1)}" ry="${(intakeH * 0.46).toFixed(1)}" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="0.85"/>`;
    }
  }

  // 3. Horizontal Stabilizer + Sculpted T-Tail Bullet Pod (drawn over fuselage/fin)
  let hStabFront = '';
  const drawAirfoilStab = (yLead, lX, tX, thick, dropAft = 0) => {
    const len = Math.max(4, tX - lX);
    const hT = thick * s;
    const yTrail = yLead + dropAft;
    return `<path d="M ${lX.toFixed(1)} ${yLead.toFixed(1)} ` +
      `Q ${(lX + len * 0.25).toFixed(1)} ${(yLead - hT * 0.58).toFixed(1)}, ${tX.toFixed(1)} ${(yTrail - hT * 0.12).toFixed(1)} ` +
      `L ${tX.toFixed(1)} ${(yTrail + hT * 0.16).toFixed(1)} ` +
      `Q ${(lX + len * 0.28).toFixed(1)} ${(yLead + hT * 0.58).toFixed(1)}, ${lX.toFixed(1)} ${yLead.toFixed(1)} Z" ` +
      `fill="${isGhost ? 'none' : fillCol}" stroke="${strokeCol}" stroke-width="0.98" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
  };

  if (ac.tailType === 't-tail') {
    // Calibrated T-tail acorn/bullet fairing & horizontal stabilizer per family
    const fwdOver = (isDC9 ? 3.0 : (isCRJ ? 2.8 : (isGulf ? 2.6 : (isBAe ? 2.4 : 2.0)))) * s;
    const bLead = tLeadX - fwdOver;
    const bTrail = Math.min(overallTailX, tTrailX + (isCRJ || isGulf ? 1.8 : 1.2) * s);
    const bH = (isDC9 || isBAe ? 1.08 : (isCRJ || isGulf ? 0.94 : 0.82)) * s;
    const bY = finTopY + bH * 0.44;
    const bulletD = `M ${bLead.toFixed(1)} ${bY.toFixed(1)} ` +
      `C ${bLead.toFixed(1)} ${(bY - bH * 0.80).toFixed(1)}, ${(bLead + (bTrail - bLead) * 0.24).toFixed(1)} ${(bY - bH * 0.86).toFixed(1)}, ${(bLead + (bTrail - bLead) * 0.56).toFixed(1)} ${(bY - bH * 0.54).toFixed(1)} ` +
      `L ${bTrail.toFixed(1)} ${(bY - bH * 0.10).toFixed(1)} ` +
      `L ${bTrail.toFixed(1)} ${(bY + bH * 0.18).toFixed(1)} ` +
      `C ${(bLead + (bTrail - bLead) * 0.42).toFixed(1)} ${(bY + bH * 0.62).toFixed(1)}, ${bLead.toFixed(1)} ${(bY + bH * 0.58).toFixed(1)}, ${bLead.toFixed(1)} ${bY.toFixed(1)} Z`;
    hStabFront += `<path d="${bulletD}" fill="${isGhost ? 'none' : fillCol}" stroke="${strokeCol}" stroke-width="0.95" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    const stabLeadX = tLeadX - (isDC9 ? 0.2 : 0.6) * s;
    // DC-9/717/CRJ/Gulfstream T-tail stab has slight negative perspective drop aft (anhedral + sweep)
    const stabY = isDC9 ? (bY + bH * 0.34) : (bY + 0.12 * s);
    const stabDrop = (isDC9 ? 0.72 : (isCRJ ? 0.65 : 0.48)) * s;
    hStabFront += drawAirfoilStab(stabY, stabLeadX, overallTailX, 0.72, stabDrop);
  } else if (isFalconTri) {
    // Falcon 900 / 7X / 8X: cruciform horizontal stabilizer sits cleanly along the top of the #2 S-duct
    // with noticeable aft-down perspective drop (strong anhedral + sweep, visible in falcon_7x.jpg & falcon_8x.jpg!)
    const sdH = Math.min(H * 0.37, 3.05 * s);
    const hY = crownY - sdH + 0.2 * s;
    const fLead = rLeadX + effSweepDx * (sdH / finH);
    const fTrail = rTrailX + (tTrailX - rTrailX) * (sdH / finH);
    hStabFront += drawAirfoilStab(hY, fLead - 1.6 * s, Math.max(overallTailX, fTrail + 3.4 * s), 0.90, 1.05 * s);
  } else if (ac.tailType === 'cruciform') {
    // Falcon 2000EX / 6X: cruciform stabilizer with sleek bullet fairing & gentle anhedral drop aft
    const frac = 0.34;
    const hY = crownY - finH * frac;
    const fLead = rLeadX + effSweepDx * frac;
    const fTrail = rTrailX + (tTrailX - rTrailX) * frac;
    hStabFront += drawAirfoilStab(hY, fLead - 1.8 * s, Math.max(overallTailX, fTrail + 2.8 * s), 0.92, 0.75 * s);
  } else {
    // Conventional fuselage-mounted stabilizer (737, A318, A220, E-Jet) with positive dihedral rise aft
    const stabY = fuse.tailTipY + H * 0.05;
    hStabFront += drawAirfoilStab(stabY, fusTipX - tl * 0.44, overallTailX, 1.05, -1.05 * s);
  }

  // Trijet #2 center exhaust nozzle ring on Falcon trijets (drawn cleanly at rear of tailcone)
  if (!isGhost && isFalconTri) {
    const nozR = Math.min(H * 0.135, 1.08 * s);
    const nozL = 1.4 * s;
    hStabFront += `<path d="M ${fusTipX.toFixed(1)} ${(fuse.tailTipY - nozR).toFixed(1)} L ${(fusTipX + nozL).toFixed(1)} ${(fuse.tailTipY - nozR * 0.76).toFixed(1)} L ${(fusTipX + nozL).toFixed(1)} ${(fuse.tailTipY + nozR * 0.76).toFixed(1)} L ${fusTipX.toFixed(1)} ${(fuse.tailTipY + nozR).toFixed(1)} Z" fill="#64748b" fill-opacity="0.72" stroke="${strokeCol}" stroke-width="0.82"/>`;
  }

  return { finBehind, hStabFront };
}

// =========================================================================
// TOP-DOWN PLANFORM FUSELAGE & FAMILY-SPECIFIC MULTI-PANE COCKPIT GLAZING
// =========================================================================
function buildTopFuselageAndNose(ac, ox, cy, s, theme, isGhost, strokeCol, fillCol) {
  const fusL = calcFusLen(ac) * s;
  const halfW = (ac.fusW * s) / 2;
  const nl = ac.noseLen * s;
  const tl = ac.tailLen * s;
  const fusTipX = ox + fusL;
  const p = ac.noseProfile;

  let tipR = 0.24, c2 = 0.58;
  if (p === 'airbus_a320' || p === 'airbus_widebody' || p === 'airbus_a380') { tipR = 0.36; c2 = 0.46; }
  else if (p === 'crj' || p === 'bae_146' || p === 'a220' || p === 'boeing_787') { tipR = 0.30; c2 = 0.52; }
  else if (p === 'falcon_6x' || p === 'falcon_8x' || p === 'falcon_10x' || p === 'erj145' || p === 'praetor') { tipR = 0.18; c2 = 0.62; }
  else if (p === 'gulf_classic' || p === 'gulf_g280' || p === 'gulf_g7' || p === 'gulf_g8' || p === 'boeing_737') { tipR = 0.21; c2 = 0.60; }

  const tailTipW = p === 'bae_146' ? 0.15 : (p === 'douglas_dc9_717' ? 0.11 : (ac.tailType === 'trijet-cruciform' ? 0.16 : 0.07));
  const d = `M ${ox.toFixed(1)} ${cy.toFixed(1)} ` +
    `C ${ox.toFixed(1)} ${(cy - halfW * tipR).toFixed(1)}, ${(ox + nl * c2).toFixed(1)} ${(cy - halfW).toFixed(1)}, ${(ox + nl).toFixed(1)} ${(cy - halfW).toFixed(1)} ` +
    `L ${(fusTipX - tl).toFixed(1)} ${(cy - halfW).toFixed(1)} ` +
    `C ${(fusTipX - tl * 0.42).toFixed(1)} ${(cy - halfW).toFixed(1)}, ${(fusTipX - tl * 0.10).toFixed(1)} ${(cy - halfW * 0.24).toFixed(1)}, ${fusTipX.toFixed(1)} ${(cy - halfW * tailTipW).toFixed(1)} ` +
    `L ${fusTipX.toFixed(1)} ${(cy + halfW * tailTipW).toFixed(1)} ` +
    `C ${(fusTipX - tl * 0.10).toFixed(1)} ${(cy + halfW * 0.24).toFixed(1)}, ${(fusTipX - tl * 0.42).toFixed(1)} ${(cy + halfW).toFixed(1)}, ${(fusTipX - tl).toFixed(1)} ${(cy + halfW).toFixed(1)} ` +
    `L ${(ox + nl).toFixed(1)} ${(cy + halfW).toFixed(1)} ` +
    `C ${(ox + nl * c2).toFixed(1)} ${(cy + halfW).toFixed(1)}, ${ox.toFixed(1)} ${(cy + halfW * tipR).toFixed(1)}, ${ox.toFixed(1)} ${cy.toFixed(1)} Z`;

  let svg = `<path d="${d}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${isGhost ? 1.55 : 1.25}" ${isGhost ? 'stroke-dasharray="5,3"' : ''}/>`;
  if (!isGhost) {
    const isLightSurface = theme.livery || theme.fuseFill === '#ffffff' || theme.fuseFill === '#f8fafc';
    const mull = isLightSurface ? theme.fuseFill : theme.fuseStroke;
    const isSmoothWrap = p === 'gulf_g7' || p === 'gulf_g8' || p === 'a220' || p === 'boeing_787';
    const isBlunt = p === 'airbus_a320' || p === 'bae_146' || p === 'crj';
    const gx = ox + nl * (isBlunt ? 0.35 : 0.43);
    const gw = nl * (isSmoothWrap ? 0.18 : 0.16);
    // Crisp slim wraparound multi-pane top-down cockpit glazing with mullions
    const outerSpan = halfW * 0.70;
    const innerSpan = halfW * 0.66;
    const midX = gx + gw * 0.48;
    const aftX = gx + gw * 1.35;
    svg += `<path d="M ${aftX.toFixed(1)} ${(cy - outerSpan).toFixed(1)} ` +
      `Q ${(gx + gw * 0.24).toFixed(1)} ${(cy - halfW * 0.58).toFixed(1)}, ${gx.toFixed(1)} ${cy.toFixed(1)} ` +
      `Q ${(gx + gw * 0.24).toFixed(1)} ${(cy + halfW * 0.58).toFixed(1)}, ${aftX.toFixed(1)} ${(cy + outerSpan).toFixed(1)} ` +
      `L ${(aftX + gw * 0.16).toFixed(1)} ${(cy + innerSpan * 0.90).toFixed(1)} ` +
      `Q ${(midX + gw * 0.08).toFixed(1)} ${(cy + halfW * 0.42).toFixed(1)}, ${midX.toFixed(1)} ${cy.toFixed(1)} ` +
      `Q ${(midX + gw * 0.08).toFixed(1)} ${(cy - halfW * 0.42).toFixed(1)}, ${(aftX + gw * 0.16).toFixed(1)} ${(cy - innerSpan * 0.90).toFixed(1)} Z" ` +
      `fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="0.58"/>`;
    svg += `<line x1="${gx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${midX.toFixed(1)}" y2="${cy.toFixed(1)}" stroke="${mull}" stroke-width="0.80" opacity="0.9"/>`;
    if (!isSmoothWrap) {
      svg += `<line x1="${(gx + gw * 0.62).toFixed(1)}" y1="${(cy - halfW * 0.48).toFixed(1)}" x2="${(midX + gw * 0.46).toFixed(1)}" y2="${(cy - halfW * 0.34).toFixed(1)}" stroke="${mull}" stroke-width="0.72" opacity="0.88"/>`;
      svg += `<line x1="${(gx + gw * 0.62).toFixed(1)}" y1="${(cy + halfW * 0.48).toFixed(1)}" x2="${(midX + gw * 0.46).toFixed(1)}" y2="${(cy + halfW * 0.34).toFixed(1)}" stroke="${mull}" stroke-width="0.72" opacity="0.88"/>`;
    }
  }
  return svg;
}
