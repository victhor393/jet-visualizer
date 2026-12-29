'use strict';

// =========================================================================
// FAMILY-SPECIFIC SIDE & TOP-DOWN FUSELAGE, NOSE, TAILCONE & EMPENNAGE LOFTS
// Calibrated directly against 0-100% station grids on real 3-view drawings
// and tuned for razor-sharp legibility at standard browser zoom (~3.4 px/ft).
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

  // Tailcone vertical exit & taut straight-tapered aerodynamic belly upsweep (zero sagging aft belly!)
  let apuFrac = ac.isUnderwing ? 0.175 : 0.25;
  let apuHalfFrac = 0.036;
  let upperDropHold = 0.56;
  let bellyExtMult = ac.isUnderwing ? 0.42 : 0.58;
  let bellyLiftCtrl = 0.05;

  if (isFalconTri) {
    apuFrac = 0.42; apuHalfFrac = 0.115; upperDropHold = 0.44; bellyExtMult = 0.58; bellyLiftCtrl = 0.08;
  } else if (isFalconTwin) {
    apuFrac = 0.35; apuHalfFrac = 0.052; upperDropHold = 0.46; bellyExtMult = 0.56; bellyLiftCtrl = 0.07;
  } else if (p.startsWith('gulf_')) {
    // Gulfstream: upper spine stays nearly level into rudder base; lower belly sweeps up in a clean continuous convex curve
    apuFrac = 0.15; apuHalfFrac = 0.032; upperDropHold = 0.62; bellyExtMult = 0.68; bellyLiftCtrl = 0.14;
  } else if (p === 'falcon_10x') {
    apuFrac = 0.24; apuHalfFrac = 0.040; upperDropHold = 0.44; bellyExtMult = 0.60; bellyLiftCtrl = 0.06;
  } else if (p === 'crj') {
    apuFrac = 0.26; apuHalfFrac = 0.048; upperDropHold = 0.46; bellyExtMult = 0.58; bellyLiftCtrl = 0.05;
  } else if (p === 'erj145' || p === 'praetor') {
    apuFrac = 0.25; apuHalfFrac = 0.042; upperDropHold = 0.44; bellyExtMult = 0.60; bellyLiftCtrl = 0.05;
  } else if (p === 'douglas_dc9_717' || p === 'fokker_70_100') {
    apuFrac = 0.27; apuHalfFrac = 0.065; upperDropHold = 0.48; bellyExtMult = 0.56; bellyLiftCtrl = 0.06;
  } else if (p === 'bae_146') {
    apuFrac = 0.26; apuHalfFrac = 0.092; upperDropHold = 0.52; bellyExtMult = 0.50; bellyLiftCtrl = 0.07;
  } else if (p === 'dornier_328') {
    apuFrac = 0.24; apuHalfFrac = 0.040; upperDropHold = 0.54; bellyExtMult = 0.50; bellyLiftCtrl = 0.06;
  } else if (p === 'boeing_737') {
    apuFrac = 0.165; apuHalfFrac = 0.035; upperDropHold = 0.72; bellyExtMult = 0.46; bellyLiftCtrl = 0.04;
  } else if (p === 'airbus_a320') {
    apuFrac = 0.175; apuHalfFrac = 0.044; upperDropHold = 0.70; bellyExtMult = 0.46; bellyLiftCtrl = 0.04;
  } else if (p === 'ejet' || p === 'e195_e2' || p === 'a220') {
    apuFrac = 0.185; apuHalfFrac = 0.036; upperDropHold = 0.68; bellyExtMult = 0.46; bellyLiftCtrl = 0.04;
  } else if (isWidebody) {
    apuFrac = 0.21; apuHalfFrac = 0.040; upperDropHold = 0.72; bellyExtMult = 0.34; bellyLiftCtrl = 0.06;
  }

  const apuMidY = crownY + H * apuFrac;
  const apuHalfH = H * apuHalfFrac;
  const bellySweepX = Math.max(ox + nl * 1.15, tailStartX - tl * bellyExtMult);
  const bellySpan = fusTipX - bellySweepX;

  const f = theme.winFill;
  const st = theme.fuseStroke;
  const isLightSurface = theme.livery || theme.fuseFill === '#ffffff' || theme.fuseFill === '#f8fafc';
  const mull = isLightSurface ? theme.fuseFill : theme.fuseStroke;
  const mullOp = isLightSurface ? '0.96' : '0.82';

  const tailAndBellyBack = [
    `L ${tailStartX.toFixed(1)} ${crownY.toFixed(1)}`,
    `C ${(tailStartX + tl * upperDropHold).toFixed(1)} ${crownY.toFixed(1)}, ${(fusTipX - tl * 0.20).toFixed(1)} ${(apuMidY - apuHalfH - H * 0.02).toFixed(1)}, ${fusTipX.toFixed(1)} ${(apuMidY - apuHalfH).toFixed(1)}`,
    `L ${fusTipX.toFixed(1)} ${(apuMidY + apuHalfH).toFixed(1)}`,
    `C ${(fusTipX - bellySpan * 0.32).toFixed(1)} ${(apuMidY + apuHalfH + H * bellyLiftCtrl).toFixed(1)}, ${(bellySweepX + bellySpan * 0.38).toFixed(1)} ${bellyY.toFixed(1)}, ${bellySweepX.toFixed(1)} ${bellyY.toFixed(1)}`
  ].join(' ');

  // Tight G1-smooth radome nose tip + clean lower chin sweep starting beneath L1
  const buildChin = (tipY, tipDnR = 0.030, chinStartF = 0.96, bellyPullF = 0.44) =>
    `L ${(ox + nl * chinStartF).toFixed(1)} ${bellyY.toFixed(1)} ` +
    `C ${(ox + nl * (chinStartF * bellyPullF)).toFixed(1)} ${bellyY.toFixed(1)}, ${ox.toFixed(1)} ${(tipY + H * tipDnR).toFixed(1)}, ${ox.toFixed(1)} ${tipY.toFixed(1)} Z`;

  // Continuous convex ogive (A220, 787)
  const buildContinuousOgive = (tipFrac, tipUpR, jx, jy, midSlope, crownX) => {
    const tipY = crownY + H * tipFrac;
    const c2x = jx * 0.46;
    const c2y = jy + midSlope * (jx - c2x);
    const d1x = jx + (crownX - jx) * 0.36;
    const d1y = Math.max(0.012, jy - midSlope * (d1x - jx));
    const d2x = jx + (crownX - jx) * 0.72;
    const upper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * tipUpR).toFixed(1)}, ${(ox + nl * c2x).toFixed(1)} ${(crownY + H * c2y).toFixed(1)}, ${(ox + nl * jx).toFixed(1)} ${(crownY + H * jy).toFixed(1)} ` +
      `C ${(ox + nl * d1x).toFixed(1)} ${(crownY + H * d1y).toFixed(1)}, ${(ox + nl * d2x).toFixed(1)} ${crownY.toFixed(1)}, ${(ox + nl * crownX).toFixed(1)} ${crownY.toFixed(1)} ` +
      `L ${(ox + nl).toFixed(1)} ${crownY.toFixed(1)}`;
    return { tipY, upper };
  };

  // Parabolic convex radome + raked windshield + crisp brow transition into straight upper crown
  const buildVisorNose = (tipFrac, tipUpR, ws0x, ws0y, ws1x, ws1y, crownX = 0.78, radC2F = 0.36, radC2Lift = 0.22, filletF = 0.036) => {
    const tipY = crownY + H * tipFrac;
    const wsDx = ws1x - ws0x;
    const wsDy = ws0y - ws1y;
    const wsSlope = wsDy / wsDx;
    const f0x = ws0x - filletF;
    const f0y = ws0y + (tipFrac - ws0y) * (filletF / ws0x) * 0.78;
    const f1x = ws0x + filletF * 0.70;
    const f1y = ws0y - wsSlope * (filletF * 0.70);
    const radC2x = f0x * radC2F;
    const radC2y = f0y + (tipFrac - f0y) * radC2Lift;
    const browRun = Math.min((crownX - ws1x) * 0.45, 0.11);
    const b1x = ws1x + browRun;
    const b1y = Math.max(0.0, ws1y - wsSlope * browRun * 0.65);
    const upper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * tipUpR).toFixed(1)}, ${(ox + nl * radC2x).toFixed(1)} ${(crownY + H * radC2y).toFixed(1)}, ${(ox + nl * f0x).toFixed(1)} ${(crownY + H * f0y).toFixed(1)} ` +
      `Q ${(ox + nl * ws0x).toFixed(1)} ${(crownY + H * ws0y).toFixed(1)}, ${(ox + nl * f1x).toFixed(1)} ${(crownY + H * f1y).toFixed(1)} ` +
      `L ${(ox + nl * ws1x).toFixed(1)} ${(crownY + H * ws1y).toFixed(1)} ` +
      `C ${(ox + nl * b1x).toFixed(1)} ${(crownY + H * b1y).toFixed(1)}, ${(ox + nl * (crownX - 0.05)).toFixed(1)} ${crownY.toFixed(1)}, ${(ox + nl * crownX).toFixed(1)} ${crownY.toFixed(1)} ` +
      `L ${(ox + nl).toFixed(1)} ${crownY.toFixed(1)}`;
    return { tipY, upper };
  };

  // Flush outer-windshield cockpit glazing (matching real 3-view side elevations where front glass IS the windshield edge!)
  const buildFlushCockpit = (ws0x, ws0y, ws1x, ws1y, topF, sillF, endX, aftKickF, mullXs, glassFill = f, mullCol = mull, customFn = null) => {
    const inset = 0.016;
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
      const xKickStart = aftKickF > 0.006 ? (ox + nl * (endX - 0.085)) : xEnd;
      pathD = `M ${xBotF.toFixed(1)} ${ySill.toFixed(1)} ` +
        `L ${xTopF.toFixed(1)} ${yTop.toFixed(1)} ` +
        `L ${(xEnd - nl * 0.012).toFixed(1)} ${(yTop + H * 0.005).toFixed(1)} ` +
        `L ${xEnd.toFixed(1)} ${yAftBot.toFixed(1)} ` +
        (aftKickF > 0.006 ? `L ${xKickStart.toFixed(1)} ${ySill.toFixed(1)} ` : '') +
        `Z`;
    }
    let g = `<path d="${pathD}" fill="${glassFill}" stroke="${st}" stroke-width="0.65"/>`;
    for (const mx of mullXs) {
      const xT = ox + nl * mx.t;
      const xB = ox + nl * mx.b;
      const yB = mx.yB !== undefined ? (crownY + H * mx.yB) : ySill;
      g += `<line x1="${xT.toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${xB.toFixed(1)}" y2="${yB.toFixed(1)}" stroke="${mullCol}" stroke-width="0.95" opacity="${mullOp}"/>`;
    }
    return g;
  };

  const radomeSeam = (frac, topFrac, botFrac) => {
    const sx = ox + nl * frac;
    const yT = crownY + H * topFrac;
    const yB = crownY + H * botFrac;
    return `<path d="M ${sx.toFixed(1)} ${yT.toFixed(1)} Q ${(sx + 1.2).toFixed(1)} ${((yT + yB) / 2).toFixed(1)}, ${(sx + 0.2).toFixed(1)} ${yB.toFixed(1)}" fill="none" stroke="${st}" stroke-width="0.55" opacity="0.26"/>`;
  };

  let noseUpper = '';
  let noseLower = '';
  let cockpit = '';
  let details = '';

  // =========================================================================
  // REGIONAL & BUSINESS JET NOSE PROFILES (17 FAMILIES — OVERLAY CALIBRATED)
  // =========================================================================
  if (p === 'gulf_classic') {
    const sn = buildVisorNose(0.60, 0.048, 0.34, 0.35, 0.54, 0.100, 0.74, 0.34, 0.18, 0.038);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.052, 0.94, 0.42);
    cockpit = buildFlushCockpit(0.34, 0.35, 0.54, 0.100, 0.148, 0.310, 0.69, 0.012, [
      { t: 0.54, b: 0.50 }
    ]);
    details = radomeSeam(0.21, 0.45, 0.89);
  }

  else if (p === 'gulf_g280') {
    const sn = buildVisorNose(0.71, 0.054, 0.36, 0.37, 0.56, 0.110, 0.75, 0.36, 0.22, 0.038);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.056, 0.95, 0.44);
    cockpit = buildFlushCockpit(0.36, 0.37, 0.56, 0.110, 0.155, 0.320, 0.71, 0.018, [
      { t: 0.56, b: 0.52 }
    ]);
    details = radomeSeam(0.22, 0.50, 0.90);
  }

  else if (p === 'gulf_g7' || p === 'gulf_g8') {
    const sn = buildVisorNose(0.71, 0.054, 0.37, 0.35, 0.59, 0.100, 0.77, 0.36, 0.22, 0.050);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.056, 0.98, 0.45);
    cockpit = buildFlushCockpit(0.37, 0.35, 0.59, 0.100, 0.155, 0.310, 0.73, 0, [
      { t: 0.59, b: 0.54 }
    ], f, mull, (xBotF, xTopF, xEnd, yTop, ySill) =>
      `M ${xBotF.toFixed(1)} ${ySill.toFixed(1)} ` +
      `L ${xTopF.toFixed(1)} ${yTop.toFixed(1)} ` +
      `L ${(xEnd - nl * 0.045).toFixed(1)} ${yTop.toFixed(1)} ` +
      `Q ${(xEnd + nl * 0.008).toFixed(1)} ${(yTop + H * 0.02).toFixed(1)}, ${xEnd.toFixed(1)} ${(ySill - H * 0.035).toFixed(1)} ` +
      `Q ${(xEnd - nl * 0.015).toFixed(1)} ${ySill.toFixed(1)}, ${(xEnd - nl * 0.06).toFixed(1)} ${ySill.toFixed(1)} Z`
    );
    details = radomeSeam(0.23, 0.49, 0.90);
  }

  else if (p === 'falcon_8x') {
    const sn = buildVisorNose(0.70, 0.052, 0.39, 0.37, 0.58, 0.115, 0.78, 0.36, 0.22, 0.034);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.054, 0.96, 0.45);
    cockpit = buildFlushCockpit(0.39, 0.37, 0.58, 0.115, 0.155, 0.320, 0.75, 0.012, [
      { t: 0.57, b: 0.53 },
      { t: 0.67, b: 0.66 }
    ]);
    details = radomeSeam(0.24, 0.51, 0.90);
  }

  else if (p === 'falcon_6x') {
    const sn = buildVisorNose(0.69, 0.054, 0.38, 0.36, 0.58, 0.105, 0.78, 0.36, 0.22, 0.042);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.056, 0.96, 0.44);
    cockpit = buildFlushCockpit(0.38, 0.36, 0.58, 0.105, 0.150, 0.315, 0.74, 0.018, [
      { t: 0.57, b: 0.53 },
      { t: 0.66, b: 0.65 }
    ]);
    details = radomeSeam(0.23, 0.49, 0.90) +
      `<line x1="${(ox + nl * 0.90).toFixed(1)}" y1="${(crownY + 1.0).toFixed(1)}" x2="${(ox + nl * 1.04).toFixed(1)}" y2="${(crownY + 1.0).toFixed(1)}" stroke="${theme.accent}" stroke-width="1.5" opacity="0.78"/>`;
  }

  else if (p === 'falcon_10x') {
    const sn = buildVisorNose(0.69, 0.050, 0.40, 0.35, 0.60, 0.100, 0.80, 0.36, 0.22, 0.042);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.052, 0.98, 0.45);
    const glassCol = isLightSurface ? f : '#030917';
    cockpit = buildFlushCockpit(0.40, 0.35, 0.60, 0.100, 0.148, 0.305, 0.76, 0.032, [
      { t: 0.59, b: 0.54 },
      { t: 0.68, b: 0.67 }
    ], glassCol, mull);
    details = radomeSeam(0.24, 0.49, 0.90);
  }

  else if (p === 'praetor') {
    const sn = buildVisorNose(0.72, 0.050, 0.39, 0.37, 0.58, 0.110, 0.78, 0.36, 0.22, 0.038);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.052, 0.96, 0.45);
    cockpit = buildFlushCockpit(0.39, 0.37, 0.58, 0.110, 0.155, 0.320, 0.74, 0.032, [
      { t: 0.57, b: 0.53 },
      { t: 0.66, b: 0.65 }
    ]);
    details = radomeSeam(0.23, 0.52, 0.90);
  }

  else if (p === 'erj145') {
    const sn = buildVisorNose(0.74, 0.052, 0.41, 0.38, 0.59, 0.115, 0.78, 0.36, 0.20, 0.034);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.052, 0.96, 0.46);
    cockpit = buildFlushCockpit(0.41, 0.38, 0.59, 0.115, 0.160, 0.325, 0.73, 0.016, [
      { t: 0.58, b: 0.54 },
      { t: 0.66, b: 0.66 }
    ]);
    details = radomeSeam(0.24, 0.54, 0.91);
  }

  else if (p === 'crj') {
    const sn = buildVisorNose(0.69, 0.062, 0.34, 0.38, 0.53, 0.110, 0.72, 0.36, 0.24, 0.032);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.064, 0.88, 0.42);
    cockpit = buildFlushCockpit(0.34, 0.38, 0.53, 0.110, 0.155, 0.320, 0.71, 0.008, [
      { t: 0.53, b: 0.49 },
      { t: 0.63, b: 0.63 }
    ]);
    details = radomeSeam(0.20, 0.50, 0.90);
  }

  else if (p === 'boeing_737') {
    const sn = buildVisorNose(0.68, 0.058, 0.35, 0.36, 0.54, 0.110, 0.74, 0.36, 0.24, 0.030);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.064, 0.90, 0.42);
    cockpit = buildFlushCockpit(0.35, 0.36, 0.54, 0.110, 0.155, 0.302, 0.72, 0, [
      { t: 0.53, b: 0.49, yB: 0.302 },
      { t: 0.63, b: 0.62, yB: 0.332 }
    ], f, mull, (xBotF, xTopF, xEnd, yTop, ySill) => {
      const xDrop = ox + nl * 0.51;
      const xDeep = ox + nl * 0.63;
      const yDeep = ySill + H * 0.030;
      const yAftB = ySill + H * 0.008;
      return `M ${xBotF.toFixed(1)} ${ySill.toFixed(1)} L ${xTopF.toFixed(1)} ${yTop.toFixed(1)} ` +
        `L ${(xEnd - nl * 0.015).toFixed(1)} ${(yTop + H * 0.008).toFixed(1)} L ${xEnd.toFixed(1)} ${yAftB.toFixed(1)} ` +
        `L ${xDeep.toFixed(1)} ${yDeep.toFixed(1)} L ${xDrop.toFixed(1)} ${ySill.toFixed(1)} Z`;
    });
    details = radomeSeam(0.21, 0.48, 0.89);
  }

  else if (p === 'airbus_a320') {
    const sn = buildVisorNose(0.66, 0.095, 0.31, 0.36, 0.50, 0.105, 0.72, 0.40, 0.28, 0.038);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.098, 0.88, 0.40);
    cockpit = buildFlushCockpit(0.31, 0.36, 0.50, 0.105, 0.155, 0.308, 0.71, 0.044, [
      { t: 0.49, b: 0.46 },
      { t: 0.60, b: 0.60 }
    ]);
    details = radomeSeam(0.18, 0.46, 0.89);
  }

  else if (p === 'douglas_dc9_717') {
    const sn = buildVisorNose(0.69, 0.064, 0.36, 0.36, 0.55, 0.110, 0.76, 0.36, 0.24, 0.036);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.068, 0.92, 0.42);
    cockpit = buildFlushCockpit(0.36, 0.36, 0.55, 0.110, 0.155, 0.312, 0.73, 0.010, [
      { t: 0.54, b: 0.50 },
      { t: 0.64, b: 0.64 }
    ]);
    details = radomeSeam(0.22, 0.48, 0.89);
  }

  else if (p === 'fokker_70_100') {
    const sn = buildVisorNose(0.69, 0.062, 0.36, 0.35, 0.55, 0.105, 0.76, 0.36, 0.24, 0.036);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.064, 0.92, 0.42);
    cockpit = buildFlushCockpit(0.36, 0.35, 0.55, 0.105, 0.150, 0.308, 0.72, 0.012, [
      { t: 0.54, b: 0.50 },
      { t: 0.63, b: 0.63 }
    ]);
    details = radomeSeam(0.21, 0.48, 0.89);
  }

  else if (p === 'bae_146') {
    const sn = buildVisorNose(0.70, 0.060, 0.34, 0.38, 0.55, 0.115, 0.78, 0.36, 0.24, 0.042);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.062, 0.90, 0.44);
    cockpit = buildFlushCockpit(0.34, 0.38, 0.55, 0.115, 0.165, 0.320, 0.71, 0.020, [
      { t: 0.52, b: 0.48 },
      { t: 0.62, b: 0.62 }
    ]);
    details = radomeSeam(0.20, 0.50, 0.90);
  }

  else if (p === 'dornier_328') {
    const sn = buildVisorNose(0.74, 0.054, 0.35, 0.38, 0.54, 0.110, 0.76, 0.36, 0.22, 0.034);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.054, 0.88, 0.44);
    cockpit = buildFlushCockpit(0.35, 0.38, 0.54, 0.110, 0.155, 0.325, 0.71, 0.022, [
      { t: 0.53, b: 0.49 },
      { t: 0.62, b: 0.62 }
    ]);
    details = radomeSeam(0.20, 0.53, 0.91);
  }

  else if (p === 'ejet' || p === 'e195_e2') {
    const sn = buildVisorNose(0.68, 0.062, 0.35, 0.35, 0.56, 0.100, 0.78, 0.36, 0.24, 0.046);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.066, 0.94, 0.44);
    cockpit = buildFlushCockpit(0.35, 0.35, 0.56, 0.100, 0.150, 0.310, 0.72, 0.040, [
      { t: 0.54, b: 0.50 },
      { t: 0.63, b: 0.63 }
    ]);
    details = radomeSeam(0.21, 0.47, 0.89);
  }

  // =========================================================================
  // WIDEBODY NOSE PROFILES (PRESERVED FOR widebody.html)
  // =========================================================================
  else if (p === 'boeing_767_777') {
    const sn = buildVisorNose(0.61, 0.056, 0.36, 0.35, 0.56, 0.105, 0.78, 0.40, 0.40, 0.044);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.068, 0.88, 0.42);
    cockpit = buildFlushCockpit(0.36, 0.35, 0.56, 0.105, 0.148, 0.335, 0.75, 0.015, [
      { t: 0.54, b: 0.50 },
      { t: 0.64, b: 0.63 }
    ]);
    details = radomeSeam(0.22, 0.44, 0.89);
  }

  else if (p === 'boeing_787') {
    const og = buildContinuousOgive(0.62, 0.064, 0.32, 0.29, 0.80, 0.84);
    noseUpper = og.upper;
    noseLower = buildChin(og.tipY, 0.072, 0.88, 0.42);
    const yTop = crownY + H * 0.160;
    const ySill = crownY + H * 0.330;
    const xBF = ox + nl * 0.30, xTF = ox + nl * 0.52, xEnd = ox + nl * 0.74;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} ` +
      `Q ${(ox + nl * 0.39).toFixed(1)} ${(yTop + H * 0.022).toFixed(1)}, ${xTF.toFixed(1)} ${yTop.toFixed(1)} ` +
      `L ${xEnd.toFixed(1)} ${(yTop + H * 0.008).toFixed(1)} L ${xEnd.toFixed(1)} ${(ySill - H * 0.030).toFixed(1)} ` +
      `L ${(ox + nl * 0.62).toFixed(1)} ${ySill.toFixed(1)} Z" fill="${f}" stroke="${st}" stroke-width="0.68"/>` +
      `<line x1="${(ox + nl * 0.55).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.51).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.0" opacity="${mullOp}"/>`;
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
      `C ${ox.toFixed(1)} ${(tipY - H * 0.08).toFixed(1)}, ${(ox + nl * 0.18).toFixed(1)} ${(crownY + H * 0.26).toFixed(1)}, ${ws0x.toFixed(1)} ${ws0y.toFixed(1)} ` +
      `L ${ws1x.toFixed(1)} ${ws1y.toFixed(1)} ` +
      `C ${(ox + nl * 0.72).toFixed(1)} ${humpCrownY.toFixed(1)}, ${(ox + nl * 0.82).toFixed(1)} ${humpCrownY.toFixed(1)}, ${humpPeakX.toFixed(1)} ${humpCrownY.toFixed(1)} ` +
      `L ${humpEndX.toFixed(1)} ${humpCrownY.toFixed(1)} ` +
      `C ${(humpEndX + (humpFairEndX - humpEndX) * 0.48).toFixed(1)} ${humpCrownY.toFixed(1)}, ${(humpEndX + (humpFairEndX - humpEndX) * 0.56).toFixed(1)} ${crownY.toFixed(1)}, ${humpFairEndX.toFixed(1)} ${crownY.toFixed(1)}`;
    noseLower = buildChin(tipY, 0.080, 0.88, 0.42);

    const yTop = humpCrownY + humpH * 0.28;
    const ySill = crownY + H * 0.08;
    const xBF = ox + nl * 0.43, xTF = ox + nl * 0.60, xEnd = ox + nl * 0.82;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} L ${xTF.toFixed(1)} ${yTop.toFixed(1)} L ${xEnd.toFixed(1)} ${(yTop + humpH * 0.05).toFixed(1)} L ${xEnd.toFixed(1)} ${(ySill - humpH * 0.04).toFixed(1)} Z" fill="${f}" stroke="${st}" stroke-width="0.68"/>` +
      `<line x1="${(ox + nl * 0.62).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.58).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.0" opacity="${mullOp}"/>` +
      `<line x1="${(ox + nl * 0.72).toFixed(1)}" y1="${(yTop + 0.4).toFixed(1)}" x2="${(ox + nl * 0.71).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.0" opacity="${mullOp}"/>`;
    details = radomeSeam(0.22, 0.37, 0.89);
  }

  else if (p === 'airbus_widebody') {
    const sn = buildVisorNose(0.62, 0.082, 0.31, 0.36, 0.51, 0.110, 0.76, 0.44, 0.42, 0.044);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.088, 0.88, 0.40);
    const glassCol = ac.banditMask ? (isLightSurface ? f : '#030917') : f;
    const maskStroke = ac.banditMask ? '#0f172a' : st;
    cockpit = buildFlushCockpit(0.31, 0.36, 0.51, 0.110, 0.150, 0.340, 0.73, 0.042, [
      { t: 0.50, b: 0.46 },
      { t: 0.60, b: 0.60 }
    ], glassCol, mull);
    if (ac.banditMask) cockpit = `<g stroke="${maskStroke}" stroke-width="1.20">${cockpit}</g>`;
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
    noseLower = buildChin(tipY, 0.108, 0.84, 0.42);

    const yTop = crownY + H * 0.350;
    const ySill = crownY + H * 0.465;
    const xBF = ox + nl * 0.25, xTF = ox + nl * 0.40, xEnd = ox + nl * 0.61;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} L ${xTF.toFixed(1)} ${yTop.toFixed(1)} L ${xEnd.toFixed(1)} ${(yTop + H * 0.008).toFixed(1)} L ${xEnd.toFixed(1)} ${(ySill - H * 0.025).toFixed(1)} L ${(ox + nl * 0.52).toFixed(1)} ${ySill.toFixed(1)} Z" fill="${f}" stroke="${st}" stroke-width="0.68"/>` +
      `<line x1="${(ox + nl * 0.41).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.37).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.0" opacity="${mullOp}"/>` +
      `<line x1="${(ox + nl * 0.51).toFixed(1)}" y1="${(yTop + 0.4).toFixed(1)}" x2="${(ox + nl * 0.51).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.0" opacity="${mullOp}"/>`;
    details = radomeSeam(0.16, 0.51, 0.89);
  }

  else if (p === 'mcdonnell_dc10_md11') {
    const sn = buildVisorNose(0.64, 0.055, 0.37, 0.365, 0.57, 0.110, 0.78, 0.40, 0.40, 0.044);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.066, 0.88, 0.42);
    cockpit = buildFlushCockpit(0.37, 0.365, 0.57, 0.110, 0.150, 0.345, 0.75, 0.012, [
      { t: 0.55, b: 0.51 },
      { t: 0.65, b: 0.64 }
    ]);
    details = radomeSeam(0.22, 0.46, 0.89);
  }

  else if (p === 'lockheed_l1011') {
    const sn = buildVisorNose(0.64, 0.062, 0.35, 0.355, 0.56, 0.105, 0.80, 0.42, 0.42, 0.046);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.070, 0.88, 0.42);
    cockpit = buildFlushCockpit(0.35, 0.355, 0.56, 0.105, 0.148, 0.340, 0.75, 0.025, [
      { t: 0.53, b: 0.49 },
      { t: 0.64, b: 0.63 }
    ]);
    details = radomeSeam(0.21, 0.45, 0.89);
  }

  else {
    // Airbus A220-100 / A220-300 (ref: airbus_a220_100.jpg):
    const sn = buildVisorNose(0.66, 0.068, 0.33, 0.35, 0.55, 0.100, 0.80, 0.38, 0.26, 0.055);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.072, 0.92, 0.42);
    const glassCol = isLightSurface ? f : '#030917';
    cockpit = buildFlushCockpit(0.33, 0.35, 0.55, 0.100, 0.155, 0.310, 0.73, 0.036, [
      { t: 0.53, b: 0.49 },
      { t: 0.63, b: 0.63 }
    ], glassCol, mull);
    details = radomeSeam(0.19, 0.45, 0.89);
  }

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
// FAMILY-SPECIFIC VERTICAL FIN, DORSAL FILLET, LONG T-TAIL CAP & TRIJET S-DUCT
// =========================================================================
function buildSideEmpennage(ctx) {
  const {
    ac, ox, crownY, H, finH, finTopY, finTipPx, finRootLeadX, finRootTrailX,
    finTipLeadX, finTipTrailX, overallTailX, fusTipX, fuse, sweepDx, tl,
    s, theme, famCol, strokeCol, fillCol, isGhost
  } = ctx;

  const p = ac.noseProfile;
  const isLightTheme = theme.fuseFill === '#ffffff' || theme.fuseFill === '#f8fafc';
  const finFill = isGhost ? 'none' : (state.layers.livery && theme.livery ? theme.tailColor : famCol);
  // Tasteful architectural tint when livery is off so structural linework, rudder & T-tail cap pop crisply!
  const finOp = isGhost ? 1 : (state.layers.livery && theme.livery ? 0.92 : (isLightTheme ? 0.28 : 0.42));

  const is737 = p === 'boeing_737';
  const isGulf = p.startsWith('gulf_');
  const isFalcon = p.startsWith('falcon_');
  const isFalconTri = ac.tailType === 'trijet-cruciform';
  const isDC9 = p === 'douglas_dc9_717';
  const isCRJ = p === 'crj';
  const isERJ145 = p === 'erj145';
  const isBAe = p === 'bae_146';

  let dorsalExtFt = 7.5;
  if (is737) dorsalExtFt = 18.0;
  else if (isGulf) dorsalExtFt = 11.5;
  else if (isERJ145) dorsalExtFt = 11.0;
  else if (isBAe) dorsalExtFt = 9.5;
  else if (isFalcon && !isFalconTri) dorsalExtFt = 9.0;
  else if (p === 'airbus_a320' || p === 'a220' || p === 'ejet' || p === 'e195_e2') dorsalExtFt = 7.5;
  else if (isCRJ) dorsalExtFt = 8.0;
  else if (isDC9 || p === 'fokker_70_100') dorsalExtFt = 7.5;

  const rLeadX = isBAe ? (finRootLeadX - 2.0 * s) : finRootLeadX;
  const tLeadX = isBAe ? (finTipLeadX - 1.4 * s) : finTipLeadX;
  const tTrailX = finTipTrailX;
  const rTrailX = finRootTrailX;
  const effTipPx = tTrailX - tLeadX;
  const effSweepDx = tLeadX - rLeadX;
  const dorsalX = rLeadX - dorsalExtFt * s;

  const rootBaseY = isGhost ? (crownY + H * 0.04) : (crownY + H * 0.28);
  const trailSeatY = isGhost ? (crownY + H * 0.16) : Math.min(crownY + H * 0.42, fuse.tailTipY + H * 0.04);

  let finBehind = '';

  // 1. Vertical Tail Fin
  let finPath;
  if (is737) {
    const kX = rLeadX + effSweepDx * 0.24;
    const kY = crownY - finH * 0.24;
    finPath = `M ${dorsalX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `L ${kX.toFixed(1)} ${kY.toFixed(1)} ` +
      `L ${tLeadX.toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${tTrailX.toFixed(1)} ${(finTopY + 0.35 * s).toFixed(1)} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${dorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else if (isFalconTri) {
    const sdTopY = crownY - Math.min(H * 0.36, 2.95 * s);
    const finJoinX = rLeadX + effSweepDx * ((crownY - sdTopY) / finH) - 2.0 * s;
    finPath = `M ${(finJoinX - 2.0 * s).toFixed(1)} ${(sdTopY + 0.4).toFixed(1)} ` +
      `Q ${(finJoinX + 1.2 * s).toFixed(1)} ${(sdTopY - 0.3 * s).toFixed(1)}, ${(rLeadX + effSweepDx * 0.36).toFixed(1)} ${(crownY - finH * 0.36).toFixed(1)} ` +
      `L ${(tLeadX - 0.2 * s).toFixed(1)} ${(finTopY + 0.4 * s).toFixed(1)} ` +
      `Q ${tLeadX.toFixed(1)} ${finTopY.toFixed(1)}, ${(tLeadX + effTipPx * 0.30).toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${tTrailX.toFixed(1)} ${(finTopY + 0.6 * s).toFixed(1)} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${(finJoinX - 2.0 * s).toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else if (isCRJ) {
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
  } else if (isGulf) {
    // Gulfstream: single taut smooth concave dorsal fillet flowing directly from crownY into the swept fin LE!
    finPath = `M ${dorsalX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `C ${(dorsalX + (rLeadX - dorsalX) * 0.62).toFixed(1)} ${(crownY - 0.1 * s).toFixed(1)}, ${(rLeadX - 0.5 * s).toFixed(1)} ${(crownY - finH * 0.04).toFixed(1)}, ${(rLeadX + effSweepDx * 0.24).toFixed(1)} ${(crownY - finH * 0.24).toFixed(1)} ` +
      `L ${tLeadX.toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${tTrailX.toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${dorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else if (isFalcon && ac.tailType !== 't-tail') {
    finPath = `M ${dorsalX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `C ${(dorsalX + (rLeadX - dorsalX) * 0.65).toFixed(1)} ${(crownY - 0.1 * s).toFixed(1)}, ${(rLeadX - 0.5 * s).toFixed(1)} ${(crownY - finH * 0.04).toFixed(1)}, ${(rLeadX + effSweepDx * 0.24).toFixed(1)} ${(crownY - finH * 0.24).toFixed(1)} ` +
      `L ${(tLeadX - 0.3 * s).toFixed(1)} ${(finTopY + 0.6 * s).toFixed(1)} ` +
      `Q ${tLeadX.toFixed(1)} ${finTopY.toFixed(1)}, ${(tLeadX + effTipPx * 0.32).toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${tTrailX.toFixed(1)} ${(finTopY + 0.7 * s).toFixed(1)} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${dorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else {
    const blendFrac = isERJ145 ? 0.28 : 0.22;
    finPath = `M ${dorsalX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `C ${(dorsalX + (rLeadX - dorsalX) * 0.68).toFixed(1)} ${(crownY - 0.1 * s).toFixed(1)}, ${(rLeadX - 0.6 * s).toFixed(1)} ${(crownY - finH * 0.05).toFixed(1)}, ${(rLeadX + effSweepDx * blendFrac).toFixed(1)} ${(crownY - finH * blendFrac).toFixed(1)} ` +
      `L ${tLeadX.toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${tTrailX.toFixed(1)} ${(finTopY + (ac.tailType === 't-tail' ? 0 : 0.35 * s)).toFixed(1)} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${dorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  }

  // Solid base mask under translucent fin tint so background grid lines never bleed through the fin!
  if (!isGhost && !(state.layers.livery && theme.livery)) {
    finBehind += `<path d="${finPath}" fill="${fillCol}" stroke="none"/>`;
  }
  finBehind += `<path d="${finPath}" fill="${finFill}" fill-opacity="${finOp}" stroke="${strokeCol}" stroke-width="${isGhost ? 1.5 : 1.15}" ${isGhost ? 'stroke-dasharray="5,3"' : ''}/>`;
  if (!isGhost) {
    const rudTopX = tTrailX - effTipPx * 0.32;
    const rudBotX = rTrailX - (rTrailX - rLeadX) * 0.26;
    finBehind += `<line x1="${rudTopX.toFixed(1)}" y1="${(finTopY + 1.4).toFixed(1)}" x2="${rudBotX.toFixed(1)}" y2="${(crownY - 0.5).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.72" opacity="0.55"/>`;
  }

  // 2. Tri-jet Dorsal #2 S-Duct (Falcon 900/7X/8X flat-topped horizontal dorsal nacelle, or widebody L-1011)
  const isWingTrijet = ac.engLayout === 'wing-trijet';
  const isWideSDuct = isWingTrijet && ac.centerEngMount === 's-duct';
  if (isFalconTri) {
    const sdH = Math.min(H * 0.35, 2.85 * s);
    const sdTopY = crownY - sdH;
    const nacLeadX = ox + ac.nacX * s;
    const sdLeadX = Math.min(rLeadX - 5.2 * s, nacLeadX - 4.0 * s);
    const sdRearTopX = Math.max(rLeadX + effSweepDx * 0.28, fusTipX - 3.0 * s);
    const nozR = Math.min(H * 0.14, 1.12 * s);
    const ductD = `M ${(sdLeadX + 0.5 * s).toFixed(1)} ${sdTopY.toFixed(1)} ` +
      `L ${sdRearTopX.toFixed(1)} ${sdTopY.toFixed(1)} ` +
      `L ${fusTipX.toFixed(1)} ${(fuse.tailTipY - nozR).toFixed(1)} ` +
      `L ${fusTipX.toFixed(1)} ${(fuse.tailTipY + nozR).toFixed(1)} ` +
      `L ${sdLeadX.toFixed(1)} ${(crownY + H * 0.22).toFixed(1)} ` +
      `L ${sdLeadX.toFixed(1)} ${(sdTopY + 0.35 * s).toFixed(1)} ` +
      `Q ${sdLeadX.toFixed(1)} ${sdTopY.toFixed(1)}, ${(sdLeadX + 0.5 * s).toFixed(1)} ${sdTopY.toFixed(1)} Z`;
    finBehind += `<path d="${ductD}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="1.12" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    if (!isGhost) {
      finBehind += `<line x1="${(sdLeadX + 0.8 * s).toFixed(1)}" y1="${(sdTopY + 0.4).toFixed(1)}" x2="${(sdLeadX + 0.8 * s).toFixed(1)}" y2="${(crownY - 0.2).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.82" opacity="0.72"/>`;
    }
  } else if (isWideSDuct) {
    const intakeH = ac.nacOD * 0.86 * s;
    const intakeX = rLeadX - 4.8 * s;
    const nozHalf = ac.nacOD * 0.32 * s;
    finBehind += `<path d="M ${intakeX.toFixed(1)} ${(crownY - intakeH).toFixed(1)} C ${(intakeX + 5.0 * s).toFixed(1)} ${(crownY - intakeH).toFixed(1)}, ${(rLeadX + 4.0 * s).toFixed(1)} ${(crownY - intakeH * 0.20).toFixed(1)}, ${(fusTipX - 1.5 * s).toFixed(1)} ${(fuse.tailTipY - nozHalf * 1.05).toFixed(1)} L ${fusTipX.toFixed(1)} ${(fuse.tailTipY - nozHalf).toFixed(1)} L ${fusTipX.toFixed(1)} ${(fuse.tailTipY + nozHalf).toFixed(1)} L ${intakeX.toFixed(1)} ${(crownY + 0.8).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="1.15" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
  }

  // 3. Horizontal Stabilizer + Long Overhanging T-Tail Bullet Pod (projects all the way aft to overallTailX!)
  let hStabFront = '';
  const drawAirfoilStab = (yLead, lX, tX, thick, dropAft = 0) => {
    const len = Math.max(4, tX - lX);
    const hT = thick * s;
    const yTrail = yLead + dropAft;
    return `<path d="M ${lX.toFixed(1)} ${yLead.toFixed(1)} ` +
      `Q ${(lX + len * 0.24).toFixed(1)} ${(yLead - hT * 0.60).toFixed(1)}, ${tX.toFixed(1)} ${(yTrail - hT * 0.12).toFixed(1)} ` +
      `L ${tX.toFixed(1)} ${(yTrail + hT * 0.16).toFixed(1)} ` +
      `Q ${(lX + len * 0.28).toFixed(1)} ${(yLead + hT * 0.62).toFixed(1)}, ${lX.toFixed(1)} ${yLead.toFixed(1)} Z" ` +
      `fill="${isGhost ? 'none' : fillCol}" stroke="${strokeCol}" stroke-width="1.0" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
  };

  if (ac.tailType === 't-tail') {
    const fwdOver = (isDC9 ? 2.8 : (isGulf ? 2.4 : (isCRJ ? 2.4 : (isBAe ? 2.2 : 1.9)))) * s;
    const bLead = tLeadX - fwdOver;
    const stabEndX = Math.max(overallTailX, tTrailX + 2.4 * s);
    const bTrail = Math.min(stabEndX - 1.0 * s, tTrailX + 1.8 * s);
    const bH = (isDC9 || isBAe ? 1.08 : (isGulf || isCRJ ? 0.96 : 0.85)) * s;
    const bY = finTopY + bH * 0.42;
    const bulletD = `M ${bLead.toFixed(1)} ${bY.toFixed(1)} ` +
      `C ${bLead.toFixed(1)} ${(bY - bH * 0.82).toFixed(1)}, ${(bLead + (bTrail - bLead) * 0.22).toFixed(1)} ${(bY - bH * 0.88).toFixed(1)}, ${(bLead + (bTrail - bLead) * 0.54).toFixed(1)} ${(bY - bH * 0.52).toFixed(1)} ` +
      `L ${bTrail.toFixed(1)} ${(bY - bH * 0.08).toFixed(1)} ` +
      `L ${bTrail.toFixed(1)} ${(bY + bH * 0.18).toFixed(1)} ` +
      `C ${(bLead + (bTrail - bLead) * 0.42).toFixed(1)} ${(bY + bH * 0.62).toFixed(1)}, ${bLead.toFixed(1)} ${(bY + bH * 0.58).toFixed(1)}, ${bLead.toFixed(1)} ${bY.toFixed(1)} Z`;
    hStabFront += `<path d="${bulletD}" fill="${isGhost ? 'none' : fillCol}" stroke="${strokeCol}" stroke-width="1.0" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    const stabLeadX = tLeadX - (isDC9 ? 0.2 : 0.6) * s;
    const stabY = isDC9 ? (bY + bH * 0.36) : (bY + 0.10 * s);
    const stabDrop = (isDC9 ? 0.72 : (isGulf ? 0.55 : (isCRJ ? 0.62 : 0.48))) * s;
    hStabFront += drawAirfoilStab(stabY, stabLeadX, stabEndX, 0.80, stabDrop);
  } else if (isFalconTri) {
    // Falcon 900 / 7X / 8X: horizontal stabilizer sits ~38% up the vertical fin, ABOVE the #2 S-duct top!
    const frac = 0.38;
    const hY = crownY - finH * frac;
    const fLead = rLeadX + effSweepDx * frac;
    const fTrail = rTrailX + (tTrailX - rTrailX) * frac;
    hStabFront += drawAirfoilStab(hY, fLead - 1.6 * s, Math.max(overallTailX, fTrail + 3.0 * s), 0.88, 0.95 * s);
  } else if (ac.tailType === 'cruciform') {
    const frac = 0.34;
    const hY = crownY - finH * frac;
    const fLead = rLeadX + effSweepDx * frac;
    const fTrail = rTrailX + (tTrailX - rTrailX) * frac;
    hStabFront += drawAirfoilStab(hY, fLead - 1.8 * s, Math.max(overallTailX, fTrail + 2.8 * s), 0.92, 0.75 * s);
  } else {
    const stabY = fuse.tailTipY + H * 0.05;
    hStabFront += drawAirfoilStab(stabY, fusTipX - tl * 0.44, overallTailX, 1.05, -1.05 * s);
  }

  if (!isGhost && isFalconTri) {
    const nozR = Math.min(H * 0.125, 1.02 * s);
    const nozL = 0.9 * s;
    hStabFront += `<path d="M ${fusTipX.toFixed(1)} ${(fuse.tailTipY - nozR).toFixed(1)} L ${(fusTipX + nozL).toFixed(1)} ${(fuse.tailTipY - nozR * 0.82).toFixed(1)} L ${(fusTipX + nozL).toFixed(1)} ${(fuse.tailTipY + nozR * 0.82).toFixed(1)} L ${fusTipX.toFixed(1)} ${(fuse.tailTipY + nozR).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.85"/>`;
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
  else if (p.startsWith('gulf_') || p === 'boeing_737') { tipR = 0.21; c2 = 0.60; }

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
