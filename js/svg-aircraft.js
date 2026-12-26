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
// 7. SIDE PROFILE AIRCRAFT RENDERER
//    (Nose/tail/empennage lofts live in js/svg-noses-tails.js)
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

  // Empennage anchors (seated seamlessly inside upper tailcone — zero T-tail V-notch!)
  const finH = ac.finAboveCrown * s;
  const finTopY = crownY - finH;
  const finRootPx = ac.finRoot * s;
  const finTipPx = ac.finTip * s;
  const sweepDx = Math.tan((ac.finSweep * Math.PI) / 180) * finH;
  const p = ac.noseProfile;

  let finTipTrailX, finTipLeadX, finRootLeadX, finRootTrailX;
  if (ac.tailType === 't-tail') {
    const aftTailOffset = (p === 'bae_146' ? 3.8 : (p === 'douglas_dc9_717' ? 2.6 : 0.8)) * s;
    finTipTrailX = overallTailX - 1.8 * s;
    finTipLeadX = finTipTrailX - finTipPx;
    finRootLeadX = finTipLeadX - sweepDx;
    finRootTrailX = Math.min(fusTipX - aftTailOffset, finRootLeadX + finRootPx);
  } else if (ac.tailType === 'cruciform' || ac.tailType === 'trijet-cruciform') {
    finTipTrailX = overallTailX - 0.8 * s;
    finTipLeadX = finTipTrailX - finTipPx;
    finRootLeadX = finTipLeadX - sweepDx;
    finRootTrailX = Math.min(fusTipX - 1.0 * s, finRootLeadX + finRootPx);
  } else {
    finRootTrailX = fusTipX - 1.8 * s;
    finRootLeadX = finRootTrailX - finRootPx;
    finTipLeadX = finRootLeadX + sweepDx;
    finTipTrailX = finTipLeadX + finTipPx;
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

  // 3. Fuselage Barrel, Lofted Nose & APU Exhaust Port
  out += `<path d="${fuse.d}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${isGhost ? 1.65 : 1.35}" ${isGhost ? 'stroke-dasharray="5,3"' : ''}/>`;
  if (!isGhost) {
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

  // Tail Skid (G9000, G9500, Falcon 80X, Falcon 130X-ER)
  if (!isGhost && ac.tailSkid) {
    const skX = fuse.tailStartX + 1.5 * s;
    out += `<path d="M ${skX.toFixed(1)} ${(bellyY - 0.2).toFixed(1)} L ${(skX + 2.4 * s).toFixed(1)} ${(bellyY + 0.85 * s).toFixed(1)} L ${(skX + 4.0 * s).toFixed(1)} ${(bellyY - 0.4).toFixed(1)}" fill="none" stroke="#f59e0b" stroke-width="1.5"/>`;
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
    out += `<g clip-path="url(#${clipId})">`;
    out += `<rect x="${ox.toFixed(1)}" y="${cTop.toFixed(1)}" width="${fusLPx.toFixed(1)}" height="${(cH * 0.62).toFixed(1)}" fill="${theme.cheat1}" opacity="0.9"/>`;
    out += `<rect x="${ox.toFixed(1)}" y="${(cTop + cH * 0.68).toFixed(1)}" width="${fusLPx.toFixed(1)}" height="${(cH * 0.32).toFixed(1)}" fill="${theme.cheat2}" opacity="0.85"/>`;
    out += `</g>`;
  }

  // Distinct Cockpit Glazing & Nose/Tailcone Details (clipped strictly inside fuselage outline!)
  if (!isGhost) {
    out += `<g clip-path="url(#${clipId})">${fuse.cockpit}${fuse.details}</g>`;
  }

  // 5. UNIFIED CHAIN DOORS, EXITS & AUTHENTIC FAMILY WINDOWS
  const wLE = ox + chainData.wingLE * s;
  const wTE = ox + chainData.wingTE * s;
  const wChord = wTE - wLE;
  const wRootTopY = crownY + H * vr.wingRootTopRatio;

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
  }

  // 6. Crisp CAD Landing Gear calibrated to real 3-view proportions (no clunky boxy gear doors)
  if (!isGhost) {
    const ngX = ox + nl * 0.74;
    const mgX = wingX + 2.2 * s;
    const wheelR = getWheelRadiusFt(ac) * s * 0.86;
    const ngR = wheelR * 0.76;
    const ngTopY = bellyY - H * 0.03;
    const ngCY = groundY - ngR;
    const mgCY = groundY - wheelR;

    // Ground datum line
    out += `<line x1="${(ox - 10).toFixed(1)}" y1="${groundY.toFixed(1)}" x2="${(overallTailX + 10).toFixed(1)}" y2="${groundY.toFixed(1)}" stroke="${theme.border}" stroke-width="1"/>`;

    // Dornier 328JET iconic streamlined belly main-gear sponson pod (dornier_328jet.jpeg)
    if (p === 'dornier_328') {
      const spX1 = ox + (chainData.wingLE - 3.5) * s;
      const spX2 = ox + (chainData.wingTE + 9.0) * s;
      out += `<path d="M ${spX1.toFixed(1)} ${(bellyY - H * 0.04).toFixed(1)} Q ${(spX1 + (spX2 - spX1) * 0.45).toFixed(1)} ${(bellyY + H * 0.18).toFixed(1)}, ${spX2.toFixed(1)} ${(bellyY - H * 0.06).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.95"/>`;
    }

    // Nose Gear: clean oleo strut + thin drag brace + solid tire & rim hub
    out += `<line x1="${ngX.toFixed(1)}" y1="${ngTopY.toFixed(1)}" x2="${ngX.toFixed(1)}" y2="${ngCY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.35"/>`;
    out += `<line x1="${(ngX + 2.2).toFixed(1)}" y1="${ngTopY.toFixed(1)}" x2="${ngX.toFixed(1)}" y2="${(ngTopY + (ngCY - ngTopY) * 0.56).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.8" opacity="0.72"/>`;
    out += `<circle cx="${ngX.toFixed(1)}" cy="${ngCY.toFixed(1)}" r="${ngR.toFixed(1)}" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="1.15"/>`;
    out += `<circle cx="${ngX.toFixed(1)}" cy="${ngCY.toFixed(1)}" r="${(ngR * 0.42).toFixed(1)}" fill="${theme.surface2}" stroke="${strokeCol}" stroke-width="0.7"/>`;

    // Main Gear: clean oleo strut + thin drag brace + tire(s) / bogie truck
    out += `<line x1="${mgX.toFixed(1)}" y1="${bellyY.toFixed(1)}" x2="${mgX.toFixed(1)}" y2="${mgCY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.65"/>`;
    out += `<line x1="${(mgX - 2.6).toFixed(1)}" y1="${bellyY.toFixed(1)}" x2="${mgX.toFixed(1)}" y2="${(bellyY + (mgCY - bellyY) * 0.56).toFixed(1)}" stroke="${strokeCol}" stroke-width="0.9" opacity="0.72"/>`;
    const bogieWheels = ac.mainBogie || 2;
    if (bogieWheels >= 4) {
      const axles = bogieWheels >= 6 ? 3 : 2;
      const bR = wheelR * 0.78;
      const bCY = groundY - bR;
      const spacing = bR * 2.35;
      const startX = mgX - ((axles - 1) * spacing) / 2;
      out += `<line x1="${startX.toFixed(1)}" y1="${bCY.toFixed(1)}" x2="${(startX + (axles - 1) * spacing).toFixed(1)}" y2="${bCY.toFixed(1)}" stroke="${strokeCol}" stroke-width="1.6"/>`;
      for (let i = 0; i < axles; i++) {
        const wx = startX + i * spacing;
        out += `<circle cx="${wx.toFixed(1)}" cy="${bCY.toFixed(1)}" r="${bR.toFixed(1)}" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="1.1"/>`;
        out += `<circle cx="${wx.toFixed(1)}" cy="${bCY.toFixed(1)}" r="${(bR * 0.42).toFixed(1)}" fill="${theme.surface2}" stroke="${strokeCol}" stroke-width="0.7"/>`;
      }
    } else {
      out += `<circle cx="${mgX.toFixed(1)}" cy="${mgCY.toFixed(1)}" r="${wheelR.toFixed(1)}" fill="${theme.winFill}" stroke="${strokeCol}" stroke-width="1.25"/>`;
      out += `<circle cx="${mgX.toFixed(1)}" cy="${mgCY.toFixed(1)}" r="${(wheelR * 0.44).toFixed(1)}" fill="${theme.surface2}" stroke="${strokeCol}" stroke-width="0.75"/>`;
    }

    if (state.layers.tailstrike) {
      out += `<line x1="${mgX.toFixed(1)}" y1="${groundY.toFixed(1)}" x2="${(fuse.tailStartX + tl * 0.10).toFixed(1)}" y2="${bellyY.toFixed(1)}" stroke="#f43f5e" stroke-width="1" stroke-dasharray="3,2" opacity="0.85"/>`;
    }
  }

  // 6b. Orthographic Side-View Wings, Streamlined Belly Fairings & Slender Body-Colored Winglets
  let rearWingOverlay = '';
  if (!isGhost) {
    const fLE = wLE - (ac.isUnderwing ? 5.2 : 6.2) * s;
    const fTE = wTE + (ac.isUnderwing ? 5.6 : 6.0) * s;
    const halfOutFt = (ac.span - ac.fusW) * 0.5;
    const tipSweepPx = Math.tan((ac.wingSweep * Math.PI) / 180) * halfOutFt * s;
    const tipX = wLE + tipSweepPx;
    const tipC = ac.wingTipChord * s;
    const isFalcon10 = p === 'falcon_10x';

    const drawSideWingtip = (tx, ty) => {
      const wt = ac.wingtips || 'none';
      if (wt === 'none') return '';
      if (wt === 'raked') {
        if (!isFalcon10) return '';
        // Falcon 10X: subtle sleek upswept curled raked wingtip (falcon_10x.png)
        const uH = 1.6 * s;
        return `<path d="M ${tx.toFixed(1)} ${ty.toFixed(1)} Q ${(tx + tipC * 0.45).toFixed(1)} ${(ty - uH * 0.4).toFixed(1)}, ${(tx + tipC * 0.95).toFixed(1)} ${(ty - uH).toFixed(1)} L ${(tx + tipC * 1.15).toFixed(1)} ${(ty - uH * 0.85).toFixed(1)} Q ${(tx + tipC * 0.85).toFixed(1)} ${(ty - uH * 0.15).toFixed(1)}, ${(tx + tipC).toFixed(1)} ${(ty + H * 0.02).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.82"/>`;
      }
      if (wt === 'fence') {
        // Airbus A318 iconic double-sided wingtip fence
        const fUp = 2.0 * s, fDn = 1.1 * s;
        return `<path d="M ${tx.toFixed(1)} ${ty.toFixed(1)} L ${(tx + tipC * 0.42).toFixed(1)} ${(ty - fUp).toFixed(1)} L ${(tx + tipC * 0.82).toFixed(1)} ${(ty - fUp * 0.85).toFixed(1)} L ${(tx + tipC * 0.95).toFixed(1)} ${(ty + fDn).toFixed(1)} L ${(tx + tipC * 0.35).toFixed(1)} ${(ty + fDn * 0.85).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.78"/>`;
      }
      if (wt === 'blended' || wt === 'sharklet') {
        // Graceful slender swept-back blended winglet (body-colored, NOT a chunky bright block!)
        const wlH = Math.min(4.8, Math.max(3.2, ac.span * 0.044)) * s;
        return `<path d="M ${(tx - tipC * 0.15).toFixed(1)} ${(ty + H * 0.01).toFixed(1)} Q ${(tx + tipC * 0.35).toFixed(1)} ${(ty - wlH * 0.28).toFixed(1)}, ${(tx + tipC * 0.92).toFixed(1)} ${(ty - wlH).toFixed(1)} L ${(tx + tipC * 1.32).toFixed(1)} ${(ty - wlH).toFixed(1)} Q ${(tx + tipC * 1.05).toFixed(1)} ${(ty - wlH * 0.25).toFixed(1)}, ${(tx + tipC * 0.92).toFixed(1)} ${(ty + H * 0.025).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.84"/>`;
      }
      // Classic slender canted winglet (Gulfstream G-IV/G550/G280, CRJ, E170/190)
      const wlH = Math.min(4.2, Math.max(2.9, ac.span * 0.040)) * s;
      const lean = wt === 'angled' ? 0.88 : 0.72;
      return `<path d="M ${tx.toFixed(1)} ${ty.toFixed(1)} L ${(tx + tipC * lean).toFixed(1)} ${(ty - wlH).toFixed(1)} L ${(tx + tipC * (lean + 0.36)).toFixed(1)} ${(ty - wlH).toFixed(1)} L ${(tx + tipC * 0.95).toFixed(1)} ${(ty + H * 0.025).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.82"/>`;
    };

    if (ac.isHighWing) {
      // Sculpted over-fuselage center wingbox fairing (BAe 146 / Dornier 328JET)
      const hwTopY = crownY - H * (p === 'bae_146' ? 0.14 : 0.08);
      const hwBotY = crownY + H * 0.08;
      const anhedDeg = ac.engCount === 4 ? -2.0 : -0.3;
      const hwRootY = crownY + H * 0.01;
      const hwTipY = hwRootY - Math.tan((anhedDeg * Math.PI) / 180) * halfOutFt * s;
      out += `<path d="M ${fLE.toFixed(1)} ${(crownY + H * 0.04).toFixed(1)} ` +
        `Q ${(wLE + wChord * 0.36).toFixed(1)} ${hwTopY.toFixed(1)}, ${fTE.toFixed(1)} ${(crownY + H * 0.02).toFixed(1)} ` +
        `L ${wTE.toFixed(1)} ${hwBotY.toFixed(1)} L ${wLE.toFixed(1)} ${hwBotY.toFixed(1)} Z" ` +
        `fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.92"/>`;
      out += `<path d="M ${wLE.toFixed(1)} ${hwRootY.toFixed(1)} L ${tipX.toFixed(1)} ${hwTipY.toFixed(1)} L ${(tipX + tipC).toFixed(1)} ${(hwTipY + H * 0.035).toFixed(1)} L ${wTE.toFixed(1)} ${(hwRootY + H * 0.055).toFixed(1)} Z" fill="${theme.wingFill}" fill-opacity="0.72" stroke="${strokeCol}" stroke-width="0.85"/>`;
      out += drawSideWingtip(tipX, hwTipY);
    } else {
      // Long streamlined belly wing-to-body fairing canoe (blending forward & aft along belly!)
      const canoeDepth = H * (ac.isUnderwing ? 0.075 : 0.068);
      out += `<path d="M ${fLE.toFixed(1)} ${(bellyY - H * 0.01).toFixed(1)} ` +
        `Q ${(wLE + wChord * 0.30).toFixed(1)} ${(bellyY - H * 0.12).toFixed(1)}, ${fTE.toFixed(1)} ${(bellyY - H * 0.03).toFixed(1)} ` +
        `Q ${(wLE + wChord * 0.48).toFixed(1)} ${(bellyY + canoeDepth).toFixed(1)}, ${fLE.toFixed(1)} ${(bellyY - H * 0.01).toFixed(1)} Z" ` +
        `fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.90"/>`;
      // Thin, low-slung orthographic swept wing blade (hugs belly fairing realistically!)
      const dihedDeg = ac.isUnderwing ? 3.2 : 1.5;
      const rootRiseFrac = ac.isUnderwing ? 0.06 : 0.035;
      const rootY = bellyY - H * rootRiseFrac;
      const tipY = rootY - Math.tan((dihedDeg * Math.PI) / 180) * halfOutFt * s;
      let wingSvg = `<path d="M ${wLE.toFixed(1)} ${rootY.toFixed(1)} L ${tipX.toFixed(1)} ${tipY.toFixed(1)} L ${(tipX + tipC).toFixed(1)} ${(tipY + H * 0.022).toFixed(1)} L ${wTE.toFixed(1)} ${(rootY + H * 0.042).toFixed(1)} Z" fill="${theme.wingFill}" fill-opacity="0.78" stroke="${strokeCol}" stroke-width="0.84"/>`;
      // Neat subtle flap-track fairing canoes beneath the trailing edge on airliners (737, A318, A220, E-Jet, 717)
      if (ac.isUnderwing || p === 'douglas_dc9_717') {
        const ftFracs = [0.24, 0.46, 0.68];
        for (const ff of ftFracs) {
          const fx = wTE + (tipX + tipC - wTE) * ff;
          const fy = (rootY + H * 0.040) + (tipY + H * 0.022 - (rootY + H * 0.040)) * ff;
          wingSvg += `<path d="M ${(fx - 1.0 * s).toFixed(1)} ${fy.toFixed(1)} L ${(fx + 1.4 * s).toFixed(1)} ${(fy + 0.38 * s).toFixed(1)} L ${(fx + 2.2 * s).toFixed(1)} ${(fy + 0.05 * s).toFixed(1)} Z" fill="${fillCol}" stroke="${strokeCol}" stroke-width="0.58" opacity="0.85"/>`;
        }
      }
      wingSvg += drawSideWingtip(tipX, tipY);
      if (ac.isUnderwing) out += wingSvg;
      else rearWingOverlay = wingSvg;
    }
  }

  // 7. Reference-Calibrated Aerodynamic Turbofan Nacelles & Pylons
  const isRearGTF = !ac.isUnderwing && ac.nacOD >= 7.0;
  const nacFill = isGhost ? 'none' : (isRearGTF ? '#f59e0b' : theme.surface2);
  const nacFillOp = isGhost ? 1 : (isRearGTF ? 0.22 : 1);
  const nacStroke = isGhost ? ghostColor : (isRearGTF ? '#f59e0b' : strokeCol);
  const isLongRear = !ac.isUnderwing && !isRearGTF;
  const isUnderwingHB = ac.isUnderwing && !ac.isHighWing;
  const nacAspect = isRearGTF ? 2.05 : (isLongRear ? (p === 'erj145' || p === 'douglas_dc9_717' ? 2.82 : 2.65) : (ac.isHighWing ? 2.18 : 1.82));
  const nacLBase = (ac.nacOD * s) * nacAspect;

  const drawSideNacPod = (px, py, pH, pL, pylonHtml, isFlatBot = false) => {
    let seg = pylonHtml || '';
    const lipX = px + pL * 0.085;
    const aftTopY = py + pH * (isUnderwingHB ? 0.13 : 0.11);
    const aftBotY = py + pH * (isUnderwingHB ? 0.87 : 0.89);
    const botLeadY = py + pH * (isFlatBot ? 0.90 : 0.85);
    const cowlingD = `M ${px.toFixed(1)} ${(py + pH * 0.14).toFixed(1)} ` +
      `Q ${(px + pL * 0.04).toFixed(1)} ${py.toFixed(1)}, ${(px + pL * 0.34).toFixed(1)} ${py.toFixed(1)} ` +
      `C ${(px + pL * 0.68).toFixed(1)} ${py.toFixed(1)}, ${(px + pL * 0.88).toFixed(1)} ${(aftTopY - pH * 0.025).toFixed(1)}, ${(px + pL).toFixed(1)} ${aftTopY.toFixed(1)} ` +
      `L ${(px + pL).toFixed(1)} ${aftBotY.toFixed(1)} ` +
      `C ${(px + pL * 0.88).toFixed(1)} ${(aftBotY + pH * 0.025).toFixed(1)}, ${(px + pL * 0.68).toFixed(1)} ${(py + pH).toFixed(1)}, ${(px + pL * 0.34).toFixed(1)} ${(py + pH).toFixed(1)} ` +
      `Q ${(px + pL * 0.04).toFixed(1)} ${(py + pH).toFixed(1)}, ${px.toFixed(1)} ${botLeadY.toFixed(1)} Z`;
    seg += `<path d="${cowlingD}" fill="${nacFill}" fill-opacity="${nacFillOp}" stroke="${nacStroke}" stroke-width="${isRearGTF ? 1.35 : 1.10}" ${isGhost ? 'stroke-dasharray="4,2"' : ''}/>`;
    if (!isGhost) {
      // Metallic intake lip ring + subtle cowl split seams
      seg += `<path d="M ${(px + 0.5).toFixed(1)} ${(py + pH * 0.18).toFixed(1)} Q ${(px + pL * 0.025).toFixed(1)} ${(py + pH * 0.50).toFixed(1)}, ${(px + 0.5).toFixed(1)} ${(py + pH * 0.82).toFixed(1)}" fill="none" stroke="${theme.winFill}" stroke-width="1.05" opacity="0.52"/>`;
      seg += `<line x1="${lipX.toFixed(1)}" y1="${(py + pH * 0.03).toFixed(1)}" x2="${lipX.toFixed(1)}" y2="${(py + pH * 0.97).toFixed(1)}" stroke="${nacStroke}" stroke-width="0.82" opacity="0.72"/>`;
      seg += `<line x1="${(px + pL * 0.56).toFixed(1)}" y1="${(py + 0.6).toFixed(1)}" x2="${(px + pL * 0.56).toFixed(1)}" y2="${(py + pH - 0.6).toFixed(1)}" stroke="${nacStroke}" stroke-width="0.58" opacity="0.42"/>`;
      if (isUnderwingHB) {
        // Underwing high-bypass stepped core exhaust sleeve + sharp center plug (737, A318, A220, E-Jet)
        const coreL = pL * 0.24;
        const plugL = pL * 0.16;
        seg += `<path d="M ${(px + pL).toFixed(1)} ${(py + pH * 0.24).toFixed(1)} L ${(px + pL + coreL).toFixed(1)} ${(py + pH * 0.34).toFixed(1)} L ${(px + pL + coreL).toFixed(1)} ${(py + pH * 0.66).toFixed(1)} L ${(px + pL).toFixed(1)} ${(py + pH * 0.76).toFixed(1)} Z" fill="#64748b" fill-opacity="0.72" stroke="${nacStroke}" stroke-width="0.80"/>`;
        seg += `<polygon points="${(px + pL + coreL).toFixed(1)},${(py + pH * 0.40).toFixed(1)} ${(px + pL + coreL + plugL).toFixed(1)},${(py + pH * 0.50).toFixed(1)} ${(px + pL + coreL).toFixed(1)},${(py + pH * 0.60).toFixed(1)}" fill="#94a3b8" opacity="0.82"/>`;
      } else {
        // Sleek tapered rear-mounted / high-wing mixer exhaust nozzle + small center cone
        const nozL = pL * 0.14;
        seg += `<path d="M ${(px + pL).toFixed(1)} ${(py + pH * 0.20).toFixed(1)} L ${(px + pL + nozL).toFixed(1)} ${(py + pH * 0.32).toFixed(1)} L ${(px + pL + nozL).toFixed(1)} ${(py + pH * 0.68).toFixed(1)} L ${(px + pL).toFixed(1)} ${(py + pH * 0.80).toFixed(1)} Z" fill="#64748b" fill-opacity="0.72" stroke="${nacStroke}" stroke-width="0.80"/>`;
        seg += `<polygon points="${(px + pL + nozL).toFixed(1)},${(py + pH * 0.41).toFixed(1)} ${(px + pL + nozL * 1.42).toFixed(1)},${(py + pH * 0.50).toFixed(1)} ${(px + pL + nozL).toFixed(1)},${(py + pH * 0.59).toFixed(1)}" fill="#94a3b8" opacity="0.80"/>`;
      }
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
      const wingYIn = hwRootY + Math.tan((2.0 * Math.PI) / 180) * halfOutIn * s;
      const wingYOut = hwRootY + Math.tan((2.0 * Math.PI) / 180) * halfOutOut * s;
      const nyIn = wingYIn + H * 0.14;
      const nyOut = wingYOut + H * 0.15;
      const mkHwPyl = (px, py, wy, wStart) => isGhost ? '' :
        `<path d="M ${(px + nacLBase * 0.24).toFixed(1)} ${(py + nacH * 0.06).toFixed(1)} L ${wStart.toFixed(1)} ${(wy + H * 0.02).toFixed(1)} L ${(wStart + wChord * 0.34).toFixed(1)} ${(wy + H * 0.04).toFixed(1)} L ${(px + nacLBase * 0.86).toFixed(1)} ${(py + nacH * 0.14).toFixed(1)} Z" fill="${theme.wingFill}" stroke="${strokeCol}" stroke-width="0.78"/>`;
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
        return `<path d="M ${(px + nacLBase * 0.28).toFixed(1)} ${(py + nacH * 0.06).toFixed(1)} L ${pWingLEX.toFixed(1)} ${(pWingY - H * 0.02).toFixed(1)} L ${(pWingLEX + wChord * 0.30).toFixed(1)} ${(pWingY + H * 0.02).toFixed(1)} L ${(px + nacLBase * 0.88).toFixed(1)} ${(py + nacH * 0.18).toFixed(1)} Z" fill="${theme.wingFill}" stroke="${strokeCol}" stroke-width="0.82"/>`;
      };
      out += drawSideNacPod(nxIn, nyIn, nacH, nacLBase, mkPyl(nxIn, nyIn, gIn));
      out += drawSideNacPod(nxOut, nyOut, nacH, nacLBase, mkPyl(nxOut, nyOut, gOut));
    }
  } else {
    const uwGeom = (ac.isUnderwing && !ac.isHighWing) ? getUnderwingNacGeom(ac, 0.30) : null;
    const nacH = (uwGeom ? uwGeom.nacVertFt : ac.nacOD) * s;
    const nx = ox + ac.nacX * s;
    const isFalconFam = p === 'falcon_6x' || p === 'falcon_8x' || p === 'falcon_10x';
    // Real 3-views show bizjet/CRJ/ERJ rear nacelles sit HIGH — top cowl flush with crownY!
    // Wider-barrel airliners (717/C909/Fokker, fusH > 9.2) sit ~14% below crownY.
    const rearNy = ac.fusH <= 9.2
      ? (crownY + (isRearGTF ? -nacH * 0.12 : (isFalconFam ? H * 0.01 : -H * 0.03)))
      : (crownY + H * 0.14 - (isRearGTF ? nacH * 0.14 : 0));
    const ny = !ac.isUnderwing
      ? rearNy
      : (ac.isHighWing ? (crownY + H * 0.18) : (bellyY - uwGeom.nacTopAboveBellyFt * s));
    let pyl = '';
    if (!isGhost) {
      if (ac.isHighWing) {
        pyl = `<path d="M ${(nx + nacLBase * 0.25).toFixed(1)} ${(ny + nacH * 0.08).toFixed(1)} L ${(wLE + wChord * 0.15).toFixed(1)} ${(crownY + H * 0.03).toFixed(1)} L ${(wLE + wChord * 0.50).toFixed(1)} ${(crownY + H * 0.03).toFixed(1)} L ${(nx + nacLBase * 0.85).toFixed(1)} ${(ny + nacH * 0.12).toFixed(1)} Z" fill="${theme.wingFill}" stroke="${strokeCol}" stroke-width="0.78"/>`;
      } else if (ac.isUnderwing) {
        const pSweepPx = Math.tan((ac.wingSweep * Math.PI) / 180) * uwGeom.dOut * s;
        const pWingLEX = wLE + pSweepPx;
        const pWingY = bellyY - uwGeom.wingRiseFt * s;
        pyl = `<path d="M ${(nx + nacLBase * 0.28).toFixed(1)} ${(ny + nacH * 0.06).toFixed(1)} L ${pWingLEX.toFixed(1)} ${(pWingY - H * 0.02).toFixed(1)} L ${(pWingLEX + wChord * 0.34).toFixed(1)} ${(pWingY + H * 0.02).toFixed(1)} L ${(nx + nacLBase * 0.88).toFixed(1)} ${(ny + nacH * 0.18).toFixed(1)} Z" fill="${theme.wingFill}" stroke="${strokeCol}" stroke-width="0.82"/>`;
      }
    }
    out += drawSideNacPod(nx, ny, nacH, nacLBase, pyl, ac.id === 'B736');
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
    out += `<line x1="${(ox + nl * 0.40).toFixed(1)}" y1="${winCY.toFixed(2)}" x2="${(fusTipX - tl * 0.45).toFixed(1)}" y2="${winCY.toFixed(2)}" stroke="#22d3ee" stroke-width="0.75" stroke-dasharray="4,2" opacity="0.85"/>`;
    out += `<line x1="${(ox + nl * 0.80).toFixed(1)}" y1="${floorY.toFixed(2)}" x2="${(fusTipX - tl * 0.55).toFixed(1)}" y2="${floorY.toFixed(2)}" stroke="#10b981" stroke-width="0.7" stroke-dasharray="2,3" opacity="0.75"/>`;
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

  // 1. Wings with curved LERX root fillet, Yehudi break, flap-track canoes & control-surface lines
  const rootC = ac.wingRootChord * s;
  const tipC = ac.wingTipChord * s;
  const sweepAft = Math.tan((ac.wingSweep * Math.PI) / 180) * (halfSpan - halfW);
  const wLeadX = wingX - rootC * 0.44;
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
  const nacStroke = isGhost ? ghostColor : (isRearGTFTop ? '#f59e0b' : strokeCol);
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
  let premSeatFt = [];
  let ySeatFt = [];
  let dividerXFt = null;
  let seatPositionsFt = [];
  let cabinStartFt = ac.l1X + ac.doorW + 1.2;

  if (ac.isVip) {
    const vipSpacing = 4.6;
    const clubPairs = Math.max(2, Math.floor((aftBulkheadFt - cabinStartFt - 5.0) / (vipSpacing * 2)));
    for (let pIdx = 0; pIdx < clubPairs; pIdx++) {
      const x1 = cabinStartFt + pIdx * vipSpacing * 2 + 1.5;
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

  // Aft galley / lavatory block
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

  // Cabin floor deck line & flight deck windows
  out += `<line x1="${(ox + ac.noseLen * 0.30 * s).toFixed(1)}" y1="${floorY.toFixed(1)}" x2="${aftBulkheadX.toFixed(1)}" y2="${floorY.toFixed(1)}" stroke="${theme.fuseStroke}" stroke-width="1.8" opacity="0.9"/>`;
  out += fuse.cockpit;
  out += `</g>`;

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
  out += `<text x="${Math.max(18, ox).toFixed(1)}" y="${hdrY.toFixed(1)}" fill="${theme.text}" font-size="12.5" font-weight="700">${ac.name} <tspan fill="${accentCol}" font-size="10.5" font-weight="600" font-family="monospace">• ${paxSummary}</tspan></text>`;
  out += `<text x="${Math.max(18, ox).toFixed(1)}" y="${(botBoundY + 15).toFixed(1)}" fill="${theme.muted}" font-size="9.5" font-family="monospace">Usable Cabin ${fmtLen(ac.usableCab)} • Headroom ${fmtIn(ac.cabH)} • Width ${fmtIn(ac.cabW)} • Fus ${fmtLen(fusLenFt)} (${fmtLen(ac.len)} OA)</text>`;

  out += `</g>`;
  return out;
}
