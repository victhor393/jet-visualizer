'use strict';

// =========================================================================
// FAMILY-SPECIFIC SIDE & TOP-DOWN FUSELAGE, NOSE, TAILCONE & EMPENNAGE LOFTS
// Calibrated pixel-for-pixel against real photos & 3-views (G550/G5700, 737,
// A318, A220, E-Jet, 717, Falcon, CRJ, ERJ, BAe 146, D328JET, and widebodies).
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
  const isFalconTwin = (p === 'falcon_6x' || p === 'falcon_900' || p === 'falcon_8x') && !isFalconTri;

  // Tailcone vertical center, upper spine slope & strictly CONVEX "boat-tail" lower upsweep
  // Measured directly off G550 photo (`g550_1.jpg`) & pixel-exact G5700 overlay:
  // - Rear-engined T-tails end in a rounded parabolic bullet cap around y = 0.37-0.39*H,
  //   with the upper spine sloping gently down beneath the vertical fin and the lower belly beginning
  //   a long, graceful, subtly convex upsweep right aft of the wing trailing-edge fairing!
  let apuFrac = ac.isUnderwing ? 0.195 : 0.38;
  let apuHalfFrac = 0.038;
  let upperDropStart = 0.38;
  let bellyExtMult = ac.isUnderwing ? 0.32 : 0.36;
  let boatFullness = 0.15;
  let roundBullet = !ac.isUnderwing && !isFalconTri;

  if (isFalconTri) {
    // Falcon 900/9000/7X/8X (`grid_f900_tail.png`, `photo_f8x_tail.png`): horizontal cylindrical #2 center-engine banjo tailpipe protruding ~4 ft past rudder TE!
    apuFrac = 0.315; apuHalfFrac = 0.135; upperDropStart = 0.56; bellyExtMult = 0.48; boatFullness = 0.175; roundBullet = false;
  } else if (isFalconTwin) {
    apuFrac = 0.38; apuHalfFrac = 0.044; upperDropStart = 0.36; bellyExtMult = 0.40; boatFullness = 0.16;
  } else if (p === 'gulf_g280') {
    // Gulfstream G280 / G2800 (IAI — `N28GL` g280_1.jpg, `N45KK` g280_2.jpg): high blunt rounded-vertical APU tailcap!
    apuFrac = 0.290; apuHalfFrac = 0.108; upperDropStart = 0.36; bellyExtMult = 0.44; boatFullness = 0.155; roundBullet = false;
  } else if (p === 'gulf_g7' || p === 'gulf_g8') {
    // Modern Gulfstream G500/G600/G700/G800 (`OO-WEG` g700_1.jpg, `N5456W` g600_1.jpg): sleek higher-set canted APU tailcone!
    apuFrac = 0.305; apuHalfFrac = 0.056; upperDropStart = 0.34; bellyExtMult = 0.44; boatFullness = 0.145; roundBullet = false;
  } else if (p.startsWith('gulf_')) {
    apuFrac = 0.390; apuHalfFrac = 0.036; upperDropStart = 0.32; bellyExtMult = 0.46; boatFullness = 0.13;
  } else if (p === 'falcon_10x') {
    apuFrac = 0.375; apuHalfFrac = 0.038; upperDropStart = 0.32; bellyExtMult = 0.42; boatFullness = 0.14;
  } else if (p === 'crj') {
    // Bombardier Challenger / CRJ100-1000 (`bombardier_crj700.gif`, `bombardier_crj200.jpeg`): clean blunt rounded-vertical APU tailcone!
    apuFrac = 0.345; apuHalfFrac = 0.088; upperDropStart = 0.38; bellyExtMult = 0.46; boatFullness = 0.12; roundBullet = false;
  } else if (p === 'erj145') {
    apuFrac = 0.34; apuHalfFrac = 0.054; upperDropStart = 0.40; bellyExtMult = 0.48; boatFullness = 0.095; roundBullet = false;
  } else if (p === 'praetor') {
    apuFrac = 0.365; apuHalfFrac = 0.042; upperDropStart = 0.36; bellyExtMult = 0.44; boatFullness = 0.13; roundBullet = true;
  } else if (p === 'douglas_dc9_717') {
    apuFrac = 0.345; apuHalfFrac = 0.068; upperDropStart = 0.38; bellyExtMult = 0.38; boatFullness = 0.13; roundBullet = false;
  } else if (p === 'fokker_70_100') {
    // Fokker 70 / 100 (`fokker100_2.jpg` VH-UQG closed clamshell airbrake, `fokker_100.jpeg`):
    // Flat upper spine through rudder base into wide softly-rounded vertical closed clamshell tailcone!
    apuFrac = 0.275; apuHalfFrac = 0.140; upperDropStart = 0.64; bellyExtMult = 0.48; boatFullness = 0.13; roundBullet = false;
  } else if (p === 'bae_146') {
    apuFrac = 0.29; apuHalfFrac = 0.096; upperDropStart = 0.50; bellyExtMult = 0.36; boatFullness = 0.13; roundBullet = false;
  } else if (p === 'dornier_328') {
    // Dornier 328JET (`do328jet_1.jpg`, `do328jet_2.jpg`): long slender pointed tailcone bullet protruding well past rudder!
    apuFrac = 0.35; apuHalfFrac = 0.032; upperDropStart = 0.40; bellyExtMult = 0.42; boatFullness = 0.12; roundBullet = true;
  } else if (p === 'boeing_737') {
    // On Boeing 737 (`grid_tail_ref.png`), upper spine stays nearly straight (`top ~ 0.078*H` behind horizontal stab root)
    // and lower belly sweeps smoothly along the exact fitted convex arc (`x=58..96.2'`, max err < 0.007*H) into a softly rounded APU chin at `0.375*H`!
    apuFrac = 0.226; apuHalfFrac = 0.148; upperDropStart = 0.46; bellyExtMult = 0.70; boatFullness = 0.235; roundBullet = false;
  } else if (p === 'airbus_a320') {
    apuFrac = 0.205; apuHalfFrac = 0.056; upperDropStart = 0.56; bellyExtMult = 0.52; boatFullness = 0.075; roundBullet = false;
  } else if (p === 'a220') {
    apuFrac = 0.210; apuHalfFrac = 0.058; upperDropStart = 0.56; bellyExtMult = 0.52; boatFullness = 0.080; roundBullet = false;
  } else if (p === 'ejet' || p === 'e195_e2') {
    // Embraer E170-E195 & E2 (`erj195_2.jpg` ZS-YDG, `erj195_1.jpg` HB-JVZ):
    // Straight gentle-taper upper spine starting under the dorsal strake -> ZERO droop behind rudder into bare-titanium APU cone!
    apuFrac = 0.160; apuHalfFrac = 0.060; upperDropStart = 0.04; bellyExtMult = 0.56; boatFullness = 0.085; roundBullet = false;
  } else if (isWidebody) {
    apuFrac = 0.205; apuHalfFrac = 0.050; upperDropStart = 0.58; bellyExtMult = 0.42; boatFullness = 0.095; roundBullet = false;
  }

  const apuMidY = crownY + H * apuFrac;
  const apuHalfH = H * apuHalfFrac;
  const bellySweepX = Math.max(ox + nl * 1.15, tailStartX - tl * bellyExtMult);
  const bellySpan = fusTipX - bellySweepX;

  const f = theme.winFill;
  const st = theme.fuseStroke;
  const isLightSurface = theme.livery || theme.fuseFill === '#ffffff' || theme.fuseFill === '#f8fafc';
  const mull = isLightSurface ? theme.fuseFill : theme.fuseStroke;
  const mullOp = isLightSurface ? '0.96' : '0.86';
  const mullW = Math.max(0.85, Math.min(1.65, 0.16 * s)).toFixed(2);

  // Upper tailcone spine + rounded bullet cap (on bizjets/T-tails) or smooth rounded-chin Boeing 737 APU tailcone + fitted convex boat-tail sweep!
  const is737Tail = p === 'boeing_737';
  const isModernGulfTail = p === 'gulf_g7' || p === 'gulf_g8';
  const isG280Tail = p === 'gulf_g280';
  const isCRJTail = p === 'crj';
  const isFokkerTail = p === 'fokker_70_100';
  const isEJetTail = p === 'ejet' || p === 'e195_e2';
  const tipTopX = roundBullet ? (fusTipX - apuHalfH * 0.90) : fusTipX;
  const tipBotX = is737Tail ? (fusTipX - 1.80 * s) : (isModernGulfTail ? (fusTipX - 0.55 * s) : ((isG280Tail || isCRJTail) ? (fusTipX - 0.25 * s) : (isFokkerTail ? (fusTipX - 0.30 * s) : (isEJetTail ? (fusTipX - 0.22 * s) : tipTopX))));
  const tipCapSeg = roundBullet
    ? `C ${(fusTipX + apuHalfH * 0.32).toFixed(1)} ${(apuMidY - apuHalfH * 0.48).toFixed(1)}, ${(fusTipX + apuHalfH * 0.32).toFixed(1)} ${(apuMidY + apuHalfH * 0.48).toFixed(1)}, ${tipTopX.toFixed(1)} ${(apuMidY + apuHalfH).toFixed(1)}`
    : (is737Tail
      ? `C ${(fusTipX - 0.12 * s).toFixed(1)} ${(apuMidY + apuHalfH * 0.38).toFixed(1)}, ${(tipBotX + 0.95 * s).toFixed(1)} ${(apuMidY + apuHalfH - 0.18 * s).toFixed(1)}, ${tipBotX.toFixed(1)} ${(apuMidY + apuHalfH).toFixed(1)}`
      : (isModernGulfTail
        ? `Q ${(fusTipX + 0.12 * s).toFixed(1)} ${(apuMidY + apuHalfH * 0.10).toFixed(1)}, ${tipBotX.toFixed(1)} ${(apuMidY + apuHalfH).toFixed(1)}`
        : ((isG280Tail || isCRJTail || isFokkerTail || isEJetTail)
          ? `C ${(fusTipX + (isFokkerTail ? 0.32 : (isEJetTail ? 0.24 : 0.25)) * s).toFixed(1)} ${(apuMidY - apuHalfH * 0.48).toFixed(1)}, ${(fusTipX + (isFokkerTail ? 0.28 : (isEJetTail ? 0.22 : 0.22)) * s).toFixed(1)} ${(apuMidY + apuHalfH * 0.55).toFixed(1)}, ${tipBotX.toFixed(1)} ${(apuMidY + apuHalfH).toFixed(1)}`
          : `L ${tipBotX.toFixed(1)} ${(apuMidY + apuHalfH).toFixed(1)}`)));

  const lowCtrl1X = tipBotX - bellySpan * (is737Tail ? 0.22 : (isFalconTri ? 0.24 : 0.22));
  const lowCtrl1Y = Math.min(bellyY, apuMidY + apuHalfH + H * boatFullness);
  const lowCtrl2X = bellySweepX + bellySpan * (is737Tail ? 0.29 : 0.36);
  // On Falcon trijets (`grid_f900_tail.png`, `photo_f8x_tail.png`), the upper tailcone runs flat under the S-duct and steps smoothly
  // onto the cylindrical horizontal #2 center-engine exhaust housing protruding ~4 ft aft of the rudder base!
  const upperTailSeg = isFalconTri
    ? `L ${(fusTipX - 4.0 * s).toFixed(1)} ${crownY.toFixed(1)} ` +
      `C ${(fusTipX - 3.6 * s).toFixed(1)} ${(crownY + H * 0.08).toFixed(1)}, ${(fusTipX - 3.1 * s).toFixed(1)} ${(apuMidY - apuHalfH - H * 0.032).toFixed(1)}, ${(fusTipX - 2.0 * s).toFixed(1)} ${(apuMidY - apuHalfH - H * 0.025).toFixed(1)} ` +
      `C ${(fusTipX - 0.9 * s).toFixed(1)} ${(apuMidY - apuHalfH - H * 0.018).toFixed(1)}, ${(fusTipX - 0.25 * s).toFixed(1)} ${(apuMidY - apuHalfH - H * 0.008).toFixed(1)}, ${tipTopX.toFixed(1)} ${(apuMidY - apuHalfH).toFixed(1)}`
    : (isEJetTail
      // Embraer E-Jet straight gentle-taper upper spine (`ZS-YDG`): smoothly straight from L2 under the fin to the titanium APU cone (NO sudden droop!)
      ? `L ${(tailStartX + tl * 0.04).toFixed(1)} ${crownY.toFixed(1)} ` +
        `C ${(tailStartX + tl * 0.36).toFixed(1)} ${(crownY + (apuMidY - apuHalfH - crownY) * 0.33).toFixed(1)}, ${(tailStartX + tl * 0.72).toFixed(1)} ${(crownY + (apuMidY - apuHalfH - crownY) * 0.72).toFixed(1)}, ${tipTopX.toFixed(1)} ${(apuMidY - apuHalfH).toFixed(1)}`
      : `L ${(tailStartX + tl * upperDropStart).toFixed(1)} ${crownY.toFixed(1)} ` +
        `C ${(tailStartX + tl * (upperDropStart + (1 - upperDropStart) * 0.45)).toFixed(1)} ${(crownY + (apuMidY - apuHalfH - crownY) * (is737Tail ? 0.28 : 0.22)).toFixed(1)}, ${(tipTopX - tl * 0.08).toFixed(1)} ${(apuMidY - apuHalfH - H * (is737Tail ? 0.01 : 0.02)).toFixed(1)}, ${tipTopX.toFixed(1)} ${(apuMidY - apuHalfH).toFixed(1)}`);
  const tailAndBellyBack = [
    upperTailSeg,
    tipCapSeg,
    isFalconTri
      ? `C ${(tipBotX - 1.2 * s).toFixed(1)} ${(apuMidY + apuHalfH + H * 0.028).toFixed(1)}, ${(tipBotX - 2.6 * s).toFixed(1)} ${(apuMidY + apuHalfH + H * 0.068).toFixed(1)}, ${(tipBotX - 3.8 * s).toFixed(1)} ${(apuMidY + apuHalfH + H * 0.105).toFixed(1)} ` +
        `C ${lowCtrl1X.toFixed(1)} ${lowCtrl1Y.toFixed(1)}, ${lowCtrl2X.toFixed(1)} ${bellyY.toFixed(1)}, ${bellySweepX.toFixed(1)} ${bellyY.toFixed(1)}`
      : `C ${lowCtrl1X.toFixed(1)} ${lowCtrl1Y.toFixed(1)}, ${lowCtrl2X.toFixed(1)} ${bellyY.toFixed(1)}, ${bellySweepX.toFixed(1)} ${bellyY.toFixed(1)}`
  ].join(' ');

  // Lower chin cubic Bezier from chinStartX -> nose tip (returns path segment and stores geometry for flush nose-gear doors)
  let chinBez = null;
  const buildChin = (tipY, tipDnR = 0.052, chinStartF = 0.64, bellyPullF = 0.46) => {
    const x0 = ox + nl * chinStartF, y0 = bellyY;
    const x1 = ox + nl * (chinStartF * bellyPullF), y1 = bellyY;
    const x2 = ox, y2 = tipY + H * tipDnR;
    const x3 = ox, y3 = tipY;
    chinBez = { x0, y0, x1, y1, x2, y2, x3, y3 };
    return `L ${x0.toFixed(1)} ${y0.toFixed(1)} ` +
      `C ${x1.toFixed(1)} ${y1.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}, ${x3.toFixed(1)} ${y3.toFixed(1)} Z`;
  };

  // Continuous convex ogive (787)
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

  // Taut conical-parabolic radome + raked windshield + gradual brow arch (capped so wide-barrel airliners with long browSpan don't balloon!)
  const buildVisorNose = (tipFrac, tipUpR, ws0x, ws0y, ws1x, ws1y, crownX = 0.88, radC2F = 0.44, radC2Lift = 0.36, filletF = 0.044) => {
    const tipY = crownY + H * tipFrac;
    const wsDx = ws1x - ws0x;
    const wsDy = ws0y - ws1y;
    const wsSlope = wsDy / wsDx;
    const f0x = ws0x - filletF;
    const f0y = ws0y + (tipFrac - ws0y) * (filletF / ws0x) * 0.82;
    const f1x = ws0x + filletF * 0.75;
    const f1y = ws0y - wsSlope * (filletF * 0.75);
    const radC2x = f0x * radC2F;
    const radC2y = f0y + (tipFrac - f0y) * radC2Lift;
    const browSpan = crownX - ws1x;
    const b1x = ws1x + browSpan * 0.36;
    const b1y = Math.max(ws1y * 0.44, ws1y - wsSlope * (browSpan * 0.36) * 0.62);
    const b2x = ws1x + browSpan * 0.72;
    const b2y = ws1y > 0.16 ? (ws1y * 0.07) : 0;
    const upper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * tipUpR).toFixed(1)}, ${(ox + nl * radC2x).toFixed(1)} ${(crownY + H * radC2y).toFixed(1)}, ${(ox + nl * f0x).toFixed(1)} ${(crownY + H * f0y).toFixed(1)} ` +
      `Q ${(ox + nl * ws0x).toFixed(1)} ${(crownY + H * ws0y).toFixed(1)}, ${(ox + nl * f1x).toFixed(1)} ${(crownY + H * f1y).toFixed(1)} ` +
      `L ${(ox + nl * ws1x).toFixed(1)} ${(crownY + H * ws1y).toFixed(1)} ` +
      `C ${(ox + nl * b1x).toFixed(1)} ${(crownY + H * b1y).toFixed(1)}, ${(ox + nl * b2x).toFixed(1)} ${(crownY + H * b2y).toFixed(1)}, ${(ox + nl * crownX).toFixed(1)} ${crownY.toFixed(1)} ` +
      `L ${(ox + nl).toFixed(1)} ${crownY.toFixed(1)}`;
    return { tipY, upper };
  };

  // Multi-pane flight-deck glazing calibrated to real windshield rake & length
  const buildFlushCockpit = (ws0x, ws0y, ws1x, ws1y, topF, sillF, endX, aftKickF, mullXs, glassFill = f, mullCol = mull, customFn = null) => {
    const inset = 0.015;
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
        `L ${(xEnd - nl * 0.012).toFixed(1)} ${(yTop + H * 0.004).toFixed(1)} ` +
        `L ${xEnd.toFixed(1)} ${yAftBot.toFixed(1)} ` +
        (aftKickF > 0.006 ? `L ${xKickStart.toFixed(1)} ${ySill.toFixed(1)} ` : '') +
        `Z`;
    }
    let g = `<path d="${pathD}" fill="${glassFill}" stroke="${st}" stroke-width="0.65"/>`;
    for (const mx of mullXs) {
      const xT = ox + nl * mx.t;
      const xB = ox + nl * mx.b;
      const yB = mx.yB !== undefined ? (crownY + H * mx.yB) : ySill;
      g += `<line x1="${xT.toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${xB.toFixed(1)}" y2="${yB.toFixed(1)}" stroke="${mullCol}" stroke-width="${mullW}" opacity="${mullOp}"/>`;
    }
    return g;
  };

  const radomeSeam = (frac, topFrac, botFrac) => {
    const sx = ox + nl * frac;
    const yT = crownY + H * topFrac;
    const yB = crownY + H * botFrac;
    return `<path d="M ${sx.toFixed(1)} ${yT.toFixed(1)} Q ${(sx + 1.1).toFixed(1)} ${((yT + yB) / 2).toFixed(1)}, ${(sx + 0.2).toFixed(1)} ${yB.toFixed(1)}" fill="none" stroke="${st}" stroke-width="0.55" opacity="0.26"/>`;
  };

  let noseUpper = '';
  let noseLower = '';
  let cockpit = '';
  let details = '';

  // =========================================================================
  // REGIONAL & BUSINESS JET NOSE PROFILES (17 FAMILIES — PHOTO & 3-VIEW CALIBRATED)
  // =========================================================================
  if (p === 'gulf_classic') {
    // Gulfstream G-IV / G-V / G550 / G5500 / G5700 (pixel-matched to g550_1.jpg & G5700 overlay!):
    // Smooth parabolic radome tip + taut conical radome + ~31° raked windshield + sleek 2-pane side cockpit window!
    const sn = buildVisorNose(0.725, 0.052, 0.35, 0.385, 0.59, 0.115, 0.90, 0.44, 0.36, 0.048);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.056, 0.63, 0.46);
    cockpit = buildFlushCockpit(0.35, 0.385, 0.59, 0.115, 0.158, 0.326, 0.70, 0.008, [
      { t: 0.55, b: 0.48 }
    ]);
    details = radomeSeam(0.20, 0.51, 0.88);
  }

  else if (p === 'gulf_g280') {
    // Gulfstream G280 / G2800 (IAI — pixel-fitted to N28GL `g280_1.jpg` & N45KK `g280_2.jpg`, 0px error):
    // Low-apex sleek IAI bullet radome (`tipY=0.840*H`), steeply raked flat windshield (`0.435..0.665*nl`),
    // short low C1-smooth forehead reaching dead-flat crown by `1.02*nl` (ahead of L1), flat chin from `0.52*nl`,
    // and distinctive IAI 2-pane cockpit with strictly-parallel Pane 1 and long square-vertical-back Pane 2!
    const tipY = crownY + H * 0.840;
    const ws0x = ox + nl * 0.435, ws0y = crownY + H * 0.375;
    const ws1x = ox + nl * 0.665, ws1y = crownY + H * 0.115;
    const crownEndX = ox + nl * 1.02;
    // Exact windshield slope dy/du = (0.115 - 0.375) / (0.665 - 0.435) = -1.1304 -> C1 handle du1=0.086 => P1=(0.751, 0.0178)
    noseUpper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * 0.072).toFixed(1)}, ${(ox + nl * 0.145).toFixed(1)} ${(crownY + H * 0.568).toFixed(1)}, ${(ws0x - nl * 0.030).toFixed(1)} ${(ws0y + H * 0.020).toFixed(1)} ` +
      `Q ${ws0x.toFixed(1)} ${ws0y.toFixed(1)}, ${(ws0x + nl * 0.022).toFixed(1)} ${(ws0y - H * 0.025).toFixed(1)} ` +
      `L ${ws1x.toFixed(1)} ${ws1y.toFixed(1)} ` +
      `C ${(ox + nl * 0.751).toFixed(1)} ${(crownY + H * 0.018).toFixed(1)}, ${(ox + nl * 0.875).toFixed(1)} ${crownY.toFixed(1)}, ${crownEndX.toFixed(1)} ${crownY.toFixed(1)}`;
    const cx0 = ox + nl * 0.52, cy0 = bellyY;
    const c1x = ox + nl * 0.155, c1y = bellyY;
    const c2x = ox, c2y = tipY + H * 0.062;
    chinBez = { x0: cx0, y0: cy0, x1: c1x, y1: c1y, x2: c2x, y2: c2y, x3: ox, y3: tipY };
    noseLower = `L ${cx0.toFixed(1)} ${cy0.toFixed(1)} ` +
      `C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ox.toFixed(1)} ${tipY.toFixed(1)} Z`;

    const glassCol = f;
    // Pane 1: flat raked windshield strictly parallel to outer windshield (-1.1304) with uniform frame inset (`0.198..0.382*H`)
    const p1 = `M ${(ox + nl * 0.452).toFixed(1)} ${(crownY + H * 0.382).toFixed(1)} ` +
      `L ${(ox + nl * 0.615).toFixed(1)} ${(crownY + H * 0.198).toFixed(1)} ` +
      `L ${(ox + nl * 0.688).toFixed(1)} ${(crownY + H * 0.198).toFixed(1)} ` +
      `L ${(ox + nl * 0.612).toFixed(1)} ${(crownY + H * 0.378).toFixed(1)} Z`;
    // Pane 2: unmistakable IAI G280 long horizontal trapezoid with crisp vertical/slightly-aft rear edge close ahead of L1!
    const p2 = `M ${(ox + nl * 0.642).toFixed(1)} ${(crownY + H * 0.376).toFixed(1)} ` +
      `L ${(ox + nl * 0.718).toFixed(1)} ${(crownY + H * 0.198).toFixed(1)} ` +
      `L ${(ox + nl * 0.862).toFixed(1)} ${(crownY + H * 0.198).toFixed(1)} ` +
      `Q ${(ox + nl * 0.870).toFixed(1)} ${(crownY + H * 0.198).toFixed(1)}, ${(ox + nl * 0.870).toFixed(1)} ${(crownY + H * 0.214).toFixed(1)} ` +
      `L ${(ox + nl * 0.873).toFixed(1)} ${(crownY + H * 0.354).toFixed(1)} ` +
      `Q ${(ox + nl * 0.873).toFixed(1)} ${(crownY + H * 0.368).toFixed(1)}, ${(ox + nl * 0.862).toFixed(1)} ${(crownY + H * 0.368).toFixed(1)} Z`;
    cockpit =
      `<path d="${p1}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>` +
      `<path d="${p2}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>`;
    details = radomeSeam(0.24, 0.545, 0.968);
  }

  else if (p === 'gulf_g7' || p === 'gulf_g8') {
    // Modern Gulfstream G500/G600/G650/G700/G800 (photo-fitted to deskewed white G700 `g700_2.jpg`, OO-WEG `g700_1.jpg` & N5456W `g600_1.jpg`):
    // Ultra-sleek continuous radome-to-windshield contour (`tipY=0.695*H`), low athletic C1-smooth forehead reaching full crown by `1.03*nl`,
    // flat belly ahead of forward-mounted nose gear (`0.58*nl`), and iconic high-set 2-pane Symmetry cockpit (`0.148..0.308*H`)
    // whose front edge runs strictly parallel to the outer windshield with uniform frame margin, `/` A-pillar & `/` swept-back chevron aft edge!
    const tipY = crownY + H * 0.695;
    const ws0x = ox + nl * 0.415, ws0y = crownY + H * 0.326;
    const ws1x = ox + nl * 0.605, ws1y = crownY + H * 0.122;
    const crownEndX = ox + nl * 1.03;
    // Exact windshield slope dy/du = (0.122 - 0.326) / (0.605 - 0.415) = -1.0737 -> C1 handle du1=0.095 => P1=(0.700, 0.0200)
    noseUpper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * 0.056).toFixed(1)}, ${(ox + nl * 0.145).toFixed(1)} ${(crownY + H * 0.505).toFixed(1)}, ${(ws0x - nl * 0.028).toFixed(1)} ${(ws0y + H * 0.024).toFixed(1)} ` +
      `Q ${ws0x.toFixed(1)} ${ws0y.toFixed(1)}, ${(ws0x + nl * 0.020).toFixed(1)} ${(ws0y - H * 0.021).toFixed(1)} ` +
      `L ${ws1x.toFixed(1)} ${ws1y.toFixed(1)} ` +
      `C ${(ox + nl * 0.700).toFixed(1)} ${(crownY + H * 0.020).toFixed(1)}, ${(ox + nl * 0.840).toFixed(1)} ${crownY.toFixed(1)}, ${crownEndX.toFixed(1)} ${crownY.toFixed(1)}`;
    // Crisp lower chin reaching dead-flat horizontal belly right at the nose gear station (`0.58*nl`)
    const cx0 = ox + nl * 0.58, cy0 = bellyY;
    const c1x = ox + nl * 0.21, c1y = bellyY;
    const c2x = ox, c2y = tipY + H * 0.058;
    chinBez = { x0: cx0, y0: cy0, x1: c1x, y1: c1y, x2: c2x, y2: c2y, x3: ox, y3: tipY };
    noseLower = `L ${cx0.toFixed(1)} ${cy0.toFixed(1)} ` +
      `C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ox.toFixed(1)} ${tipY.toFixed(1)} Z`;

    const glassCol = f;
    // Pane 1: sleek curved raked front windshield strictly parallel to outer windshield slope (-1.0737), uniform frame inset (`0.148..0.308*H`)
    const p1 = `M ${(ox + nl * 0.449).toFixed(1)} ${(crownY + H * 0.308).toFixed(1)} ` +
      `L ${(ox + nl * 0.598).toFixed(1)} ${(crownY + H * 0.148).toFixed(1)} ` +
      `L ${(ox + nl * 0.674).toFixed(1)} ${(crownY + H * 0.148).toFixed(1)} ` +
      `L ${(ox + nl * 0.580).toFixed(1)} ${(crownY + H * 0.308).toFixed(1)} Z`;
    // Pane 2: iconic Gulfstream GVI/GVII/GVIII swept-back chevron side window (horizontal top & bottom, `/` aft edge!)
    const p2 = `M ${(ox + nl * 0.610).toFixed(1)} ${(crownY + H * 0.308).toFixed(1)} ` +
      `L ${(ox + nl * 0.704).toFixed(1)} ${(crownY + H * 0.148).toFixed(1)} ` +
      `L ${(ox + nl * 0.864).toFixed(1)} ${(crownY + H * 0.148).toFixed(1)} ` +
      `Q ${(ox + nl * 0.876).toFixed(1)} ${(crownY + H * 0.148).toFixed(1)}, ${(ox + nl * 0.868).toFixed(1)} ${(crownY + H * 0.164).toFixed(1)} ` +
      `L ${(ox + nl * 0.794).toFixed(1)} ${(crownY + H * 0.292).toFixed(1)} ` +
      `Q ${(ox + nl * 0.784).toFixed(1)} ${(crownY + H * 0.308).toFixed(1)}, ${(ox + nl * 0.766).toFixed(1)} ${(crownY + H * 0.308).toFixed(1)} Z`;
    cockpit =
      `<path d="${p1}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>` +
      `<path d="${p2}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>`;
    details = radomeSeam(0.24, 0.475, 0.905);
  }

  else if (p === 'falcon_900' || p === 'falcon_8x') {
    // Dassault Falcon 900 / 9000 / 2000 / 4000 (`grid_f900_nose.png`, N943MR, N91HN) & Falcon 7X / 8X / 70X / 80X (`photo_f8x_nose.png` VN-A489):
    // Fitted parabolic bullet radome (`tipY=0.675*H, tipUpR=0.070*H`) -> flat raked windshield (`0.48..0.65*nl`) ->
    // single exact C1-smooth forehead cubic Bezier (`P1=(0.73,0.115), P2=(0.97,0) -> 1.24*nl`, ZERO brow corner!) + sleek C1 lower chin (`0.96*nl`)!
    const tipY = crownY + H * 0.675;
    const ws0x = ox + nl * 0.480, ws0y = crownY + H * 0.365;
    const ws1x = ox + nl * 0.650, ws1y = crownY + H * 0.195;
    const crownEndX = ox + nl * 1.24;
    noseUpper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * 0.070).toFixed(1)}, ${(ox + nl * 0.120).toFixed(1)} ${(crownY + H * 0.485).toFixed(1)}, ${(ws0x - nl * 0.028).toFixed(1)} ${(ws0y + H * 0.011).toFixed(1)} ` +
      `Q ${ws0x.toFixed(1)} ${ws0y.toFixed(1)}, ${(ws0x + nl * 0.022).toFixed(1)} ${(ws0y - H * 0.022).toFixed(1)} ` +
      `L ${ws1x.toFixed(1)} ${ws1y.toFixed(1)} ` +
      `C ${(ox + nl * 0.730).toFixed(1)} ${(crownY + H * 0.115).toFixed(1)}, ${(ox + nl * 0.970).toFixed(1)} ${crownY.toFixed(1)}, ${crownEndX.toFixed(1)} ${crownY.toFixed(1)}`;
    // C1-continuous 2-segment lower chin: bellyY@0.96*nl -> parabolic radome (`0.24*nl, 0.872*H` -> `0, 0.675*H`)
    const cx0 = ox + nl * 0.96, cy0 = bellyY;
    const cxMid = ox + nl * 0.24, cyMid = crownY + H * 0.872;
    const c1x = ox + nl * 0.62, c1y = bellyY;
    const c2x = ox + nl * 0.42, c2y = crownY + H * 0.938;
    const c3x = ox + nl * 0.075, c3y = crownY + H * 0.808;
    const c4x = ox, c4y = tipY + H * 0.074;
    chinBez = { x0: cx0, y0: cy0, x1: c1x, y1: c1y, x2: c2x, y2: c2y, x3: cxMid, y3: cyMid };
    noseLower = `L ${cx0.toFixed(1)} ${cy0.toFixed(1)} ` +
      `C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${cxMid.toFixed(1)} ${cyMid.toFixed(1)} ` +
      `C ${c3x.toFixed(1)} ${c3y.toFixed(1)}, ${c4x.toFixed(1)} ${c4y.toFixed(1)}, ${ox.toFixed(1)} ${tipY.toFixed(1)} Z`;

    const glassCol = f;
    if (p === 'falcon_900') {
      // Authentic Falcon 900 / 9000 / 2000 / 4000 3-pane horizontal side flight deck (`grid_f900_nose.png`, N943MR, N91HN)
      const p1 = `M ${(ox + nl * 0.492).toFixed(1)} ${(crownY + H * 0.352).toFixed(1)} ` +
        `L ${(ox + nl * 0.624).toFixed(1)} ${(crownY + H * 0.214).toFixed(1)} ` +
        `L ${(ox + nl * 0.674).toFixed(1)} ${(crownY + H * 0.214).toFixed(1)} ` +
        `L ${(ox + nl * 0.582).toFixed(1)} ${(crownY + H * 0.352).toFixed(1)} Z`;
      const p2 = `M ${(ox + nl * 0.606).toFixed(1)} ${(crownY + H * 0.352).toFixed(1)} ` +
        `L ${(ox + nl * 0.696).toFixed(1)} ${(crownY + H * 0.214).toFixed(1)} ` +
        `L ${(ox + nl * 0.774).toFixed(1)} ${(crownY + H * 0.214).toFixed(1)} ` +
        `L ${(ox + nl * 0.714).toFixed(1)} ${(crownY + H * 0.352).toFixed(1)} Z`;
      const p3 = `M ${(ox + nl * 0.738).toFixed(1)} ${(crownY + H * 0.352).toFixed(1)} ` +
        `L ${(ox + nl * 0.798).toFixed(1)} ${(crownY + H * 0.214).toFixed(1)} ` +
        `L ${(ox + nl * 0.896).toFixed(1)} ${(crownY + H * 0.214).toFixed(1)} ` +
        `Q ${(ox + nl * 0.916).toFixed(1)} ${(crownY + H * 0.214).toFixed(1)}, ${(ox + nl * 0.916).toFixed(1)} ${(crownY + H * 0.236).toFixed(1)} ` +
        `L ${(ox + nl * 0.916).toFixed(1)} ${(crownY + H * 0.332).toFixed(1)} ` +
        `Q ${(ox + nl * 0.916).toFixed(1)} ${(crownY + H * 0.352).toFixed(1)}, ${(ox + nl * 0.896).toFixed(1)} ${(crownY + H * 0.352).toFixed(1)} Z`;
      cockpit =
        `<path d="${p1}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>` +
        `<path d="${p2}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>` +
        `<path d="${p3}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>`;
    } else {
      // Authentic Falcon 7X / 8X / 70X / 80X 2-pane wraparound curved cockpit (`photo_f8x_nose.png` VN-A489)
      const p1 = `M ${(ox + nl * 0.492).toFixed(1)} ${(crownY + H * 0.354).toFixed(1)} ` +
        `L ${(ox + nl * 0.626).toFixed(1)} ${(crownY + H * 0.210).toFixed(1)} ` +
        `L ${(ox + nl * 0.708).toFixed(1)} ${(crownY + H * 0.210).toFixed(1)} ` +
        `L ${(ox + nl * 0.656).toFixed(1)} ${(crownY + H * 0.354).toFixed(1)} Z`;
      const p2 = `M ${(ox + nl * 0.684).toFixed(1)} ${(crownY + H * 0.354).toFixed(1)} ` +
        `L ${(ox + nl * 0.736).toFixed(1)} ${(crownY + H * 0.210).toFixed(1)} ` +
        `L ${(ox + nl * 0.878).toFixed(1)} ${(crownY + H * 0.210).toFixed(1)} ` +
        `Q ${(ox + nl * 0.902).toFixed(1)} ${(crownY + H * 0.210).toFixed(1)}, ${(ox + nl * 0.902).toFixed(1)} ${(crownY + H * 0.238).toFixed(1)} ` +
        `L ${(ox + nl * 0.902).toFixed(1)} ${(crownY + H * 0.328).toFixed(1)} ` +
        `Q ${(ox + nl * 0.902).toFixed(1)} ${(crownY + H * 0.354).toFixed(1)}, ${(ox + nl * 0.878).toFixed(1)} ${(crownY + H * 0.354).toFixed(1)} Z`;
      cockpit =
        `<path d="${p1}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>` +
        `<path d="${p2}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>`;
    }
    details = radomeSeam(0.24, 0.455, 0.872);
    if (isFalconTri) {
      // Signature Dassault Falcon trijet circular APU exhaust vent on aft fuselage side (`photo_f8x_tail.png`, `N91HN`)
      const ventX = fusTipX - 7.6 * s;
      const ventY = crownY + H * 0.255;
      details += `<circle cx="${ventX.toFixed(1)}" cy="${ventY.toFixed(1)}" r="${(0.36 * s).toFixed(1)}" fill="${f}" stroke="${st}" stroke-width="0.60" opacity="0.82"/>`;
    }
  }

  else if (p === 'falcon_6x') {
    // Dassault Falcon 6X / 60X / 75X (pixel-fitted to FlightGlobal GA 3-view `falcon_6x.jpeg`):
    // Balanced parabolic bullet radome (`tipY=0.695*H`), flat raked windshield (`0.455..0.640*nl`),
    // single C1-smooth Dassault forehead arching cleanly past L1 (`1.22*nl`, ZERO brow knuckle!),
    // C1 lower chin reaching flat belly at nose gear (`0.84*nl`), and authentic 3-pane Falcon 6X cockpit (`0.220..0.372*H`)!
    const tipY = crownY + H * 0.695;
    const ws0x = ox + nl * 0.455, ws0y = crownY + H * 0.365;
    const ws1x = ox + nl * 0.640, ws1y = crownY + H * 0.175;
    const crownEndX = ox + nl * 1.22;
    // Exact windshield slope dy/du = (0.175 - 0.365) / (0.640 - 0.455) = -1.0270 -> C1 handle du1=0.110 => P1=(0.750, 0.0620)
    noseUpper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * 0.068).toFixed(1)}, ${(ox + nl * 0.135).toFixed(1)} ${(crownY + H * 0.498).toFixed(1)}, ${(ws0x - nl * 0.028).toFixed(1)} ${(ws0y + H * 0.015).toFixed(1)} ` +
      `Q ${ws0x.toFixed(1)} ${ws0y.toFixed(1)}, ${(ws0x + nl * 0.022).toFixed(1)} ${(ws0y - H * 0.023).toFixed(1)} ` +
      `L ${ws1x.toFixed(1)} ${ws1y.toFixed(1)} ` +
      `C ${(ox + nl * 0.750).toFixed(1)} ${(crownY + H * 0.062).toFixed(1)}, ${(ox + nl * 0.960).toFixed(1)} ${crownY.toFixed(1)}, ${crownEndX.toFixed(1)} ${crownY.toFixed(1)}`;
    // C1 lower chin sweeping smoothly from nose gear station (`0.84*nl`) to parabolic bullet tip
    const cx0 = ox + nl * 0.84, cy0 = bellyY;
    const c1x = ox + nl * 0.32, c1y = bellyY;
    const c2x = ox, c2y = tipY + H * 0.072;
    chinBez = { x0: cx0, y0: cy0, x1: c1x, y1: c1y, x2: c2x, y2: c2y, x3: ox, y3: tipY };
    noseLower = `L ${cx0.toFixed(1)} ${cy0.toFixed(1)} ` +
      `C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ox.toFixed(1)} ${tipY.toFixed(1)} Z`;

    const glassCol = f;
    // Authentic Dassault Falcon 6X 3-pane side flight deck (`0.220..0.372*H`, Pane 1 strictly parallel to outer windshield slope -1.027!)
    const p1 = `M ${(ox + nl * 0.470).toFixed(1)} ${(crownY + H * 0.372).toFixed(1)} ` +
      `L ${(ox + nl * 0.618).toFixed(1)} ${(crownY + H * 0.220).toFixed(1)} ` +
      `L ${(ox + nl * 0.668).toFixed(1)} ${(crownY + H * 0.220).toFixed(1)} ` +
      `L ${(ox + nl * 0.568).toFixed(1)} ${(crownY + H * 0.372).toFixed(1)} Z`;
    const p2 = `M ${(ox + nl * 0.592).toFixed(1)} ${(crownY + H * 0.372).toFixed(1)} ` +
      `L ${(ox + nl * 0.692).toFixed(1)} ${(crownY + H * 0.220).toFixed(1)} ` +
      `L ${(ox + nl * 0.764).toFixed(1)} ${(crownY + H * 0.220).toFixed(1)} ` +
      `L ${(ox + nl * 0.696).toFixed(1)} ${(crownY + H * 0.372).toFixed(1)} Z`;
    const p3 = `M ${(ox + nl * 0.720).toFixed(1)} ${(crownY + H * 0.372).toFixed(1)} ` +
      `L ${(ox + nl * 0.788).toFixed(1)} ${(crownY + H * 0.220).toFixed(1)} ` +
      `L ${(ox + nl * 0.858).toFixed(1)} ${(crownY + H * 0.220).toFixed(1)} ` +
      `Q ${(ox + nl * 0.878).toFixed(1)} ${(crownY + H * 0.220).toFixed(1)}, ${(ox + nl * 0.878).toFixed(1)} ${(crownY + H * 0.246).toFixed(1)} ` +
      `L ${(ox + nl * 0.878).toFixed(1)} ${(crownY + H * 0.348).toFixed(1)} ` +
      `Q ${(ox + nl * 0.878).toFixed(1)} ${(crownY + H * 0.372).toFixed(1)}, ${(ox + nl * 0.858).toFixed(1)} ${(crownY + H * 0.372).toFixed(1)} Z`;
    cockpit =
      `<path d="${p1}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>` +
      `<path d="${p2}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>` +
      `<path d="${p3}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>`;
    details = radomeSeam(0.24, 0.485, 0.880);
  }

  else if (p === 'falcon_10x') {
    // Dassault Falcon 10X / 100X / 130X (calibrated to FlightGlobal GA 3-view `falcon_10x.png`):
    // Sleek balanced parabolic bullet radome (`tipY=0.772*H`), flat belly from `0.42*nl`, cleanly raked windshield (`0.375..0.542*nl`),
    // signature long swooping low-curvature C1-continuous Dassault forehead sweeping past L1 (`1.26*nl`, ZERO brow knuckle!),
    // and authentic 2-pane wraparound cockpit (raked curved front windshield + rounded-D side window with `/` pillar).
    const tipY = crownY + H * 0.772;
    const ws0x = ox + nl * 0.375, ws0y = crownY + H * 0.476;
    const ws1x = ox + nl * 0.542, ws1y = crownY + H * 0.256;
    const crownEndX = ox + nl * 1.26;
    // Exact windshield slope dy/du = (0.256 - 0.476) / (0.542 - 0.375) = -1.3174 -> C1 handle du1=0.135 => P1=(0.677, 0.078)
    noseUpper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * 0.060).toFixed(1)}, ${(ox + nl * 0.155).toFixed(1)} ${(crownY + H * 0.640).toFixed(1)}, ${(ws0x - nl * 0.028).toFixed(1)} ${(ws0y + H * 0.022).toFixed(1)} ` +
      `Q ${ws0x.toFixed(1)} ${ws0y.toFixed(1)}, ${(ws0x + nl * 0.022).toFixed(1)} ${(ws0y - H * 0.029).toFixed(1)} ` +
      `L ${ws1x.toFixed(1)} ${ws1y.toFixed(1)} ` +
      `C ${(ox + nl * 0.677).toFixed(1)} ${(crownY + H * 0.078).toFixed(1)}, ${(ox + nl * 0.985).toFixed(1)} ${crownY.toFixed(1)}, ${crownEndX.toFixed(1)} ${crownY.toFixed(1)}`;
    // Sleek rapidly-swept chin reaching dead-flat belly at `0.42*nl` (well ahead of nose gear!)
    const cx0 = ox + nl * 0.42, cy0 = bellyY;
    const c1x = ox + nl * 0.155, c1y = bellyY;
    const c2x = ox, c2y = tipY + H * 0.064;
    chinBez = { x0: cx0, y0: cy0, x1: c1x, y1: c1y, x2: c2x, y2: c2y, x3: ox, y3: tipY };
    noseLower = `L ${cx0.toFixed(1)} ${cy0.toFixed(1)} ` +
      `C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ox.toFixed(1)} ${tipY.toFixed(1)} Z`;

    const glassCol = f;
    // Pane 1: steeply raked curved front windshield parallel to outer windshield ray (`0.398..0.584*nl`, `0.286..0.448*H`)
    const p1 = `M ${(ox + nl * 0.398).toFixed(1)} ${(crownY + H * 0.448).toFixed(1)} ` +
      `L ${(ox + nl * 0.518).toFixed(1)} ${(crownY + H * 0.286).toFixed(1)} ` +
      `L ${(ox + nl * 0.584).toFixed(1)} ${(crownY + H * 0.286).toFixed(1)} ` +
      `L ${(ox + nl * 0.532).toFixed(1)} ${(crownY + H * 0.448).toFixed(1)} Z`;
    // Pane 2: expansive modern Dassault rounded-D side cockpit window (`0.562..0.710*nl`)
    const p2 = `M ${(ox + nl * 0.562).toFixed(1)} ${(crownY + H * 0.444).toFixed(1)} ` +
      `L ${(ox + nl * 0.612).toFixed(1)} ${(crownY + H * 0.286).toFixed(1)} ` +
      `L ${(ox + nl * 0.676).toFixed(1)} ${(crownY + H * 0.286).toFixed(1)} ` +
      `Q ${(ox + nl * 0.710).toFixed(1)} ${(crownY + H * 0.286).toFixed(1)}, ${(ox + nl * 0.710).toFixed(1)} ${(crownY + H * 0.326).toFixed(1)} ` +
      `L ${(ox + nl * 0.710).toFixed(1)} ${(crownY + H * 0.400).toFixed(1)} ` +
      `Q ${(ox + nl * 0.710).toFixed(1)} ${(crownY + H * 0.438).toFixed(1)}, ${(ox + nl * 0.672).toFixed(1)} ${(crownY + H * 0.441).toFixed(1)} Z`;
    cockpit =
      `<path d="${p1}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>` +
      `<path d="${p2}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>`;
    details = radomeSeam(0.28, 0.545, 0.975);
  }

  else if (p === 'praetor') {
    // Embraer Praetor 600 / ERJ-550 (photo-fitted to F-HJLP `emb550_1.jpg` & N645EE `emb550_2.jpg`):
    // Low-apex rounded parabolic bullet radome (`tipY=0.848*H`), dead-flat belly from `0.48*nl` ahead of nose gear,
    // steeply raked curved windshield (`0.455..0.700*nl`), single C1-smooth forehead arching cleanly into crown at `1.18*nl`,
    // and iconic large panoramic 2-pane rounded-D Praetor cockpit (`0.208..0.432*H`) strictly parallel to the outer windshield!
    const tipY = crownY + H * 0.848;
    const ws0x = ox + nl * 0.455, ws0y = crownY + H * 0.422;
    const ws1x = ox + nl * 0.700, ws1y = crownY + H * 0.148;
    const crownEndX = ox + nl * 1.18;
    // Exact windshield slope dy/du = (0.148 - 0.422) / (0.700 - 0.455) = -1.1184 -> C1 handle du1=0.110 => P1=(0.810, 0.0250)
    noseUpper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * 0.072).toFixed(1)}, ${(ox + nl * 0.175).toFixed(1)} ${(crownY + H * 0.628).toFixed(1)}, ${(ws0x - nl * 0.032).toFixed(1)} ${(ws0y + H * 0.018).toFixed(1)} ` +
      `Q ${ws0x.toFixed(1)} ${ws0y.toFixed(1)}, ${(ws0x + nl * 0.024).toFixed(1)} ${(ws0y - H * 0.027).toFixed(1)} ` +
      `L ${ws1x.toFixed(1)} ${ws1y.toFixed(1)} ` +
      `C ${(ox + nl * 0.810).toFixed(1)} ${(crownY + H * 0.025).toFixed(1)}, ${(ox + nl * 0.980).toFixed(1)} ${crownY.toFixed(1)}, ${crownEndX.toFixed(1)} ${crownY.toFixed(1)}`;
    // Rapidly-swept rounded chin reaching dead-flat horizontal belly ahead of forward-mounted nose gear (`0.48*nl`)
    const cx0 = ox + nl * 0.48, cy0 = bellyY;
    const c1x = ox + nl * 0.14, c1y = bellyY;
    const c2x = ox, c2y = tipY + H * 0.068;
    chinBez = { x0: cx0, y0: cy0, x1: c1x, y1: c1y, x2: c2x, y2: c2y, x3: ox, y3: tipY };
    noseLower = `L ${cx0.toFixed(1)} ${cy0.toFixed(1)} ` +
      `C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ox.toFixed(1)} ${tipY.toFixed(1)} Z`;

    const glassCol = f;
    // Pane 1: steeply raked curved front windshield strictly parallel to outer windshield slope (-1.1184), uniform frame inset (`0.208..0.432*H`)
    const p1 = `M ${(ox + nl * 0.468).toFixed(1)} ${(crownY + H * 0.432).toFixed(1)} ` +
      `L ${(ox + nl * 0.668).toFixed(1)} ${(crownY + H * 0.208).toFixed(1)} ` +
      `L ${(ox + nl * 0.722).toFixed(1)} ${(crownY + H * 0.208).toFixed(1)} ` +
      `L ${(ox + nl * 0.616).toFixed(1)} ${(crownY + H * 0.432).toFixed(1)} Z`;
    // Pane 2: iconic tall rounded-D Embraer Praetor 600 panoramic side window (`0.646..0.880*nl`)
    const p2 = `M ${(ox + nl * 0.646).toFixed(1)} ${(crownY + H * 0.432).toFixed(1)} ` +
      `L ${(ox + nl * 0.752).toFixed(1)} ${(crownY + H * 0.208).toFixed(1)} ` +
      `L ${(ox + nl * 0.854).toFixed(1)} ${(crownY + H * 0.208).toFixed(1)} ` +
      `Q ${(ox + nl * 0.880).toFixed(1)} ${(crownY + H * 0.208).toFixed(1)}, ${(ox + nl * 0.880).toFixed(1)} ${(crownY + H * 0.246).toFixed(1)} ` +
      `L ${(ox + nl * 0.880).toFixed(1)} ${(crownY + H * 0.394).toFixed(1)} ` +
      `Q ${(ox + nl * 0.880).toFixed(1)} ${(crownY + H * 0.432).toFixed(1)}, ${(ox + nl * 0.850).toFixed(1)} ${(crownY + H * 0.432).toFixed(1)} Z`;
    cockpit =
      `<path d="${p1}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>` +
      `<path d="${p2}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>`;
    details = radomeSeam(0.18, 0.635, 0.962);
  }

  else if (p === 'erj145') {
    // Embraer ERJ-135 / 140 / 145 (`embraer_erj_135_145.png`): long pointed conical radome + crisp 3-pane regional flight deck!
    const sn = buildVisorNose(0.74, 0.044, 0.42, 0.425, 0.62, 0.135, 0.88, 0.44, 0.36, 0.036);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.046, 0.62, 0.46);
    cockpit = buildFlushCockpit(0.42, 0.425, 0.62, 0.135, 0.178, 0.352, 0.77, 0.018, [
      { t: 0.60, b: 0.55 },
      { t: 0.69, b: 0.69 }
    ]);
    details = radomeSeam(0.24, 0.55, 0.90);
  }

  else if (p === 'crj') {
    // Bombardier Challenger / CRJ100-1000 (calibrated to Bombardier 3-views & `crj700_1.jpg` VT-RJC):
    // Full rounded parabolic bullet radome (`tipY=0.722*H, tipUpR=0.082*H, tipDnR=0.092*H`) -> sleek flat Challenger windshield
    // (`0.360, 0.388 -> 0.675, 0.128`, slope -0.8254) -> C1-smooth low forehead (`P1=(0.785, 0.037), P2=(0.920, 0) -> 1.08*nl`)
    // -> crisp 2-pane-per-side Challenger flight deck (raked front windshield + wide rectangular side window, matching `VT-RJC`)!
    const tipY = crownY + H * 0.722;
    const ws0x = ox + nl * 0.360, ws0y = crownY + H * 0.388;
    const ws1x = ox + nl * 0.675, ws1y = crownY + H * 0.128;
    const crownEndX = ox + nl * 1.08;
    noseUpper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * 0.082).toFixed(1)}, ${(ox + nl * 0.145).toFixed(1)} ${(crownY + H * 0.515).toFixed(1)}, ${(ws0x - nl * 0.022).toFixed(1)} ${(ws0y + H * 0.012).toFixed(1)} ` +
      `Q ${ws0x.toFixed(1)} ${ws0y.toFixed(1)}, ${(ws0x + nl * 0.022).toFixed(1)} ${(ws0y - H * 0.018).toFixed(1)} ` +
      `L ${ws1x.toFixed(1)} ${ws1y.toFixed(1)} ` +
      `C ${(ox + nl * 0.785).toFixed(1)} ${(crownY + H * 0.037).toFixed(1)}, ${(ox + nl * 0.920).toFixed(1)} ${crownY.toFixed(1)}, ${crownEndX.toFixed(1)} ${crownY.toFixed(1)}`;
    // Exact C1 lower chin matching Bombardier CRJ700 3-view (`0.72*nl` flat belly -> `0.26*nl` pull -> full rounded radome tip)
    const cx0 = ox + nl * 0.72, cy0 = bellyY;
    const c1x = ox + nl * 0.26, c1y = bellyY;
    const c2x = ox, c2y = tipY + H * 0.092;
    chinBez = { x0: cx0, y0: cy0, x1: c1x, y1: c1y, x2: c2x, y2: c2y, x3: ox, y3: tipY };
    noseLower = `L ${cx0.toFixed(1)} ${cy0.toFixed(1)} ` +
      `C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ox.toFixed(1)} ${tipY.toFixed(1)} Z`;

    const glassCol = f;
    // Pane 1: raked front windshield strictly parallel to outer windshield slope (-0.8254), uniform frame inset (`0.242..0.376*H`)
    const p1 = `M ${(ox + nl * 0.415).toFixed(1)} ${(crownY + H * 0.376).toFixed(1)} ` +
      `L ${(ox + nl * 0.577).toFixed(1)} ${(crownY + H * 0.242).toFixed(1)} ` +
      `L ${(ox + nl * 0.652).toFixed(1)} ${(crownY + H * 0.242).toFixed(1)} ` +
      `L ${(ox + nl * 0.578).toFixed(1)} ${(crownY + H * 0.376).toFixed(1)} Z`;
    // Pane 2: wide horizontal rectangular pilot side window (`0.606..0.878*nl`) with raked front A-pillar & crisp vertical rear edge
    const p2 = `M ${(ox + nl * 0.606).toFixed(1)} ${(crownY + H * 0.376).toFixed(1)} ` +
      `L ${(ox + nl * 0.680).toFixed(1)} ${(crownY + H * 0.242).toFixed(1)} ` +
      `L ${(ox + nl * 0.878).toFixed(1)} ${(crownY + H * 0.242).toFixed(1)} ` +
      `L ${(ox + nl * 0.878).toFixed(1)} ${(crownY + H * 0.376).toFixed(1)} Z`;
    cockpit =
      `<path d="${p1}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>` +
      `<path d="${p2}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>`;
    details = radomeSeam(0.18, 0.525, 0.925);
  }

  else if (p === 'boeing_737') {
    // Boeing 737-600 (fitted to 500% radome & 600% cockpit grids — max error < 0.0028*H across entire nose!):
    // Full parabolic radome (`tipY=0.630*H, tipUpR=0.103*H, tipDnR=0.095*H`) -> flat windshield (`0.270..0.350*nl`) ->
    // single exact C1-continuous forehead cubic Bezier (`P1=(0.490, 0.091)` collinear with windshield ray, `P2=(1.040, 0)` -> `1.24*nl`, ZERO brow knuckle!)
    const tipY = crownY + H * 0.630;
    const ws0x = ox + nl * 0.270, ws0y = crownY + H * 0.385;
    const ws1x = ox + nl * 0.350, ws1y = crownY + H * 0.278;
    const crownEndX = ox + nl * 1.24;
    noseUpper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * 0.103).toFixed(1)}, ${(ox + nl * 0.155).toFixed(1)} ${(crownY + H * 0.440).toFixed(1)}, ${(ws0x - nl * 0.018).toFixed(1)} ${(ws0y + H * 0.009).toFixed(1)} ` +
      `Q ${ws0x.toFixed(1)} ${ws0y.toFixed(1)}, ${(ws0x + nl * 0.016).toFixed(1)} ${(ws0y - H * 0.021).toFixed(1)} ` +
      `L ${ws1x.toFixed(1)} ${ws1y.toFixed(1)} ` +
      `C ${(ox + nl * 0.490).toFixed(1)} ${(crownY + H * 0.091).toFixed(1)}, ${(ox + nl * 1.040).toFixed(1)} ${crownY.toFixed(1)}, ${crownEndX.toFixed(1)} ${crownY.toFixed(1)}`;
    // C1-continuous 2-segment lower chin: bellyY@0.88*nl -> exact fitted parabolic radome (`0.22*nl, 0.850*H` -> `0, 0.630*H`)!
    const cx0 = ox + nl * 0.88, cy0 = bellyY;
    const cxMid = ox + nl * 0.22, cyMid = crownY + H * 0.850;
    const c1x = ox + nl * 0.58, c1y = bellyY;
    const c2x = ox + nl * 0.37, c2y = crownY + H * 0.927;
    const c3x = ox + nl * 0.065, c3y = crownY + H * 0.770;
    const c4x = ox, c4y = tipY + H * 0.095;
    chinBez = { x0: cx0, y0: cy0, x1: c1x, y1: c1y, x2: c2x, y2: c2y, x3: cxMid, y3: cyMid };
    noseLower = `L ${cx0.toFixed(1)} ${cy0.toFixed(1)} ` +
      `C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${cxMid.toFixed(1)} ${cyMid.toFixed(1)} ` +
      `C ${c3x.toFixed(1)} ${c3y.toFixed(1)}, ${c4x.toFixed(1)} ${c4y.toFixed(1)}, ${ox.toFixed(1)} ${tipY.toFixed(1)} Z`;

    // Boeing 737-600 3-pane side flight-deck glazing traced directly off 600% grids (`grid_cockpit_ref.png` & `grid_cockpit_bp.png`):
    // - Pane 1: wide skewed front windshield hugging the nose windshield slope with a DEAD-HORIZONTAL bottom sill (`0.382*H`)!
    // - Pane 2: downward-sloping center sliding window to the iconic Boeing V-point (`0.412*H`), flat horizontal top (`0.298*H`)!
    // - Pane 3: sleek upward-tapering aft window (`0.410*H -> 0.366*H`) with crisp rounded rear corners (`0.558*nl`)!
    const glassCol = f;
    const pane1 = `M ${(ox + nl * 0.272).toFixed(1)} ${(crownY + H * 0.382).toFixed(1)} ` +
      `L ${(ox + nl * 0.334).toFixed(1)} ${(crownY + H * 0.298).toFixed(1)} ` +
      `L ${(ox + nl * 0.386).toFixed(1)} ${(crownY + H * 0.298).toFixed(1)} ` +
      `L ${(ox + nl * 0.340).toFixed(1)} ${(crownY + H * 0.382).toFixed(1)} Z`;
    const pane2 = `M ${(ox + nl * 0.358).toFixed(1)} ${(crownY + H * 0.385).toFixed(1)} ` +
      `L ${(ox + nl * 0.404).toFixed(1)} ${(crownY + H * 0.298).toFixed(1)} ` +
      `L ${(ox + nl * 0.468).toFixed(1)} ${(crownY + H * 0.298).toFixed(1)} ` +
      `L ${(ox + nl * 0.432).toFixed(1)} ${(crownY + H * 0.412).toFixed(1)} Z`;
    const pane3 = `M ${(ox + nl * 0.450).toFixed(1)} ${(crownY + H * 0.410).toFixed(1)} ` +
      `L ${(ox + nl * 0.486).toFixed(1)} ${(crownY + H * 0.298).toFixed(1)} ` +
      `L ${(ox + nl * 0.544).toFixed(1)} ${(crownY + H * 0.298).toFixed(1)} ` +
      `Q ${(ox + nl * 0.558).toFixed(1)} ${(crownY + H * 0.298).toFixed(1)}, ${(ox + nl * 0.558).toFixed(1)} ${(crownY + H * 0.314).toFixed(1)} ` +
      `L ${(ox + nl * 0.558).toFixed(1)} ${(crownY + H * 0.352).toFixed(1)} ` +
      `Q ${(ox + nl * 0.558).toFixed(1)} ${(crownY + H * 0.365).toFixed(1)}, ${(ox + nl * 0.542).toFixed(1)} ${(crownY + H * 0.371).toFixed(1)} Z`;
    cockpit =
      `<path d="${pane1}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>` +
      `<path d="${pane2}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>` +
      `<path d="${pane3}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>`;
    details = radomeSeam(0.19, 0.425, 0.835);
  }

  else if (p === 'airbus_a320') {
    // Airbus A318 (`airbus_a318.png`): iconic rounded Airbus radome + flat-sill 6-pane flight-deck glass with clipped-corner pentagonal aft window!
    const sn = buildVisorNose(0.640, 0.096, 0.265, 0.415, 0.425, 0.238, 0.92, 0.44, 0.32, 0.046);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.095, 0.58, 0.42);
    cockpit = buildFlushCockpit(0.265, 0.415, 0.425, 0.238, 0.274, 0.380, 0.60, 0, [
      { t: 0.415, b: 0.380 },
      { t: 0.505, b: 0.505 }
    ], f, mull, (xBotF, xTopF, xEnd, yTop, ySill) => {
      const xClipTop = ox + nl * 0.558;
      const yClipAft = yTop + (ySill - yTop) * 0.44;
      return `M ${xBotF.toFixed(1)} ${ySill.toFixed(1)} L ${xTopF.toFixed(1)} ${yTop.toFixed(1)} ` +
        `L ${xClipTop.toFixed(1)} ${yTop.toFixed(1)} L ${xEnd.toFixed(1)} ${yClipAft.toFixed(1)} ` +
        `L ${xEnd.toFixed(1)} ${ySill.toFixed(1)} Z`;
    });
    details = radomeSeam(0.16, 0.49, 0.88);
  }

  else if (p === 'douglas_dc9_717') {
    // Boeing 717-200 / Comac C909 (`boeing_717_200.png`): classic Douglas double-curve nose, forward nose gear & compact flight-deck windows!
    const sn = buildVisorNose(0.69, 0.058, 0.32, 0.415, 0.48, 0.210, 0.90, 0.44, 0.36, 0.040);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.062, 0.47, 0.44);
    cockpit = buildFlushCockpit(0.32, 0.415, 0.48, 0.210, 0.245, 0.366, 0.63, 0.010, [
      { t: 0.47, b: 0.435 },
      { t: 0.55, b: 0.55 }
    ]);
    details = radomeSeam(0.19, 0.51, 0.89);
  }

  else if (p === 'fokker_70_100') {
    // Fokker 70 / 100 (pixel-fitted to telephoto `fokker100_3.jpg` D-AGPK):
    // Rounded Fokker radome (`tipY=0.700*H, tipUpR=0.088*H, tipDnR=0.112*H`) -> crisp flat windshield (`0.308,0.408 -> 0.440,0.218`, slope -1.4394) ->
    // C1-smooth taut Fokker forehead (`P1=(0.530,0.088), P2=(0.715,0) -> 0.96*nl`) ->
    // 3-pane Fokker cockpit (`0.268..0.388/0.422*H`) with downward-sloping Pane 2 sill & tall rounded-D Pane 3!
    const tipY = crownY + H * 0.700;
    const ws0x = ox + nl * 0.308, ws0y = crownY + H * 0.408;
    const ws1x = ox + nl * 0.440, ws1y = crownY + H * 0.218;
    const crownEndX = ox + nl * 0.96;
    noseUpper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * 0.088).toFixed(1)}, ${(ox + nl * 0.125).toFixed(1)} ${(crownY + H * 0.515).toFixed(1)}, ${(ws0x - nl * 0.020).toFixed(1)} ${(ws0y + H * 0.015).toFixed(1)} ` +
      `Q ${ws0x.toFixed(1)} ${ws0y.toFixed(1)}, ${(ws0x + nl * 0.016).toFixed(1)} ${(ws0y - H * 0.023).toFixed(1)} ` +
      `L ${ws1x.toFixed(1)} ${ws1y.toFixed(1)} ` +
      `C ${(ox + nl * 0.530).toFixed(1)} ${(crownY + H * 0.088).toFixed(1)}, ${(ox + nl * 0.715).toFixed(1)} ${crownY.toFixed(1)}, ${crownEndX.toFixed(1)} ${crownY.toFixed(1)}`;
    // Full smooth convex Fokker lower chin reaching flat belly at `0.78*nl` right above nose gear (`D-AGPK`)
    const cx0 = ox + nl * 0.78, cy0 = bellyY;
    const c1x = ox + nl * 0.25, c1y = bellyY;
    const c2x = ox, c2y = tipY + H * 0.112;
    chinBez = { x0: cx0, y0: cy0, x1: c1x, y1: c1y, x2: c2x, y2: c2y, x3: ox, y3: tipY };
    noseLower = `L ${cx0.toFixed(1)} ${cy0.toFixed(1)} ` +
      `C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ox.toFixed(1)} ${tipY.toFixed(1)} Z`;

    const glassCol = f;
    // Pane 1: steep raked front windshield strictly parallel to outer windshield slope (-1.4394), horizontal sill (`0.268..0.388*H`)
    const p1 = `M ${(ox + nl * 0.335).toFixed(1)} ${(crownY + H * 0.388).toFixed(1)} ` +
      `L ${(ox + nl * 0.418).toFixed(1)} ${(crownY + H * 0.268).toFixed(1)} ` +
      `L ${(ox + nl * 0.492).toFixed(1)} ${(crownY + H * 0.268).toFixed(1)} ` +
      `L ${(ox + nl * 0.424).toFixed(1)} ${(crownY + H * 0.388).toFixed(1)} Z`;
    // Pane 2: middle sliding window with downward-sloping bottom sill (`0.390 -> 0.420*H`) & near-vertical rear pillar
    const p2 = `M ${(ox + nl * 0.448).toFixed(1)} ${(crownY + H * 0.390).toFixed(1)} ` +
      `L ${(ox + nl * 0.515).toFixed(1)} ${(crownY + H * 0.268).toFixed(1)} ` +
      `L ${(ox + nl * 0.592).toFixed(1)} ${(crownY + H * 0.268).toFixed(1)} ` +
      `L ${(ox + nl * 0.584).toFixed(1)} ${(crownY + H * 0.420).toFixed(1)} Z`;
    // Pane 3: tall Fokker rounded-D aft side window (`0.606..0.695*nl`, `0.268..0.422*H`)
    const p3 = `M ${(ox + nl * 0.606).toFixed(1)} ${(crownY + H * 0.422).toFixed(1)} ` +
      `L ${(ox + nl * 0.614).toFixed(1)} ${(crownY + H * 0.268).toFixed(1)} ` +
      `L ${(ox + nl * 0.642).toFixed(1)} ${(crownY + H * 0.268).toFixed(1)} ` +
      `C ${(ox + nl * 0.692).toFixed(1)} ${(crownY + H * 0.268).toFixed(1)}, ${(ox + nl * 0.695).toFixed(1)} ${(crownY + H * 0.422).toFixed(1)}, ${(ox + nl * 0.644).toFixed(1)} ${(crownY + H * 0.422).toFixed(1)} Z`;
    cockpit =
      `<path d="${p1}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>` +
      `<path d="${p2}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>` +
      `<path d="${p3}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>`;
    details = radomeSeam(0.21, 0.485, 0.928);
  }

  else if (p === 'bae_146') {
    // BAe 146 / Avro RJ (`bae_146_200.png`): snub high-visibility STOL nose & compact flight-deck windows!
    const sn = buildVisorNose(0.71, 0.056, 0.32, 0.435, 0.49, 0.220, 0.90, 0.44, 0.36, 0.044);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.058, 0.56, 0.44);
    cockpit = buildFlushCockpit(0.32, 0.435, 0.49, 0.220, 0.255, 0.378, 0.64, 0.022, [
      { t: 0.48, b: 0.44 },
      { t: 0.56, b: 0.56 }
    ]);
    details = radomeSeam(0.19, 0.53, 0.89);
  }

  else if (p === 'dornier_328') {
    // Dornier 328JET (`do328jet_1.jpg` G-CJAB & `do328jet_2.jpg` OY-NCM)
    const sn = buildVisorNose(0.74, 0.050, 0.36, 0.395, 0.57, 0.120, 0.84, 0.42, 0.34, 0.038);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.052, 0.63, 0.44);
    cockpit = buildFlushCockpit(0.36, 0.395, 0.57, 0.120, 0.165, 0.338, 0.79, 0.024, [
      { t: 0.56, b: 0.51 },
      { t: 0.68, b: 0.67 }
    ]);
    details = radomeSeam(0.20, 0.53, 0.90);
  }

  else if (p === 'ejet' || p === 'e195_e2') {
    // Embraer E170-E195 & E2 (pixel-fitted to `embraer_erj_170.gif`):
    // Sleek pointed conical-ogive radome (`tipY=0.728*H, tipUpR=0.058*H, tipDnR=0.064*H`) -> shallow-raked windshield
    // (`0.345,0.365 -> 0.510,0.194`, slope -1.0364) -> C1-smooth VERY LOW sleek forehead (`P1=(0.625,0.075), P2=(0.825,0) -> 1.03*nl`) ->
    // authentic 2-pane-per-side (4-pane total) Embraer E-Jet panoramic flight deck (`0.218..0.370*H`, NO 3rd pane!)
    const tipY = crownY + H * 0.728;
    const ws0x = ox + nl * 0.345, ws0y = crownY + H * 0.365;
    const ws1x = ox + nl * 0.510, ws1y = crownY + H * 0.194;
    const crownEndX = ox + nl * 1.03;
    noseUpper = `M ${ox.toFixed(1)} ${tipY.toFixed(1)} ` +
      `C ${ox.toFixed(1)} ${(tipY - H * 0.058).toFixed(1)}, ${(ox + nl * 0.130).toFixed(1)} ${(crownY + H * 0.515).toFixed(1)}, ${(ws0x - nl * 0.020).toFixed(1)} ${(ws0y + H * 0.015).toFixed(1)} ` +
      `Q ${ws0x.toFixed(1)} ${ws0y.toFixed(1)}, ${(ws0x + nl * 0.018).toFixed(1)} ${(ws0y - H * 0.019).toFixed(1)} ` +
      `L ${ws1x.toFixed(1)} ${ws1y.toFixed(1)} ` +
      `C ${(ox + nl * 0.625).toFixed(1)} ${(crownY + H * 0.075).toFixed(1)}, ${(ox + nl * 0.825).toFixed(1)} ${crownY.toFixed(1)}, ${crownEndX.toFixed(1)} ${crownY.toFixed(1)}`;
    // Taut Embraer double-bubble lower chin reaching flat belly at `0.74*nl` right at nose gear
    const cx0 = ox + nl * 0.74, cy0 = bellyY;
    const c1x = ox + nl * 0.26, c1y = bellyY;
    const c2x = ox, c2y = tipY + H * 0.064;
    chinBez = { x0: cx0, y0: cy0, x1: c1x, y1: c1y, x2: c2x, y2: c2y, x3: ox, y3: tipY };
    noseLower = `L ${cx0.toFixed(1)} ${cy0.toFixed(1)} ` +
      `C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ox.toFixed(1)} ${tipY.toFixed(1)} Z`;

    const glassCol = f;
    // Pane 1: raked front windshield strictly parallel to outer windshield slope (-1.0364), uniform frame inset (`0.218..0.370*H`)
    const p1 = `M ${(ox + nl * 0.368).toFixed(1)} ${(crownY + H * 0.370).toFixed(1)} ` +
      `L ${(ox + nl * 0.515).toFixed(1)} ${(crownY + H * 0.218).toFixed(1)} ` +
      `L ${(ox + nl * 0.594).toFixed(1)} ${(crownY + H * 0.218).toFixed(1)} ` +
      `L ${(ox + nl * 0.500).toFixed(1)} ${(crownY + H * 0.370).toFixed(1)} Z`;
    // Pane 2: wide horizontal Embraer panoramic side window (`0.526..0.750*nl`) with raked `/` front A-pillar & crisp vertical rear edge
    const p2 = `M ${(ox + nl * 0.526).toFixed(1)} ${(crownY + H * 0.370).toFixed(1)} ` +
      `L ${(ox + nl * 0.620).toFixed(1)} ${(crownY + H * 0.218).toFixed(1)} ` +
      `L ${(ox + nl * 0.750).toFixed(1)} ${(crownY + H * 0.218).toFixed(1)} ` +
      `L ${(ox + nl * 0.750).toFixed(1)} ${(crownY + H * 0.370).toFixed(1)} Z`;
    cockpit =
      `<path d="${p1}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>` +
      `<path d="${p2}" fill="${glassCol}" stroke="${st}" stroke-width="0.62" stroke-linejoin="round"/>`;
    details = radomeSeam(0.19, 0.495, 0.905);
  }

  // =========================================================================
  // WIDEBODY NOSE PROFILES (PRESERVED FOR widebody.html)
  // =========================================================================
  else if (p === 'boeing_767_777') {
    const sn = buildVisorNose(0.62, 0.056, 0.36, 0.35, 0.56, 0.108, 0.84, 0.42, 0.34, 0.044);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.064, 0.76, 0.44);
    cockpit = buildFlushCockpit(0.36, 0.35, 0.56, 0.108, 0.150, 0.325, 0.75, 0.015, [
      { t: 0.54, b: 0.50 },
      { t: 0.64, b: 0.63 }
    ]);
    details = radomeSeam(0.22, 0.44, 0.89);
  }

  else if (p === 'boeing_787') {
    const og = buildContinuousOgive(0.63, 0.064, 0.32, 0.29, 0.80, 0.86);
    noseUpper = og.upper;
    noseLower = buildChin(og.tipY, 0.068, 0.76, 0.44);
    const yTop = crownY + H * 0.160;
    const ySill = crownY + H * 0.325;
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
    noseLower = buildChin(tipY, 0.075, 0.78, 0.44);

    const yTop = humpCrownY + humpH * 0.28;
    const ySill = crownY + H * 0.08;
    const xBF = ox + nl * 0.43, xTF = ox + nl * 0.60, xEnd = ox + nl * 0.82;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} L ${xTF.toFixed(1)} ${yTop.toFixed(1)} L ${xEnd.toFixed(1)} ${(yTop + humpH * 0.05).toFixed(1)} L ${xEnd.toFixed(1)} ${(ySill - humpH * 0.04).toFixed(1)} Z" fill="${f}" stroke="${st}" stroke-width="0.68"/>` +
      `<line x1="${(ox + nl * 0.62).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.58).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.0" opacity="${mullOp}"/>` +
      `<line x1="${(ox + nl * 0.72).toFixed(1)}" y1="${(yTop + 0.4).toFixed(1)}" x2="${(ox + nl * 0.71).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.0" opacity="${mullOp}"/>`;
    details = radomeSeam(0.22, 0.37, 0.89);
  }

  else if (p === 'airbus_widebody') {
    const sn = buildVisorNose(0.62, 0.080, 0.31, 0.36, 0.51, 0.110, 0.80, 0.42, 0.30, 0.044);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.084, 0.76, 0.42);
    const glassCol = ac.banditMask ? (isLightSurface ? f : '#030917') : f;
    const maskStroke = ac.banditMask ? '#0f172a' : st;
    cockpit = buildFlushCockpit(0.31, 0.36, 0.51, 0.110, 0.150, 0.335, 0.73, 0.042, [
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
    noseLower = buildChin(tipY, 0.104, 0.76, 0.42);

    const yTop = crownY + H * 0.350;
    const ySill = crownY + H * 0.465;
    const xBF = ox + nl * 0.25, xTF = ox + nl * 0.40, xEnd = ox + nl * 0.61;
    cockpit = `<path d="M ${xBF.toFixed(1)} ${ySill.toFixed(1)} L ${xTF.toFixed(1)} ${yTop.toFixed(1)} L ${xEnd.toFixed(1)} ${(yTop + H * 0.008).toFixed(1)} L ${xEnd.toFixed(1)} ${(ySill - H * 0.025).toFixed(1)} L ${(ox + nl * 0.52).toFixed(1)} ${ySill.toFixed(1)} Z" fill="${f}" stroke="${st}" stroke-width="0.68"/>` +
      `<line x1="${(ox + nl * 0.41).toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${(ox + nl * 0.37).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.0" opacity="${mullOp}"/>` +
      `<line x1="${(ox + nl * 0.51).toFixed(1)}" y1="${(yTop + 0.4).toFixed(1)}" x2="${(ox + nl * 0.51).toFixed(1)}" y2="${ySill.toFixed(1)}" stroke="${mull}" stroke-width="1.0" opacity="${mullOp}"/>`;
    details = radomeSeam(0.16, 0.51, 0.89);
  }

  else if (p === 'mcdonnell_dc10_md11') {
    const sn = buildVisorNose(0.64, 0.055, 0.37, 0.365, 0.57, 0.110, 0.82, 0.42, 0.34, 0.044);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.064, 0.76, 0.44);
    cockpit = buildFlushCockpit(0.37, 0.365, 0.57, 0.110, 0.150, 0.340, 0.75, 0.012, [
      { t: 0.55, b: 0.51 },
      { t: 0.65, b: 0.64 }
    ]);
    details = radomeSeam(0.22, 0.46, 0.89);
  }

  else if (p === 'lockheed_l1011') {
    const sn = buildVisorNose(0.64, 0.060, 0.35, 0.355, 0.56, 0.108, 0.84, 0.42, 0.34, 0.046);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.066, 0.76, 0.44);
    cockpit = buildFlushCockpit(0.35, 0.355, 0.56, 0.108, 0.148, 0.335, 0.75, 0.025, [
      { t: 0.53, b: 0.49 },
      { t: 0.64, b: 0.63 }
    ]);
    details = radomeSeam(0.21, 0.45, 0.89);
  }

  else {
    // Airbus A220-100 / A220-300 (`a220_100_1.jpg` N138DU, `a220_300_1.jpg` YL-ABP):
    // Streamlined dolphin nose + realistic-height curved 4-pane wraparound bandit-mask visor beneath deep arched forehead!
    const sn = buildVisorNose(0.66, 0.064, 0.30, 0.400, 0.47, 0.205, 0.92, 0.44, 0.34, 0.056);
    noseUpper = sn.upper;
    noseLower = buildChin(sn.tipY, 0.064, 0.58, 0.44);
    const glassCol = isLightSurface ? f : '#030917';
    cockpit = buildFlushCockpit(0.30, 0.400, 0.47, 0.205, 0.242, 0.366, 0.63, 0, [
      { t: 0.46, b: 0.42 }
    ], glassCol, mull, (xBotF, xTopF, xEnd, yTop, ySill) =>
      `M ${xBotF.toFixed(1)} ${ySill.toFixed(1)} ` +
      `L ${xTopF.toFixed(1)} ${yTop.toFixed(1)} ` +
      `L ${(xEnd - nl * 0.050).toFixed(1)} ${yTop.toFixed(1)} ` +
      `Q ${(xEnd + nl * 0.008).toFixed(1)} ${(yTop + H * 0.012).toFixed(1)}, ${xEnd.toFixed(1)} ${(ySill - H * 0.042).toFixed(1)} ` +
      `Q ${(xEnd - nl * 0.018).toFixed(1)} ${ySill.toFixed(1)}, ${(ox + nl * 0.51).toFixed(1)} ${ySill.toFixed(1)} Z`
    );
    details = radomeSeam(0.18, 0.48, 0.89);
  }

  if (p === 'fokker_70_100') {
    // Closed Fokker left/right-opening clamshell tailcone speedbrake vertical hinge seam (`fokker100_3.jpg` D-AGPK — NO horizontal split!)
    const abX = fusTipX - tl * 0.22;
    details += `<line x1="${abX.toFixed(1)}" y1="${(crownY + H * 0.06).toFixed(1)}" x2="${abX.toFixed(1)}" y2="${(apuMidY + apuHalfH + H * 0.14).toFixed(1)}" stroke="${st}" stroke-width="0.72" opacity="0.50"/>`;
  } else if (p === 'bae_146') {
    // Clamshell tailcone speedbrake seam lines (`bae_146_200.png`)
    const abX = fusTipX - tl * 0.32;
    details += `<line x1="${abX.toFixed(1)}" y1="${(crownY + H * 0.12).toFixed(1)}" x2="${abX.toFixed(1)}" y2="${(bellyY - H * 0.32).toFixed(1)}" stroke="${st}" stroke-width="0.72" opacity="0.48"/>`;
    details += `<line x1="${abX.toFixed(1)}" y1="${apuMidY.toFixed(1)}" x2="${fusTipX.toFixed(1)}" y2="${apuMidY.toFixed(1)}" stroke="${st}" stroke-width="0.68" opacity="0.52"/>`;
  } else if (p === 'douglas_dc9_717') {
    details += `<line x1="${(fusTipX - tl * 0.20).toFixed(1)}" y1="${apuMidY.toFixed(1)}" x2="${fusTipX.toFixed(1)}" y2="${apuMidY.toFixed(1)}" stroke="${st}" stroke-width="0.72" opacity="0.50"/>`;
  }

  const d = `${noseUpper} ${tailAndBellyBack} ${noseLower}`;
  return {
    d, cockpit, details, tailTipY: apuMidY, fusTipX, tailStartX, bellySweepX, roundBullet,
    chinBez,
    bellyBez: { x0: tipTopX, y0: apuMidY + apuHalfH, x1: lowCtrl1X, y1: lowCtrl1Y, x2: lowCtrl2X, y2: bellyY, x3: bellySweepX, y3: bellyY }
  };
}

// =========================================================================
// FAMILY-SPECIFIC VERTICAL FIN, CRISP DORSAL FILLET & INTEGRATED T-TAIL CAP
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
  const finOp = isGhost ? 1 : (state.layers.livery && theme.livery ? 0.92 : (isLightTheme ? 0.28 : 0.42));

  const is737 = p === 'boeing_737';
  const isGulf = p.startsWith('gulf_');
  const isModernGulf = p === 'gulf_g7' || p === 'gulf_g8';
  const isG280 = p === 'gulf_g280';
  const isFalcon = p.startsWith('falcon_');
  const isFalconTri = ac.tailType === 'trijet-cruciform';
  const isDC9 = p === 'douglas_dc9_717';
  const isCRJ = p === 'crj';
  const isFokker = p === 'fokker_70_100';
  const isEJet = p === 'ejet' || p === 'e195_e2';
  const isERJ145 = p === 'erj145';
  const isBAe = p === 'bae_146';

  let dorsalExtFt = 7.5;
  if (is737) dorsalExtFt = 11.8;
  else if (p === 'fokker_70_100') dorsalExtFt = 11.2;
  else if (isERJ145) dorsalExtFt = 10.5;
  else if (p === 'dornier_328') dorsalExtFt = 9.5;
  else if (isModernGulf) dorsalExtFt = 5.4;
  else if (isGulf) dorsalExtFt = 9.0;
  else if (isBAe) dorsalExtFt = 8.5;
  else if (isFalcon && !isFalconTri) dorsalExtFt = 8.5;
  else if (p === 'airbus_a320' || p === 'a220') dorsalExtFt = 7.5;
  else if (isEJet) dorsalExtFt = 9.2;
  else if (isCRJ) dorsalExtFt = 7.8;
  else if (isDC9) dorsalExtFt = 7.2;

  const rLeadX = finRootLeadX;
  const tLeadX = finTipLeadX;
  const tTrailX = finTipTrailX;
  const rTrailX = finRootTrailX;
  const effTipPx = tTrailX - tLeadX;
  const effSweepDx = tLeadX - rLeadX;
  const dorsalX = rLeadX - dorsalExtFt * s;

  const rootBaseY = isGhost ? (crownY + H * 0.04) : (crownY + H * 0.34);
  const trailSeatY = isGhost ? (crownY + H * 0.18) : Math.min(crownY + H * 0.44, fuse.tailTipY + H * 0.02);

  // Integrated forward-rounded T-tail bullet forehead cap (matched directly to g700_1, g600_1, g280_1, emb550_1, g550_1, Falcon 10X, CRJ700 & Fokker 100!)
  const isModernGulfOr280 = p === 'gulf_g7' || p === 'gulf_g8' || p === 'gulf_g280' || p === 'praetor';
  const capH = (isModernGulf ? 2.60 : (isG280 ? 2.45 : (isCRJ ? 2.35 : (isFokker ? 2.05 : (isERJ145 ? 1.45 : (isModernGulfOr280 ? 2.30 : 2.15)))))) * s;
  const capBaseY = finTopY + capH;
  const capBaseX = rLeadX + effSweepDx * ((crownY - capBaseY) / Math.max(1, finH));
  const bulletFwd = (isModernGulf || isG280 ? 0.55 : (isModernGulfOr280 ? 0.82 : (isGulf || p === 'falcon_10x' || isCRJ ? 0.55 : 0.22))) * s;
  const tCapSeg = isModernGulf
    // Iconic Gulfstream G-VII / G-VIII proud steeply-stepped rounded T-tail bullet sloping gently downward aft (`OO-WEG`, `N5456W`)!
    ? `L ${(capBaseX - 0.30 * s).toFixed(1)} ${(capBaseY + 0.35 * s).toFixed(1)} ` +
      `Q ${capBaseX.toFixed(1)} ${capBaseY.toFixed(1)}, ${(capBaseX + 0.10 * s).toFixed(1)} ${(capBaseY - 0.45 * s).toFixed(1)} ` +
      `C ${(capBaseX + 0.18 * s).toFixed(1)} ${(finTopY + capH * 0.20).toFixed(1)}, ${(capBaseX + 0.72 * s).toFixed(1)} ${finTopY.toFixed(1)}, ${(capBaseX + 2.60 * s).toFixed(1)} ${finTopY.toFixed(1)} ` +
      `C ${(capBaseX + 4.80 * s).toFixed(1)} ${finTopY.toFixed(1)}, ${(tTrailX + 1.35 * s).toFixed(1)} ${(finTopY + 0.68 * s).toFixed(1)}, ${(tTrailX + 3.25 * s).toFixed(1)} ${(finTopY + 1.36 * s).toFixed(1)} ` +
      `L ${(tTrailX + 2.65 * s).toFixed(1)} ${(finTopY + 2.02 * s).toFixed(1)} ` +
      `L ${(tTrailX + 0.05 * s).toFixed(1)} ${(finTopY + 2.32 * s).toFixed(1)}`
    : (isG280
      // Unmistakable IAI G280 huge proud rounded-dome T-tail bullet extending into a long tapered aft cone past the rudder TE (`N28GL` g280_tail_grid.png, `N45KK`)!
      ? `L ${(capBaseX - 0.25 * s).toFixed(1)} ${(capBaseY + 0.35 * s).toFixed(1)} ` +
        `Q ${capBaseX.toFixed(1)} ${capBaseY.toFixed(1)}, ${(capBaseX + 0.10 * s).toFixed(1)} ${(capBaseY - 0.45 * s).toFixed(1)} ` +
        `C ${(capBaseX + 0.20 * s).toFixed(1)} ${(finTopY + capH * 0.18).toFixed(1)}, ${(capBaseX + 0.75 * s).toFixed(1)} ${finTopY.toFixed(1)}, ${(capBaseX + 2.50 * s).toFixed(1)} ${finTopY.toFixed(1)} ` +
        `C ${(capBaseX + 4.60 * s).toFixed(1)} ${finTopY.toFixed(1)}, ${(tTrailX + 2.20 * s).toFixed(1)} ${(finTopY + 0.62 * s).toFixed(1)}, ${(tTrailX + 4.35 * s).toFixed(1)} ${(finTopY + 1.48 * s).toFixed(1)} ` +
        `L ${(tTrailX + 4.20 * s).toFixed(1)} ${(finTopY + 2.05 * s).toFixed(1)} ` +
        `L ${(tTrailX - 0.05 * s).toFixed(1)} ${(finTopY + 2.95 * s).toFixed(1)}`
      : (isCRJ
        // Bombardier Challenger / CRJ sculpted rounded-nose streamlined T-tail bullet fairing (`grid_crj700_tail.png`, `bombardier_crj200.jpeg`)!
        ? `L ${(capBaseX - 0.08 * s).toFixed(1)} ${(capBaseY + 0.10 * s).toFixed(1)} ` +
          `C ${(capBaseX + 0.05 * s).toFixed(1)} ${(finTopY + capH * 0.24).toFixed(1)}, ${(capBaseX + 0.52 * s).toFixed(1)} ${finTopY.toFixed(1)}, ${(capBaseX + 2.15 * s).toFixed(1)} ${finTopY.toFixed(1)} ` +
          `C ${(capBaseX + 4.30 * s).toFixed(1)} ${finTopY.toFixed(1)}, ${(tTrailX + 1.55 * s).toFixed(1)} ${(finTopY + 0.42 * s).toFixed(1)}, ${(tTrailX + 2.85 * s).toFixed(1)} ${(finTopY + 1.28 * s).toFixed(1)} ` +
          `Q ${(tTrailX + 2.95 * s).toFixed(1)} ${(finTopY + 1.72 * s).toFixed(1)}, ${(tTrailX + 2.20 * s).toFixed(1)} ${(finTopY + 1.88 * s).toFixed(1)} ` +
          `L ${(tTrailX - 0.05 * s).toFixed(1)} ${(finTopY + 2.38 * s).toFixed(1)}`
        : (isFokker
          // Fokker 70 / 100 low-crowned rounded T-tail bullet fairing (`fokker100_2.jpg` VH-UQG, `fokker100_1.jpg` VH-FKK)!
          ? `L ${capBaseX.toFixed(1)} ${capBaseY.toFixed(1)} ` +
            `C ${(capBaseX + 0.18 * s).toFixed(1)} ${(finTopY + capH * 0.22).toFixed(1)}, ${(capBaseX + 0.72 * s).toFixed(1)} ${finTopY.toFixed(1)}, ${(capBaseX + 2.30 * s).toFixed(1)} ${finTopY.toFixed(1)} ` +
            `C ${(capBaseX + 4.80 * s).toFixed(1)} ${finTopY.toFixed(1)}, ${(tTrailX + 1.40 * s).toFixed(1)} ${(finTopY + 0.42 * s).toFixed(1)}, ${(tTrailX + 2.75 * s).toFixed(1)} ${(finTopY + 1.05 * s).toFixed(1)} ` +
            `L ${(tTrailX + 2.55 * s).toFixed(1)} ${(finTopY + 1.58 * s).toFixed(1)} ` +
            `L ${(tTrailX - 0.05 * s).toFixed(1)} ${(finTopY + 2.15 * s).toFixed(1)}`
          : (ac.tailType === 't-tail'
            ? `L ${capBaseX.toFixed(1)} ${capBaseY.toFixed(1)} ` +
              `C ${(capBaseX - bulletFwd).toFixed(1)} ${(finTopY + capH * 0.26).toFixed(1)}, ${(capBaseX - bulletFwd * 0.35).toFixed(1)} ${finTopY.toFixed(1)}, ${(tLeadX + 1.15 * s).toFixed(1)} ${finTopY.toFixed(1)} ` +
              `L ${(tTrailX + 0.35 * s).toFixed(1)} ${(finTopY + 0.48 * s).toFixed(1)}`
            : `L ${(tLeadX - 0.35 * s).toFixed(1)} ${(finTopY + 0.40 * s).toFixed(1)} Q ${tLeadX.toFixed(1)} ${finTopY.toFixed(1)}, ${(tLeadX + 0.45 * s).toFixed(1)} ${finTopY.toFixed(1)} L ${tTrailX.toFixed(1)} ${(finTopY + 0.25 * s).toFixed(1)}`)))) ;

  let finBehind = '';

  // 1. Vertical Tail Fin
  let finPath;
  if (is737) {
    // Boeing 737NG signature long shallow dorsal strake sweeping with a smooth wide concave blend into main vertical fin (`zoom_tail_736.png`)
    const kX = rLeadX + effSweepDx * 0.16;
    const kY = crownY - finH * 0.16;
    const dJoinX = dorsalX + (kX - dorsalX) * 0.62;
    const dJoinY = crownY + 0.5 + (kY - (crownY + 0.5)) * 0.58;
    const fJoinX = rLeadX + effSweepDx * 0.29;
    const fJoinY = crownY - finH * 0.29;
    finPath = `M ${dorsalX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `L ${dJoinX.toFixed(1)} ${dJoinY.toFixed(1)} ` +
      `C ${(kX - 0.1 * s).toFixed(1)} ${(kY + 0.55 * s).toFixed(1)}, ${(rLeadX + effSweepDx * 0.20).toFixed(1)} ${(crownY - finH * 0.18).toFixed(1)}, ${fJoinX.toFixed(1)} ${fJoinY.toFixed(1)} ` +
      `${tCapSeg} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${dorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else if (isFalconTri) {
    // Falcon 900/9000/7X/8X (`grid_f900_tail.png`, `photo_f8x_tail.png`, N943MR, N91HN):
    // Sweeping concave fillet rising cleanly off the long horizontal #2 S-duct barrel (`0.41*H`) +
    // authentic Dassault forward-projecting streamlined teardrop fin-tip radar/HF bullet pod!
    const sdTopY = crownY - H * 0.41;
    const finJoinX = rLeadX + effSweepDx * ((crownY - sdTopY) / finH);
    const podH = 1.38 * s;
    const podBotY = finTopY + podH;
    const podBaseX = rLeadX + effSweepDx * ((crownY - podBotY) / finH);
    const podFwd = 1.65 * s;
    const teSlope = (tTrailX - rTrailX) / Math.max(1, finH);
    const rTrailSeatX = rTrailX - teSlope * (trailSeatY - crownY);
    finPath = `M ${(finJoinX - 3.6 * s).toFixed(1)} ${(sdTopY + 0.3).toFixed(1)} ` +
      `C ${(finJoinX - 0.8 * s).toFixed(1)} ${(sdTopY + 0.1).toFixed(1)}, ${(finJoinX + 0.5 * s).toFixed(1)} ${(sdTopY - 0.4 * s).toFixed(1)}, ${(rLeadX + effSweepDx * 0.44).toFixed(1)} ${(crownY - finH * 0.44).toFixed(1)} ` +
      `L ${podBaseX.toFixed(1)} ${podBotY.toFixed(1)} ` +
      `C ${(podBaseX - podFwd).toFixed(1)} ${(podBotY - podH * 0.06).toFixed(1)}, ${(podBaseX - podFwd).toFixed(1)} ${(finTopY + podH * 0.08).toFixed(1)}, ${(tLeadX + 0.5 * s).toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${tTrailX.toFixed(1)} ${(finTopY + 0.28 * s).toFixed(1)} ` +
      `L ${rTrailSeatX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${(finJoinX - 3.6 * s).toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else if (isFokker) {
    // Fokker 70 / 100 signature long straight triangular dorsal fin strake (`fokker100_2.jpg` VH-UQG, `fokker100_1.jpg` VH-FKK)!
    // Starts ~11.4 ft ahead of fin root LE right over aft Tay nacelle, climbs straight to 24% fin height, C1-sweeps into 40° fin LE!
    const fDorsalX = rLeadX - 11.4 * s;
    const kX = rLeadX + effSweepDx * 0.24;
    const kY = crownY - finH * 0.24;
    const dJoinX = fDorsalX + (kX - fDorsalX) * 0.74;
    const dJoinY = crownY + 0.5 + (kY - (crownY + 0.5)) * 0.70;
    const fJoinX = rLeadX + effSweepDx * 0.36;
    const fJoinY = crownY - finH * 0.36;
    finPath = `M ${fDorsalX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `L ${dJoinX.toFixed(1)} ${dJoinY.toFixed(1)} ` +
      `C ${(kX - 0.1 * s).toFixed(1)} ${(kY + 0.45 * s).toFixed(1)}, ${(rLeadX + effSweepDx * 0.26).toFixed(1)} ${(crownY - finH * 0.26).toFixed(1)}, ${fJoinX.toFixed(1)} ${fJoinY.toFixed(1)} ` +
      `${tCapSeg} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${fDorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else if (isCRJ) {
    // Bombardier Challenger / CRJ compact horizontal dorsal ram-air scoop sitting cleanly RIGHT BEHIND the CF34 fan cowl (`grid_crj700_tail.png`, `bombardier_crj200.jpeg`)!
    // C1-continuous concave sweep into the fin leading edge (control point P2 collinear on fin LE ray -> zero knee!)
    const scoopH = H * 0.115;
    const scoopX = rLeadX - 3.0 * s;
    finPath = `M ${scoopX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `L ${scoopX.toFixed(1)} ${(crownY - scoopH * 0.85).toFixed(1)} ` +
      `Q ${scoopX.toFixed(1)} ${(crownY - scoopH).toFixed(1)}, ${(scoopX + 0.38 * s).toFixed(1)} ${(crownY - scoopH).toFixed(1)} ` +
      `L ${(rLeadX - 1.15 * s).toFixed(1)} ${(crownY - scoopH).toFixed(1)} ` +
      `C ${(rLeadX + 0.10 * s).toFixed(1)} ${(crownY - scoopH).toFixed(1)}, ${(rLeadX + effSweepDx * 0.12).toFixed(1)} ${(crownY - finH * 0.12).toFixed(1)}, ${(rLeadX + effSweepDx * 0.24).toFixed(1)} ${(crownY - finH * 0.24).toFixed(1)} ` +
      `${tCapSeg} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${scoopX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else if (p === 'gulf_g280' || p === 'praetor') {
    // Gulfstream G280 & Embraer Praetor 600 / ERJ-550 signature compact horizontal dorsal ram-air intake pod (`g280_1.jpg`, `emb550_1.jpg`)!
    const scoopH = H * (p === 'gulf_g280' ? 0.135 : 0.135);
    const scoopX = rLeadX - (p === 'gulf_g280' ? 2.35 : 2.25) * s;
    finPath = `M ${scoopX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `L ${scoopX.toFixed(1)} ${(crownY - scoopH * 0.82).toFixed(1)} ` +
      `Q ${scoopX.toFixed(1)} ${(crownY - scoopH).toFixed(1)}, ${(scoopX + 0.42 * s).toFixed(1)} ${(crownY - scoopH).toFixed(1)} ` +
      `Q ${(rLeadX + 0.2 * s).toFixed(1)} ${(crownY - scoopH * 1.05).toFixed(1)}, ${(rLeadX + effSweepDx * 0.14).toFixed(1)} ${(crownY - finH * 0.14).toFixed(1)} ` +
      `${tCapSeg} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${scoopX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else if (isGulf) {
    // Gulfstream: subtle low dorsal spine + tight crisp fillet into a taut, straight swept fin leading edge!
    const spH = H * 0.055;
    const fJoinX = rLeadX - 1.6 * s;
    finPath = `M ${dorsalX.toFixed(1)} ${(crownY + 0.4).toFixed(1)} ` +
      `Q ${(dorsalX + 2.2 * s).toFixed(1)} ${(crownY - spH).toFixed(1)}, ${fJoinX.toFixed(1)} ${(crownY - spH * 1.15).toFixed(1)} ` +
      `Q ${(rLeadX + 0.3 * s).toFixed(1)} ${(crownY - spH * 1.35).toFixed(1)}, ${(rLeadX + effSweepDx * 0.13).toFixed(1)} ${(crownY - finH * 0.13).toFixed(1)} ` +
      `${tCapSeg} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${dorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else if (isFalcon && ac.tailType !== 't-tail') {
    // Falcon 2000EX / 4000 / 6X / 60X / 75X (`falcon_6x.jpeg`, `falcon_2000ex.jpg`, `df9808` Falcon 60X):
    // Concave dorsal fin fillet + crisp Dassault fin-tip fairing cap!
    const podBotY = finTopY + 0.85 * s;
    const podBaseX = rLeadX + effSweepDx * ((crownY - podBotY) / finH);
    finPath = `M ${dorsalX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `C ${(dorsalX + (rLeadX - dorsalX) * 0.65).toFixed(1)} ${(crownY - 0.1 * s).toFixed(1)}, ${(rLeadX - 0.4 * s).toFixed(1)} ${(crownY - finH * 0.04).toFixed(1)}, ${(rLeadX + effSweepDx * 0.18).toFixed(1)} ${(crownY - finH * 0.18).toFixed(1)} ` +
      `L ${podBaseX.toFixed(1)} ${podBotY.toFixed(1)} ` +
      `C ${(podBaseX - 0.75 * s).toFixed(1)} ${(podBotY - 0.10 * s).toFixed(1)}, ${(podBaseX - 0.65 * s).toFixed(1)} ${finTopY.toFixed(1)}, ${(tLeadX + 0.5 * s).toFixed(1)} ${finTopY.toFixed(1)} ` +
      `L ${tTrailX.toFixed(1)} ${(finTopY + 0.42 * s).toFixed(1)} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${dorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else if (isEJet) {
    // Embraer E-Jet & E2 signature straight triangular dorsal fin strake starting above L2 (`erj195_2.jpg` ZS-YDG, `erj195_1.jpg` HB-JVZ)!
    const kX = rLeadX + effSweepDx * 0.18;
    const kY = crownY - finH * 0.18;
    const dJoinX = dorsalX + (kX - dorsalX) * 0.78;
    const dJoinY = crownY + 0.5 + (kY - (crownY + 0.5)) * 0.75;
    const fJoinX = rLeadX + effSweepDx * 0.28;
    const fJoinY = crownY - finH * 0.28;
    finPath = `M ${dorsalX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `L ${dJoinX.toFixed(1)} ${dJoinY.toFixed(1)} ` +
      `C ${(kX - 0.1 * s).toFixed(1)} ${(kY + 0.35 * s).toFixed(1)}, ${(rLeadX + effSweepDx * 0.20).toFixed(1)} ${(crownY - finH * 0.20).toFixed(1)}, ${fJoinX.toFixed(1)} ${fJoinY.toFixed(1)} ` +
      `${tCapSeg} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${dorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  } else {
    const blendFrac = isERJ145 ? 0.22 : 0.16;
    finPath = `M ${dorsalX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} ` +
      `C ${(dorsalX + (rLeadX - dorsalX) * 0.68).toFixed(1)} ${(crownY - 0.1 * s).toFixed(1)}, ${(rLeadX - 0.5 * s).toFixed(1)} ${(crownY - finH * 0.04).toFixed(1)}, ${(rLeadX + effSweepDx * blendFrac).toFixed(1)} ${(crownY - finH * blendFrac).toFixed(1)} ` +
      `${tCapSeg} ` +
      `L ${rTrailX.toFixed(1)} ${trailSeatY.toFixed(1)} ` +
      `L ${dorsalX.toFixed(1)} ${rootBaseY.toFixed(1)} Z`;
  }

  if (!isGhost && !(state.layers.livery && theme.livery)) {
    finBehind += `<path d="${finPath}" fill="${fillCol}" stroke="none"/>`;
  }
  finBehind += `<path d="${finPath}" fill="${finFill}" fill-opacity="${finOp}" stroke="${strokeCol}" stroke-width="${isGhost ? 1.5 : 1.15}" ${isGhost ? 'stroke-dasharray="5,3"' : ''}/>`;
  if (!isGhost) {
    // Fin tip cap seam & rudder hinge line
    if (isModernGulf || isG280 || isCRJ || isFokker) {
      // Lower rudder cutout + full-chord rudder hinge beneath proud T-tail bullet (`OO-WEG`, `N28GL`, `grid_crj700_tail.png`, `VH-UQG`)
      const rudTopY = finTopY + (isG280 ? 3.05 : (isCRJ ? 2.52 : (isFokker ? 2.30 : 2.75))) * s;
      const rudTopX = tTrailX - effTipPx * (isG280 ? 0.28 : (isCRJ ? 0.30 : (isFokker ? 0.28 : 0.24)));
      const rudBotX = rTrailX - (rTrailX - rLeadX) * (isCRJ ? 0.28 : (isFokker ? 0.26 : 0.26));
      const rudBotY = crownY + H * (isCRJ ? 0.10 : (isFokker ? 0.085 : 0.08));
      finBehind += `<path d="M ${rudTopX.toFixed(1)} ${rudTopY.toFixed(1)} L ${rudBotX.toFixed(1)} ${rudBotY.toFixed(1)} L ${(rTrailX - 0.1 * s).toFixed(1)} ${(rudBotY + 0.18 * s).toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="0.72" opacity="0.56"/>`;
    } else {
      if (ac.tailType === 't-tail') {
        finBehind += `<line x1="${(capBaseX + 0.1 * s).toFixed(1)}" y1="${(finTopY + 1.45 * s).toFixed(1)}" x2="${(tTrailX - 0.1 * s).toFixed(1)}" y2="${(finTopY + 1.55 * s).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.60" opacity="0.38"/>`;
      } else if (isFalconTri || (isFalcon && ac.tailType === 'cruciform')) {
        const podY = finTopY + (isFalconTri ? 1.38 : 0.90) * s;
        finBehind += `<line x1="${(tLeadX - 0.45 * s).toFixed(1)}" y1="${podY.toFixed(1)}" x2="${(tTrailX - 0.15 * s).toFixed(1)}" y2="${(podY + 0.06 * s).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.62" opacity="0.45"/>`;
      }
      const rudTopY = ac.tailType === 't-tail' ? (finTopY + 1.55 * s) : (isFalconTri ? (finTopY + 1.42 * s) : (finTopY + 1.15 * s));
      const rudTopX = tTrailX - effTipPx * (is737 ? 0.28 : (isEJet ? 0.30 : (isFalconTri ? 0.28 : 0.30)));
      const rudBotX = rTrailX - (rTrailX - rLeadX) * (is737 ? 0.28 : (isEJet ? 0.26 : (isFalconTri ? 0.24 : 0.25)));
      if (is737 || isEJet) {
        // Classic 737 / Embraer E-Jet rudder top setback line & full-span rudder hinge down into stabilizer root
        finBehind += `<path d="M ${(tTrailX - 0.15 * s).toFixed(1)} ${(finTopY + (isEJet ? 1.15 : 1.45) * s).toFixed(1)} L ${(rudTopX - 0.15 * s).toFixed(1)} ${(finTopY + (isEJet ? 1.15 : 1.45) * s).toFixed(1)} L ${rudBotX.toFixed(1)} ${(crownY + H * 0.12).toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="0.72" opacity="0.58"/>`;
      } else {
        finBehind += `<line x1="${rudTopX.toFixed(1)}" y1="${rudTopY.toFixed(1)}" x2="${rudBotX.toFixed(1)}" y2="${(isFalconTri ? (crownY - H * 0.40) : (crownY + H * 0.12)).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.72" opacity="0.55"/>`;
      }
    }
  }

  // 2. Tri-jet Dorsal #2 S-Duct (sculpted to `grid_f900_tail.png`, VN-A489 `photo_f8x_tail.png` & N943MR `falcon_900ex_1.jpg`):
  // Iconic long horizontal intake barrel starting ~1.3 ft AHEAD of #1/#3 nacelles, crisp chrome lip ring,
  // clean fuselage-colored barrel masking fin base so vertical fin paint never cuts through the S-duct!
  const isWingTrijet = ac.engLayout === 'wing-trijet';
  const isWideSDuct = isWingTrijet && ac.centerEngMount === 's-duct';
  if (isFalconTri) {
    // Falcon trijet integrated dorsal #2 S-duct + lower fin base (`photo_f8x_tail.png`, `grid_f900_tail.png`):
    // One clean fuselage-colored aerodynamic volume from the forward S-duct inlet lip straight back to the vertical fin trailing edge
    // below the horizontal stabilizer (no awkward curved seam slicing diagonally through the purple fin!).
    const sdH = H * 0.41;
    const sdTopY = crownY - sdH;
    const nacLeadX = ox + ac.nacX * s;
    const finJoinX = rLeadX + effSweepDx * ((crownY - sdTopY) / finH);
    const sdLeadX = Math.min(finJoinX - 7.8 * s, nacLeadX - 1.3 * s);
    const stabFrac = (H * 0.43) / Math.max(1, finH);
    const teSlope = (tTrailX - rTrailX) / Math.max(1, finH);
    const rTrailAtStab = rTrailX + teSlope * (H * 0.43);
    const rTrailAtBot = rTrailX - teSlope * (H * 0.14);
    const sdBotY = crownY - H * 0.038;
    const sdCorner = 0.22 * s;
    const ductD = `M ${(sdLeadX + sdCorner).toFixed(1)} ${sdTopY.toFixed(1)} ` +
      `L ${(finJoinX - 0.8 * s).toFixed(1)} ${sdTopY.toFixed(1)} ` +
      `L ${rTrailAtStab.toFixed(1)} ${(crownY - H * 0.43).toFixed(1)} ` +
      `L ${rTrailAtBot.toFixed(1)} ${(crownY + H * 0.14).toFixed(1)} ` +
      `L ${(sdLeadX + 0.40 * s).toFixed(1)} ${(crownY + H * 0.14).toFixed(1)} ` +
      `L ${(sdLeadX + 0.40 * s).toFixed(1)} ${sdBotY.toFixed(1)} ` +
      `L ${(sdLeadX + sdCorner).toFixed(1)} ${sdBotY.toFixed(1)} ` +
      `Q ${sdLeadX.toFixed(1)} ${sdBotY.toFixed(1)}, ${sdLeadX.toFixed(1)} ${(sdBotY - sdCorner).toFixed(1)} ` +
      `L ${sdLeadX.toFixed(1)} ${(sdTopY + sdCorner).toFixed(1)} ` +
      `Q ${sdLeadX.toFixed(1)} ${sdTopY.toFixed(1)}, ${(sdLeadX + sdCorner).toFixed(1)} ${sdTopY.toFixed(1)} Z`;
    finBehind += `<path d="${ductD}" fill="${fillCol}" stroke="none"/>`;
    // Clean outer stroke along crisp vertical S-duct intake face, top barrel, and lower fin trailing edge (seamless dorsal fillet!)
    finBehind += `<path d="M ${(sdLeadX + 0.40 * s).toFixed(1)} ${crownY.toFixed(1)} L ${(sdLeadX + 0.40 * s).toFixed(1)} ${sdBotY.toFixed(1)} L ${(sdLeadX + sdCorner).toFixed(1)} ${sdBotY.toFixed(1)} Q ${sdLeadX.toFixed(1)} ${sdBotY.toFixed(1)}, ${sdLeadX.toFixed(1)} ${(sdBotY - sdCorner).toFixed(1)} L ${sdLeadX.toFixed(1)} ${(sdTopY + sdCorner).toFixed(1)} Q ${sdLeadX.toFixed(1)} ${sdTopY.toFixed(1)}, ${(sdLeadX + sdCorner).toFixed(1)} ${sdTopY.toFixed(1)} L ${(finJoinX - 1.4 * s).toFixed(1)} ${sdTopY.toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="1.12" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    finBehind += `<line x1="${rTrailAtStab.toFixed(1)}" y1="${(crownY - H * 0.43).toFixed(1)}" x2="${rTrailX.toFixed(1)}" y2="${crownY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.12" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    if (!isGhost) {
      // Crisp anti-ice intake lip seam line matching #1/#3 nacelles (`falcon_900ex.jpg`, `N91HN`, `VN-A489`) + subtle diverter seam
      const lipX = sdLeadX + 0.46 * s;
      finBehind += `<line x1="${lipX.toFixed(1)}" y1="${(sdTopY + 0.5).toFixed(1)}" x2="${lipX.toFixed(1)}" y2="${(sdBotY - 0.3).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.70" opacity="0.64"/>`;
      finBehind += `<line x1="${(sdLeadX + 0.45 * s).toFixed(1)}" y1="${(crownY - H * 0.025).toFixed(1)}" x2="${(finJoinX + 1.5 * s).toFixed(1)}" y2="${(crownY - H * 0.025).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.50" opacity="0.34"/>`;
    }
  } else if (isWideSDuct) {
    const intakeH = ac.nacOD * 0.86 * s;
    const intakeX = rLeadX - 4.8 * s;
    const nozHalf = ac.nacOD * 0.32 * s;
    finBehind += `<path d="M ${intakeX.toFixed(1)} ${(crownY - intakeH).toFixed(1)} C ${(intakeX + 5.0 * s).toFixed(1)} ${(crownY - intakeH).toFixed(1)}, ${(rLeadX + 4.0 * s).toFixed(1)} ${(crownY - intakeH * 0.20).toFixed(1)}, ${(fusTipX - 1.5 * s).toFixed(1)} ${(fuse.tailTipY - nozHalf * 1.05).toFixed(1)} L ${fusTipX.toFixed(1)} ${(fuse.tailTipY - nozHalf).toFixed(1)} L ${fusTipX.toFixed(1)} ${(fuse.tailTipY + nozHalf).toFixed(1)} L ${intakeX.toFixed(1)} ${(crownY + 0.8).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="1.15" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
  }

  // 3. Horizontal Stabilizer (on T-tails, mounted ~1.0 ft BELOW the rounded vertical-fin cap, just like g550_1.jpg & G5700 ref!)
  let hStabFront = '';
  const drawAirfoilStab = (yLead, lX, tX, thick, dropAft = 0) => {
    const len = Math.max(4, tX - lX);
    const hT = thick * s;
    const yTrail = yLead + dropAft;
    return `<path d="M ${lX.toFixed(1)} ${yLead.toFixed(1)} ` +
      `C ${(lX + len * 0.08).toFixed(1)} ${(yLead - hT * 0.55).toFixed(1)}, ${(lX + len * 0.38).toFixed(1)} ${(yLead - hT * 0.42).toFixed(1)}, ${tX.toFixed(1)} ${(yTrail - hT * 0.08).toFixed(1)} ` +
      `L ${tX.toFixed(1)} ${(yTrail + hT * 0.12).toFixed(1)} ` +
      `C ${(lX + len * 0.40).toFixed(1)} ${(yLead + hT * 0.46).toFixed(1)}, ${(lX + len * 0.08).toFixed(1)} ${(yLead + hT * 0.55).toFixed(1)}, ${lX.toFixed(1)} ${yLead.toFixed(1)} Z" ` +
      `fill="${isGhost ? 'none' : fillCol}" stroke="${strokeCol}" stroke-width="1.0" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
  };

  if (ac.tailType === 't-tail') {
    if (isModernGulf || isG280 || isCRJ || isFokker) {
      // Sleek tapered horizontal tailplane seated mid-bullet (`OO-WEG`, `N5456W`, `N28GL`, `grid_crj700_tail.png`, `VH-UQG`)!
      const stabY = finTopY + (isG280 ? 1.55 : (isCRJ ? 1.38 : (isFokker ? 1.48 : 2.02))) * s;
      const stabLeadX = capBaseX + (isG280 ? 0.65 : (isCRJ ? 0.55 : (isFokker ? 0.50 : 0.55))) * s;
      const stabEndX = Math.max(overallTailX, tTrailX + (isG280 ? 5.8 : (isCRJ ? 4.3 : (isFokker ? 6.8 : 6.4))) * s);
      const sLen = Math.max(4, stabEndX - stabLeadX);
      const hT = (isG280 ? 0.82 : (isCRJ ? 0.92 : (isFokker ? 0.90 : 0.94))) * s;
      const yTr = stabY + (isG280 ? -0.68 : (isCRJ ? 0.72 : (isFokker ? -0.28 : -0.14))) * s;
      hStabFront += `<path d="M ${stabLeadX.toFixed(1)} ${stabY.toFixed(1)} ` +
        `C ${(stabLeadX + sLen * 0.08).toFixed(1)} ${(stabY - hT * 0.52).toFixed(1)}, ${(stabLeadX + sLen * 0.42).toFixed(1)} ${(stabY - hT * 0.40).toFixed(1)}, ${stabEndX.toFixed(1)} ${(yTr - hT * 0.03).toFixed(1)} ` +
        `L ${stabEndX.toFixed(1)} ${(yTr + hT * 0.04).toFixed(1)} ` +
        `C ${(stabLeadX + sLen * 0.44).toFixed(1)} ${(stabY + hT * 0.44).toFixed(1)}, ${(stabLeadX + sLen * 0.08).toFixed(1)} ${(stabY + hT * 0.52).toFixed(1)}, ${stabLeadX.toFixed(1)} ${stabY.toFixed(1)} Z" ` +
        `fill="${isGhost ? 'none' : fillCol}" stroke="${strokeCol}" stroke-width="1.0" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    } else {
      const stabOffsetDown = (isDC9 ? 1.35 : (isCRJ ? 0.95 : 1.02)) * s;
      const stabY = finTopY + stabOffsetDown;
      const stabLeadX = capBaseX + (isDC9 ? 0.30 : 0.15) * s;
      const stabEndX = Math.max(overallTailX, tTrailX + 3.5 * s);
      const stabDrop = (isDC9 ? 0.65 : (isGulf ? 0.42 : (isCRJ ? 0.55 : 0.40))) * s;
      hStabFront += drawAirfoilStab(stabY, stabLeadX, stabEndX, 0.88, stabDrop);
    }
  } else if (isFalconTri) {
    // Falcon 900/9000/7X/8X (`grid_f900_tail.png`, `photo_f8x_tail.png`):
    // 3D swept anhedral cruciform tailplane mounted right at S-duct top height (`-0.43*H`, ~27% up fin!),
    // starting right at the fin leading edge (never sticking forward over S-duct!) and sweeping cleanly aft-and-down to overallTailX!
    const frac = (H * 0.43) / Math.max(1, finH);
    const hY = crownY - H * 0.43;
    const fLead = rLeadX + effSweepDx * frac;
    const fTrail = rTrailX + (tTrailX - rTrailX) * frac;
    const rLEX = fLead - 0.25 * s;
    const rTEX = fTrail + 0.75 * s;
    const tEndX = Math.max(overallTailX, rTEX + 2.8 * s);
    const tLEX = tEndX - 1.9 * s;
    const tY = hY + H * 0.135; // subtle ~4.5° Falcon anhedral droop
    const rThick = H * 0.055;
    const stabD = `M ${(rLEX + 0.35 * s).toFixed(1)} ${(hY - rThick * 0.18).toFixed(1)} ` +
      `C ${(rLEX - 0.42 * s).toFixed(1)} ${(hY - rThick * 0.08).toFixed(1)}, ${(rLEX - 0.35 * s).toFixed(1)} ${(hY + rThick * 0.65).toFixed(1)}, ${(rLEX + 1.2 * s).toFixed(1)} ${(hY + rThick * 0.78).toFixed(1)} ` +
      `L ${tLEX.toFixed(1)} ${(tY + 0.16 * s).toFixed(1)} ` +
      `L ${tEndX.toFixed(1)} ${(tY + 0.12 * s).toFixed(1)} ` +
      `L ${tEndX.toFixed(1)} ${(tY - 0.05 * s).toFixed(1)} ` +
      `L ${rTEX.toFixed(1)} ${(hY - rThick * 0.22).toFixed(1)} ` +
      `Q ${(rLEX + (rTEX - rLEX) * 0.52).toFixed(1)} ${(hY - rThick * 0.45).toFixed(1)}, ${(rLEX + 0.35 * s).toFixed(1)} ${(hY - rThick * 0.18).toFixed(1)} Z`;
    hStabFront += `<path d="${stabD}" fill="${isGhost ? 'none' : fillCol}" stroke="${strokeCol}" stroke-width="1.0" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    if (!isGhost) {
      hStabFront += `<line x1="${(rLEX + 1.0 * s).toFixed(1)}" y1="${(hY + rThick * 0.22).toFixed(1)}" x2="${(tEndX - 0.3 * s).toFixed(1)}" y2="${(tY + 0.06 * s).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.55" opacity="0.45"/>`;
    }
  } else if (ac.tailType === 'cruciform') {
    // Falcon 2000EX / 4000 / 6X / 60X / 75X: low-cruciform swept anhedral tailplane mounted near base of fin (`falcon_2000ex.jpg`, `falcon_6x.jpeg`)
    const frac = 0.22;
    const hY = crownY - finH * frac;
    const fLead = rLeadX + effSweepDx * frac;
    const fTrail = rTrailX + (tTrailX - rTrailX) * frac;
    const rLEX = fLead - 0.35 * s;
    const rTEX = fTrail + 0.65 * s;
    const tEndX = Math.max(overallTailX, rTEX + 2.8 * s);
    const tLEX = tEndX - 1.9 * s;
    const tY = hY + H * 0.12;
    const rThick = H * 0.054;
    const stabD = `M ${(rLEX + 0.35 * s).toFixed(1)} ${(hY - rThick * 0.18).toFixed(1)} ` +
      `C ${(rLEX - 0.42 * s).toFixed(1)} ${(hY - rThick * 0.08).toFixed(1)}, ${(rLEX - 0.35 * s).toFixed(1)} ${(hY + rThick * 0.65).toFixed(1)}, ${(rLEX + 1.2 * s).toFixed(1)} ${(hY + rThick * 0.78).toFixed(1)} ` +
      `L ${tLEX.toFixed(1)} ${(tY + 0.16 * s).toFixed(1)} ` +
      `L ${tEndX.toFixed(1)} ${(tY + 0.12 * s).toFixed(1)} ` +
      `L ${tEndX.toFixed(1)} ${(tY - 0.05 * s).toFixed(1)} ` +
      `L ${rTEX.toFixed(1)} ${(hY - rThick * 0.22).toFixed(1)} ` +
      `Q ${(rLEX + (rTEX - rLEX) * 0.52).toFixed(1)} ${(hY - rThick * 0.45).toFixed(1)}, ${(rLEX + 0.35 * s).toFixed(1)} ${(hY - rThick * 0.18).toFixed(1)} Z`;
    hStabFront += `<path d="${stabD}" fill="${isGhost ? 'none' : fillCol}" stroke="${strokeCol}" stroke-width="1.0" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    if (!isGhost) {
      hStabFront += `<line x1="${(rLEX + 1.0 * s).toFixed(1)}" y1="${(hY + rThick * 0.22).toFixed(1)}" x2="${(tEndX - 0.3 * s).toFixed(1)}" y2="${(tY + 0.06 * s).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.55" opacity="0.45"/>`;
    }
  } else {
    // 3D swept dihedral horizontal tailplane for conventional-tail airliners (`zoom_tail_736.png`, `airbus_a318.png`, `erj195_2.jpg`, `a220_100_1.jpg`):
    // On 737, substantial elliptical airfoil root sits high right beneath the rudder base (`0.092*H`);
    // On Embraer E-Jets (`erj195_2.jpg` ZS-YDG, `erj195_1.jpg` HB-JVZ), sleek horizontal blade sits across mid-tailcone (`0.255*H`) with gentle upward dihedral past the titanium APU cone!
    const rLEX = fusTipX - tl * (is737 ? 0.41 : (isEJet ? 0.62 : 0.45));
    const rTEX = is737 ? (fusTipX - 0.35 * s) : (isEJet ? (fusTipX - tl * 0.22) : (fusTipX - tl * 0.06));
    const rY = crownY + H * (is737 ? 0.092 : (isEJet ? 0.255 : 0.235));
    const tEndX = Math.max(overallTailX, fusTipX + (isEJet ? 2.6 : 2.2) * s);
    const tLEX = tEndX - Math.max(2.4 * s, tl * 0.115);
    const tY = crownY + H * (is737 ? -0.015 : (isEJet ? 0.225 : 0.032));
    const rThick = H * (is737 ? 0.072 : (isEJet ? 0.046 : 0.048));
    const stabD = `M ${(rLEX + 0.3 * s).toFixed(1)} ${rY.toFixed(1)} ` +
      `C ${(rLEX - 0.55 * s).toFixed(1)} ${(rY + rThick * 0.22).toFixed(1)}, ${(rLEX - 0.45 * s).toFixed(1)} ${(rY + rThick * 0.96).toFixed(1)}, ${(rLEX + 1.5 * s).toFixed(1)} ${(rY + rThick).toFixed(1)} ` +
      `Q ${(rLEX + (rTEX - rLEX) * 0.56).toFixed(1)} ${(rY + rThick * 0.96).toFixed(1)}, ${rTEX.toFixed(1)} ${(rY + rThick * 0.52).toFixed(1)} ` +
      `L ${tEndX.toFixed(1)} ${(tY + 0.18 * s).toFixed(1)} ` +
      `L ${tEndX.toFixed(1)} ${tY.toFixed(1)} ` +
      `L ${tLEX.toFixed(1)} ${(tY + 0.08 * s).toFixed(1)} Z`;
    hStabFront += `<path d="${stabD}" fill="${isGhost ? 'none' : fillCol}" stroke="${strokeCol}" stroke-width="1.0" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    if (!isGhost) {
      hStabFront += `<line x1="${(rLEX + 1.2 * s).toFixed(1)}" y1="${(rY + rThick * 0.44).toFixed(1)}" x2="${(tEndX - 0.4 * s).toFixed(1)}" y2="${(tY + 0.12 * s).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.58" opacity="0.45"/>`;
    }
  }

  if (!isGhost && isFalconTri) {
    // Seamless S-duct-to-fuselage crown blend starting cleanly right behind the forward boundary-layer diverter (`photo_f8x_tail.png` VN-A489)
    const sdTopY = crownY - H * 0.41;
    const finJoinX = rLeadX + effSweepDx * ((crownY - sdTopY) / finH);
    const sdLeadX = Math.min(finJoinX - 7.8 * s, ox + ac.nacX * s - 1.3 * s);
    hStabFront += `<rect x="${(sdLeadX + 0.48 * s).toFixed(1)}" y="${(crownY - 1.4).toFixed(1)}" width="${Math.max(2, (rTrailX - 0.8) - (sdLeadX + 0.48 * s)).toFixed(1)}" height="2.8" fill="${fillCol}" stroke="none"/>`;
    // Clean sculpted rounded metallic #2 center engine exhaust ring (`grid_f900_tail.png`, `photo_f8x_tail.png`)
    const nozR = H * 0.128;
    const nozL = 0.72 * s;
    hStabFront += `<path d="M ${(fusTipX - 0.3).toFixed(1)} ${(fuse.tailTipY - nozR).toFixed(1)} Q ${(fusTipX + nozL * 0.6).toFixed(1)} ${(fuse.tailTipY - nozR * 0.94).toFixed(1)}, ${(fusTipX + nozL).toFixed(1)} ${(fuse.tailTipY - nozR * 0.74).toFixed(1)} L ${(fusTipX + nozL).toFixed(1)} ${(fuse.tailTipY + nozR * 0.74).toFixed(1)} Q ${(fusTipX + nozL * 0.6).toFixed(1)} ${(fuse.tailTipY + nozR * 0.94).toFixed(1)}, ${(fusTipX - 0.3).toFixed(1)} ${(fuse.tailTipY + nozR).toFixed(1)} Z" fill="${theme.surface2}" stroke="${strokeCol}" stroke-width="0.82"/>`;
  }

  return { finBehind, hStabFront };
}

// =========================================================================
// TOP-DOWN PLANFORM FUSELAGE & FAMILY-SPECIFIC MULTI-PANE COCKPIT GLAZING
// =========================================================================
function buildTopFuselagePath(ac, ox, cy, s) {
  const fusL = calcFusLen(ac) * s;
  const halfW = (ac.fusW * s) / 2;
  const nl = ac.noseLen * s;
  const tl = ac.tailLen * s;
  const fusTipX = ox + fusL;
  const p = ac.noseProfile;

  let tipR = 0.24, c2 = 0.58;
  if (p === 'airbus_a320' || p === 'airbus_widebody' || p === 'airbus_a380') { tipR = 0.36; c2 = 0.46; }
  else if (p === 'crj' || p === 'bae_146' || p === 'a220' || p === 'boeing_787') { tipR = 0.30; c2 = 0.52; }
  else if (p === 'falcon_6x' || p === 'falcon_900' || p === 'falcon_8x' || p === 'falcon_10x' || p === 'erj145' || p === 'praetor') { tipR = 0.18; c2 = 0.62; }
  else if (p.startsWith('gulf_') || p === 'boeing_737') { tipR = 0.21; c2 = 0.60; }

  const tailTipW = p === 'bae_146' ? 0.15 : (p === 'douglas_dc9_717' ? 0.11 : (ac.tailType === 'trijet-cruciform' ? 0.16 : 0.07));
  return `M ${ox.toFixed(1)} ${cy.toFixed(1)} ` +
    `C ${ox.toFixed(1)} ${(cy - halfW * tipR).toFixed(1)}, ${(ox + nl * c2).toFixed(1)} ${(cy - halfW).toFixed(1)}, ${(ox + nl).toFixed(1)} ${(cy - halfW).toFixed(1)} ` +
    `L ${(fusTipX - tl).toFixed(1)} ${(cy - halfW).toFixed(1)} ` +
    `C ${(fusTipX - tl * 0.42).toFixed(1)} ${(cy - halfW).toFixed(1)}, ${(fusTipX - tl * 0.10).toFixed(1)} ${(cy - halfW * 0.24).toFixed(1)}, ${fusTipX.toFixed(1)} ${(cy - halfW * tailTipW).toFixed(1)} ` +
    `L ${fusTipX.toFixed(1)} ${(cy + halfW * tailTipW).toFixed(1)} ` +
    `C ${(fusTipX - tl * 0.10).toFixed(1)} ${(cy + halfW * 0.24).toFixed(1)}, ${(fusTipX - tl * 0.42).toFixed(1)} ${(cy + halfW).toFixed(1)}, ${(fusTipX - tl).toFixed(1)} ${(cy + halfW).toFixed(1)} ` +
    `L ${(ox + nl).toFixed(1)} ${(cy + halfW).toFixed(1)} ` +
    `C ${(ox + nl * c2).toFixed(1)} ${(cy + halfW).toFixed(1)}, ${ox.toFixed(1)} ${(cy + halfW * tipR).toFixed(1)}, ${ox.toFixed(1)} ${cy.toFixed(1)} Z`;
}

function buildTopFuselageAndNose(ac, ox, cy, s, theme, isGhost, strokeCol, fillCol) {
  const halfW = (ac.fusW * s) / 2;
  const nl = ac.noseLen * s;
  const p = ac.noseProfile;
  const d = buildTopFuselagePath(ac, ox, cy, s);

  let svg = `<path d="${d}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${isGhost ? 1.55 : 1.25}" ${isGhost ? 'stroke-dasharray="5,3"' : ''}/>`;
  if (!isGhost) {
    const isLightSurface = theme.livery || theme.fuseFill === '#ffffff' || theme.fuseFill === '#f8fafc';
    const mull = isLightSurface ? theme.fuseFill : theme.fuseStroke;
    const isSmoothWrap = p === 'gulf_g7' || p === 'gulf_g8' || p === 'falcon_10x' || p === 'praetor' || p === 'a220' || p === 'boeing_787';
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
