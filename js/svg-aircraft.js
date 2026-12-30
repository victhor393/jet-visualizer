'use strict';

function drawWindow(cx, cy, styleKey, s, fillCol, strokeCol, attrs, noseProfile = '') {
  const ws = WIN_SPECS[styleKey] || WIN_SPECS.airliner_sm;
  if (styleKey === 'gulf_oval') {
    // True mathematical Savannah panoramic horizontal ellipse (slightly trimmer on classic G-IV/G550 vs G500/600/700/800)
    const sc = noseProfile === 'gulf_classic' ? 0.88 : 0.96;
    const rx = (ws.w * sc * s) / 2;
    const ry = (ws.h * sc * s) / 2;
    return `<ellipse cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" rx="${rx.toFixed(2)}" ry="${ry.toFixed(2)}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.75" ${attrs}/>`;
  }
  if (styleKey === 'g280_oval' || styleKey === 'fokker_oval') {
    // Authentic vertical oval ellipse (IAI Gulfstream G280 & classic Fokker 70/100 vertical oval cabin windows!)
    const rx = (ws.w * s) / 2;
    const ry = (ws.h * s) / 2;
    return `<ellipse cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" rx="${rx.toFixed(2)}" ry="${ry.toFixed(2)}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.75" ${attrs}/>`;
  }
  const w = ws.w * s;
  const h = ws.h * s;
  const rx = Math.min(ws.r * s, w / 2);
  const ry = Math.min(ws.r * s, h / 2);
  return `<rect x="${(cx - w / 2).toFixed(2)}" y="${(cy - h / 2).toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="${rx.toFixed(2)}" ry="${ry.toFixed(2)}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.75" ${attrs}/>`;
}

// =========================================================================
// 7. SIDE PROFILE AIRCRAFT RENDERER
//    (Nose/tail/empennage lofts live in js/svg-noses-tails.js)
// =========================================================================
function drawSideAircraft(ac, datumX, groundY, s, theme, opts = {}) {
  const isGhost = !!opts.isGhost;
  const ghostColor = opts.ghostColor || '#f59e0b';
  const enableCabinCutaway = !isGhost && !!opts.enableCabinCutaway;
  const showCab = enableCabinCutaway && !!state.layers.showCabin;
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

  // Blueprint-calibrated vertical fin leading & trailing-edge sweep:
  // Real jet vertical fins sweep BOTH their leading edge (~41-44°) AND their rudder trailing edge (~17-33°),
  // rather than standing upright with a vertical back edge!
  const finH = ac.finAboveCrown * s;
  const finTopY = crownY - finH;
  const finTipPx = ac.finTip * s;
  const p = ac.noseProfile;

  let finTipTrailX, finTipLeadX, finRootLeadX, finRootTrailX, sweepDx;
  if (ac.tailType === 't-tail') {
    const aftTailOffset = (p === 'dornier_328' ? 3.2 : (p === 'douglas_dc9_717' ? 3.0 : (p === 'fokker_70_100' ? 2.2 : (p === 'bae_146' ? 1.6 : (p === 'gulf_g7' || p === 'gulf_g8' ? 0.58 : (p === 'gulf_g280' ? 0.95 : (p.startsWith('gulf_') ? 1.15 : (p === 'crj' ? 1.8 : 1.3)))))))) * s;
    const teDeg = p === 'crj' ? 32 : (p === 'douglas_dc9_717' ? 31 : (p === 'fokker_70_100' ? 27 : (p === 'bae_146' ? 26 : (p === 'dornier_328' || p === 'erj145' ? 21 : (p.startsWith('gulf_') ? 23.5 : 25)))));
    const leDeg = p === 'crj' ? 41.5 : (p === 'douglas_dc9_717' ? 41 : (p === 'fokker_70_100' ? 40 : (p === 'bae_146' ? 39 : (p === 'erj145' ? 38 : (p === 'dornier_328' ? 36 : (p.startsWith('gulf_') ? 40.5 : 41.5))))));
    finRootTrailX = fusTipX - aftTailOffset;
    finTipTrailX = finRootTrailX + Math.tan((teDeg * Math.PI) / 180) * finH;
    finTipLeadX = finTipTrailX - finTipPx;
    sweepDx = Math.tan((leDeg * Math.PI) / 180) * finH;
    finRootLeadX = finTipLeadX - sweepDx;
  } else if (ac.tailType === 'cruciform' || ac.tailType === 'trijet-cruciform') {
    // On Falcon trijets (`grid_f900_tail.png`, `photo_f8x_tail.png` VN-A489), the cylindrical #2 center-engine tailpipe protrudes ~4.0 ft aft of the rudder base!
    const isTri = ac.tailType === 'trijet-cruciform';
    finRootTrailX = fusTipX - (isTri ? 4.0 : 2.2) * s;
    finTipTrailX = finRootTrailX + Math.tan(((isTri ? 14.5 : 15.5) * Math.PI) / 180) * finH;
    finTipLeadX = finTipTrailX - finTipPx;
    sweepDx = Math.tan((41.5 * Math.PI) / 180) * finH;
    finRootLeadX = finTipLeadX - sweepDx;
  } else {
    // Conventional-tail airliners (`zoom_tail_736.png`, `erj195_2.jpg` ZS-YDG):
    // Embraer E-Jet rudder TE meets spine ~5.6' ahead of the long bare-titanium APU exhaust cone, upright TE sweep ~11.5°, LE sweep ~39.2°!
    const isEJetFin = p === 'ejet' || p === 'e195_e2';
    const convOffset = (p === 'boeing_737' ? 2.8 : (isEJetFin ? 5.6 : (p === 'airbus_a320' ? 3.2 : (p === 'a220' ? 3.8 : 5.0)))) * s;
    const convTeDeg = p === 'boeing_737' ? 12.8 : (isEJetFin ? 11.5 : 14.5);
    const convLeDeg = p === 'boeing_737' ? 38.8 : (isEJetFin ? 39.2 : 40.8);
    finRootTrailX = fusTipX - convOffset;
    finTipTrailX = finRootTrailX + Math.tan((convTeDeg * Math.PI) / 180) * finH;
    finTipLeadX = finTipTrailX - finTipPx;
    sweepDx = Math.tan((convLeDeg * Math.PI) / 180) * finH;
    finRootLeadX = finTipLeadX - sweepDx;
  }

  const emp = buildSideEmpennage({
    ac, ox, crownY, H, finH, finTopY, finTipPx, finRootLeadX, finRootTrailX,
    finTipLeadX, finTipTrailX, overallTailX, fusTipX, fuse, sweepDx, tl,
    s, theme, famCol, strokeCol, fillCol, isGhost
  });

  const isWingTrijet = ac.engLayout === 'wing-trijet';
  const isBanjoMount = isWingTrijet && ac.centerEngMount === 'straight-through';

  let out = `<g class="ac-side ac-clickable${isGhost ? ' ghost-layer' : ''}" data-id="${ac.id}" ${isGhost ? `opacity="${state.ghostOpacity}"` : ''}>`;
  out += `<defs><clipPath id="${clipId}"><path d="${fuse.d}"/></clipPath></defs>`;

  // 1 & 2. Vertical Tail Fin & Trijet S-Duct (drawn behind fuselage barrel so spine masks fin root cleanly)
  out += emp.finBehind;

  // 3. Fuselage Barrel, Lofted Nose & Metallic APU Exhaust Nozzle Collar
  out += `<path d="${fuse.d}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${isGhost ? 1.65 : 1.35}" ${isGhost ? 'stroke-dasharray="5,3"' : ''}/>`;
  if (!isGhost && !fuse.roundBullet && ac.tailType === 'conventional') {
    if (p === 'boeing_737') {
      // Recessed oval Boeing 737 APU exhaust port clipped strictly flush inside the softly rounded lower-aft tailcone (`grid_tail_ref.png`)
      const apuCX = fusTipX - 0.84 * s;
      const apuCY = fuse.tailTipY + H * 0.088;
      out += `<g clip-path="url(#${clipId})"><ellipse cx="${apuCX.toFixed(1)}" cy="${apuCY.toFixed(1)}" rx="${(0.28 * s).toFixed(1)}" ry="${(0.64 * s).toFixed(1)}" transform="rotate(28, ${apuCX.toFixed(1)}, ${apuCY.toFixed(1)})" fill="${theme.winFill}" fill-opacity="0.78" stroke="${strokeCol}" stroke-width="0.65"/></g>`;
    } else if (p === 'ejet' || p === 'e195_e2') {
      // Signature Embraer E-Jet long tapered bare-titanium APU exhaust cone clipped flush inside tailcone (drawn behind horizontal stabilizer!)
      const apuTopX = fusTipX - 5.6 * s;
      const apuBotX = fusTipX - 4.7 * s;
      out += `<g clip-path="url(#${clipId})">` +
        `<polygon points="${apuTopX.toFixed(1)},${(crownY - 1).toFixed(1)} ${(fusTipX + 1.5 * s).toFixed(1)},${(crownY - 1).toFixed(1)} ${(fusTipX + 1.5 * s).toFixed(1)},${(crownY + H * 0.45).toFixed(1)} ${apuBotX.toFixed(1)},${(crownY + H * 0.45).toFixed(1)}" fill="${theme.surface2}" fill-opacity="0.90" stroke="none"/>` +
        `<line x1="${apuTopX.toFixed(1)}" y1="${crownY.toFixed(1)}" x2="${apuBotX.toFixed(1)}" y2="${(crownY + H * 0.45).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.78" opacity="0.72"/>` +
        `</g>`;
      out += `<path d="${fuse.d}" fill="none" stroke="${strokeCol}" stroke-width="1.35"/>`;
    } else {
      const apuR = H * 0.038;
      const apuL = 0.72 * s;
      out += `<path d="M ${(fusTipX - 0.2).toFixed(1)} ${(fuse.tailTipY - apuR).toFixed(1)} L ${(fusTipX + apuL).toFixed(1)} ${(fuse.tailTipY - apuR * 0.75).toFixed(1)} L ${(fusTipX + apuL * 0.85).toFixed(1)} ${(fuse.tailTipY + apuR * 0.82).toFixed(1)} L ${(fusTipX - 0.2).toFixed(1)} ${(fuse.tailTipY + apuR).toFixed(1)} Z" fill="${theme.surface2}" stroke="${strokeCol}" stroke-width="0.78"/>`;
    }
  } else if (!isGhost && !fuse.roundBullet && ac.tailType !== 'trijet-cruciform' && p !== 'gulf_g7' && p !== 'gulf_g8' && p !== 'gulf_g280' && p !== 'crj' && p !== 'fokker_70_100') {
    out += `<line x1="${fusTipX.toFixed(1)}" y1="${(fuse.tailTipY - H * 0.032).toFixed(1)}" x2="${(fusTipX - 1.2 * s).toFixed(1)}" y2="${(fuse.tailTipY - H * 0.022).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.9" opacity="0.72"/>`;
  }

  // 4. Horizontal Stabilizer, T-Tail Bullet Fairing & Trijet Tail Nozzle
  out += emp.hStabFront;

  // Ventral Fuel Tank Canoe (Praetor 600 ONLY — deleted on ERJ-550)
  if (!isGhost && ac.ventralCanoe) {
    const cX1 = ox + (chainData.wingLE - 3.5) * s;
    const cX2 = ox + (chainData.wingTE + 5.0) * s;
    out += `<path d="M ${cX1.toFixed(1)} ${bellyY.toFixed(1)} Q ${(cX1 + (cX2 - cX1) * 0.5).toFixed(1)} ${(bellyY + 1.25 * s).toFixed(1)}, ${cX2.toFixed(1)} ${bellyY.toFixed(1)} Z" fill="${theme.wingFill}" stroke="${strokeCol}" stroke-width="0.95"/>`;
  }

  // Dornier 328JET signature ventral tailcone stabilizing strake (`do328jet_1.jpg` G-CJAB & `do328jet_2.jpg` OY-NCM)!
  if (!isGhost && p === 'dornier_328' && fuse.bellyBez) {
    const bz = fuse.bellyBez;
    const evalBez = (u) => {
      const m = 1 - u;
      return {
        x: m * m * m * bz.x0 + 3 * m * m * u * bz.x1 + 3 * m * u * u * bz.x2 + u * u * u * bz.x3,
        y: m * m * m * bz.y0 + 3 * m * m * u * bz.y1 + 3 * m * u * u * bz.y2 + u * u * u * bz.y3
      };
    };
    const vFwd = evalBez(0.66), vMid = evalBez(0.45), vAft = evalBez(0.24);
    out += `<path d="M ${vFwd.x.toFixed(1)} ${(vFwd.y - 0.3).toFixed(1)} L ${(vFwd.x + 2.0 * s).toFixed(1)} ${(vMid.y + 1.05 * s).toFixed(1)} L ${(vAft.x - 0.6 * s).toFixed(1)} ${(vAft.y + 0.85 * s).toFixed(1)} L ${vAft.x.toFixed(1)} ${(vAft.y - 0.3).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.90"/>`;
  }

  // Tail Skid (G9000, G9500, Falcon 80X, Falcon 130X-ER) — evaluated directly on lower tailcone cubic Bezier so it sits 100% flush!
  if (!isGhost && ac.tailSkid && fuse.bellyBez) {
    const bz = fuse.bellyBez;
    const evalBez = (u) => {
      const m = 1 - u;
      return {
        x: m * m * m * bz.x0 + 3 * m * m * u * bz.x1 + 3 * m * u * u * bz.x2 + u * u * u * bz.x3,
        y: m * m * m * bz.y0 + 3 * m * m * u * bz.y1 + 3 * m * u * u * bz.y2 + u * u * u * bz.y3
      };
    };
    // Note: bellyBez runs aft-to-fwd (u=0 at tip, u=1 at bellySweepX); u ≈ 0.68 -> 0.58 sits on aft lower belly
    const pA = evalBez(0.68), pM = evalBez(0.63), pB = evalBez(0.57);
    out += `<path d="M ${pA.x.toFixed(1)} ${pA.y.toFixed(1)} L ${pM.x.toFixed(1)} ${(pM.y + 0.72 * s).toFixed(1)} L ${pB.x.toFixed(1)} ${pB.y.toFixed(1)}" fill="none" stroke="#f59e0b" stroke-width="1.35"/>`;
  }

  // Stretch Plugs Overlay
  if (!isGhost && state.layers.stretchPlugs && ac.stretchPlugs) {
    out += `<g clip-path="url(#${clipId})">`;
    ac.stretchPlugs.forEach(pg => {
      const px = ox + pg.x * s;
      const pw = pg.w * s;
      const plugLenTxt = fmtLen(pg.w, 1);
      const sideTag = /AFT/i.test(pg.lbl || '') ? 'AFT' : 'FWD';
      const hudBody = `Station ${fmtLen(pg.x, 1)} – ${fmtLen(pg.x + pg.w, 1)}<br/>Plug Length: +${plugLenTxt} (${sideTag})`;
      out += `<rect class="bay-hover" data-hud-title="${ac.name} • Stretch Plug" data-hud-body="${hudBody}" x="${px.toFixed(1)}" y="${crownY.toFixed(1)}" width="${pw.toFixed(1)}" height="${H.toFixed(1)}" fill="#10b981" fill-opacity="0.18" stroke="#10b981" stroke-width="1" stroke-dasharray="3,2"/>`;
    });
    out += `</g>`;
  }

  // Livery Cheatlines clipped cleanly inside fuselage
  if (!isGhost && state.layers.livery && theme.livery) {
    const cTop = crownY + H * vr.cheatTopRatio;
    const cH = H * (vr.cheatBotRatio - vr.cheatTopRatio);
    out += `<g clip-path="url(#${clipId})"${enableCabinCutaway ? ` class="ext-livery" opacity="${showCab ? 0.12 : 1}"` : ''}>`;
    out += `<rect x="${ox.toFixed(1)}" y="${cTop.toFixed(1)}" width="${fusLPx.toFixed(1)}" height="${(cH * 0.62).toFixed(1)}" fill="${theme.cheat1}" opacity="0.9"/>`;
    out += `<rect x="${ox.toFixed(1)}" y="${(cTop + cH * 0.68).toFixed(1)}" width="${fusLPx.toFixed(1)}" height="${(cH * 0.32).toFixed(1)}" fill="${theme.cheat2}" opacity="0.85"/>`;
    out += `</g>`;
  }

  // Distinct Cockpit Glazing & Nose/Tailcone Details (clipped strictly inside fuselage outline!)
  if (!isGhost) {
    if (enableCabinCutaway) {
      out += `<g clip-path="url(#${clipId})" class="ext-details" opacity="${showCab ? 0.25 : 1}">${fuse.details}</g>`;
      const cabInt = buildSideCabinInternals(ac, ox, crownY, bellyY, s, theme, famCol, chainData, vr);
      out += `<g clip-path="url(#${clipId})" class="cabin-internals" opacity="${showCab ? 1 : 0}">`;
      out += `<path d="${fuse.d}" fill="${theme.surface}" fill-opacity="0.92"/>`;
      out += cabInt.svg;
      out += `</g>`;
      out += `<g clip-path="url(#${clipId})">${fuse.cockpit}</g>`;
    } else {
      out += `<g clip-path="url(#${clipId})">${fuse.cockpit}${fuse.details}</g>`;
    }
  }

  // 5. UNIFIED CHAIN DOORS, EXITS & AUTHENTIC FAMILY WINDOWS
  const wLE = ox + chainData.wingLE * s;
  const wTE = ox + chainData.wingTE * s;
  const wChord = wTE - wLE;
  const wRootTopY = crownY + H * vr.wingRootTopRatio;

  if (!isGhost) {
    if (enableCabinCutaway) {
      out += `<g class="ext-windows" opacity="${showCab ? 0.14 : 1}">`;
    }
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
      const isNoDoorWin = isGulfstream || ac.winStyle === 'g280_oval' || p === 'crj';
      if (it.isDoor) {
        out += `<rect x="${(cxPx - doorWPx / 2).toFixed(2)}" y="${doorTopY.toFixed(2)}" width="${doorWPx.toFixed(2)}" height="${doorH.toFixed(2)}" rx="${(doorWPx * 0.16).toFixed(2)}" fill="${theme.fuseFill}" stroke="${exitStroke}" stroke-width="${state.layers.exitSpacing ? 1.25 : 0.9}" ${hudAttrs}/>`;
        out += `<line x1="${(cxPx - doorWPx * 0.16).toFixed(2)}" y1="${(doorTopY + doorH * 0.54).toFixed(2)}" x2="${(cxPx + doorWPx * 0.22).toFixed(2)}" y2="${(doorTopY + doorH * 0.54).toFixed(2)}" stroke="${strokeCol}" stroke-width="0.85"/>`;
        if (!ac.isVip && !isNoDoorWin) {
          const pW = doorWPx * 0.30;
          const pH = Math.min(ws.h * s * 0.64, doorH * 0.22);
          const pCY = doorTopY + doorH * 0.29;
          out += `<rect x="${(cxPx - pW / 2).toFixed(2)}" y="${(pCY - pH / 2).toFixed(2)}" width="${pW.toFixed(2)}" height="${pH.toFixed(2)}" rx="${(pW * 0.35).toFixed(2)}" ry="${(pW * 0.35).toFixed(2)}" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="0.7" ${hudAttrs}/>`;
        }
      } else if (it.tok === 'E') {
        if (isGulfstream) {
          const sqSize = ws.w * s * 1.24;
          out += `<rect x="${(cxPx - sqSize / 2).toFixed(2)}" y="${(winCY - sqSize / 2).toFixed(2)}" width="${sqSize.toFixed(2)}" height="${sqSize.toFixed(2)}" rx="2.5" fill="none" stroke="${exitStroke}" stroke-width="${state.layers.exitSpacing ? 1.3 : 0.9}" ${hudAttrs}/>`;
        } else {
          const hatchW = Math.max(ws.w * s * 1.18, 2.0 * s);
          out += `<rect x="${(cxPx - hatchW / 2).toFixed(2)}" y="${exitTopY.toFixed(2)}" width="${hatchW.toFixed(2)}" height="${exitH.toFixed(2)}" rx="2" fill="none" stroke="${exitStroke}" stroke-width="${state.layers.exitSpacing ? 1.3 : 0.9}" ${hudAttrs}/>`;
        }
        out += drawWindow(cxPx, winCY, ac.winStyle, s, theme.winFill, strokeCol, hudAttrs, ac.noseProfile);
      } else {
        out += drawWindow(cxPx, winCY, ac.winStyle, s, theme.winFill, strokeCol, hudAttrs, ac.noseProfile);
      }
    }

    // 5a. Optional Upper-Deck Doors & Windows (747 hump or A380 full double-deck)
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
    if (enableCabinCutaway) {
      out += `</g>`;
    }
  }

  // 6. Ground Datum, Nose Gear & Main Gear Prep
  //    (Main gear is rendered AFTER the wing-to-body belly fairing so the wing-mounted leg, strut door & scissors aren't erased by the fairing!)
  let mainGearOverlay = '';
  if (!isGhost) {
    const isConvUw = ac.isUnderwing && !ac.isHighWing;
    const isFalconGear = p === 'falcon_900' || p === 'falcon_8x' || p === 'falcon_6x' || p === 'falcon_10x';
    const isModernGulfGear = p === 'gulf_g7' || p === 'gulf_g8';
    const isG280Gear = p === 'gulf_g280';
    const isPraetorGear = p === 'praetor';
    const isCRJGear = p === 'crj';
    const isFokkerGear = p === 'fokker_70_100';
    const isEJetGear = p === 'ejet' || p === 'e195_e2';
    const isAirlinerGear = isConvUw || p === 'douglas_dc9_717' || isFokkerGear;
    const isWideAirliner = ac.fusH >= 10.5;
    const ngX = ox + nl * (p === 'douglas_dc9_717' ? 0.48 : (p === 'boeing_737' ? 0.71 : (isFalconGear ? 0.84 : (isG280Gear ? 0.82 : (isFokkerGear ? 0.815 : (isEJetGear ? 0.64 : (isModernGulfGear ? 0.58 : (isPraetorGear ? 0.55 : (isCRJGear ? 0.53 : (isWideAirliner ? 0.60 : 0.65))))))))));
    const mgX = wingX + (ac.isUnderwing ? (ac.isHighWing ? 1.4 : (p === 'boeing_737' ? 3.65 : (isEJetGear ? 3.95 : 2.95))) : 2.8) * s;
    const wheelR = getWheelRadiusFt(ac) * s * (p === 'boeing_737' ? 1.0 : 0.95);
    const ngR = wheelR * (p === 'boeing_737' ? 0.70 : (isFalconGear ? 0.70 : (isModernGulfGear || isPraetorGear || isG280Gear || isCRJGear ? 0.65 : (isConvUw ? 0.68 : 0.72))));
    const ngCY = groundY - ngR;
    const mgCY = groundY - wheelR;

    // Exact chin elevation helper at any x along the lower nose Bezier (so airliner nose gear doors hug the sloping chin flush!)
    const evalChinY = (xTarget) => {
      const cb = fuse.chinBez;
      if (!cb || xTarget >= cb.x0) return bellyY;
      if (xTarget <= cb.x3) return cb.y3;
      let lo = 0, hi = 1;
      for (let i = 0; i < 14; i++) {
        const u = (lo + hi) * 0.5, m = 1 - u;
        const x = m * m * m * cb.x0 + 3 * m * m * u * cb.x1 + 3 * m * u * u * cb.x2 + u * u * u * cb.x3;
        if (x > xTarget) lo = u; else hi = u;
      }
      const u = (lo + hi) * 0.5, m = 1 - u;
      return m * m * m * cb.y0 + 3 * m * m * u * cb.y1 + 3 * m * u * u * cb.y2 + u * u * u * cb.y3;
    };

    const drawWheel = (cx, cy, r, sw = 1.15) =>
      `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="${sw}"/>` +
      `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * 0.52).toFixed(1)}" fill="${theme.surface2}" stroke="${strokeCol}" stroke-width="0.68"/>` +
      `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${Math.max(0.9, r * 0.19).toFixed(1)}" fill="${strokeCol}" opacity="0.72"/>`;

    // Ground datum line
    out += `<line x1="${(ox - 10).toFixed(1)}" y1="${groundY.toFixed(1)}" x2="${(overallTailX + 10).toFixed(1)}" y2="${groundY.toFixed(1)}" stroke="${theme.border}" stroke-width="1"/>`;

    // Dornier 328JET iconic streamlined belly main-gear sponson pod
    if (p === 'dornier_328') {
      const spX1 = ox + (chainData.wingLE - 3.5) * s;
      const spX2 = ox + (chainData.wingTE + 9.0) * s;
      out += `<path d="M ${spX1.toFixed(1)} ${(bellyY - H * 0.04).toFixed(1)} Q ${(spX1 + (spX2 - spX1) * 0.45).toFixed(1)} ${(bellyY + H * 0.18).toFixed(1)}, ${spX2.toFixed(1)} ${(bellyY - H * 0.06).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.95"/>`;
    }

    // Nose Gear: airliners get a flush chin-hugging forward bay door + vertical/trailing oleo cylinder + torque scissors (`zoom_nose_736.png`);
    // bizjets & regional T-tails keep their sleek forward-raked `/` oleo strut + aft drag brace!
    const ngChinY = evalChinY(ngX);
    const ngTopY = ngChinY - 0.18 * s;
    if (isAirlinerGear) {
      const ngTopX = ngX + (p === 'boeing_737' ? -0.10 : ((isFokkerGear || isEJetGear) ? 0.0 : 0.12)) * s;
      const doorFwdX = Math.max(ox + 2.5 * s, ngX - (p === 'boeing_737' ? 4.4 : (isFokkerGear ? 4.2 : (isEJetGear ? 2.6 : 3.2))) * s);
      const doorAftX = ngX + ((isFokkerGear || isEJetGear) ? 0.35 : 0.52) * s;
      const yFwd = evalChinY(doorFwdX) - 0.15 * s;
      const yAft = evalChinY(doorAftX) - 0.15 * s;
      const availClear = (ngCY - ngR) - yAft;
      const ndH = Math.min((p === 'boeing_737' ? 1.15 : (isFokkerGear ? 0.96 : (isEJetGear ? 0.78 : 0.90))) * s, Math.max(0.55 * s, availClear * 0.52));
      // Upper oleo shock strut + lower chrome piston + aft scissor torque link (`>`)
      const midY = ngTopY + (ngCY - ngTopY) * 0.56;
      const midX = ngTopX + (ngX - ngTopX) * 0.56;
      out += `<line x1="${ngTopX.toFixed(1)}" y1="${ngTopY.toFixed(1)}" x2="${midX.toFixed(1)}" y2="${midY.toFixed(1)}" stroke="${strokeCol}" stroke-width="2.1"/>`;
      out += `<line x1="${midX.toFixed(1)}" y1="${midY.toFixed(1)}" x2="${ngX.toFixed(1)}" y2="${ngCY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.35"/>`;
      // Aft torque link (`>`) + drag strut brace
      const scTopY = yAft + ndH * 0.85;
      const scBotY = ngCY - ngR * 0.72;
      if (scBotY > scTopY + 1.5) {
        const scMidY = (scTopY + scBotY) * 0.5;
        out += `<polyline points="${(midX + 0.1 * s).toFixed(1)},${scTopY.toFixed(1)} ${(midX + 0.95 * s).toFixed(1)},${scMidY.toFixed(1)} ${(ngX + 0.1 * s).toFixed(1)},${scBotY.toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="0.90"/>`;
      }
      // Forward chin-hugging nose wheel bay door (`zoom_nose_736.png`)
      out += `<path d="M ${doorFwdX.toFixed(1)} ${yFwd.toFixed(1)} L ${(doorFwdX - 0.18 * s).toFixed(1)} ${(yFwd + ndH * 0.92).toFixed(1)} L ${(doorAftX - 0.12 * s).toFixed(1)} ${(yAft + ndH).toFixed(1)} L ${doorAftX.toFixed(1)} ${yAft.toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.90"/>`;
      if (p === 'boeing_737') {
        // Subtle aft strut door seam panel on nose gear bay (`zoom_nose_736.png` TOP)
        out += `<line x1="${(doorAftX - 0.85 * s).toFixed(1)}" y1="${(yAft + 0.05 * s).toFixed(1)}" x2="${(doorAftX - 0.95 * s).toFixed(1)}" y2="${(yAft + ndH).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.72" opacity="0.72"/>`;
      }
    } else if (isFalconGear) {
      // Dassault Falcon nose gear (`photo_f8x_nose.png`, N91HN): forward chin-hugging bay door + vertical oleo + forward drag brace + aft scissors + rear door!
      const doorFwdX = ngX - 3.6 * s;
      const doorAftX = ngX - 1.3 * s;
      const yFwd = evalChinY(doorFwdX) - 0.12 * s;
      const yAft = evalChinY(doorAftX) - 0.12 * s;
      const ndH = 0.72 * s;
      out += `<path d="M ${doorFwdX.toFixed(1)} ${yFwd.toFixed(1)} L ${(doorFwdX - 0.1 * s).toFixed(1)} ${(yFwd + ndH).toFixed(1)} L ${(doorAftX - 0.08 * s).toFixed(1)} ${(yAft + ndH).toFixed(1)} L ${doorAftX.toFixed(1)} ${yAft.toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.82"/>`;
      // Vertical main shock cylinder + lower chrome oleo + forward drag strut + compact aft torque scissors
      const midY = ngTopY + (ngCY - ngTopY) * 0.56;
      out += `<line x1="${ngX.toFixed(1)}" y1="${ngTopY.toFixed(1)}" x2="${ngX.toFixed(1)}" y2="${midY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.85"/>`;
      out += `<line x1="${ngX.toFixed(1)}" y1="${midY.toFixed(1)}" x2="${ngX.toFixed(1)}" y2="${ngCY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.25"/>`;
      out += `<line x1="${(ngX - 1.0 * s).toFixed(1)}" y1="${evalChinY(ngX - 1.0 * s).toFixed(1)}" x2="${ngX.toFixed(1)}" y2="${midY.toFixed(1)}" stroke="${strokeCol}" stroke-width="0.80" opacity="0.78"/>`;
      const scTopY = midY - 0.12 * s, scBotY = ngCY - ngR * 0.68;
      if (scBotY > scTopY + 1.2) {
        out += `<polyline points="${(ngX + 0.1 * s).toFixed(1)},${scTopY.toFixed(1)} ${(ngX + 0.70 * s).toFixed(1)},${((scTopY + scBotY) * 0.5).toFixed(1)} ${(ngX + 0.1 * s).toFixed(1)},${scBotY.toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="0.82"/>`;
      }
    } else if (isModernGulfGear || isG280Gear) {
      // Modern Gulfstream G500/G600/G700/G800 & IAI G280 nose gear (`OO-WEG` g700_1.jpg, `N28GL` g280_1.jpg):
      // Flush vertical shock cylinder + aft diagonal drag brace (`/`) + aft scissors!
      const gTopY = ngChinY;
      const ngTopX = ngX + (isG280Gear ? 0.15 : 0.32) * s;
      const midX = ngTopX + (ngX - ngTopX) * 0.56;
      const midY = gTopY + (ngCY - gTopY) * 0.56;
      out += `<line x1="${ngTopX.toFixed(1)}" y1="${gTopY.toFixed(1)}" x2="${midX.toFixed(1)}" y2="${midY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.95"/>`;
      out += `<line x1="${midX.toFixed(1)}" y1="${midY.toFixed(1)}" x2="${ngX.toFixed(1)}" y2="${ngCY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.30"/>`;
      out += `<line x1="${(ngTopX + (isG280Gear ? 1.25 : 1.85) * s).toFixed(1)}" y1="${gTopY.toFixed(1)}" x2="${(midX + 0.15 * s).toFixed(1)}" y2="${(midY + 0.25 * s).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.95"/>`;
      const scTopY = midY - 0.10 * s, scBotY = ngCY - ngR * 0.68;
      if (scBotY > scTopY + 1.2) {
        out += `<polyline points="${(midX + 0.1 * s).toFixed(1)},${scTopY.toFixed(1)} ${(midX + 0.72 * s).toFixed(1)},${((scTopY + scBotY) * 0.5).toFixed(1)} ${(ngX + 0.1 * s).toFixed(1)},${scBotY.toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="0.82"/>`;
      }
    } else if (isPraetorGear || isCRJGear) {
      // Embraer Praetor 600 / ERJ-550 & Bombardier CRJ nose gear (`F-HJLP`, `bombardier_crj700.gif`):
      // Vertical shock leg directly under front flight deck + flush chin-hugging bay door + aft torque scissors!
      const gTopY = ngChinY;
      const midY = gTopY + (ngCY - gTopY) * 0.56;
      const ndH = (isCRJGear ? 0.68 : 0.82) * s;
      out += `<line x1="${ngX.toFixed(1)}" y1="${gTopY.toFixed(1)}" x2="${ngX.toFixed(1)}" y2="${midY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.85"/>`;
      out += `<line x1="${ngX.toFixed(1)}" y1="${midY.toFixed(1)}" x2="${ngX.toFixed(1)}" y2="${ngCY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.25"/>`;
      if (isCRJGear) {
        const doorFwdX = ngX - 2.30 * s;
        const doorAftX = ngX - 0.50 * s;
        const yFwd = evalChinY(doorFwdX) - 0.12 * s;
        const yAft = evalChinY(doorAftX) - 0.12 * s;
        out += `<path d="M ${doorFwdX.toFixed(1)} ${yFwd.toFixed(1)} L ${doorFwdX.toFixed(1)} ${(yFwd + ndH).toFixed(1)} L ${doorAftX.toFixed(1)} ${(yAft + ndH).toFixed(1)} L ${doorAftX.toFixed(1)} ${yAft.toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.82"/>`;
      } else {
        out += `<rect x="${(ngX - 1.55 * s).toFixed(1)}" y="${gTopY.toFixed(1)}" width="${(2.15 * s).toFixed(1)}" height="${ndH.toFixed(1)}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.82"/>`;
      }
      const scTopY = Math.max(gTopY + ndH, midY - 0.10 * s), scBotY = ngCY - ngR * 0.65;
      if (scBotY > scTopY + 1.0) {
        out += `<polyline points="${(ngX + 0.1 * s).toFixed(1)},${scTopY.toFixed(1)} ${(ngX + 0.72 * s).toFixed(1)},${((scTopY + scBotY) * 0.5).toFixed(1)} ${(ngX + 0.1 * s).toFixed(1)},${scBotY.toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="0.82"/>`;
      }
    } else {
      const ngTopX = ngX + 0.58 * s;
      const ngMidX = ngX + 0.26 * s;
      const ngMidY = ngTopY + (ngCY - ngTopY) * 0.54;
      out += `<line x1="${ngTopX.toFixed(1)}" y1="${ngTopY.toFixed(1)}" x2="${ngX.toFixed(1)}" y2="${ngCY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.35"/>`;
      out += `<line x1="${(ngTopX + 1.10 * s).toFixed(1)}" y1="${ngTopY.toFixed(1)}" x2="${ngMidX.toFixed(1)}" y2="${ngMidY.toFixed(1)}" stroke="${strokeCol}" stroke-width="0.82" opacity="0.78"/>`;
    }
    out += drawWheel(ngX, ngCY, ngR, 1.10);

    // Build Main Gear HTML (appended AFTER wing-to-body belly fairing and BEFORE the swept wing blade!)
    let mgSvg = '';
    const mgAttachY = isConvUw ? (bellyY - H * (p === 'boeing_737' ? 0.19 : 0.17)) : (isModernGulfGear ? (bellyY + H * 0.14) : (isG280Gear ? (bellyY + H * 0.10) : (isCRJGear ? (bellyY + H * (ac.len >= 100 ? 0.085 : 0.055)) : bellyY)));
    const mgMidY = mgAttachY + (mgCY - mgAttachY) * 0.44;
    // Upper wing-mounted main landing gear leg + lower chrome oleo piston + aft scissor torque link
    mgSvg += `<line x1="${mgX.toFixed(1)}" y1="${mgAttachY.toFixed(1)}" x2="${mgX.toFixed(1)}" y2="${mgMidY.toFixed(1)}" stroke="${strokeCol}" stroke-width="2.2"/>`;
    mgSvg += `<line x1="${mgX.toFixed(1)}" y1="${mgMidY.toFixed(1)}" x2="${mgX.toFixed(1)}" y2="${mgCY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.50"/>`;
    if (!isConvUw) {
      if (isFalconGear) {
        // Dassault Falcon main gear (`N91HN`, `VN-A489`): crisp rectangular white strut fairing door tucked cleanly into the wing underside!
        const dTopY = bellyY - H * 0.08;
        const dBotY = Math.min(mgCY - wheelR - 0.35 * s, bellyY + (mgCY - wheelR - bellyY) * 0.68);
        const dW = 1.22 * s;
        mgSvg += `<path d="M ${(mgX - dW * 0.60).toFixed(1)} ${dTopY.toFixed(1)} L ${(mgX + dW * 0.36).toFixed(1)} ${dTopY.toFixed(1)} L ${(mgX + dW * 0.32).toFixed(1)} ${dBotY.toFixed(1)} L ${(mgX - dW * 0.50).toFixed(1)} ${(dBotY + 0.15 * s).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.85"/>`;
      } else if (isModernGulfGear || isCRJGear || isFokkerGear) {
        // Modern Gulfstream, Bombardier CRJ & Fokker 70/100 main gear: compact strut fairing door emerging cleanly from wing fairing!
        const dTopY = mgAttachY - 0.05 * s;
        const dBotY = Math.min(mgCY - wheelR - 0.25 * s, mgAttachY + (mgCY - wheelR - mgAttachY) * (isFokkerGear ? 0.64 : 0.60));
        const dW = (isFokkerGear ? 1.30 : 1.15) * s;
        if (dBotY > dTopY + 1.5) {
          mgSvg += `<path d="M ${(mgX - dW * 0.58).toFixed(1)} ${dTopY.toFixed(1)} L ${(mgX + dW * 0.34).toFixed(1)} ${dTopY.toFixed(1)} L ${(mgX + dW * 0.30).toFixed(1)} ${dBotY.toFixed(1)} L ${(mgX - dW * 0.48).toFixed(1)} ${(dBotY + 0.10 * s).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.82"/>`;
        }
      } else {
        mgSvg += `<line x1="${(mgX - 2.4).toFixed(1)}" y1="${bellyY.toFixed(1)}" x2="${mgX.toFixed(1)}" y2="${(bellyY + (mgCY - bellyY) * 0.56).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.85" opacity="0.72"/>`;
      }
    } else {
      // Sculpted outboard main-gear strut fairing door descending from under the wing across the belly fairing (`zoom_gear_736.png`)!
      const dTopY = mgAttachY + 0.10 * s;
      const dBotY = Math.min(mgCY - wheelR - 0.50 * s, bellyY + 0.12 * s);
      const dW = Math.max(2.4, (p === 'boeing_737' ? 1.68 : 1.45) * s);
      mgSvg += `<path d="M ${(mgX - dW * 0.56).toFixed(1)} ${dTopY.toFixed(1)} L ${(mgX + dW * 0.46).toFixed(1)} ${(dTopY - 0.18 * s).toFixed(1)} L ${(mgX + dW * 0.36).toFixed(1)} ${(dBotY - 0.28 * s).toFixed(1)} L ${(mgX - dW * 0.42).toFixed(1)} ${dBotY.toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.88"/>`;
      // Visible torque scissor link (`>`) between strut door bottom and tire axle
      const sTopY = dBotY - 0.06 * s;
      const sBotY = mgCY - wheelR * 0.58;
      if (sBotY > sTopY + 1.4) {
        mgSvg += `<polyline points="${(mgX - 0.15 * s).toFixed(1)},${sTopY.toFixed(1)} ${(mgX - 0.85 * s).toFixed(1)},${((sTopY + sBotY) * 0.5).toFixed(1)} ${(mgX - 0.15 * s).toFixed(1)},${sBotY.toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="0.88"/>`;
      }
    }
    const bogieWheels = ac.mainBogie || 2;
    if (bogieWheels >= 4) {
      const axles = bogieWheels >= 6 ? 3 : 2;
      const bR = wheelR * 0.78;
      const bCY = groundY - bR;
      const spacing = bR * 2.35;
      const startX = mgX - ((axles - 1) * spacing) / 2;
      mgSvg += `<line x1="${startX.toFixed(1)}" y1="${bCY.toFixed(1)}" x2="${(startX + (axles - 1) * spacing).toFixed(1)}" y2="${bCY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.6"/>`;
      for (let i = 0; i < axles; i++) {
        mgSvg += drawWheel(startX + i * spacing, bCY, bR, 1.10);
      }
    } else {
      mgSvg += drawWheel(mgX, mgCY, wheelR, 1.18);
    }

    if (state.layers.tailstrike) {
      mgSvg += `<line x1="${mgX.toFixed(1)}" y1="${groundY.toFixed(1)}" x2="${(fuse.tailStartX + tl * 0.10).toFixed(1)}" y2="${bellyY.toFixed(1)}" stroke="#f43f5e" stroke-width="1" stroke-dasharray="3,2" opacity="0.85"/>`;
    }
    mainGearOverlay = mgSvg;
  }

  // 6b. Sleek Wing-to-Body Belly Fairings, Blueprint-Calibrated Wing Sweep & Slender Tapered Winglets
  let rearWingOverlay = '';
  if (!isGhost) {
    const isGulf = p.startsWith('gulf_');
    const isModernGulfWing = p === 'gulf_g7' || p === 'gulf_g8';
    const isG280Wing = p === 'gulf_g280';
    const fLE = wLE - (isModernGulfWing ? 13.0 : (isG280Wing ? 9.5 : (isGulf ? 10.5 : (ac.isUnderwing ? 5.2 : 6.5)))) * s;
    const fTE = Math.min(wTE + (isModernGulfWing ? 6.5 : (isG280Wing ? 5.2 : (isGulf ? 4.5 : 4.2))) * s, fuse.bellySweepX + 1.8 * s);
    const halfOutFt = Math.max(8, (ac.span - ac.fusW) * 0.5);
    const tanLE = Math.tan((ac.wingSweep * Math.PI) / 180) + 0.06 * (ac.wingRootChord - ac.wingTipChord) / halfOutFt;
    const tipSweepPx = tanLE * halfOutFt * s;
    const tipX = wLE + tipSweepPx;
    const tipC = ac.wingTipChord * s;
    const isFalcon10 = p === 'falcon_10x';

    const drawSideWingtip = (tx, ty) => {
      const wt = ac.wingtips || 'none';
      if (wt === 'none') return '';
      if (wt === 'raked') {
        if (isFalcon10) {
          // Falcon 10X / 100X / 130X high-aspect swept curved blended winglet (`falcon_10x.png` & `df9808` Falcon 100X)
          const wlH = 4.4 * s;
          return `<path d="M ${(tx - tipC * 0.12).toFixed(1)} ${(ty + H * 0.005).toFixed(1)} Q ${(tx + tipC * 0.50).toFixed(1)} ${(ty - wlH * 0.18).toFixed(1)}, ${(tx + tipC * 1.56).toFixed(1)} ${(ty - wlH).toFixed(1)} L ${(tx + tipC * 1.82).toFixed(1)} ${(ty - wlH).toFixed(1)} Q ${(tx + tipC * 1.22).toFixed(1)} ${(ty - wlH * 0.18).toFixed(1)}, ${(tx + tipC * 0.88).toFixed(1)} ${(ty + H * 0.035).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.90"/>`;
        }
        // Embraer E2 / widebody high-aspect raked wingtip subtle upward dihedral sweep
        const isE2Tip = (p === 'ejet' || p === 'e195_e2');
        const uH = (isE2Tip ? 1.35 : 1.45) * s;
        const rSweep = isE2Tip ? 1.45 : 1.15;
        return `<path d="M ${tx.toFixed(1)} ${ty.toFixed(1)} Q ${(tx + tipC * 0.52).toFixed(1)} ${(ty - uH * 0.32).toFixed(1)}, ${(tx + tipC * rSweep).toFixed(1)} ${(ty - uH).toFixed(1)} L ${(tx + tipC * (rSweep + 0.22)).toFixed(1)} ${(ty - uH * 0.85).toFixed(1)} Q ${(tx + tipC * (rSweep * 0.80)).toFixed(1)} ${(ty - uH * 0.12).toFixed(1)}, ${(tx + tipC * 0.88).toFixed(1)} ${(ty + H * 0.03).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.85"/>`;
      }
      if (wt === 'fence') {
        const fUp = 1.45 * s, fDn = 1.05 * s;
        return `<path d="M ${tx.toFixed(1)} ${ty.toFixed(1)} L ${(tx + tipC * 0.40).toFixed(1)} ${(ty - fUp).toFixed(1)} L ${(tx + tipC * 0.78).toFixed(1)} ${(ty - fUp * 0.85).toFixed(1)} L ${(tx + tipC * 0.92).toFixed(1)} ${(ty + fDn).toFixed(1)} L ${(tx + tipC * 0.35).toFixed(1)} ${(ty + fDn * 0.85).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.85"/>`;
      }
      if (wt === 'blended' || wt === 'sharklet') {
        const isSweptBiz = isGulf || p.startsWith('falcon_') || p === 'praetor';
        const isCantedUw = ac.isUnderwing && !isSweptBiz;
        if (isModernGulfWing) {
          // Iconic Gulfstream G500/G600/G700/G800 long ultra-swept blended winglet (`OO-WEG`, `N5456W`): smooth blended heel, ~56° sweep, slender tip!
          const wlH = Math.min(5.2, Math.max(4.1, ac.span * 0.049)) * s;
          const rake = 2.10;
          const tipW = 0.25;
          return `<path d="M ${(tx - tipC * 0.15).toFixed(1)} ${(ty + H * 0.005).toFixed(1)} C ${(tx + tipC * 0.35).toFixed(1)} ${(ty - wlH * 0.04).toFixed(1)}, ${(tx + tipC * 0.72).toFixed(1)} ${(ty - wlH * 0.24).toFixed(1)}, ${(tx + tipC * rake).toFixed(1)} ${(ty - wlH).toFixed(1)} L ${(tx + tipC * (rake + tipW)).toFixed(1)} ${(ty - wlH).toFixed(1)} C ${(tx + tipC * 1.55).toFixed(1)} ${(ty - wlH * 0.28).toFixed(1)}, ${(tx + tipC * 1.18).toFixed(1)} ${(ty - wlH * 0.04).toFixed(1)}, ${(tx + tipC * 0.85).toFixed(1)} ${(ty + H * 0.036).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.90"/>`;
        }
        const wlH = (isSweptBiz
          ? Math.min(4.8, Math.max(3.6, ac.span * 0.048))
          : (isCantedUw ? Math.min(4.6, Math.max(3.3, ac.span * 0.035)) : Math.min(5.6, Math.max(4.0, ac.span * 0.052)))) * s;
        const rake = isSweptBiz ? 1.62 : (isCantedUw ? 1.18 : 1.04);
        const tipW = 0.26;
        return `<path d="M ${(tx - tipC * 0.12).toFixed(1)} ${(ty + H * 0.005).toFixed(1)} Q ${(tx + tipC * (isSweptBiz ? 0.52 : 0.38)).toFixed(1)} ${(ty - wlH * 0.18).toFixed(1)}, ${(tx + tipC * rake).toFixed(1)} ${(ty - wlH).toFixed(1)} L ${(tx + tipC * (rake + tipW)).toFixed(1)} ${(ty - wlH).toFixed(1)} Q ${(tx + tipC * (isSweptBiz ? 1.24 : 1.06)).toFixed(1)} ${(ty - wlH * 0.18).toFixed(1)}, ${(tx + tipC * 0.88).toFixed(1)} ${(ty + H * 0.035).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.90"/>`;
      }
      // Smoothly radiused canted winglet (Gulfstream G-IV/G550/G280, CRJ, E170/190/195) & extended angled wingtip (E175-E1)
      const isEJetTip = p === 'ejet' || p === 'e195_e2';
      const wlH = (p === 'crj'
        ? (ac.len >= 100 ? 3.5 : 3.15)
        : (isEJetTip
          ? (wt === 'angled' ? 2.85 : 3.85)
          : (ac.isUnderwing ? Math.min(3.8, Math.max(3.0, ac.span * 0.038)) : Math.min(5.5, Math.max(3.8, ac.span * 0.055))))) * s;
      const lean = (isEJetTip && wt === 'angled') ? 1.42 : (wt === 'angled' ? 0.94 : (p === 'crj' ? 0.90 : (isEJetTip ? 1.05 : 0.84)));
      const tipCapW = p === 'crj' ? 0.25 : 0.28;
      return `<path d="M ${(tx - tipC * 0.08).toFixed(1)} ${(ty + H * 0.005).toFixed(1)} Q ${(tx + tipC * 0.22).toFixed(1)} ${(ty - wlH * 0.10).toFixed(1)}, ${(tx + tipC * lean).toFixed(1)} ${(ty - wlH).toFixed(1)} L ${(tx + tipC * (lean + tipCapW)).toFixed(1)} ${(ty - wlH).toFixed(1)} L ${(tx + tipC * 0.92).toFixed(1)} ${(ty + H * 0.02).toFixed(1)} Q ${(tx + tipC * 0.84).toFixed(1)} ${(ty + H * 0.04).toFixed(1)}, ${(tx + tipC * 0.68).toFixed(1)} ${(ty + H * 0.038).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.90"/>`;
    };

    if (ac.isHighWing) {
      const hwTopY = crownY - H * (p === 'bae_146' ? 0.14 : 0.08);
      const hwBotY = crownY + H * 0.08;
      const anhedDeg = ac.engCount === 4 ? -2.0 : -0.3;
      const hwRootY = crownY + H * 0.01;
      const hwTipY = hwRootY - Math.tan((anhedDeg * Math.PI) / 180) * halfOutFt * s;
      out += `<path d="M ${fLE.toFixed(1)} ${(crownY + H * 0.04).toFixed(1)} ` +
        `Q ${(wLE + wChord * 0.36).toFixed(1)} ${hwTopY.toFixed(1)}, ${fTE.toFixed(1)} ${(crownY + H * 0.02).toFixed(1)} ` +
        `L ${wTE.toFixed(1)} ${hwBotY.toFixed(1)} L ${wLE.toFixed(1)} ${hwBotY.toFixed(1)} Z" ` +
        `fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.92"/>`;
      out += `<path d="M ${wLE.toFixed(1)} ${hwRootY.toFixed(1)} L ${tipX.toFixed(1)} ${hwTipY.toFixed(1)} L ${(tipX + tipC).toFixed(1)} ${(hwTipY + H * 0.035).toFixed(1)} L ${wTE.toFixed(1)} ${(hwRootY + H * 0.055).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.88"/>`;
      out += drawSideWingtip(tipX, hwTipY);
      if (mainGearOverlay) { out += mainGearOverlay; mainGearOverlay = ''; }
    } else {
      // Sculpted wing-to-body fairing upper crease (flush flat keel on underwing airliners; iconic teardrop canoe on Embraer E-Jets & drop-belly canoes on modern Gulfstream/G280/CRJ!)
      const isFalconWing = p.startsWith('falcon_');
      const isCRJWing = p === 'crj';
      const isFokkerWing = p === 'fokker_70_100';
      const isEJetWing = p === 'ejet' || p === 'e195_e2';
      const canoeRise = H * (isEJetWing ? 0.23 : (isModernGulfWing ? 0.24 : (isG280Wing ? 0.22 : (isFokkerWing ? 0.22 : (isCRJWing ? (ac.len >= 100 ? 0.22 : 0.19) : (isGulf ? 0.26 : (ac.isUnderwing ? 0.25 : (isFalconWing ? 0.21 : 0.16))))))));
      const canoeDip = H * (isEJetWing ? 0.032 : (isModernGulfWing ? 0.155 : (isG280Wing ? 0.115 : (isFokkerWing ? 0.048 : (isCRJWing ? (ac.len >= 100 ? 0.095 : 0.062) : (isGulf ? 0.052 : (ac.isUnderwing ? 0.010 : (isFalconWing ? 0.044 : 0.036))))))));
      const visWLE = wLE - (isGulf ? 2.6 : 0.6) * s;
      const sobLEX = ac.isUnderwing ? (wLE + wChord * 0.18) : visWLE;
      const sobTEX = ac.isUnderwing ? (wLE + wChord * 0.78) : wTE;
      const fairStart = isEJetWing ? (wLE - 6.5 * s) : (ac.isUnderwing ? (sobLEX - 4.8 * s) : fLE);
      const fairEnd = isGulf ? Math.max(fTE, tipX + tipC * 0.85) : (ac.isUnderwing ? Math.min(fuse.bellySweepX + 1.0 * s, sobTEX + 4.4 * s) : fTE);
      if (isEJetWing) {
        // Sleek Embraer E-Jet under-wing belly fairing canoe (`erj195_1.jpg` HB-JVZ, `erj195_2.jpg` ZS-YDG):
        // Flush low-profile nose taper into keel + subtle sleek aft fairing tapering cleanly into belly!
        const eFairEnd = Math.min(wTE + 5.8 * s, fuse.bellySweepX + 2.5 * s);
        const eLen = eFairEnd - fairStart;
        const eTopY = bellyY - canoeRise;
        const eBotY = bellyY + canoeDip;
        const eMidEndY = bellyY - H * 0.04;
        const upperRidge = `M ${fairStart.toFixed(1)} ${bellyY.toFixed(1)} ` +
          `C ${(fairStart + eLen * 0.10).toFixed(1)} ${(eTopY + canoeRise * 0.22).toFixed(1)}, ${(fairStart + eLen * 0.28).toFixed(1)} ${eTopY.toFixed(1)}, ${(fairStart + eLen * 0.56).toFixed(1)} ${eTopY.toFixed(1)} ` +
          `C ${(eFairEnd - eLen * 0.18).toFixed(1)} ${eTopY.toFixed(1)}, ${(eFairEnd - eLen * 0.05).toFixed(1)} ${(eTopY + canoeRise * 0.45).toFixed(1)}, ${eFairEnd.toFixed(1)} ${eMidEndY.toFixed(1)}`;
        const lowerBelly = `C ${(eFairEnd - eLen * 0.12).toFixed(1)} ${(bellyY + canoeDip * 0.72).toFixed(1)}, ${(fairStart + eLen * 0.68).toFixed(1)} ${eBotY.toFixed(1)}, ${(fairStart + eLen * 0.48).toFixed(1)} ${eBotY.toFixed(1)} ` +
          `C ${(fairStart + eLen * 0.24).toFixed(1)} ${eBotY.toFixed(1)}, ${(fairStart + eLen * 0.10).toFixed(1)} ${bellyY.toFixed(1)}, ${fairStart.toFixed(1)} ${bellyY.toFixed(1)}`;
        out += `<path d="${upperRidge} ${lowerBelly} Z" fill="${fillCol}" stroke="none"/>`;
        out += `<path d="${upperRidge}" fill="none" stroke="${strokeCol}" stroke-width="0.68" opacity="0.55"/>`;
        out += `<path d="M ${eFairEnd.toFixed(1)} ${eMidEndY.toFixed(1)} ${lowerBelly}" fill="none" stroke="${strokeCol}" stroke-width="1.22"/>`;
      } else if (isModernGulfWing || isG280Wing || isCRJWing) {
        // Signature sculpted drop-belly wing fairing canoe (`OO-WEG`, `N28GL`, `bombardier_crj700.gif`) blended flush into aft tailcone!
        const mFairEnd = Math.min(wTE + (isG280Wing ? 9.0 : (isCRJWing ? (ac.len >= 100 ? 7.8 : 5.5) : 12.0)) * s, fuse.bellySweepX + tl * 0.42);
        const evalAftBellyY = (xT) => {
          const bb = fuse.bellyBez;
          if (!bb || xT <= bb.x3) return bellyY;
          if (xT >= bb.x0) return bb.y0;
          let lo = 0, hi = 1;
          for (let i = 0; i < 14; i++) {
            const u = (lo + hi) * 0.5, m = 1 - u;
            const x = m * m * m * bb.x0 + 3 * m * m * u * bb.x1 + 3 * m * u * u * bb.x2 + u * u * u * bb.x3;
            if (x > xT) lo = u; else hi = u;
          }
          const u = (lo + hi) * 0.5, m = 1 - u;
          return m * m * m * bb.y0 + 3 * m * m * u * bb.y1 + 3 * m * u * u * bb.y2 + u * u * u * bb.y3;
        };
        const cLen = mFairEnd - fairStart;
        const cDeepY = bellyY + canoeDip;
        const fairEndY = evalAftBellyY(mFairEnd);
        const botCurve = `C ${(fairStart + cLen * 0.16).toFixed(1)} ${bellyY.toFixed(1)}, ${(fairStart + cLen * 0.30).toFixed(1)} ${cDeepY.toFixed(1)}, ${(fairStart + cLen * 0.54).toFixed(1)} ${cDeepY.toFixed(1)} ` +
          `C ${(fairStart + cLen * 0.78).toFixed(1)} ${cDeepY.toFixed(1)}, ${(mFairEnd - cLen * 0.10).toFixed(1)} ${(fairEndY + canoeDip * 0.35).toFixed(1)}, ${mFairEnd.toFixed(1)} ${fairEndY.toFixed(1)}`;
        out += `<path d="M ${fairStart.toFixed(1)} ${(bellyY - 0.5).toFixed(1)} ` +
          `C ${(fairStart + cLen * 0.15).toFixed(1)} ${(bellyY - canoeRise).toFixed(1)}, ${(mFairEnd - cLen * 0.18).toFixed(1)} ${(fairEndY - canoeRise * 0.72).toFixed(1)}, ${mFairEnd.toFixed(1)} ${fairEndY.toFixed(1)} ` +
          `C ${(mFairEnd - cLen * 0.10).toFixed(1)} ${(fairEndY + canoeDip * 0.35).toFixed(1)}, ${(fairStart + cLen * 0.78).toFixed(1)} ${cDeepY.toFixed(1)}, ${(fairStart + cLen * 0.54).toFixed(1)} ${cDeepY.toFixed(1)} ` +
          `C ${(fairStart + cLen * 0.30).toFixed(1)} ${cDeepY.toFixed(1)}, ${(fairStart + cLen * 0.16).toFixed(1)} ${bellyY.toFixed(1)}, ${fairStart.toFixed(1)} ${(bellyY - 0.5).toFixed(1)} Z" ` +
          `fill="${fillCol}" stroke="none"/>`;
        out += `<path d="M ${fairStart.toFixed(1)} ${(bellyY - 0.5).toFixed(1)} C ${(fairStart + cLen * 0.15).toFixed(1)} ${(bellyY - canoeRise).toFixed(1)}, ${(mFairEnd - cLen * 0.18).toFixed(1)} ${(fairEndY - canoeRise * 0.72).toFixed(1)}, ${mFairEnd.toFixed(1)} ${(fairEndY - 0.4).toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="0.60" opacity="0.40"/>`;
        out += `<path d="M ${fairStart.toFixed(1)} ${bellyY.toFixed(1)} ${botCurve}" fill="none" stroke="${strokeCol}" stroke-width="1.25"/>`;
      } else {
        out += `<path d="M ${fairStart.toFixed(1)} ${(bellyY - 0.5).toFixed(1)} ` +
          `C ${(fairStart + (fairEnd - fairStart) * 0.12).toFixed(1)} ${(bellyY - canoeRise).toFixed(1)}, ${(fairEnd - (fairEnd - fairStart) * 0.18).toFixed(1)} ${(bellyY - canoeRise * 0.88).toFixed(1)}, ${fairEnd.toFixed(1)} ${(bellyY - H * 0.03).toFixed(1)} ` +
          `C ${(fairEnd - (fairEnd - fairStart) * 0.22).toFixed(1)} ${(bellyY + canoeDip * 0.85).toFixed(1)}, ${(fairStart + (fairEnd - fairStart) * 0.24).toFixed(1)} ${(bellyY + canoeDip).toFixed(1)}, ${fairStart.toFixed(1)} ${(bellyY - 0.5).toFixed(1)} Z" ` +
          `fill="${fillCol}" stroke="none"/>`;
        out += `<path d="M ${fairStart.toFixed(1)} ${(bellyY - 0.5).toFixed(1)} C ${(fairStart + (fairEnd - fairStart) * 0.12).toFixed(1)} ${(bellyY - canoeRise).toFixed(1)}, ${(fairEnd - (fairEnd - fairStart) * 0.18).toFixed(1)} ${(bellyY - canoeRise * 0.88).toFixed(1)}, ${fairEnd.toFixed(1)} ${(bellyY - H * 0.03).toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="0.62" opacity="0.48"/>`;
        out += `<path d="M ${fairStart.toFixed(1)} ${(bellyY - 0.2).toFixed(1)} C ${(fairStart + (fairEnd - fairStart) * 0.24).toFixed(1)} ${(bellyY + canoeDip).toFixed(1)}, ${(fairEnd - (fairEnd - fairStart) * 0.22).toFixed(1)} ${(bellyY + canoeDip * 0.85).toFixed(1)}, ${fairEnd.toFixed(1)} ${(bellyY - H * 0.02).toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="1.25"/>`;
      }
      // Draw wing-mounted main landing gear RIGHT HERE (in front of belly fairing, behind swept wing & engine!)
      if (mainGearOverlay) { out += mainGearOverlay; mainGearOverlay = ''; }

      // Family-calibrated side-of-body wing root & dihedral (`b736_dual_overlay3.png`, `airbus_a318.png`, `embraer_erj_170.gif`, `a220_100_1.jpg`):
      // 737NG has steeper 6° dihedral (tip right below cabin windows); A320, A220, E-Jets & widebodies sit lower so wingtips stay cleanly below windows and winglets stay below crown!
      const isE2Wing = isEJetWing && ac.wingtips === 'raked';
      const dihedDeg = ac.isUnderwing
        ? (p === 'boeing_737' ? 5.1 : (p === 'airbus_a320' ? 3.8 : (isE2Wing ? 3.1 : (isEJetWing ? 3.7 : (p === 'a220' ? 3.4 : 3.9)))))
        : (isFalconWing ? 2.1 : (isFokkerWing ? 2.2 : (isModernGulfWing ? 1.8 : (isCRJWing ? 1.5 : 1.2))));
      const rootY = bellyY - H * (ac.isUnderwing ? (p === 'boeing_737' ? 0.26 : (p === 'airbus_a320' ? 0.23 : (isEJetWing ? 0.17 : 0.21))) : (isModernGulfWing ? -0.025 : (isFokkerWing ? 0.075 : (isCRJWing ? (ac.len >= 100 ? 0.015 : 0.035) : (isFalconWing ? 0.075 : 0.055)))));
      const rootHalfT = H * (ac.isUnderwing ? 0.038 : 0.046);
      const tipY = rootY - Math.tan((dihedDeg * Math.PI) / 180) * halfOutFt * s;
      let wingSvg = '';
      if (ac.isUnderwing || p === 'douglas_dc9_717' || isFalconWing || isCRJWing || isFokkerWing) {
        // Horizontal streamlined torpedo flap-track fairing canoes under the swept trailing edge (`zoom_gear_736.png`, `N91HN`, `bombardier_crj700.gif`, `VH-UQG`)
        const ftFracs = isFokkerWing ? [0.24, 0.56] : ((isFalconWing || isCRJWing) ? [0.28, 0.56] : [0.18, 0.44, 0.70]);
        for (const ff of ftFracs) {
          const fx = sobTEX + (tipX + tipC * 0.88 - sobTEX) * ff;
          const fy = (rootY + H * ((isFalconWing || isCRJWing) ? 0.035 : 0.052)) + (tipY + H * ((isFalconWing || isCRJWing) ? 0.035 : 0.052) - (rootY + H * ((isFalconWing || isCRJWing) ? 0.035 : 0.052))) * ff;
          const cLen = (ac.isUnderwing ? 5.6 : (isFokkerWing ? 4.0 : (isCRJWing ? 2.2 : (isFalconWing ? 2.4 : 2.8)))) * s;
          const cH = (ac.isUnderwing ? 0.85 : (isFokkerWing ? 0.66 : (isCRJWing ? 0.38 : (isFalconWing ? 0.42 : 0.50)))) * s;
          wingSvg += `<path d="M ${(fx - cLen * 0.62).toFixed(1)} ${(fy - cH * 0.10).toFixed(1)} Q ${(fx - cLen * 0.18).toFixed(1)} ${(fy + cH).toFixed(1)}, ${(fx + cLen * 0.38).toFixed(1)} ${(fy + cH * 0.10).toFixed(1)} Q ${(fx + cLen * 0.08).toFixed(1)} ${(fy - cH * 0.42).toFixed(1)}, ${(fx - cLen * 0.62).toFixed(1)} ${(fy - cH * 0.10).toFixed(1)} Z" fill="${theme.surface2}" stroke="${strokeCol}" stroke-width="0.68"/>`;
        }
      }
      wingSvg += `<path d="M ${(sobLEX + 1.1 * s).toFixed(1)} ${(rootY - rootHalfT).toFixed(1)} ` +
        `C ${(sobLEX - 0.4 * s).toFixed(1)} ${(rootY - rootHalfT * 0.8).toFixed(1)}, ${(sobLEX - 0.4 * s).toFixed(1)} ${(rootY + rootHalfT * 0.9).toFixed(1)}, ${(sobLEX + 1.3 * s).toFixed(1)} ${(rootY + rootHalfT).toFixed(1)} ` +
        `L ${sobTEX.toFixed(1)} ${(rootY + H * 0.018).toFixed(1)} ` +
        `L ${(tipX + tipC * 0.90).toFixed(1)} ${(tipY + H * 0.026).toFixed(1)} ` +
        `L ${tipX.toFixed(1)} ${tipY.toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.90"/>`;
      if (ac.isUnderwing) {
        // 3D leading-edge lower thickness / slat contour line along the swept blade
        wingSvg += `<path d="M ${(sobLEX + 1.1 * s).toFixed(1)} ${(rootY + rootHalfT * 0.52).toFixed(1)} L ${(tipX + tipC * 0.22).toFixed(1)} ${(tipY + H * 0.018).toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="0.58" opacity="0.52"/>`;
      }
      wingSvg += drawSideWingtip(tipX, tipY);
      // On underwing jets, hold `wingSvg` until AFTER the engine pylon (`pyl`) so the wing cleanly masks the pylon root without a grey wedge overlapping the wing face, while the engine fan cowl draws in front!
      rearWingOverlay = wingSvg;
    }
  }

  // 7. Sculpted Barrel Engine Nacelles (compact fan cowl + two-stage metallic core exhaust & plug on underwing turbofans!)
  const isRearGTF = !ac.isUnderwing && ac.nacOD >= 7.0;
  const nacFill = isGhost ? 'none' : fillCol;
  const nacFillOp = 1;
  const nacStroke = isGhost ? ghostColor : strokeCol;
  const isLongRear = !ac.isUnderwing && !isRearGTF;
  const isUnderwingHB = ac.isUnderwing && !ac.isHighWing;
  const isCRJNac = p === 'crj';
  const isFokkerNac = p === 'fokker_70_100';
  const isEJetNac = p === 'ejet' || p === 'e195_e2';
  const isE2Nac = isEJetNac && ac.wingtips === 'raked';
  const nacAspect = isRearGTF ? 2.05 : (isCRJNac ? 1.48 : (isFokkerNac ? 2.22 : (isE2Nac ? 1.44 : (isEJetNac ? 1.34 : (isLongRear ? ((p === 'gulf_g7' || p === 'gulf_g8') ? 2.52 : (p.startsWith('gulf_') || p === 'erj145' || p === 'douglas_dc9_717' ? 2.72 : 2.55)) : (ac.isHighWing ? 2.05 : (ac.id === 'B736' ? 1.32 : 1.40)))))));
  const nacLBase = (ac.nacOD * (ac.tailType === 'trijet-cruciform' ? 0.90 : (isFokkerNac ? 1.10 : 1.0)) * s) * nacAspect;

  const drawSideNacPod = (px, py, pH, pL, pylonHtml, isFlatBot = false, tiltDeg = 0) => {
    let seg = pylonHtml || '';
    const isFalconNac = p.startsWith('falcon_') && !isRearGTF;
    const isModernGulfNac = (p === 'gulf_g7' || p === 'gulf_g8' || p === 'gulf_g280');
    const isCrispLipNac = isFalconNac || isModernGulfNac || p === 'praetor' || isCRJNac || isFokkerNac || isEJetNac;
    const lipX = px + pL * (isCRJNac ? 0.088 : (isFokkerNac ? 0.072 : (isEJetNac ? 0.095 : (isLongRear ? (isCrispLipNac ? 0.058 : 0.068) : (isModernGulfNac ? 0.068 : 0.105)))));
    const aftTopY = py + pH * (isCRJNac ? 0.075 : (isFokkerNac ? 0.10 : (isEJetNac ? 0.085 : (isLongRear ? (isFalconNac ? 0.18 : (isModernGulfNac ? 0.17 : 0.16)) : 0.11))));
    const aftBotY = py + pH * (isCRJNac ? 0.925 : (isFokkerNac ? 0.90 : (isEJetNac ? 0.915 : (isLongRear ? (isFalconNac ? 0.82 : (isModernGulfNac ? 0.83 : 0.84)) : (isFlatBot ? 0.90 : 0.88)))));
    // Gently barrel-curved aerodynamic fan cowling (flattened lower "hamster-pouch" lip on 737NG; crisp vertical intake lip on Falcons & modern Gulfstreams!)
    const cowlingD = isFlatBot
      ? `M ${(px + pL * 0.025).toFixed(1)} ${(py + pH * 0.20).toFixed(1)} ` +
        `C ${(px + pL * 0.03).toFixed(1)} ${(py + pH * 0.04).toFixed(1)}, ${(px + pL * 0.18).toFixed(1)} ${py.toFixed(1)}, ${(px + pL * 0.42).toFixed(1)} ${py.toFixed(1)} ` +
        `C ${(px + pL * 0.72).toFixed(1)} ${py.toFixed(1)}, ${(px + pL * 0.88).toFixed(1)} ${(aftTopY - pH * 0.02).toFixed(1)}, ${(px + pL).toFixed(1)} ${aftTopY.toFixed(1)} ` +
        `L ${(px + pL).toFixed(1)} ${aftBotY.toFixed(1)} ` +
        `C ${(px + pL * 0.82).toFixed(1)} ${(py + pH * 0.97).toFixed(1)}, ${(px + pL * 0.48).toFixed(1)} ${(py + pH).toFixed(1)}, ${(px + pL * 0.24).toFixed(1)} ${(py + pH * 0.99).toFixed(1)} ` +
        `C ${(px + pL * 0.06).toFixed(1)} ${(py + pH * 0.96).toFixed(1)}, ${(px - pL * 0.005).toFixed(1)} ${(py + pH * 0.86).toFixed(1)}, ${(px + pL * 0.025).toFixed(1)} ${(py + pH * 0.20).toFixed(1)} Z`
      : (isCrispLipNac
        ? `M ${(px + pL * 0.030).toFixed(1)} ${(py + pH * 0.055).toFixed(1)} ` +
          `C ${(px + pL * 0.14).toFixed(1)} ${(py + pH * 0.006).toFixed(1)}, ${(px + pL * 0.28).toFixed(1)} ${py.toFixed(1)}, ${(px + pL * 0.44).toFixed(1)} ${py.toFixed(1)} ` +
          `C ${(px + pL * 0.68).toFixed(1)} ${py.toFixed(1)}, ${(px + pL * 0.86).toFixed(1)} ${(aftTopY - pH * 0.03).toFixed(1)}, ${(px + pL).toFixed(1)} ${aftTopY.toFixed(1)} ` +
          `L ${(px + pL).toFixed(1)} ${aftBotY.toFixed(1)} ` +
          `C ${(px + pL * 0.86).toFixed(1)} ${(aftBotY + pH * 0.03).toFixed(1)}, ${(px + pL * 0.68).toFixed(1)} ${(py + pH).toFixed(1)}, ${(px + pL * 0.44).toFixed(1)} ${(py + pH).toFixed(1)} ` +
          `C ${(px + pL * 0.28).toFixed(1)} ${(py + pH).toFixed(1)}, ${(px + pL * 0.14).toFixed(1)} ${(py + pH * 0.994).toFixed(1)}, ${(px + pL * 0.030).toFixed(1)} ${(py + pH * 0.945).toFixed(1)} ` +
          `Q ${px.toFixed(1)} ${(py + pH * 0.935).toFixed(1)}, ${px.toFixed(1)} ${(py + pH * 0.86).toFixed(1)} ` +
          `L ${px.toFixed(1)} ${(py + pH * 0.14).toFixed(1)} ` +
          `Q ${px.toFixed(1)} ${(py + pH * 0.065).toFixed(1)}, ${(px + pL * 0.030).toFixed(1)} ${(py + pH * 0.055).toFixed(1)} Z`
        : `M ${px.toFixed(1)} ${(py + pH * 0.18).toFixed(1)} ` +
          `C ${px.toFixed(1)} ${(py + pH * 0.04).toFixed(1)}, ${(px + pL * 0.14).toFixed(1)} ${py.toFixed(1)}, ${(px + pL * 0.36).toFixed(1)} ${py.toFixed(1)} ` +
          `C ${(px + pL * 0.66).toFixed(1)} ${py.toFixed(1)}, ${(px + pL * 0.86).toFixed(1)} ${(aftTopY - pH * 0.03).toFixed(1)}, ${(px + pL).toFixed(1)} ${aftTopY.toFixed(1)} ` +
          `L ${(px + pL).toFixed(1)} ${aftBotY.toFixed(1)} ` +
          `C ${(px + pL * 0.86).toFixed(1)} ${(aftBotY + pH * 0.03).toFixed(1)}, ${(px + pL * 0.66).toFixed(1)} ${(py + pH).toFixed(1)}, ${(px + pL * 0.36).toFixed(1)} ${(py + pH).toFixed(1)} ` +
          `C ${(px + pL * 0.14).toFixed(1)} ${(py + pH).toFixed(1)}, ${px.toFixed(1)} ${(py + pH * 0.96).toFixed(1)}, ${px.toFixed(1)} ${(py + pH * 0.82).toFixed(1)} Z`);
    let podInner = '';
    if (!isGhost) {
      if (isUnderwingHB) {
        // Two-stage metallic core exhaust sleeve + inner primary exhaust plug (`ref_736_crop.png`, `grid_e170_mid_tail.png`, `a220_300_1.jpg`)!
        // Embraer E1 CF34-8E/10E gets its signature tapered core cowl (`0.36*pL`) + pointed cone plug (`0.17*pL`) clearing the main gear strut cleanly!
        const coreL = pL * (isEJetNac && !isE2Nac ? 0.36 : (isE2Nac ? 0.26 : 0.28));
        const plugL = pL * (isEJetNac && !isE2Nac ? 0.17 : (isE2Nac ? 0.18 : 0.15));
        const cTop0 = py + pH * (isEJetNac && !isE2Nac ? 0.16 : 0.20), cBot0 = py + pH * (isEJetNac && !isE2Nac ? 0.84 : 0.80);
        const cTop1 = py + pH * 0.28, cBot1 = py + pH * 0.72;
        const pTop0 = py + pH * 0.36, pBot0 = py + pH * 0.64;
        const pTop1 = py + pH * (isEJetNac ? 0.49 : 0.45), pBot1 = py + pH * (isEJetNac ? 0.51 : 0.55);
        podInner += `<path d="M ${(px + pL + coreL - 0.3).toFixed(1)} ${pTop0.toFixed(1)} L ${(px + pL + coreL + plugL).toFixed(1)} ${pTop1.toFixed(1)} L ${(px + pL + coreL + plugL).toFixed(1)} ${pBot1.toFixed(1)} L ${(px + pL + coreL - 0.3).toFixed(1)} ${pBot0.toFixed(1)} Z" fill="${theme.muted}" fill-opacity="0.45" stroke="${nacStroke}" stroke-width="0.72"/>`;
        podInner += `<path d="M ${(px + pL - 0.5).toFixed(1)} ${cTop0.toFixed(1)} L ${(px + pL + coreL).toFixed(1)} ${cTop1.toFixed(1)} L ${(px + pL + coreL).toFixed(1)} ${cBot1.toFixed(1)} L ${(px + pL - 0.5).toFixed(1)} ${cBot0.toFixed(1)} Z" fill="${theme.surface2}" stroke="${nacStroke}" stroke-width="0.85"/>`;
      } else if (isFalconNac) {
        // Dassault Falcon TFE731 / PW307 clean tapered nacelle exit with sleek pointed center exhaust cone (`falcon_900ex.jpg`, `N91HN`)
        const coneL = pL * 0.17;
        podInner += `<path d="M ${(px + pL - 0.5).toFixed(1)} ${(py + pH * 0.41).toFixed(1)} L ${(px + pL + coneL).toFixed(1)} ${(py + pH * 0.50).toFixed(1)} L ${(px + pL - 0.5).toFixed(1)} ${(py + pH * 0.59).toFixed(1)} Z" fill="${theme.surface2}" stroke="${nacStroke}" stroke-width="0.72"/>`;
      } else if (isCRJNac) {
        // Iconic GE CF34 two-stage rear engine silhouette (`grid_crj700_tail.png`, `bombardier_crj200.jpeg`):
        // Compact chunky barrel fan cowl + long protruding tapered conical core exhaust duct + sleek center exhaust plug!
        const isCF34_8 = ac.len >= 100;
        const coreL = pL * (isCF34_8 ? 0.64 : 0.58);
        const plugL = pL * (isCF34_8 ? 0.34 : 0.14);
        const cTop0 = py + pH * 0.15, cBot0 = py + pH * 0.85;
        const cTop1 = py + pH * 0.27, cBot1 = py + pH * 0.73;
        if (isCF34_8) {
          podInner += `<path d="M ${(px + pL + coreL - 0.4).toFixed(1)} ${(py + pH * 0.35).toFixed(1)} L ${(px + pL + coreL + plugL).toFixed(1)} ${(py + pH * 0.50).toFixed(1)} L ${(px + pL + coreL - 0.4).toFixed(1)} ${(py + pH * 0.65).toFixed(1)} Z" fill="${theme.surface2}" stroke="${nacStroke}" stroke-width="0.78"/>`;
        } else {
          podInner += `<path d="M ${(px + pL + coreL - 0.4).toFixed(1)} ${(py + pH * 0.30).toFixed(1)} L ${(px + pL + coreL + plugL).toFixed(1)} ${(py + pH * 0.35).toFixed(1)} L ${(px + pL + coreL + plugL).toFixed(1)} ${(py + pH * 0.65).toFixed(1)} L ${(px + pL + coreL - 0.4).toFixed(1)} ${(py + pH * 0.70).toFixed(1)} Z" fill="${theme.surface2}" stroke="${nacStroke}" stroke-width="0.76"/>`;
        }
        podInner += `<path d="M ${(px + pL - 0.6).toFixed(1)} ${cTop0.toFixed(1)} L ${(px + pL + coreL).toFixed(1)} ${cTop1.toFixed(1)} L ${(px + pL + coreL).toFixed(1)} ${cBot1.toFixed(1)} L ${(px + pL - 0.6).toFixed(1)} ${cBot0.toFixed(1)} Z" fill="${nacFill}" stroke="${nacStroke}" stroke-width="0.95"/>`;
        podInner += `<line x1="${(px + pL + coreL * 0.78).toFixed(1)}" y1="${(cTop0 + (cTop1 - cTop0) * 0.78).toFixed(1)}" x2="${(px + pL + coreL * 0.78).toFixed(1)}" y2="${(cBot0 + (cBot1 - cBot0) * 0.78).toFixed(1)}" stroke="${nacStroke}" stroke-width="0.60" opacity="0.52"/>`;
      } else if (isFokkerNac) {
        // Fokker 70 / 100 Rolls-Royce Tay 620/650 (`fokker100_2.jpg` VH-UQG, `fokker100_1.jpg` VH-FKK):
        // Tapered metallic target/clamshell thrust-reverser aft housing (central actuator blister drawn on top of cowling seam below!)
        const revL = pL * 0.27;
        const rTop0 = py + pH * 0.12, rBot0 = py + pH * 0.88;
        const rTop1 = py + pH * 0.21, rBot1 = py + pH * 0.79;
        podInner += `<path d="M ${(px + pL - 0.6).toFixed(1)} ${rTop0.toFixed(1)} L ${(px + pL + revL).toFixed(1)} ${rTop1.toFixed(1)} L ${(px + pL + revL).toFixed(1)} ${rBot1.toFixed(1)} L ${(px + pL - 0.6).toFixed(1)} ${rBot0.toFixed(1)} Z" fill="${theme.surface2}" stroke="${nacStroke}" stroke-width="0.92"/>`;
      } else if (isModernGulfNac && !isRearGTF) {
        // Modern Gulfstream Pearl 700 / PW815GA sleek flush mixed-flow long-duct exhaust rim (`OO-WEG`, `N5456W`)
        const nozL = pL * 0.055;
        podInner += `<path d="M ${(px + pL - 0.5).toFixed(1)} ${(py + pH * 0.21).toFixed(1)} L ${(px + pL + nozL).toFixed(1)} ${(py + pH * 0.25).toFixed(1)} L ${(px + pL + nozL).toFixed(1)} ${(py + pH * 0.75).toFixed(1)} L ${(px + pL - 0.5).toFixed(1)} ${(py + pH * 0.79).toFixed(1)} Z" fill="${theme.surface2}" stroke="${nacStroke}" stroke-width="0.76"/>`;
      } else {
        const nozL = pL * (ac.isHighWing ? 0.20 : 0.085);
        const nTop0 = py + pH * 0.22, nBot0 = py + pH * 0.78;
        const nTop1 = py + pH * 0.29, nBot1 = py + pH * 0.71;
        podInner += `<path d="M ${(px + pL - 0.5).toFixed(1)} ${nTop0.toFixed(1)} L ${(px + pL + nozL).toFixed(1)} ${nTop1.toFixed(1)} L ${(px + pL + nozL).toFixed(1)} ${nBot1.toFixed(1)} L ${(px + pL - 0.5).toFixed(1)} ${nBot0.toFixed(1)} Z" fill="${theme.surface2}" stroke="${nacStroke}" stroke-width="0.82"/>`;
      }
    }
    podInner += `<path d="${cowlingD}" fill="${nacFill}" fill-opacity="${nacFillOp}" stroke="${nacStroke}" stroke-width="1.12" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    if (!isGhost) {
      if (isCrispLipNac) {
        // Crisp anti-ice inlet lip seam flush inside barrel contour (`falcon_900ex.jpg`, `N91HN`, `OO-WEG`, `N5456W`)
        podInner += `<line x1="${lipX.toFixed(1)}" y1="${(py + pH * 0.046).toFixed(1)}" x2="${lipX.toFixed(1)}" y2="${(py + pH * 0.954).toFixed(1)}" stroke="${nacStroke}" stroke-width="0.70" opacity="0.64"/>`;
      } else {
        const lipTopX = isFlatBot ? (lipX + pL * 0.02) : lipX;
        podInner += `<line x1="${lipTopX.toFixed(1)}" y1="${(py + pH * 0.04).toFixed(1)}" x2="${lipX.toFixed(1)}" y2="${(py + pH * 0.96).toFixed(1)}" stroke="${nacStroke}" stroke-width="0.72" opacity="0.68"/>`;
      }
      if (isUnderwingHB || ac.isHighWing || isCRJNac) {
        podInner += `<line x1="${(px + pL * 0.56).toFixed(1)}" y1="${(py + 0.6).toFixed(1)}" x2="${(px + pL * 0.56).toFixed(1)}" y2="${(py + pH - 0.6).toFixed(1)}" stroke="${nacStroke}" stroke-width="0.58" opacity="0.44"/>`;
      } else if (isFokkerNac) {
        // RR Tay fan cowl panel seams + signature sleek horizontal clamshell-reverser actuator fairing (`VH-UQG`, `VH-FKK`)!
        podInner += `<line x1="${(px + pL * 0.74).toFixed(1)}" y1="${(py + pH * 0.04).toFixed(1)}" x2="${(px + pL * 0.74).toFixed(1)}" y2="${(py + pH * 0.96).toFixed(1)}" stroke="${nacStroke}" stroke-width="0.60" opacity="0.50"/>`;
        const revL = pL * 0.27;
        const actX0 = px + pL * 0.88;
        const actX1 = px + pL + revL * 0.98;
        const actCY = py + pH * 0.50;
        const actH = pH * 0.095;
        podInner += `<rect x="${actX0.toFixed(1)}" y="${(actCY - actH).toFixed(1)}" width="${(actX1 - actX0).toFixed(1)}" height="${(actH * 2).toFixed(1)}" rx="${actH.toFixed(1)}" fill="${nacFill}" stroke="${nacStroke}" stroke-width="0.74"/>`;
      } else {
        podInner += `<line x1="${(px + pL * 0.44).toFixed(1)}" y1="${(py + 0.6).toFixed(1)}" x2="${(px + pL * 0.44).toFixed(1)}" y2="${(py + pH - 0.6).toFixed(1)}" stroke="${nacStroke}" stroke-width="0.55" opacity="0.38"/>`;
        podInner += `<line x1="${(px + pL * 0.78).toFixed(1)}" y1="${(py + pH * 0.07).toFixed(1)}" x2="${(px + pL * 0.78).toFixed(1)}" y2="${(py + pH * 0.93).toFixed(1)}" stroke="${nacStroke}" stroke-width="0.65" opacity="0.55"/>`;
      }
    }
    if (Math.abs(tiltDeg) > 0.05) {
      const rcx = (px + pL * 0.5).toFixed(1), rcy = (py + pH * 0.5).toFixed(1);
      seg += `<g transform="rotate(${tiltDeg.toFixed(2)}, ${rcx}, ${rcy})">${podInner}</g>`;
    } else {
      seg += podInner;
    }
    return seg;
  };

  if (ac.isUnderwing && ac.engCount === 4) {
    const nxIn = ox + ac.nacX * s;
    const dIn = (ac.span * 0.5) * 0.34;
    const dOut = (ac.span * 0.5) * 0.58;
    const nxOut = ac.nacXOut ? (ox + ac.nacXOut * s) : (nxIn + Math.tan((ac.wingSweep * Math.PI) / 180) * (dOut - dIn) * s);
    if (ac.isHighWing) {
      const nacH = ac.nacOD * s;
      const hwRootY = crownY + H * 0.01;
      const halfOutIn = Math.max(0, dIn - ac.fusW * 0.5);
      const halfOutOut = Math.max(0, dOut - ac.fusW * 0.5);
      const wingYIn = hwRootY + Math.tan((2.5 * Math.PI) / 180) * halfOutIn * s;
      const wingYOut = hwRootY + Math.tan((2.5 * Math.PI) / 180) * halfOutOut * s;
      // BAe 146 / Avro RJ (`bae_146_200.png`): 4 ALF502 pods hang on underwing pylons well below the anhedral high wing!
      const nyIn = wingYIn + H * 0.28;
      const nyOut = wingYOut + H * 0.30;
      const mkHwPyl = (px, py, wy, wStart) => isGhost ? '' :
        `<path d="M ${(px + nacLBase * 0.22).toFixed(1)} ${(py + nacH * 0.06).toFixed(1)} L ${wStart.toFixed(1)} ${(wy + H * 0.045).toFixed(1)} L ${(wStart + wChord * 0.38).toFixed(1)} ${(wy + H * 0.052).toFixed(1)} L ${(px + nacLBase * 0.88).toFixed(1)} ${(py + nacH * 0.14).toFixed(1)} Z" fill="${theme.surface2}" stroke="${strokeCol}" stroke-width="0.78"/>`;
      const wStartIn = wLE + Math.tan((ac.wingSweep * Math.PI) / 180) * halfOutIn * s;
      const wStartOut = wLE + Math.tan((ac.wingSweep * Math.PI) / 180) * halfOutOut * s;
      out += drawSideNacPod(nxIn, nyIn, nacH, nacLBase, mkHwPyl(nxIn, nyIn, wingYIn, wStartIn));
      out += drawSideNacPod(nxOut, nyOut, nacH, nacLBase, mkHwPyl(nxOut, nyOut, wingYOut, wStartOut));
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
        return `<path d="M ${(px + nacLBase * 0.24).toFixed(1)} ${(py + nacH * 0.05).toFixed(1)} Q ${(px + nacLBase * 0.55).toFixed(1)} ${(Math.min(py, pWingY) - H * 0.02).toFixed(1)}, ${(pWingLEX + wChord * 0.12).toFixed(1)} ${(pWingY - H * 0.01).toFixed(1)} L ${(pWingLEX + wChord * 0.28).toFixed(1)} ${(pWingY + H * 0.03).toFixed(1)} L ${(px + nacLBase * 0.92).toFixed(1)} ${(py + nacH * 0.20).toFixed(1)} Z" fill="${theme.surface2}" stroke="${strokeCol}" stroke-width="0.82"/>`;
      };
      out += mkPyl(nxIn, nyIn, gIn) + mkPyl(nxOut, nyOut, gOut);
      if (rearWingOverlay) { out += rearWingOverlay; rearWingOverlay = ''; }
      out += drawSideNacPod(nxIn, nyIn, nacH, nacLBase, '');
      out += drawSideNacPod(nxOut, nyOut, nacH, nacLBase, '');
    }
  } else {
    const uwGeom = (ac.isUnderwing && !ac.isHighWing) ? getUnderwingNacGeom(ac, 0.30) : null;
    const isFalconFam = p.startsWith('falcon_');
    const isFalconTriSide = ac.tailType === 'trijet-cruciform';
    const nacH = (uwGeom ? uwGeom.nacVertFt : (ac.nacOD * (isFalconTriSide ? 0.90 : (isFokkerNac ? 1.10 : 1.0)))) * s;
    const nx = ox + ac.nacX * s;
    const isFlushCrownRear = p === 'gulf_g280' || p === 'praetor' || p === 'crj';
    // Photo & reference calibrated:
    // - G550/G600/G700 sit proud of crownY (-0.09*H); G280/Praetor/CRJ sit flush at crownY (-0.01*H, clearing dorsal scoops/shelves!);
    // - ERJ-145 mounts nacelles at +0.02*H (`embraer_erj_135_145.png`);
    // - Falcon trijets (`grid_f900_tail.png`, `photo_f8x_tail.png` VN-A489) mount #1/#3 nacelles horizontally at +0.085*H below S-duct!
    // - Fokker 70/100 (`VH-UQG`) mounts Rolls-Royce Tay horizontally at +0.115*H cleanly beneath the long dorsal fin strake!
    const rearNy = ac.fusH <= 9.2
      ? (crownY + (isRearGTF ? -nacH * 0.10 : (isFalconTriSide ? H * 0.085 : (isFalconFam ? H * 0.04 : (p === 'erj145' ? H * 0.02 : (isFlushCrownRear ? -H * 0.01 : -H * 0.09))))))
      : (crownY + H * (isFokkerNac ? 0.115 : 0.09) - (isRearGTF ? nacH * 0.10 : 0));
    const ny = !ac.isUnderwing
      ? rearNy
      : (ac.isHighWing ? (crownY + H * 0.15) : (bellyY - uwGeom.nacTopAboveBellyFt * s));
    let pyl = '';
    if (!isGhost) {
      if (ac.isHighWing) {
        pyl = `<path d="M ${(nx + nacLBase * 0.25).toFixed(1)} ${(ny + nacH * 0.08).toFixed(1)} L ${(wLE + wChord * 0.15).toFixed(1)} ${(crownY + H * 0.045).toFixed(1)} L ${(wLE + wChord * 0.50).toFixed(1)} ${(crownY + H * 0.048).toFixed(1)} L ${(nx + nacLBase * 0.85).toFixed(1)} ${(ny + nacH * 0.12).toFixed(1)} Z" fill="${theme.surface2}" stroke="${strokeCol}" stroke-width="0.78"/>`;
      } else if (ac.isUnderwing) {
        const pSweepPx = Math.tan((ac.wingSweep * Math.PI) / 180) * uwGeom.dOut * s;
        const pWingLEX = wLE + wChord * 0.16 + pSweepPx;
        const pWingY = bellyY - uwGeom.wingRiseFt * s;
        // Sleek low-profile over-wing aerodynamic pylon strake (`ref_736_crop.png` & `bp_736_crop.png`) drawn behind wing & pod!
        const pyTopY = Math.min(ny - H * 0.012, pWingY - H * 0.015);
        pyl = `<path d="M ${(nx + nacLBase * 0.34).toFixed(1)} ${(ny + nacH * 0.03).toFixed(1)} ` +
          `Q ${(nx + nacLBase * 0.68).toFixed(1)} ${pyTopY.toFixed(1)}, ${(pWingLEX + wChord * 0.08).toFixed(1)} ${(pWingY + H * 0.01).toFixed(1)} ` +
          `L ${(pWingLEX + wChord * 0.22).toFixed(1)} ${(pWingY + H * 0.055).toFixed(1)} ` +
          `L ${(nx + nacLBase * 0.94).toFixed(1)} ${(ny + nacH * 0.24).toFixed(1)} Z" fill="${theme.surface2}" stroke="${strokeCol}" stroke-width="0.82"/>`;
      }
    }
    // +2.0° clockwise = nose-UP / tail-DOWN incidence on classic Gulfstream/717 rear nacelles; Dassault Falcons, Praetor, G280, CRJ, Fokker & modern Gulfstreams mount nacelles horizontally (0°)!
    const rearTilt = (!ac.isUnderwing && !isFalconFam && p !== 'gulf_g7' && p !== 'gulf_g8' && p !== 'gulf_g280' && p !== 'praetor' && p !== 'crj' && p !== 'fokker_70_100') ? 2.0 : 0;
    if (ac.isUnderwing && !ac.isHighWing) {
      out += pyl;
      if (rearWingOverlay) { out += rearWingOverlay; rearWingOverlay = ''; }
      out += drawSideNacPod(nx, ny, nacH, nacLBase, '', ac.id === 'B736', rearTilt);
    } else {
      out += drawSideNacPod(nx, ny, nacH, nacLBase, pyl, ac.id === 'B736', rearTilt);
    }
  }

  // Straight-through tail-mounted #2 engine banjo pod (DC-10 / MD-11) mounted across vertical fin root
  if (isBanjoMount) {
    const bH = ac.nacOD * s;
    const bL = nacLBase * 1.12;
    const bX = finRootLeadX - bL * 0.14;
    const bY = crownY - bH * 0.88;
    out += drawSideNacPod(bX, bY, bH, bL, '');
  }

  // Near-side swept wing & canted winglet on rear-engine jets (physically closer to viewer than rear nacelles)
  if (rearWingOverlay) out += rearWingOverlay;

  // 8. CAD Overlays: Window & Floor Datum Guides
  if (!isGhost && state.layers.datumGuides) {
    out += `<line x1="${(ox + nl * 0.34).toFixed(1)}" y1="${winCY.toFixed(2)}" x2="${(fusTipX - tl * 0.62).toFixed(1)}" y2="${winCY.toFixed(2)}" stroke="#22d3ee" stroke-width="0.75" stroke-dasharray="4,2" opacity="0.85"/>`;
    out += `<line x1="${(ox + nl * 0.72).toFixed(1)}" y1="${floorY.toFixed(2)}" x2="${(fusTipX - tl * 0.62).toFixed(1)}" y2="${floorY.toFixed(2)}" stroke="#10b981" stroke-width="0.7" stroke-dasharray="2,3" opacity="0.75"/>`;
  }

  // 9. CAD Overlay: Nose Profile Callout Badge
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
// 8. TOP-DOWN PLANFORM RENDERER (FLAP LINES, T-TAIL BULLET & TRIJET S-DUCT)
// =========================================================================
function drawTopAircraft(ac, datumX, centerY, s, theme, opts = {}) {
  const isGhost = !!opts.isGhost;
  const ghostColor = opts.ghostColor || '#f59e0b';
  const enableCabinCutaway = !isGhost && !!opts.enableCabinCutaway;
  const showCab = enableCabinCutaway && !!state.layers.showCabin;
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

  // 1. Wings with curved LERX root fillet, true LE sweep, Yehudi break, flap-track canoes & control-surface lines
  const rootC = ac.wingRootChord * s;
  const tipC = ac.wingTipChord * s;
  const halfOutPx = Math.max(8, halfSpan - halfW);
  const tanLETop = Math.tan((ac.wingSweep * Math.PI) / 180) + 0.06 * (rootC - tipC) / halfOutPx;
  const sweepAft = tanLETop * halfOutPx;
  const wLeadX = wingX - rootC * 0.32;
  const wTrailX = wLeadX + rootC;
  const tLeadX = wLeadX + sweepAft;
  const tTrailX = tLeadX + tipC;

  const wingHalf = (dir) => {
    const yRoot = centerY + dir * (halfW * 0.76);
    const yFillet = centerY + dir * (halfW + (halfSpan - halfW) * 0.12);
    const xFilletLE = wLeadX + sweepAft * 0.12;
    const lerxX = wLeadX - (ac.isHighWing ? 0.0 : 2.6) * s;
    const yKink = centerY + dir * (halfW + (halfSpan - halfW) * 0.30);
    const xKinkTrail = wTrailX + (tTrailX - wTrailX) * (ac.isUnderwing ? 0.14 : 0.22);
    const yTip = centerY + dir * halfSpan;
    let wSvg = '';
    if (ac.wingtips === 'raked') {
      const rStart = centerY + dir * (halfSpan * 0.86);
      const rLead = wLeadX + sweepAft * 0.86;
      wSvg += `<path d="M ${lerxX.toFixed(1)} ${yRoot.toFixed(1)} Q ${(wLeadX + 0.5 * s).toFixed(1)} ${yRoot.toFixed(1)}, ${xFilletLE.toFixed(1)} ${yFillet.toFixed(1)} L ${rLead.toFixed(1)} ${rStart.toFixed(1)} Q ${(tLeadX + 2).toFixed(1)} ${(yTip - dir * 2).toFixed(1)}, ${(tLeadX + tipC * 0.85).toFixed(1)} ${yTip.toFixed(1)} L ${(tTrailX + 2.2).toFixed(1)} ${yTip.toFixed(1)} L ${xKinkTrail.toFixed(1)} ${yKink.toFixed(1)} L ${wTrailX.toFixed(1)} ${yRoot.toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${isGhost ? 1.5 : 1.12}" ${isGhost ? 'stroke-dasharray="5,3"' : ''}/>`;
    } else {
      const tipExt = (ac.wingtips === 'blended' || ac.wingtips === 'sharklet' ? 1.5 : 0);
      wSvg += `<path d="M ${lerxX.toFixed(1)} ${yRoot.toFixed(1)} Q ${(wLeadX + 0.5 * s).toFixed(1)} ${yRoot.toFixed(1)}, ${xFilletLE.toFixed(1)} ${yFillet.toFixed(1)} L ${tLeadX.toFixed(1)} ${yTip.toFixed(1)} L ${(tTrailX + tipExt).toFixed(1)} ${yTip.toFixed(1)} L ${xKinkTrail.toFixed(1)} ${yKink.toFixed(1)} L ${wTrailX.toFixed(1)} ${yRoot.toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${isGhost ? 1.5 : 1.12}" ${isGhost ? 'stroke-dasharray="5,3"' : ''}/>`;
    }
    if (!isGhost) {
      // Flap / aileron trailing-edge hinge line (~74% chord) + leading-edge slat line (~12% chord)
      const fRootX = wLeadX + rootC * 0.74;
      const fKinkX = (wLeadX + sweepAft * 0.30) + (xKinkTrail - (wLeadX + sweepAft * 0.30)) * 0.72;
      const fTipX = tLeadX + tipC * 0.72;
      wSvg += `<polyline points="${fRootX.toFixed(1)},${yRoot.toFixed(1)} ${fKinkX.toFixed(1)},${yKink.toFixed(1)} ${fTipX.toFixed(1)},${(yTip - dir * 2).toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-width="0.52" opacity="0.34"/>`;
      // Flap-track fairing canoes protruding cleanly behind trailing edge
      const ftFracs = ac.isUnderwing ? [0.24, 0.44, 0.64] : [0.34, 0.56];
      for (const ff of ftFracs) {
        const yF = centerY + dir * (halfW + (halfSpan - halfW) * ff);
        const xTE = ff <= 0.30
          ? (wTrailX + (xKinkTrail - wTrailX) * (ff / 0.30))
          : (xKinkTrail + (tTrailX - xKinkTrail) * ((ff - 0.30) / 0.70));
        wSvg += `<path d="M ${(xTE - 1.0 * s).toFixed(1)} ${(yF - 0.28 * s).toFixed(1)} L ${(xTE + 1.8 * s).toFixed(1)} ${yF.toFixed(1)} L ${(xTE - 1.0 * s).toFixed(1)} ${(yF + 0.28 * s).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.52" opacity="0.72"/>`;
      }
      if (ac.wingtips && ac.wingtips !== 'none' && ac.wingtips !== 'raked') {
        wSvg += `<line x1="${tLeadX.toFixed(1)}" y1="${yTip.toFixed(1)}" x2="${(tTrailX + 1.4).toFixed(1)}" y2="${yTip.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.6" opacity="0.82"/>`;
      }
    }
    return wSvg;
  };
  out += wingHalf(-1) + wingHalf(1);

  // 2. Sculpted Engine Nacelles & Pylons in Top-Down View (matched aspect ratio + exhaust nozzle)
  const nacW = ac.nacOD * s;
  const isRearGTFTop = !ac.isUnderwing && ac.nacOD >= 7.0;
  const topNacAspect = isRearGTFTop ? 2.05 : (!ac.isUnderwing ? 2.65 : (ac.isHighWing ? 2.18 : 1.82));
  const nacL = nacW * topNacAspect;
  const nacStroke = isGhost ? ghostColor : strokeCol;
  const drawTopNac = (nx, nyCenter) => {
    const y0 = nyCenter - nacW / 2;
    const nozL = nacL * 0.16;
    let nSvg = `<path d="M ${nx.toFixed(1)} ${(y0 + nacW * 0.16).toFixed(1)} Q ${(nx + nacL * 0.06).toFixed(1)} ${y0.toFixed(1)}, ${(nx + nacL * 0.35).toFixed(1)} ${y0.toFixed(1)} C ${(nx + nacL * 0.70).toFixed(1)} ${y0.toFixed(1)}, ${(nx + nacL * 0.90).toFixed(1)} ${(y0 + nacW * 0.10).toFixed(1)}, ${(nx + nacL).toFixed(1)} ${(y0 + nacW * 0.14).toFixed(1)} L ${(nx + nacL).toFixed(1)} ${(y0 + nacW * 0.86).toFixed(1)} C ${(nx + nacL * 0.90).toFixed(1)} ${(y0 + nacW * 0.90).toFixed(1)}, ${(nx + nacL * 0.70).toFixed(1)} ${(y0 + nacW).toFixed(1)}, ${(nx + nacL * 0.35).toFixed(1)} ${(y0 + nacW).toFixed(1)} Q ${(nx + nacL * 0.06).toFixed(1)} ${(y0 + nacW).toFixed(1)}, ${nx.toFixed(1)} ${(y0 + nacW * 0.84).toFixed(1)} Z" fill="${fillCol}" stroke="${nacStroke}" stroke-width="1.15"/>`;
    if (!isGhost) {
      nSvg += `<path d="M ${(nx + nacL).toFixed(1)} ${(y0 + nacW * 0.24).toFixed(1)} L ${(nx + nacL + nozL).toFixed(1)} ${(y0 + nacW * 0.36).toFixed(1)} L ${(nx + nacL + nozL).toFixed(1)} ${(y0 + nacW * 0.64).toFixed(1)} L ${(nx + nacL).toFixed(1)} ${(y0 + nacW * 0.76).toFixed(1)} Z" fill="#64748b" fill-opacity="0.65" stroke="${nacStroke}" stroke-width="0.72"/>`;
    }
    return nSvg;
  };
  if (!ac.isUnderwing) {
    const nx = ox + ac.nacX * s;
    const nyOff = halfW + 0.95 * s;
    if (!isGhost) {
      const pL1 = nx + nacL * 0.18, pT1 = nx + nacL * 0.74;
      const pL2 = nx + nacL * 0.28, pT2 = nx + nacL * 0.80;
      out += `<polygon points="${pL1.toFixed(1)},${centerY.toFixed(1)} ${pL2.toFixed(1)},${(centerY - nyOff).toFixed(1)} ${pT2.toFixed(1)},${(centerY - nyOff).toFixed(1)} ${pT1.toFixed(1)},${centerY.toFixed(1)}" fill="${theme.wingFill}" stroke="${strokeCol}" stroke-width="0.75"/>`;
      out += `<polygon points="${pL1.toFixed(1)},${centerY.toFixed(1)} ${pL2.toFixed(1)},${(centerY + nyOff).toFixed(1)} ${pT2.toFixed(1)},${(centerY + nyOff).toFixed(1)} ${pT1.toFixed(1)},${centerY.toFixed(1)}" fill="${theme.wingFill}" stroke="${strokeCol}" stroke-width="0.75"/>`;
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

  // 3a. Top-Down Cabin Internals Cutaway (hover & Show Cabin toggle)
  if (enableCabinCutaway) {
    const clipId = `clip-t-${ac.id}-${Math.round(centerY)}`;
    const fusD = buildTopFuselagePath(ac, ox, centerY, s);
    const cabTop = buildTopCabinInternals(ac, ox, centerY, s, theme, famCol, chainData);
    out += `<defs><clipPath id="${clipId}"><path d="${fusD}"/></clipPath></defs>`;
    out += `<g clip-path="url(#${clipId})" class="cabin-internals" opacity="${showCab ? 1 : 0}">`;
    out += `<path d="${fusD}" fill="${theme.surface}" fill-opacity="0.94"/>`;
    out += cabTop;
    out += `</g>`;
  }

  // 3b. Centerline #2 Tail Engine Nacelle / Dorsal S-Duct Intake
  if (ac.engLayout === 'wing-trijet') {
    const cNx = fusTipX - ac.finRoot * s - nacL * (ac.centerEngMount === 's-duct' ? 0.25 : 0.10);
    out += drawTopNac(cNx, centerY);
  } else if (ac.tailType === 'trijet-cruciform' && !isGhost) {
    // Falcon trijet long dorsal #2 S-duct intake scoop ahead of vertical fin (falcon_7x.jpg / falcon_8x.jpg)
    const sdX = Math.min(fusTipX - ac.finRoot * s - 3.6 * s, ox + ac.nacX * s - 1.4 * s);
    const sdW = Math.max(2.4, 1.85 * s);
    out += `<path d="M ${sdX.toFixed(1)} ${(centerY - sdW * 0.5).toFixed(1)} L ${(fusTipX + 0.8 * s).toFixed(1)} ${(centerY - sdW * 0.28).toFixed(1)} L ${(fusTipX + 0.8 * s).toFixed(1)} ${(centerY + sdW * 0.28).toFixed(1)} L ${sdX.toFixed(1)} ${(centerY + sdW * 0.5).toFixed(1)} Z" fill="${theme.surface2}" stroke="${strokeCol}" stroke-width="0.78"/>`;
  }

  // 4. Swept Horizontal Tailplane + Elevator Hinge Line + T-Tail Bullet Pod + Airfoil Fin Spine
  const halfHSpan = (ac.hStabSpan / 2) * s;
  const hRootC = (ac.finTip * 1.15) * s;
  const hTipC = hRootC * 0.48;
  const hSweep = halfHSpan * 0.54;
  const hTipTrailX = overallTailX;
  const hTipLeadX = hTipTrailX - hTipC;
  const hRootLeadX = hTipLeadX - hSweep;
  const hRootTrailX = hRootLeadX + hRootC;
  out += `<path d="M ${hRootLeadX.toFixed(1)} ${(centerY - 1.2).toFixed(1)} L ${hTipLeadX.toFixed(1)} ${(centerY - halfHSpan).toFixed(1)} L ${hTipTrailX.toFixed(1)} ${(centerY - halfHSpan).toFixed(1)} L ${hRootTrailX.toFixed(1)} ${(centerY - 1.2).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="1.05" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
  out += `<path d="M ${hRootLeadX.toFixed(1)} ${(centerY + 1.2).toFixed(1)} L ${hTipLeadX.toFixed(1)} ${(centerY + halfHSpan).toFixed(1)} L ${hTipTrailX.toFixed(1)} ${(centerY + halfHSpan).toFixed(1)} L ${hRootTrailX.toFixed(1)} ${(centerY + 1.2).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="1.05" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
  if (!isGhost) {
    out += `<line x1="${(hRootLeadX + hRootC * 0.72).toFixed(1)}" y1="${(centerY - 1.6).toFixed(1)}" x2="${(hTipLeadX + hTipC * 0.70).toFixed(1)}" y2="${(centerY - halfHSpan + 1).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.5" opacity="0.36"/>`;
    out += `<line x1="${(hRootLeadX + hRootC * 0.72).toFixed(1)}" y1="${(centerY + 1.6).toFixed(1)}" x2="${(hTipLeadX + hTipC * 0.70).toFixed(1)}" y2="${(centerY + halfHSpan - 1).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.5" opacity="0.36"/>`;
  }
  if (ac.tailType === 't-tail' && !isGhost) {
    const bLen = hRootC * 1.22;
    const bRx = bLen * 0.5;
    const bRy = Math.max(1.8, 0.72 * s);
    out += `<ellipse cx="${(hRootLeadX + hRootC * 0.38).toFixed(1)}" cy="${centerY.toFixed(1)}" rx="${bRx.toFixed(1)}" ry="${bRy.toFixed(1)}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.88"/>`;
  }
  // Tapered airfoil-teardrop vertical fin spine (realistic CAD look instead of thick colored stroke!)
  const finSpStart = Math.min(fusTipX - ac.finRoot * s - 4.0 * s, hRootLeadX - 2.0 * s);
  const finSpEnd = Math.max(fusTipX, hRootTrailX);
  const finSpMid = finSpStart + (finSpEnd - finSpStart) * 0.36;
  const finSpHalf = Math.max(1.2, 0.55 * s);
  out += `<path d="M ${finSpStart.toFixed(1)} ${centerY.toFixed(1)} Q ${finSpMid.toFixed(1)} ${(centerY - finSpHalf).toFixed(1)}, ${finSpEnd.toFixed(1)} ${centerY.toFixed(1)} Q ${finSpMid.toFixed(1)} ${(centerY + finSpHalf).toFixed(1)}, ${finSpStart.toFixed(1)} ${centerY.toFixed(1)} Z" fill="${isGhost ? 'none' : (theme.livery ? theme.tailColor : famCol)}" stroke="${isGhost ? ghostColor : strokeCol}" stroke-width="0.85"/>`;

  out += `</g>`;
  return { svg: out, halfSpan };
}

// =========================================================================
// 8A. TOP-DOWN CABIN CUTAWAY RENDERER (TRUE ABREAST LAYOUT & 1:1 PITCH)
// =========================================================================
function buildTopCabinInternals(ac, ox, cy, s, theme, accentCol, chainData) {
  const fusLenFt = calcFusLen(ac);
  const halfW = (ac.fusW * s) / 2;
  const cabHalfW = Math.max(4, Math.min(halfW * 0.86, (ac.cabW / 12) * s * 0.5));
  const cockpitWallX = ox + (ac.l1X - 1.3) * s;
  const aftBulkheadFt = fusLenFt - ac.tailLen * 0.52;
  const aftBulkheadX = ox + aftBulkheadFt * s;
  const usableIn = Math.max(40, ac.cabW - 6);

  let out = '';

  // Subtle cabin floor & inner sidewall rails
  out += `<rect x="${cockpitWallX.toFixed(1)}" y="${(cy - cabHalfW).toFixed(1)}" width="${Math.max(0, aftBulkheadX - cockpitWallX).toFixed(1)}" height="${(cabHalfW * 2).toFixed(1)}" fill="${theme.bg}" fill-opacity="0.35"/>`;
  out += `<line x1="${cockpitWallX.toFixed(1)}" y1="${(cy - cabHalfW).toFixed(1)}" x2="${aftBulkheadX.toFixed(1)}" y2="${(cy - cabHalfW).toFixed(1)}" stroke="${theme.muted}" stroke-width="0.6" opacity="0.45"/>`;
  out += `<line x1="${cockpitWallX.toFixed(1)}" y1="${(cy + cabHalfW).toFixed(1)}" x2="${aftBulkheadX.toFixed(1)}" y2="${(cy + cabHalfW).toFixed(1)}" stroke="${theme.muted}" stroke-width="0.6" opacity="0.45"/>`;

  // Cockpit bulkhead, aft pressure bulkhead & dual pilot seats
  out += `<line x1="${cockpitWallX.toFixed(1)}" y1="${(cy - halfW).toFixed(1)}" x2="${cockpitWallX.toFixed(1)}" y2="${(cy + halfW).toFixed(1)}" stroke="${theme.muted}" stroke-width="1.05" opacity="0.72"/>`;
  out += `<path d="M ${aftBulkheadX.toFixed(1)} ${(cy - halfW).toFixed(1)} Q ${(aftBulkheadX + 1.8 * s).toFixed(1)} ${cy.toFixed(1)}, ${aftBulkheadX.toFixed(1)} ${(cy + halfW).toFixed(1)}" fill="none" stroke="${theme.muted}" stroke-width="1.2" opacity="0.75"/>`;
  const pilotX = ox + ac.noseLen * 0.62 * s;
  const pW = Math.max(2.2, 1.5 * s);
  const pH = Math.max(2.0, 1.4 * s);
  const pOff = Math.max(1.8, Math.min(halfW * 0.34, 2.0 * s));
  out += `<rect x="${(pilotX - pW / 2).toFixed(1)}" y="${(cy - pOff - pH / 2).toFixed(1)}" width="${pW.toFixed(1)}" height="${pH.toFixed(1)}" rx="1" fill="${theme.muted}" fill-opacity="0.42" stroke="${theme.muted}" stroke-width="0.6"/>`;
  out += `<rect x="${(pilotX - pW / 2).toFixed(1)}" y="${(cy + pOff - pH / 2).toFixed(1)}" width="${pW.toFixed(1)}" height="${pH.toFixed(1)}" rx="1" fill="${theme.muted}" fill-opacity="0.42" stroke="${theme.muted}" stroke-width="0.6"/>`;

  // Doors & overwing exits along both sides of the cabin
  const midDoors = [];
  let aftDoorFt = null;
  chainData.items.forEach(it => {
    const ix = ox + it.cx * s;
    if (it.isDoor) {
      const dw = Math.max(2.4, ac.doorW * s);
      const dt = Math.max(1.8, halfW - cabHalfW + 0.8);
      out += `<rect x="${(ix - dw / 2).toFixed(1)}" y="${(cy - halfW).toFixed(1)}" width="${dw.toFixed(1)}" height="${dt.toFixed(1)}" fill="#f43f5e" fill-opacity="0.22" stroke="#f43f5e" stroke-width="0.7" stroke-dasharray="1.8,1.5"/>`;
      out += `<rect x="${(ix - dw / 2).toFixed(1)}" y="${(cy + halfW - dt).toFixed(1)}" width="${dw.toFixed(1)}" height="${dt.toFixed(1)}" fill="#f43f5e" fill-opacity="0.22" stroke="#f43f5e" stroke-width="0.7" stroke-dasharray="1.8,1.5"/>`;
      if (it.tok.startsWith('L2')) {
        if (it.cx < chainData.wingCenterFt) midDoors.push(it.cx);
        else aftDoorFt = it.cx;
      }
    } else if (it.tok === 'E') {
      const ew = Math.max(1.8, 1.5 * s);
      out += `<line x1="${(ix - ew / 2).toFixed(1)}" y1="${(cy - halfW + 0.8).toFixed(1)}" x2="${(ix + ew / 2).toFixed(1)}" y2="${(cy - halfW + 0.8).toFixed(1)}" stroke="#f43f5e" stroke-width="1.35"/>`;
      out += `<line x1="${(ix - ew / 2).toFixed(1)}" y1="${(cy + halfW - 0.8).toFixed(1)}" x2="${(ix + ew / 2).toFixed(1)}" y2="${(cy + halfW - 0.8).toFixed(1)}" stroke="#f43f5e" stroke-width="1.35"/>`;
    }
  });

  // Compute seat block & aisle geometry across the cabin width (y axis)
  const calcTopRowGeom = (layoutStr, isPrem) => {
    const blocks = parseLayoutBlocks(layoutStr);
    const aisleCount = Math.max(1, blocks.length - 1);
    const totalSeats = blocks.reduce((acc, n) => acc + n, 0);
    let seatWIn;
    if (isPrem) {
      if (aisleCount >= 2) seatWIn = Math.min(26.0, Math.max(20.0, (usableIn - aisleCount * 20) / totalSeats));
      else if (totalSeats === 2) seatWIn = Math.min(26.5, Math.max(21.0, (usableIn - 22) / 2));
      else if (totalSeats === 3) seatWIn = Math.min(22.5, Math.max(19.0, (usableIn - 19) / 3));
      else seatWIn = Math.min(22.0, Math.max(19.0, (usableIn - 19) / 4));
    } else {
      seatWIn = layoutStr === '1+1' ? 23 : (aisleCount >= 2 ? 17.8 : (ac.cabW >= 108 ? 18.5 : (ac.cabW >= 98 ? 17.8 : 17.2)));
    }
    let aisleIn = Math.max(15, (usableIn - totalSeats * seatWIn) / aisleCount);
    if (totalSeats * seatWIn + aisleCount * aisleIn > usableIn) {
      seatWIn = Math.max(15.5, (usableIn - aisleCount * 15) / totalSeats);
      aisleIn = Math.max(14, (usableIn - totalSeats * seatWIn) / aisleCount);
    }
    const maxPxW = cabHalfW * 1.94;
    const rawRowPx = (totalSeats * seatWIn + aisleCount * aisleIn) / 12 * s;
    const fitScale = rawRowPx > maxPxW ? (maxPxW / rawRowPx) : 1;
    const seatW = (seatWIn / 12) * s * fitScale;
    const aisleW = (aisleIn / 12) * s * fitScale;
    const rowPx = totalSeats * seatW + aisleCount * aisleW;
    const startY = cy - rowPx / 2;
    const blockStarts = [];
    const aisles = [];
    let cur = startY;
    for (let i = 0; i < blocks.length; i++) {
      blockStarts.push(cur);
      cur += blocks[i] * seatW;
      if (i < blocks.length - 1) {
        aisles.push({ y: cur, w: aisleW });
        cur += aisleW;
      }
    }
    return { blocks, blockStarts, aisles, seatW };
  };

  // Draw one top-down seat row (headrest/seatback bar sits aft when facingRight=false, fwd when facingRight=true)
  const drawTopRow = (rowX, g, isPrem, facingRight = false) => {
    const col = isPrem ? '#a855f7' : accentCol;
    const depthPx = Math.max(1.8, (isPrem ? 1.85 : 1.45) * s);
    const backT = Math.max(0.7, depthPx * 0.28);
    const x0 = facingRight ? rowX : (rowX - depthPx);
    const backX = facingRight ? x0 : (rowX - backT);
    const gap = Math.min(0.9, g.seatW * 0.14);
    let rSvg = '';
    g.blocks.forEach((cnt, bi) => {
      for (let i = 0; i < cnt; i++) {
        const sy = g.blockStarts[bi] + i * g.seatW + gap * 0.5;
        const sh = Math.max(1.2, g.seatW - gap);
        rSvg += `<rect x="${x0.toFixed(1)}" y="${sy.toFixed(1)}" width="${depthPx.toFixed(1)}" height="${sh.toFixed(1)}" rx="0.9" fill="${col}" fill-opacity="${isPrem ? 0.52 : 0.38}" stroke="${col}" stroke-width="0.55"/>`;
        rSvg += `<rect x="${backX.toFixed(1)}" y="${sy.toFixed(1)}" width="${backT.toFixed(1)}" height="${sh.toFixed(1)}" rx="0.5" fill="${col}" fill-opacity="${isPrem ? 0.85 : 0.72}"/>`;
      }
    });
    return rSvg;
  };

  const cl = calcCabinLayout(ac);
  const pitchFt = state.seatPitch / 12;
  let seatPositionsFt = [];
  let cabinStartFt = ac.l1X + ac.doorW + 1.2;

  if (ac.isVip) {
    const vipGeom = calcTopRowGeom(ac.layout || '1+1', true);
    const vipSpacing = 4.6;
    const clubPairs = Math.max(2, Math.floor((aftBulkheadFt - cabinStartFt - 5.0) / (vipSpacing * 2)));
    for (let pIdx = 0; pIdx < clubPairs; pIdx++) {
      const x1 = cabinStartFt + pIdx * vipSpacing * 2 + 1.5;
      const x2 = x1 + vipSpacing;
      if (x2 + 1.5 < aftBulkheadFt - 2.0) {
        out += drawTopRow(ox + x1 * s, vipGeom, true, true);
        out += drawTopRow(ox + x2 * s, vipGeom, true, false);
        seatPositionsFt.push(x1, x2);
      }
    }
  } else {
    const yGeom = cl.yRows > 0 ? calcTopRowGeom(ac.layout, false) : null;
    const pGeom = cl.premRows > 0 ? calcTopRowGeom(cl.premLayout, true) : null;
    const seatLimitFt = aftDoorFt ? (aftDoorFt - ac.doorW * 0.65) : (aftBulkheadFt - 0.6);
    const midDoorFt = midDoors.length ? midDoors[0] : null;
    const midGap = midDoorFt ? (ac.doorW + 0.7) : 0;
    const pPitchFt = cl.premPitchIn / 12;
    const hasSplit = cl.premRows > 0 && cl.yRows > 0;
    const dividerFt = hasSplit ? 1.5 : 0;
    const totalSeatSpan = cl.premRows * pPitchFt + dividerFt + cl.yRows * pitchFt + midGap;
    cabinStartFt = Math.max(ac.l1X + ac.doorW * 0.55, Math.min(cabinStartFt, seatLimitFt - totalSeatSpan - 0.5));

    // Faint aisle floor strip(s) along the Economy / main cabin
    const aisleRef = yGeom || pGeom;
    if (aisleRef && aisleRef.aisles.length) {
      const aX1 = ox + (cabinStartFt + 0.2) * s;
      const aX2 = ox + seatLimitFt * s;
      aisleRef.aisles.forEach(a => {
        out += `<rect x="${aX1.toFixed(1)}" y="${a.y.toFixed(1)}" width="${Math.max(0, aX2 - aX1).toFixed(1)}" height="${a.w.toFixed(1)}" fill="${theme.muted}" fill-opacity="0.09"/>`;
      });
    }

    let curFt = cabinStartFt + (cl.premRows > 0 ? 1.8 : 1.4);
    let jumpedMid = false;
    const checkMidDoor = (x) => {
      if (midDoorFt && !jumpedMid && x > midDoorFt - ac.doorW * 0.65) {
        jumpedMid = true;
        return Math.max(x, midDoorFt + ac.doorW * 0.5 + 1.6);
      }
      return x;
    };

    if (pGeom && cl.premRows > 0) {
      const premSeatFt = [];
      const premStartX = ox + (cabinStartFt + 0.1) * s;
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
        out += `<rect x="${premStartX.toFixed(1)}" y="${(cy - cabHalfW + 0.4).toFixed(1)}" width="${Math.max(4, endPx - premStartX).toFixed(1)}" height="${(cabHalfW * 2 - 0.8).toFixed(1)}" fill="#a855f7" fill-opacity="0.09"/>`;
        premSeatFt.forEach(ft => { out += drawTopRow(ox + ft * s, pGeom, true, false); });
        if (hasSplit) {
          pGeom.blocks.forEach((cnt, bi) => {
            const by0 = pGeom.blockStarts[bi];
            const by1 = by0 + cnt * pGeom.seatW;
            out += `<line x1="${endPx.toFixed(1)}" y1="${by0.toFixed(1)}" x2="${endPx.toFixed(1)}" y2="${by1.toFixed(1)}" stroke="#a855f7" stroke-width="1.35" opacity="0.9"/>`;
          });
          curFt = premEndFt + 1.65;
        }
      }
    }

    if (yGeom && cl.yRows > 0) {
      for (let i = 0; i < cl.yRows; i++) {
        curFt = checkMidDoor(curFt);
        if (curFt + 0.6 > seatLimitFt) break;
        out += drawTopRow(ox + curFt * s, yGeom, false, false);
        seatPositionsFt.push(curFt);
        curFt += pitchFt;
      }
    }
  }

  // Aft galley / lavatory block
  if (seatPositionsFt.length > 0) {
    const aftZoneStartFt = aftDoorFt ? (aftDoorFt + ac.doorW * 0.55) : (seatPositionsFt[seatPositionsFt.length - 1] + 1.4);
    const aftZoneStart = ox + aftZoneStartFt * s;
    const aftZoneW = aftBulkheadX - aftZoneStart - 1.2;
    if (aftZoneW > 6) {
      out += `<rect x="${aftZoneStart.toFixed(1)}" y="${(cy - cabHalfW + 0.5).toFixed(1)}" width="${aftZoneW.toFixed(1)}" height="${(cabHalfW * 2 - 1).toFixed(1)}" fill="${theme.muted}" fill-opacity="0.16" stroke="${theme.muted}" stroke-width="0.65" stroke-dasharray="2,2"/>`;
      if (aftZoneW > 24 && cabHalfW > 5.5) {
        out += `<text x="${(aftZoneStart + aftZoneW / 2).toFixed(1)}" y="${(cy + 2.5).toFixed(1)}" fill="${theme.muted}" font-size="6.8" font-family="monospace" text-anchor="middle">LAV/GAL</text>`;
      }
    }
  }

  return out;
}

// =========================================================================
// 8B. SIDE CABIN CUTAWAY RENDERER (1:1 SEAT PITCH COMPARISON & HOVER X-RAY)
// =========================================================================
function buildSideCabinInternals(ac, ox, crownY, bellyY, s, theme, accentCol, chainData, vr) {
  const fusLPx = calcFusLen(ac) * s;
  const H = ac.fusH * s;
  const winCY = crownY + H * vr.winCYRatio;
  const floorY = crownY + H * vr.floorRatio;
  const cabHPx = Math.min((ac.cabH / 12) * s, floorY - crownY - Math.max(1.8, 0.30 * s));
  const ceilY = floorY - cabHPx;
  const fusLenFt = calcFusLen(ac);
  const aftBulkheadFt = fusLenFt - ac.tailLen * 0.52;
  const aftBulkheadX = ox + aftBulkheadFt * s;
  const cockpitWallX = ox + (ac.l1X - 1.3) * s;

  let out = '';

  // Underfloor zone & wingbox carry-through
  const wingLEPx = ox + chainData.wingLE * s;
  const wingTEPx = ox + chainData.wingTE * s;
  out += `<rect x="${ox.toFixed(1)}" y="${floorY.toFixed(1)}" width="${fusLPx.toFixed(1)}" height="${(bellyY - floorY + 2).toFixed(1)}" fill="${theme.bg}" fill-opacity="0.55"/>`;
  out += `<rect x="${wingLEPx.toFixed(1)}" y="${(floorY + 1).toFixed(1)}" width="${Math.max(8, wingTEPx - wingLEPx).toFixed(1)}" height="${Math.max(4, bellyY - floorY - 1).toFixed(1)}" fill="${theme.wingFill}" stroke="${theme.muted}" stroke-width="0.8" opacity="0.7"/>`;
  if (ac.cargoCuFt && (ac.cargoLoc === 'belly' || ac.cargoLoc === 'aft+belly') && (bellyY - floorY) >= 6) {
    const bellyVol = ac.cargoLoc === 'aft+belly' ? (ac.cargoCuFt - (ac.aftCargoCuFt || 0)) : ac.cargoCuFt;
    const bellyH = Math.max(4, bellyY - floorY - 2);
    const fwdX1 = cockpitWallX + 2;
    const fwdW = Math.max(0, wingLEPx - fwdX1 - 3);
    const bTip = `Underfloor Cargo: ${fmtVol(bellyVol)}${ac.cargoLoc === 'aft+belly' ? ` (+ ${fmtVol(ac.aftCargoCuFt)} aft hold)` : ''}`;
    if (fwdW > 14) {
      out += `<rect class="bay-hover" data-hud-title="${ac.name} • Forward Underfloor Hold" data-hud-body="${bTip}" x="${fwdX1.toFixed(1)}" y="${(floorY + 1).toFixed(1)}" width="${fwdW.toFixed(1)}" height="${bellyH.toFixed(1)}" fill="#f59e0b" fill-opacity="0.14" stroke="#f59e0b" stroke-width="0.65" stroke-dasharray="2,2"/>`;
    }
    if (ac.cargoLoc === 'belly') {
      const aftX1 = wingTEPx + 3;
      const aftW = Math.max(0, aftBulkheadX - aftX1 - 4);
      if (aftW > 14) {
        out += `<rect class="bay-hover" data-hud-title="${ac.name} • Aft Underfloor Hold" data-hud-body="${bTip}" x="${aftX1.toFixed(1)}" y="${(floorY + 1).toFixed(1)}" width="${aftW.toFixed(1)}" height="${bellyH.toFixed(1)}" fill="#f59e0b" fill-opacity="0.14" stroke="#f59e0b" stroke-width="0.65" stroke-dasharray="2,2"/>`;
      }
    }
  }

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
    const dir = facingRight ? 1 : -1;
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
      seatSvg += `<line x1="${panFrontX.toFixed(1)}" y1="${(panY + thick * 0.35).toFixed(1)}" x2="${(panFrontX + dir * 0.38 * s).toFixed(1)}" y2="${(floorY - 0.55 * s).toFixed(1)}" stroke="${col}" stroke-width="1.15" opacity="0.8"/>`;
    }
    return seatSvg;
  };

  const cl = calcCabinLayout(ac);
  const pitchFt = state.seatPitch / 12;
  const aftCargoFt = ac.aftCargoFt || 0;
  const aftCargoStartFt = aftBulkheadFt - aftCargoFt;
  const aftCargoStartX = ox + aftCargoStartFt * s;
  const hasAftCons = /Aft Galley\/Lav/i.test(ac.exitsDesc || '');
  const lavGalFt = ac.aftLavFt ?? (hasAftCons ? 6.5 : (ac.maxPax >= 100 ? 5.5 : (ac.maxPax >= 65 ? 4.8 : 4.2)));
  let premSeatFt = [];
  let ySeatFt = [];
  let dividerXFt = null;
  let seatPositionsFt = [];
  let cabinStartFt = ac.l1X + ac.doorW + 1.2;

  if (ac.isVip) {
    const vipSpacing = 4.6;
    const vipLimitFt = aftCargoStartFt - 3.5;
    const clubPairs = Math.max(2, Math.floor((vipLimitFt - cabinStartFt - 1.5) / (vipSpacing * 2)));
    for (let pIdx = 0; pIdx < clubPairs; pIdx++) {
      const x1 = cabinStartFt + pIdx * vipSpacing * 2 + 1.5;
      const x2 = x1 + vipSpacing;
      if (x2 + 1.5 < vipLimitFt) {
        out += drawSeat(ox + x1 * s, true, true);
        out += drawSeat(ox + x2 * s, false, true);
        seatPositionsFt.push(x1, x2);
      }
    }
  } else {
    const seatLimitFt = aftDoorFt ? (aftDoorFt - ac.doorW * 0.65) : (aftCargoStartFt - lavGalFt);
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

  // Aft galley / lavatory block & optional spare (exit/cert-capped) cabin zone
  if (seatPositionsFt.length > 0) {
    const lastSeatEndFt = seatPositionsFt[seatPositionsFt.length - 1] + 1.3;
    const lavStartFt = aftDoorFt
      ? (aftDoorFt + ac.doorW * 0.55)
      : (ac.isVip ? Math.max(lastSeatEndFt, aftCargoStartFt - 4.0) : Math.max(lastSeatEndFt, aftCargoStartFt - lavGalFt));
    const lavEndFt = aftCargoStartFt;

    // Spare cabin space when layout hits maxPax (exit/cert limit) before filling usableCab
    if (!ac.isVip && !aftDoorFt && (lavStartFt - lastSeatEndFt) >= 3.0) {
      const spX = ox + lastSeatEndFt * s;
      const spW = (lavStartFt - lastSeatEndFt) * s - 1;
      const spFt = lavStartFt - lastSeatEndFt;
      const spTip = `Length: ${fmtLen(spFt, 1)} unused ahead of aft lav/galley<br/>Hit ${ac.maxPax}-seat cap before filling cabin; try C/Y, F/Y, or wider pitch.`;
      out += `<rect class="bay-hover" data-hud-title="${ac.name} • Spare Cabin (Exit/Cert Cap)" data-hud-body="${spTip}" x="${spX.toFixed(1)}" y="${(ceilY + 1).toFixed(1)}" width="${spW.toFixed(1)}" height="${(floorY - ceilY - 1).toFixed(1)}" fill="${accentCol}" fill-opacity="0.06" stroke="${accentCol}" stroke-width="0.7" stroke-dasharray="3,3"/>`;
      if (spW > 42) {
        out += `<text x="${(spX + spW / 2).toFixed(1)}" y="${((ceilY + floorY) / 2 + 3).toFixed(1)}" fill="${accentCol}" font-size="7.5" font-family="monospace" text-anchor="middle" opacity="0.8">EXIT CAP</text>`;
      }
    }

    const lavX = ox + lavStartFt * s;
    const lavW = (lavEndFt - lavStartFt) * s - 1.2;
    if (lavW > 8) {
      const lavTip = `Length: ${fmtLen(lavEndFt - lavStartFt, 1)}`;
      out += `<rect class="bay-hover" data-hud-title="${ac.name} • Aft Lavatory / Galley" data-hud-body="${lavTip}" x="${lavX.toFixed(1)}" y="${(ceilY + 1).toFixed(1)}" width="${lavW.toFixed(1)}" height="${(floorY - ceilY - 1).toFixed(1)}" fill="${theme.muted}" fill-opacity="0.14" stroke="${theme.muted}" stroke-width="0.75" stroke-dasharray="2,2"/>`;
      if (lavW > 26) {
        out += `<text x="${(lavX + lavW / 2).toFixed(1)}" y="${((ceilY + floorY) / 2 + 3).toFixed(1)}" fill="${theme.muted}" font-size="8" font-family="monospace" text-anchor="middle">LAV/GAL</text>`;
      }
    }
  }

  // Dedicated Aft Fuselage Cargo / Baggage Compartment (rear-engine RJs, high-wing D328J, VIP jets)
  if (aftCargoFt > 0) {
    const cgW = aftBulkheadX - aftCargoStartX - 1.2;
    if (cgW > 8) {
      const aftVol = ac.aftCargoCuFt || ac.cargoCuFt || 0;
      const cgBody = `Length: ${fmtLen(aftCargoFt, 1)}` +
        (aftVol ? `<br/>Aft Hold Volume: ${fmtVol(aftVol)}` : '') +
        (ac.cargoLoc === 'aft+belly' && ac.cargoCuFt ? `<br/>Total Hold (w/ Belly): ${fmtVol(ac.cargoCuFt)}` : '');
      out += `<line x1="${aftCargoStartX.toFixed(1)}" y1="${ceilY.toFixed(1)}" x2="${aftCargoStartX.toFixed(1)}" y2="${floorY.toFixed(1)}" stroke="#f59e0b" stroke-width="1.1" opacity="0.8"/>`;
      out += `<rect class="bay-hover" data-hud-title="${ac.name} • Aft Fuselage Cargo" data-hud-body="${cgBody}" x="${aftCargoStartX.toFixed(1)}" y="${(ceilY + 1).toFixed(1)}" width="${cgW.toFixed(1)}" height="${(floorY - ceilY - 1).toFixed(1)}" fill="#f59e0b" fill-opacity="0.16" stroke="#f59e0b" stroke-width="0.85" stroke-dasharray="3,2"/>`;
      if (cgW > 24) {
        out += `<text x="${(aftCargoStartX + cgW / 2).toFixed(1)}" y="${((ceilY + floorY) / 2 + 3).toFixed(1)}" fill="#f59e0b" font-size="8" font-weight="600" font-family="monospace" text-anchor="middle">CARGO</text>`;
      }
    }
  }

  // Cabin floor deck line
  out += `<line x1="${(ox + ac.noseLen * 0.30 * s).toFixed(1)}" y1="${floorY.toFixed(1)}" x2="${aftBulkheadX.toFixed(1)}" y2="${floorY.toFixed(1)}" stroke="${theme.fuseStroke}" stroke-width="1.8" opacity="0.9"/>`;

  return { svg: out, cl, floorY, premSeatFt, ySeatFt, fusLenFt };
}

function drawSideCabin(ac, datumX, bellyY, s, theme, accentCol, ghostAc) {
  const chainData = buildCabinChain(ac);
  const vr = getVerticalRatios(ac);
  const L = ac.len * s;
  const fusLPx = calcFusLen(ac) * s;
  const H = ac.fusH * s;
  const crownY = bellyY - H;
  const winCY = crownY + H * vr.winCYRatio;
  const wingCenterPx = chainData.wingCenterFt * s;

  let ox = datumX;
  if (state.align === 'tail') ox = datumX - L;
  else if (state.align === 'wing') ox = datumX - wingCenterPx;

  const fuse = buildSideFuselageAndNose(ac, ox, crownY, s, theme, winCY);
  const clipId = `clip-scab-${ac.id}-${Math.round(bellyY)}`;

  let out = `<g class="ac-clickable" data-id="${ac.id}">`;
  out += `<defs><clipPath id="${clipId}"><path d="${fuse.d}"/></clipPath></defs>`;

  // Optional faint vertical fin silhouette outline behind tailcone for instant type recognition (seated cleanly into sloped tailcone spine)
  const overallTailX = ox + L;
  const finH = Math.min(ac.finAboveCrown * s * 0.42, 42);
  const finRootPx = ac.finRoot * s;
  const sweepDx = Math.tan((ac.finSweep * Math.PI) / 180) * finH;
  const pCab = ac.noseProfile;
  const cabFinOff = ac.tailType === 'conventional'
    ? (pCab === 'ejet' || pCab === 'e195_e2' ? 5.0 : (pCab === 'boeing_737' ? 6.0 : (pCab === 'airbus_a320' || pCab === 'a220' ? 6.4 : 7.5))) * s
    : (ac.tailType === 'trijet-cruciform' ? 2.5 * s : (pCab === 'dornier_328' ? 3.2 * s : (pCab === 'douglas_dc9_717' ? 3.0 * s : 1.2 * s)));
  const finTrailX = Math.min(ox + fusLPx - cabFinOff, overallTailX - 1.5 * s);
  const finLeadX = finTrailX - finRootPx;
  const finSeatY = ac.tailType === 'conventional' ? (crownY + H * 0.04) : Math.max(crownY + 1, fuse.tailTipY - H * 0.05);
  out += `<path d="M ${finLeadX.toFixed(1)} ${(crownY + 0.5).toFixed(1)} L ${(finLeadX + sweepDx).toFixed(1)} ${(crownY - finH).toFixed(1)} L ${(finTrailX + sweepDx * 0.55).toFixed(1)} ${(crownY - finH).toFixed(1)} L ${finTrailX.toFixed(1)} ${finSeatY.toFixed(1)}" fill="none" stroke="${theme.muted}" stroke-width="0.9" stroke-dasharray="3,2" opacity="0.28"/>`;

  // Base cutaway fuselage shell
  out += `<path d="${fuse.d}" fill="${theme.surface}" fill-opacity="0.92" stroke="${accentCol}" stroke-width="1.65"/>`;

  // Clipped interior cutaway details
  const cab = buildSideCabinInternals(ac, ox, crownY, bellyY, s, theme, accentCol, chainData, vr);
  const { cl, floorY, premSeatFt, ySeatFt, fusLenFt } = cab;
  out += `<g clip-path="url(#${clipId})">${cab.svg}${fuse.cockpit}</g>`;

  // Optional dashed ghost fuselage outline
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

  const hdrY = topBoundY - 25;
  const paxSummary = ac.isVip
    ? `VIP Club (${ac.maxPax} pax max)`
    : (cl.premRows > 0 && cl.yRows > 0
      ? `${cl.premPax}${cl.code} (${cl.premLayout} @ ${fmtIn(cl.premPitchIn)}) + ${cl.yPax}Y (${ac.layout} @ ${fmtPitch()}) = ${cl.total} pax`
      : (cl.premRows > 0
        ? `${premSeatFt.length} rows × ${cl.premLayout} = ${cl.premPax}${cl.code} (All-${cl.code} @ ${fmtIn(cl.premPitchIn)})`
        : `${ySeatFt.length} rows × ${ac.layout} = ${cl.total} pax @ ${fmtPitch()}`));
  const cargoFoot = ac.aftCargoFt
    ? ` • Aft Cargo ${fmtLen(ac.aftCargoFt)} (${fmtVol(ac.aftCargoCuFt || ac.cargoCuFt)})`
    : (ac.cargoCuFt ? ` • Belly Cargo ${fmtVol(ac.cargoCuFt)}` : '');
  out += `<text x="${Math.max(18, ox).toFixed(1)}" y="${hdrY.toFixed(1)}" fill="${theme.text}" font-size="12.5" font-weight="700">${ac.name} <tspan fill="${accentCol}" font-size="10.5" font-weight="600" font-family="monospace">• ${paxSummary}</tspan></text>`;
  out += `<text x="${Math.max(18, ox).toFixed(1)}" y="${(botBoundY + 15).toFixed(1)}" fill="${theme.muted}" font-size="9.5" font-family="monospace">Usable Cabin ${fmtLen(ac.usableCab)} • Headroom ${fmtIn(ac.cabH)} • Width ${fmtIn(ac.cabW)}${cargoFoot} • Fus ${fmtLen(fusLenFt)} (${fmtLen(ac.len)} OA)</text>`;

  out += `</g>`;
  return out;
}
