'use strict';

// =========================================================================
// 9. VIEWPORT RENDERER
// =========================================================================
function renderStage() {
  const theme = getActiveTheme();
  const stage = document.getElementById('svgStage');
  const subCtrl = document.getElementById('subControls');
  const presetBar = document.getElementById('presetBar');
  const deltaGrid = document.getElementById('deltaGrid');
  const list = getSortedStageFleet();

  subCtrl.style.display = 'none';
  presetBar.style.display = 'none';
  deltaGrid.style.display = 'none';

  const hdrHint = document.getElementById('headerHint');
  if (hdrHint) {
    hdrHint.textContent = state.view === 'side'
      ? 'Hover an aircraft for cabin internals; hover windows or doors for station details; click for specs.'
      : (state.view === 'top'
        ? 'Hover an aircraft for top-down cabin internals; click any aircraft for specs.'
        : 'Click any aircraft for specs.');
  }

  const stageSub = document.getElementById('stageSub');
  if (stageSub && state.view !== 'side' && state.view !== 'top') {
    stageSub.innerHTML = '';
  }

  const renderShowCabinToggle = (titleTxt) => {
    if (!stageSub) return;
    stageSub.innerHTML = `<label class="stage-cabin-toggle${state.layers.showCabin ? ' active' : ''}" title="${titleTxt}"><input type="checkbox" id="showCabinToggle"${state.layers.showCabin ? ' checked' : ''} /> Show Cabin</label>`;
    const cb = document.getElementById('showCabinToggle');
    if (cb) {
      cb.onchange = () => {
        state.layers.showCabin = cb.checked;
        renderStage();
      };
    }
  };

  if (state.view === 'side') {
    const activeP = QUICK_PRESETS.find(p => p.id === state.activePreset);
    document.getElementById('stageTitle').textContent = activeP ? `Side Profile — ${activeP.label}` : 'Side Profile';
    document.getElementById('stageCount').textContent = `${list.length} Aircraft`;
    renderShowCabinToggle('Show cabin internals for all aircraft in Side Profile');
    if (!list.length) {
      stage.innerHTML = `<div style="padding:56px 24px;text-align:center;color:var(--text-muted);font-size:13px;">No aircraft selected. Click <strong>Show All</strong> or choose a preset in the sidebar.</div>`;
      return;
    }
    const s = state.zoom;
    const maxLenPx = Math.max(...list.map(a => a.len), DATASET.controls.maxScaleLenFt) * s;
    const svgW = Math.max(1260, Math.round(330 + maxLenPx + 125));
    const topPad = 48;

    let curY = topPad;
    const rows = list.map(ac => {
      const hPx = Math.max(162, Math.round(calcTotalH(ac) * s + 68));
      const groundY = curY + hPx - 22;
      const rowTop = curY;
      curY += hPx;
      return { ac, rowTop, hPx, groundY };
    });
    const svgH = curY + 26;
    const datumX = state.align === 'nose' ? 315 : (state.align === 'wing' ? Math.round(315 + maxLenPx * 0.54) : Math.round(svgW - 85));

    let svg = `<svg id="activeSvg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<rect width="${svgW}" height="${svgH}" fill="${theme.bg}"/>`;

    for (let x = 290; x < svgW; x += 25 * s) {
      svg += `<line x1="${x.toFixed(1)}" y1="28" x2="${x.toFixed(1)}" y2="${svgH}" stroke="${theme.grid}" stroke-width="1"/>`;
    }
    svg += `<g transform="translate(315, 14)">
      <line x1="0" y1="6" x2="${(100 * s).toFixed(1)}" y2="6" stroke="${theme.accent}" stroke-width="2"/>
      <line x1="0" y1="1" x2="0" y2="11" stroke="${theme.accent}" stroke-width="2"/>
      <line x1="${(100 * s).toFixed(1)}" y1="1" x2="${(100 * s).toFixed(1)}" y2="11" stroke="${theme.accent}" stroke-width="2"/>
      <text x="${(50 * s).toFixed(1)}" y="3" fill="${theme.muted}" font-size="10" text-anchor="middle" font-family="monospace">100 ft (30.5 m) — ${fmtZoom()}</text>
    </g>`;
    svg += `<line x1="${datumX}" y1="28" x2="${datumX}" y2="${svgH}" stroke="${theme.accent}" stroke-width="1" stroke-dasharray="4,4" opacity="0.55"/>`;

    rows.forEach(({ ac, rowTop, hPx, groundY }) => {
      const isSel = ac.id === state.selectedId;
      const famCol = FAMILY_COLORS[ac.family];
      if (isSel) {
        svg += `<rect x="8" y="${(rowTop + 4).toFixed(1)}" width="${svgW - 16}" height="${(hPx - 8).toFixed(1)}" rx="8" fill="${theme.accent}" fill-opacity="0.07" stroke="${theme.accent}" stroke-width="1" stroke-opacity="0.45"/>`;
      }
      svg += `<g class="ac-side-row">`;
      svg += `<g class="ac-clickable" data-id="${ac.id}" transform="translate(18, ${(groundY - 58).toFixed(1)})">
        <rect x="0" y="-11" width="4" height="48" rx="2" fill="${famCol}"/>
        <text x="12" y="2" fill="${theme.text}" font-size="12.5" font-weight="700">${ac.name} <tspan fill="${theme.muted}" font-size="10" font-weight="500">(${ac.eis})</tspan></text>
        <text x="12" y="17" fill="${theme.muted}" font-size="10.5" font-family="monospace">${fmtLen(ac.len)} L × ${fmtLen(ac.span)} S • H ${fmtLen(calcTotalH(ac))}</text>
        <text x="12" y="31" fill="${theme.muted}" font-size="10" font-family="monospace">${calcPax(ac)} pax (${state.cabinClass === 'Y' || ac.isVip ? ac.layout : calcCabinLayout(ac).summary}) • ${fmtMassK(ac.mtow)} • ${calcRange(ac).toLocaleString()} nm</text>
      </g>`;
      svg += drawSideAircraft(ac, datumX, groundY, s, theme, { enableCabinCutaway: true }).svg;
      svg += `</g>`;
    });

    svg += `</svg>`;
    stage.innerHTML = svg;
  }

  else if (state.view === 'top') {
    document.getElementById('stageTitle').textContent = 'Top-Down Planform';
    document.getElementById('stageCount').textContent = `${list.length} Aircraft`;
    renderShowCabinToggle('Show cabin internals for all aircraft in Top-Down Planform');
    if (!list.length) {
      stage.innerHTML = `<div style="padding:56px 24px;text-align:center;color:var(--text-muted);font-size:13px;">No aircraft selected. Click <strong>Show All</strong> or choose a preset in the sidebar.</div>`;
      return;
    }
    const s = Math.max(1.8, state.zoom * 0.58);
    const maxLenPx = Math.max(...list.map(a => a.len), DATASET.controls.maxScaleLenFt) * s;
    const svgW = Math.max(1180, Math.round(320 + maxLenPx + 120));
    const datumX = state.align === 'nose' ? 305 : (state.align === 'wing' ? Math.round(305 + maxLenPx * 0.54) : Math.round(svgW - 90));

    let curY = 44;
    const rows = list.map(ac => {
      const halfH = Math.max(54, (ac.span * s) / 2 + 22);
      const cy = curY + halfH;
      curY += halfH * 2 + 12;
      return { ac, cy, halfH };
    });
    const svgH = curY + 24;

    let svg = `<svg id="activeSvg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<rect width="${svgW}" height="${svgH}" fill="${theme.bg}"/>`;
    svg += `<line x1="${datumX}" y1="24" x2="${datumX}" y2="${svgH}" stroke="${theme.accent}" stroke-width="1" stroke-dasharray="4,4" opacity="0.55"/>`;

    rows.forEach(({ ac, cy, halfH }) => {
      const famCol = FAMILY_COLORS[ac.family];
      if (ac.id === state.selectedId) {
        svg += `<rect x="8" y="${(cy - halfH + 4).toFixed(1)}" width="${svgW - 16}" height="${(halfH * 2 - 8).toFixed(1)}" rx="8" fill="${theme.accent}" fill-opacity="0.07" stroke="${theme.accent}" stroke-width="1" stroke-opacity="0.45"/>`;
      }
      svg += `<g class="ac-top-row">`;
      svg += `<g class="ac-clickable" data-id="${ac.id}" transform="translate(18, ${(cy - 14).toFixed(1)})">
        <rect x="0" y="-10" width="4" height="36" rx="2" fill="${famCol}"/>
        <text x="12" y="2" fill="${theme.text}" font-size="12" font-weight="700">${ac.name}</text>
        <text x="12" y="16" fill="${theme.muted}" font-size="10.5" font-family="monospace">${fmtLen(ac.len)} L × ${fmtLen(ac.span)} S</text>
        <text x="12" y="29" fill="${theme.muted}" font-size="10" font-family="monospace">Wing ${fmtArea(ac.wArea)}</text>
      </g>`;
      const res = drawTopAircraft(ac, datumX, cy, s, theme, { enableCabinCutaway: true });
      svg += res.svg;
      svg += `</g>`;
      const bx = svgW - 56;
      svg += `<line x1="${bx}" y1="${(cy - res.halfSpan).toFixed(1)}" x2="${bx}" y2="${(cy + res.halfSpan).toFixed(1)}" stroke="${theme.muted}" stroke-width="1" opacity="0.5"/>`;
      svg += `<text x="${bx + 6}" y="${(cy + 3).toFixed(1)}" fill="${theme.muted}" font-size="10" font-family="monospace">${fmtLen(ac.span)}</text>`;
    });

    svg += `</svg>`;
    stage.innerHTML = svg;
  }

  else if (state.view === 'ghost') {
    const isSideCab = state.ghostMode === 'cabin';
    document.getElementById('stageTitle').textContent = isSideCab ? 'Side Cabin Comparison' : 'Ghost Overlay';
    document.getElementById('stageCount').textContent = '2 Aircraft';
    document.getElementById('stageSub').textContent = '';
    subCtrl.style.display = 'flex';
    presetBar.style.display = 'flex';
    deltaGrid.style.display = 'grid';

    const acA = getById(state.compareA);
    const acB = getById(state.compareB);
    const optsHtml = (selId) => FLEET.map(a => `<option value="${a.id}" ${a.id === selId ? 'selected' : ''}>${a.name}</option>`).join('');

    subCtrl.innerHTML = `
      <label style="font-size:11px;color:var(--accent);font-weight:700;">${isSideCab ? 'Top:' : 'Primary (Solid):'}</label>
      <select id="ghostASel">${optsHtml(state.compareA)}</select>
      <label style="font-size:11px;color:#f59e0b;font-weight:700;">${isSideCab ? 'Bottom:' : 'Ghost (Dashed):'}</label>
      <select id="ghostBSel">${optsHtml(state.compareB)}</select>
      ${!isSideCab ? `
      <label style="font-size:11px;color:var(--text-muted);">Opacity:</label>
      <input id="ghostOpRange" type="range" min="0.2" max="1" step="0.05" value="${state.ghostOpacity}" style="width:85px;"/>` : ''}
      <div class="control-pill">
        <button id="ghostSideBtn" class="${state.ghostMode === 'side' ? 'active' : ''}">Side</button>
        <button id="ghostTopBtn" class="${state.ghostMode === 'top' ? 'active' : ''}">Top-Down</button>
        <button id="ghostCabinBtn" class="${state.ghostMode === 'cabin' ? 'active' : ''}">Side Cabin</button>
      </div>
    `;
    presetBar.innerHTML = GHOST_PRESETS.map((p, i) => `<button class="preset-chip" data-preset="${i}">${p.label}</button>`).join('');

    document.getElementById('ghostASel').onchange = (e) => { state.compareA = e.target.value; state.selectedId = e.target.value; renderStage(); renderAnalytics(); };
    document.getElementById('ghostBSel').onchange = (e) => { state.compareB = e.target.value; renderStage(); renderAnalytics(); };
    const opRange = document.getElementById('ghostOpRange');
    if (opRange) {
      opRange.oninput = (e) => {
        state.ghostOpacity = parseFloat(e.target.value);
        stage.querySelectorAll('.ghost-layer').forEach(el => el.setAttribute('opacity', state.ghostOpacity));
      };
    }
    document.getElementById('ghostSideBtn').onclick = () => { state.ghostMode = 'side'; renderStage(); };
    document.getElementById('ghostTopBtn').onclick = () => { state.ghostMode = 'top'; renderStage(); };
    document.getElementById('ghostCabinBtn').onclick = () => { state.ghostMode = 'cabin'; renderStage(); };
    presetBar.querySelectorAll('.preset-chip').forEach(btn => {
      btn.onclick = () => {
        const p = GHOST_PRESETS[parseInt(btn.dataset.preset, 10)];
        state.compareA = p.a; state.compareB = p.b; state.selectedId = p.a;
        renderStage(); renderAnalytics();
      };
    });

    const svgW = 1140;
    const maxLen = Math.max(acA.len, acB.len, DATASET.controls.ghostMinLenFt);
    const maxSpan = Math.max(acA.span, acB.span, 100);
    const maxTotH = Math.max(calcTotalH(acA), calcTotalH(acB), 30);
    const maxFusH = Math.max(acA.fusH, acB.fusH, 10);
    let svgH, s, sideGroundY, topCabY, botCabY;
    if (state.ghostMode === 'side') {
      s = Math.min(state.zoom, 6.4, 940 / maxLen, 250 / maxTotH);
      svgH = Math.max(350, Math.round(maxTotH * s + 95));
      sideGroundY = svgH - 50;
    } else if (state.ghostMode === 'cabin') {
      s = Math.min(Math.max(state.zoom, 3.2), 960 / maxLen);
      const rowGap = Math.max(185, Math.round(maxFusH * s + 96));
      svgH = Math.max(450, rowGap * 2 + 80);
      topCabY = rowGap - 11;
      botCabY = rowGap * 2 + 12;
    } else {
      s = Math.min(4.2, 930 / maxLen, 440 / maxSpan);
      svgH = Math.max(520, Math.round(maxSpan * s + 90));
    }
    const datumX = state.align === 'nose' ? 95 : (state.align === 'wing' ? 570 : 1045);

    let svg = `<svg id="activeSvg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<rect width="${svgW}" height="${svgH}" fill="${theme.bg}"/>`;
    svg += `<line x1="${datumX}" y1="20" x2="${datumX}" y2="${svgH - 14}" stroke="${theme.accent}" stroke-width="1" stroke-dasharray="4,4" opacity="0.55"/>`;
    if (state.ghostMode === 'side') {
      svg += drawSideAircraft(acA, datumX, sideGroundY, s, theme, { isGhost: false }).svg;
      svg += drawSideAircraft(acB, datumX, sideGroundY, s, theme, { isGhost: true, ghostColor: '#f59e0b' }).svg;
    } else if (state.ghostMode === 'cabin') {
      svg += drawSideCabin(acA, datumX, topCabY, s, theme, theme.accent, null);
      svg += drawSideCabin(acB, datumX, botCabY, s, theme, '#f59e0b', null);
    } else {
      svg += drawTopAircraft(acA, datumX, svgH / 2, s, theme, { isGhost: false }).svg;
      svg += drawTopAircraft(acB, datumX, svgH / 2, s, theme, { isGhost: true, ghostColor: '#f59e0b' }).svg;
    }
    svg += `</svg>`;
    stage.innerHTML = svg;

    const fmtD = (v, unit, dec = 1) => `${v >= 0 ? '+' : ''}${v.toFixed(dec)}${unit}`;
    const ecA = calcEconomics(acA), ecB = calcEconomics(acB);
    const fuelPct = ((ecA.blockFuelLb - ecB.blockFuelLb) / ecB.blockFuelLb) * 100;
    const unitA = isDemandView() ? ecA.crpm : ecA.casm;
    const unitB = isDemandView() ? ecB.crpm : ecB.casm;
    const warnA = (ecA.overRange ? ' ⚠' : '') + (ecA.spillPax > 0 ? ` (−${ecA.spillPax})` : '');
    const warnB = (ecB.overRange ? ' ⚠' : '') + (ecB.spillPax > 0 ? ` (−${ecB.spillPax})` : '');
    const cards = [
      { lbl: 'Length Δ', val: fmtLenD(acA.len - acB.len, 1), sub: `${fmtLen(acA.len)} vs ${fmtLen(acB.len)}` },
      { lbl: 'Span Δ', val: fmtLenD(acA.span - acB.span, 1), sub: `${fmtLen(acA.span)} vs ${fmtLen(acB.span)}` },
      { lbl: 'OEW Δ', val: fmtMassKD(acA.oew - acB.oew), sub: `${fmtMassCol(acA.oew)} vs ${fmtMassCol(acB.oew)}` },
      { lbl: 'MTOW Δ', val: fmtMassKD(acA.mtow - acB.mtow), sub: `${fmtMassCol(acA.mtow)} vs ${fmtMassCol(acB.mtow)}` },
      { lbl: 'Range Δ', val: fmtD(ecA.maxRangeNm - ecB.maxRangeNm, ' nm', 0), sub: `${ecA.maxRangeNm.toLocaleString()} vs ${ecB.maxRangeNm.toLocaleString()} nm` },
      { lbl: 'Capacity Δ', val: fmtD(calcPax(acA) - calcPax(acB), ' pax', 0), sub: state.cabinClass === 'Y' ? `${calcPax(acA)} vs ${calcPax(acB)} @ ${fmtPitch()}` : `${calcPax(acA)} (${calcCabinLayout(acA).summary}) vs ${calcPax(acB)} (${calcCabinLayout(acB).summary})` },
      { lbl: `Fuel Δ (${state.stageNm}nm)`, val: `${fmtFuelMassD(ecA.blockFuelLb - ecB.blockFuelLb)} (${fmtD(fuelPct, '%', 1)})`, sub: `${fmtFuelMass(ecA.blockFuelLb)}${ecA.overRange ? ' ⚠' : ''} vs ${fmtFuelMass(ecB.blockFuelLb)}${ecB.overRange ? ' ⚠' : ''}` },
      { lbl: `${fmtCostUnitLbl()} Δ (${fmtLoadTag()})`, val: fmtD(unitA - unitB, '¢', 2), sub: `${unitA.toFixed(2)}¢${warnA} vs ${unitB.toFixed(2)}¢${warnB}` }
    ];
    deltaGrid.innerHTML = cards.map(c => `<div class="delta-card"><div class="d-lbl">${c.lbl}</div><div class="d-val">${c.val}</div><div class="d-sub">${c.sub}</div></div>`).join('');
  }

  else if (state.view === 'cabin') {
    const isFront = state.cabinMode === 'front';
    document.getElementById('stageTitle').textContent = isFront ? 'Front End-On View' : 'Cabin Cross-Sections';
    document.getElementById('stageCount').textContent = '2 Aircraft';
    document.getElementById('stageSub').textContent = '';
    subCtrl.style.display = 'flex';

    const acA = getById(state.compareA);
    const acB = getById(state.compareB);
    const optsHtml = (selId) => FLEET.map(a => `<option value="${a.id}" ${a.id === selId ? 'selected' : ''}>${a.name} (${fmtIn(a.cabW)} • ${a.layout})</option>`).join('');

    subCtrl.innerHTML = `
      <label style="font-size:11px;color:var(--accent);font-weight:700;">Left:</label>
      <select id="cabASel">${optsHtml(state.compareA)}</select>
      <label style="font-size:11px;color:var(--accent-2);font-weight:700;">Right:</label>
      <select id="cabBSel">${optsHtml(state.compareB)}</select>
      <div class="control-pill" style="margin-left:auto;">
        <button id="cabBarrelBtn" class="${!isFront ? 'active' : ''}">Cabin Barrel</button>
        <button id="cabFrontBtn" class="${isFront ? 'active' : ''}">Front End-On</button>
      </div>
    `;
    document.getElementById('cabASel').onchange = (e) => { state.compareA = e.target.value; state.selectedId = e.target.value; renderStage(); renderAnalytics(); };
    document.getElementById('cabBSel').onchange = (e) => { state.compareB = e.target.value; renderStage(); renderAnalytics(); };
    document.getElementById('cabBarrelBtn').onclick = () => { state.cabinMode = 'barrel'; renderStage(); };
    document.getElementById('cabFrontBtn').onclick = () => { state.cabinMode = 'front'; renderStage(); };

    if (isFront) {
      const svgW = 1220, svgH = 380, groundY = 326;
      const maxSpan = Math.max(acA.span, acB.span, 100);
      const maxTotH = Math.max(calcTotalH(acA), calcTotalH(acB), 36);
      const s = Math.min(5.4, 540 / maxSpan, 245 / maxTotH);

      const drawFrontAircraft = (ac, cx) => {
        const famCol = FAMILY_COLORS[ac.family] || theme.accent;
        const finFill = state.layers.livery && theme.livery ? theme.tailColor : famCol;
        const halfW = (ac.fusW * s) / 2;
        const fusH = ac.fusH * s;
        const bellyY = groundY - ac.gearH * s;
        const crownY = bellyY - fusH;
        const cy = bellyY - fusH / 2;
        const halfSpan = (ac.span * s) / 2;
        const finH = ac.finAboveCrown * s;
        const finTopY = crownY - finH;
        const halfHSpan = (ac.hStabSpan * s) / 2;
        const nacR = (ac.nacOD * s) / 2;
        const wheelR = getWheelRadiusFt(ac) * s;

        let g = `<g class="ac-clickable" data-id="${ac.id}">`;

        // 1. Vertical Tail Fin (slightly behind fuselage)
        const finBaseW = Math.max(4, ac.fusW * s * 0.14);
        const finTipW = finBaseW * 0.45;
        g += `<path d="M ${(cx - finBaseW / 2).toFixed(1)} ${(crownY + 2).toFixed(1)} L ${(cx - finTipW / 2).toFixed(1)} ${finTopY.toFixed(1)} L ${(cx + finTipW / 2).toFixed(1)} ${finTopY.toFixed(1)} L ${(cx + finBaseW / 2).toFixed(1)} ${(crownY + 2).toFixed(1)} Z" fill="${finFill}" fill-opacity="0.88" stroke="${theme.fuseStroke}" stroke-width="1.15"/>`;

        // 2. Horizontal Stabilizer (T-tail, Falcon anhedral cruciform, or positive-dihedral conventional)
        let hY = bellyY - fusH * 0.30;
        if (ac.tailType === 't-tail') hY = finTopY + 1.0;
        else if (ac.tailType === 'cruciform' || ac.tailType === 'trijet-cruciform') hY = crownY - finH * (ac.tailType === 'trijet-cruciform' ? 0.30 : 0.35);
        const hDihed = ac.tailType === 't-tail' ? -2.0 : ((ac.tailType === 'cruciform' || ac.tailType === 'trijet-cruciform') ? -6.5 : 5.5);
        const hTipY = hY - Math.tan((hDihed * Math.PI) / 180) * halfHSpan;
        const hThick = Math.max(2.4, 0.78 * s);
        const hSide = (dir) => {
          const xTip = cx + dir * halfHSpan;
          return `<path d="M ${cx.toFixed(1)} ${(hY - hThick * 0.58).toFixed(1)} L ${xTip.toFixed(1)} ${(hTipY - hThick * 0.16).toFixed(1)} L ${xTip.toFixed(1)} ${(hTipY + hThick * 0.24).toFixed(1)} L ${cx.toFixed(1)} ${(hY + hThick * 0.52).toFixed(1)} Z" fill="${theme.fuseFill}" stroke="${theme.fuseStroke}" stroke-width="0.95"/>`;
        };
        g += hSide(-1) + hSide(1);

        // 3. Trijet Dorsal #2 Center Engine Intake (rear-fuselage S-duct OR wing-trijet S-duct / straight-through banjo)
        if (ac.tailType === 'trijet-cruciform' || ac.engLayout === 'wing-trijet') {
          const isBanjo = ac.engLayout === 'wing-trijet' && ac.centerEngMount === 'straight-through';
          const r2 = ac.engLayout === 'wing-trijet' ? (nacR * (isBanjo ? 1.0 : 0.88)) : Math.max(3.5, 1.3 * s);
          const cy2 = crownY - r2 * (isBanjo ? 0.96 : 0.92);
          g += `<circle cx="${cx.toFixed(1)}" cy="${cy2.toFixed(1)}" r="${r2.toFixed(1)}" fill="${theme.surface2}" stroke="${theme.fuseStroke}" stroke-width="1.15"/>`;
          g += `<circle cx="${cx.toFixed(1)}" cy="${cy2.toFixed(1)}" r="${(r2 * 0.74).toFixed(1)}" fill="${theme.winFill}"/>`;
          g += `<circle cx="${cx.toFixed(1)}" cy="${cy2.toFixed(1)}" r="${(r2 * 0.22).toFixed(1)}" fill="${theme.muted}"/>`;
        }

        // 4. Wings with realistic dihedral / anhedral & wingtips
        const wRootY = ac.isHighWing ? (crownY + fusH * 0.12) : (bellyY - fusH * 0.14);
        const dihedDeg = ac.isHighWing ? -2.2 : (ac.isUnderwing ? 5.5 : 3.2);
        const wTipY = wRootY - Math.tan((dihedDeg * Math.PI) / 180) * (halfSpan - halfW * 0.85);
        const wRootT = Math.max(4.5, (ac.isHighWing ? 1.55 : 1.75) * s);
        const wTipT = Math.max(1.8, 0.45 * s);
        const wSide = (dir) => {
          const xR = cx + dir * (halfW * 0.72);
          const xT = cx + dir * halfSpan;
          let sPath = `<path d="M ${xR.toFixed(1)} ${(wRootY - wRootT * 0.55).toFixed(1)} L ${xT.toFixed(1)} ${(wTipY - wTipT * 0.5).toFixed(1)} L ${xT.toFixed(1)} ${(wTipY + wTipT * 0.5).toFixed(1)} L ${xR.toFixed(1)} ${(wRootY + wRootT * 0.5).toFixed(1)} Z" fill="${theme.wingFill}" stroke="${theme.fuseStroke}" stroke-width="1.15"/>`;
          if (ac.wingtips === 'fence') {
            // Iconic Airbus A318/A320 double-sided wingtip fence (above & below wingtip)
            const fUp = 2.4 * s, fDn = 1.4 * s;
            sPath += `<path d="M ${xT.toFixed(1)} ${(wTipY - fUp).toFixed(1)} L ${(xT + dir * 0.8 * s).toFixed(1)} ${(wTipY - wTipT * 0.2).toFixed(1)} L ${xT.toFixed(1)} ${(wTipY + fDn).toFixed(1)} L ${(xT - dir * 0.4 * s).toFixed(1)} ${(wTipY + wTipT * 0.3).toFixed(1)} Z" fill="${theme.fuseFill}" stroke="${theme.fuseStroke}" stroke-width="0.85"/>`;
          } else if (ac.wingtips && ac.wingtips !== 'none' && ac.wingtips !== 'raked') {
            const wlH = (ac.wingtips === 'sharklet' || ac.wingtips === 'blended' ? 4.4 : 3.6) * s;
            const xWL = xT + dir * (1.4 * s);
            sPath += `<path d="M ${xT.toFixed(1)} ${(wTipY - wTipT * 0.4).toFixed(1)} Q ${(xT + dir * 0.5 * s).toFixed(1)} ${(wTipY - wlH * 0.25).toFixed(1)}, ${xWL.toFixed(1)} ${(wTipY - wlH).toFixed(1)} L ${(xWL + dir * 0.6).toFixed(1)} ${(wTipY - wlH).toFixed(1)} Q ${(xT + dir * 0.8 * s).toFixed(1)} ${(wTipY - wlH * 0.22).toFixed(1)}, ${(xT + dir * 0.3).toFixed(1)} ${(wTipY + wTipT * 0.4).toFixed(1)} Z" fill="${theme.fuseFill}" stroke="${theme.fuseStroke}" stroke-width="0.88"/>`;
          }
          return sPath;
        };
        g += wSide(-1) + wSide(1);

        // 5. Landing Gear (main gear tracks + nose gear)
        const mgTrack = Math.max(halfW * 1.15, (ac.isHighWing ? 0.14 : 0.17) * ac.span * s);
        const drawGear = (gx, isMain) => {
          const wr = isMain ? wheelR : wheelR * 0.78;
          const topY = isMain ? (ac.isHighWing ? bellyY - 1 : wRootY + 1) : bellyY - 1;
          const ty = groundY - wr;
          const tw = Math.max(2.6, (isMain ? 0.9 : 0.65) * s);
          return `<line x1="${gx.toFixed(1)}" y1="${topY.toFixed(1)}" x2="${gx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${theme.fuseStroke}" stroke-width="${isMain ? 1.8 : 1.3}"/>` +
            `<rect x="${(gx - tw - 0.8).toFixed(1)}" y="${(groundY - wr * 2).toFixed(1)}" width="${tw.toFixed(1)}" height="${(wr * 2).toFixed(1)}" rx="2" fill="${theme.winFill}" stroke="${theme.fuseStroke}" stroke-width="0.9"/>` +
            `<rect x="${(gx + 0.8).toFixed(1)}" y="${(groundY - wr * 2).toFixed(1)}" width="${tw.toFixed(1)}" height="${(wr * 2).toFixed(1)}" rx="2" fill="${theme.winFill}" stroke="${theme.fuseStroke}" stroke-width="0.9"/>`;
        };
        g += drawGear(cx - mgTrack / 2, true) + drawGear(cx + mgTrack / 2, true) + drawGear(cx, false);

        // 6. Engines (intake lip, fan blades ring, spinner & pylons)
        const isRearGTF = !ac.isUnderwing && ac.nacOD >= 7.0;
        const nacStroke = isRearGTF ? '#f59e0b' : theme.fuseStroke;
        const drawNac = (nx, ny) => {
          if (ac.id === 'B736') {
            // Flattened-bottom CFM56-7B "hamster-pouch" fan cowl
            const rx = nacR * 1.02, ry = nacR * 0.90;
            const cowl = `M ${(nx - rx).toFixed(1)} ${ny.toFixed(1)} C ${(nx - rx).toFixed(1)} ${(ny - ry * 1.05).toFixed(1)}, ${(nx + rx).toFixed(1)} ${(ny - ry * 1.05).toFixed(1)}, ${(nx + rx).toFixed(1)} ${ny.toFixed(1)} C ${(nx + rx).toFixed(1)} ${(ny + ry * 0.88).toFixed(1)}, ${(nx + rx * 0.55).toFixed(1)} ${(ny + ry).toFixed(1)}, ${nx.toFixed(1)} ${(ny + ry).toFixed(1)} C ${(nx - rx * 0.55).toFixed(1)} ${(ny + ry).toFixed(1)}, ${(nx - rx).toFixed(1)} ${(ny + ry * 0.88).toFixed(1)}, ${(nx - rx).toFixed(1)} ${ny.toFixed(1)} Z`;
            return `<path d="${cowl}" fill="${theme.surface2}" stroke="${nacStroke}" stroke-width="1.15"/>` +
              `<ellipse cx="${nx.toFixed(1)}" cy="${(ny - ry * 0.03).toFixed(1)}" rx="${(rx * 0.77).toFixed(1)}" ry="${(ry * 0.76).toFixed(1)}" fill="${theme.winFill}"/>` +
              `<circle cx="${nx.toFixed(1)}" cy="${(ny - ry * 0.03).toFixed(1)}" r="${(ry * 0.22).toFixed(1)}" fill="${theme.muted}"/>`;
          }
          return `<circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="${nacR.toFixed(1)}" fill="${theme.surface2}" stroke="${nacStroke}" stroke-width="${isRearGTF ? 1.45 : 1.15}"/>` +
            `<circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="${(nacR * 0.78).toFixed(1)}" fill="${theme.winFill}"/>` +
            `<circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="${(nacR * 0.22).toFixed(1)}" fill="${theme.muted}"/>`;
        };

        const wingYAt = (dist) => wRootY - Math.tan((dihedDeg * Math.PI) / 180) * Math.max(0, dist - halfW * 0.72);
        if (!ac.isUnderwing) {
          const nOff = halfW + 0.95 * s + nacR;
          const isFalconFr = ac.noseProfile === 'falcon_6x' || ac.noseProfile === 'falcon_8x' || ac.noseProfile === 'falcon_10x';
          const ny = ac.fusH <= 9.2
            ? (crownY + (isRearGTF ? -nacR * 0.24 : (isFalconFr ? fusH * 0.01 : -fusH * 0.03)) + nacR)
            : (crownY + fusH * 0.14 - (isRearGTF ? nacR * 0.28 : 0) + nacR);
          g += `<line x1="${(cx - halfW * 0.85).toFixed(1)}" y1="${ny.toFixed(1)}" x2="${(cx - nOff + nacR * 0.85).toFixed(1)}" y2="${ny.toFixed(1)}" stroke="${theme.fuseStroke}" stroke-width="${Math.max(2.2, 0.62 * s).toFixed(1)}"/>`;
          g += `<line x1="${(cx + halfW * 0.85).toFixed(1)}" y1="${ny.toFixed(1)}" x2="${(cx + nOff - nacR * 0.85).toFixed(1)}" y2="${ny.toFixed(1)}" stroke="${theme.fuseStroke}" stroke-width="${Math.max(2.2, 0.62 * s).toFixed(1)}"/>`;
          g += drawNac(cx - nOff, ny) + drawNac(cx + nOff, ny);
        } else if (ac.engCount === 4) {
          const d1 = halfSpan * 0.34, d2 = halfSpan * 0.58;
          if (ac.isHighWing) {
            const y1 = wingYAt(d1) + nacR * 1.08, y2 = wingYAt(d2) + nacR * 1.08;
            g += drawNac(cx - d1, y1) + drawNac(cx + d1, y1) + drawNac(cx - d2, y2) + drawNac(cx + d2, y2);
          } else {
            const g1 = getUnderwingNacGeom(ac, 0.34), g2 = getUnderwingNacGeom(ac, 0.58);
            const y1 = bellyY - g1.nacTopAboveBellyFt * s + nacR;
            const y2 = bellyY - g2.nacTopAboveBellyFt * s + nacR;
            const pW = Math.max(2.2, 0.65 * s).toFixed(1);
            g += `<line x1="${(cx - d1).toFixed(1)}" y1="${wingYAt(d1).toFixed(1)}" x2="${(cx - d1).toFixed(1)}" y2="${(y1 - nacR * 0.65).toFixed(1)}" stroke="${theme.fuseStroke}" stroke-width="${pW}"/>`;
            g += `<line x1="${(cx + d1).toFixed(1)}" y1="${wingYAt(d1).toFixed(1)}" x2="${(cx + d1).toFixed(1)}" y2="${(y1 - nacR * 0.65).toFixed(1)}" stroke="${theme.fuseStroke}" stroke-width="${pW}"/>`;
            g += `<line x1="${(cx - d2).toFixed(1)}" y1="${wingYAt(d2).toFixed(1)}" x2="${(cx - d2).toFixed(1)}" y2="${(y2 - nacR * 0.65).toFixed(1)}" stroke="${theme.fuseStroke}" stroke-width="${pW}"/>`;
            g += `<line x1="${(cx + d2).toFixed(1)}" y1="${wingYAt(d2).toFixed(1)}" x2="${(cx + d2).toFixed(1)}" y2="${(y2 - nacR * 0.65).toFixed(1)}" stroke="${theme.fuseStroke}" stroke-width="${pW}"/>`;
            g += drawNac(cx - d1, y1) + drawNac(cx + d1, y1) + drawNac(cx - d2, y2) + drawNac(cx + d2, y2);
          }
        } else {
          const d = halfSpan * (ac.isHighWing ? 0.32 : 0.30);
          const uwG = !ac.isHighWing ? getUnderwingNacGeom(ac) : null;
          const nacVertR = uwG ? (uwG.nacVertFt * s * 0.5) : nacR;
          const ny = ac.isHighWing ? (wingYAt(d) + nacR * 1.08) : (bellyY - uwG.nacTopAboveBellyFt * s + nacVertR);
          g += `<line x1="${(cx - d).toFixed(1)}" y1="${wingYAt(d).toFixed(1)}" x2="${(cx - d).toFixed(1)}" y2="${(ny - nacVertR * 0.65).toFixed(1)}" stroke="${theme.fuseStroke}" stroke-width="${Math.max(2.5, 0.7 * s).toFixed(1)}"/>`;
          g += `<line x1="${(cx + d).toFixed(1)}" y1="${wingYAt(d).toFixed(1)}" x2="${(cx + d).toFixed(1)}" y2="${(ny - nacVertR * 0.65).toFixed(1)}" stroke="${theme.fuseStroke}" stroke-width="${Math.max(2.5, 0.7 * s).toFixed(1)}"/>`;
          g += drawNac(cx - d, ny) + drawNac(cx + d, ny);
        }

        // 7. Fuselage Cross-Section (with optional 747 upper hump lobe), Windshield Band & Radome Cap
        g += `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${halfW.toFixed(1)}" ry="${(fusH / 2).toFixed(1)}" fill="${theme.fuseFill}" stroke="${theme.fuseStroke}" stroke-width="1.8"/>`;
        if (ac.hump) {
          const humpH = (ac.hump.riseFt || 5.3) * s;
          const humpRx = halfW * 0.62;
          const humpCY = crownY - humpH * 0.12;
          g += `<ellipse cx="${cx.toFixed(1)}" cy="${humpCY.toFixed(1)}" rx="${humpRx.toFixed(1)}" ry="${(humpH * 0.88).toFixed(1)}" fill="${theme.fuseFill}" stroke="${theme.fuseStroke}" stroke-width="1.6"/>`;
          const wsY = humpCY - humpH * 0.16;
          g += `<path d="M ${(cx - humpRx * 0.72).toFixed(1)} ${wsY.toFixed(1)} Q ${cx.toFixed(1)} ${(wsY - humpH * 0.28).toFixed(1)}, ${(cx + humpRx * 0.72).toFixed(1)} ${wsY.toFixed(1)} Q ${cx.toFixed(1)} ${(wsY + humpH * 0.14).toFixed(1)}, ${(cx - humpRx * 0.72).toFixed(1)} ${wsY.toFixed(1)} Z" fill="${theme.winFill}" stroke="${theme.fuseStroke}" stroke-width="0.7"/>`;
          g += `<circle cx="${cx.toFixed(1)}" cy="${(crownY + fusH * 0.56).toFixed(1)}" r="${(halfW * 0.34).toFixed(1)}" fill="none" stroke="${theme.fuseStroke}" stroke-width="0.7" opacity="0.4"/>`;
        } else {
          const wsFrac = ac.noseProfile === 'airbus_a380' ? 0.44 : 0.28;
          const wsY = crownY + fusH * wsFrac;
          g += `<path d="M ${(cx - halfW * 0.72).toFixed(1)} ${wsY.toFixed(1)} Q ${cx.toFixed(1)} ${(wsY - fusH * 0.14).toFixed(1)}, ${(cx + halfW * 0.72).toFixed(1)} ${wsY.toFixed(1)} Q ${cx.toFixed(1)} ${(wsY + fusH * 0.04).toFixed(1)}, ${(cx - halfW * 0.72).toFixed(1)} ${wsY.toFixed(1)} Z" fill="${theme.winFill}" stroke="${theme.fuseStroke}" stroke-width="0.7"/>`;
          g += `<line x1="${cx.toFixed(1)}" y1="${(wsY - fusH * 0.10).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${(wsY + fusH * 0.02).toFixed(1)}" stroke="${theme.fuseFill}" stroke-width="1.0" opacity="0.85"/>`;
          g += `<circle cx="${cx.toFixed(1)}" cy="${(crownY + fusH * 0.57).toFixed(1)}" r="${(halfW * 0.34).toFixed(1)}" fill="none" stroke="${theme.fuseStroke}" stroke-width="0.7" opacity="0.4"/>`;
        }

        // Labels
        g += `<text x="${cx}" y="28" fill="${theme.text}" font-size="13.5" font-weight="700" text-anchor="middle">${ac.name}</text>`;
        g += `<text x="${cx}" y="46" fill="${theme.muted}" font-size="10.5" font-family="monospace" text-anchor="middle">Span ${fmtLen(ac.span)} • Height ${fmtLen(calcTotalH(ac))} • Fus ${fmtLen(ac.fusW)} × ${fmtLen(ac.fusH)}</text>`;
        g += `<text x="${cx}" y="${svgH - 18}" fill="${theme.muted}" font-size="10" font-family="monospace" text-anchor="middle">${ac.engCount}× ${fmtIn(ac.nacOD * 12)} nacelle • ${ac.layout} (${fmtIn(ac.cabW)} W)</text>`;
        g += `</g>`;
        return g;
      };

      let fSvg = `<svg id="activeSvg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" xmlns="http://www.w3.org/2000/svg">`;
      fSvg += `<rect width="${svgW}" height="${svgH}" fill="${theme.bg}"/>`;
      const maxH = Math.max(DATASET.controls.frontMaxHeightFt || 42, calcTotalH(acA), calcTotalH(acB));
      if (isMetric()) {
        const maxHm = Math.ceil((maxH * FT_TO_M) / 3) * 3;
        const stepM = maxHm > 18 ? 6 : 3;
        for (let hm = 0; hm <= maxHm; hm += stepM) {
          const gy = groundY - (hm / FT_TO_M) * s;
          if (gy > 54) {
            fSvg += `<line x1="46" y1="${gy.toFixed(1)}" x2="${svgW - 24}" y2="${gy.toFixed(1)}" stroke="${hm === 0 ? theme.border : theme.grid}" stroke-width="${hm === 0 ? 1.5 : 1}"/>`;
            fSvg += `<text x="40" y="${(gy + 3).toFixed(1)}" fill="${theme.muted}" font-size="9.5" text-anchor="end" font-family="monospace">${hm} m</text>`;
          }
        }
      } else {
        const stepFt = maxH > 60 ? 20 : 10;
        for (let h = 0; h <= Math.floor(maxH / stepFt) * stepFt; h += stepFt) {
          const gy = groundY - h * s;
          if (gy > 54) {
            fSvg += `<line x1="42" y1="${gy.toFixed(1)}" x2="${svgW - 24}" y2="${gy.toFixed(1)}" stroke="${h === 0 ? theme.border : theme.grid}" stroke-width="${h === 0 ? 1.5 : 1}"/>`;
            fSvg += `<text x="36" y="${(gy + 3).toFixed(1)}" fill="${theme.muted}" font-size="9.5" text-anchor="end" font-family="monospace">${h}'</text>`;
          }
        }
      }
      fSvg += drawFrontAircraft(acA, 325);
      fSvg += drawFrontAircraft(acB, 905);
      fSvg += `</svg>`;
      stage.innerHTML = fSvg;
    } else {

    const maxOutWIn = Math.max(acA.fusW, acB.fusW) * 12;
    const effHIn = (a) => (a.fusH + (a.hump ? (a.hump.riseFt || 5.3) : 0)) * 12;
    const maxOutHIn = Math.max(effHIn(acA), effHIn(acB));
    const svgW = 900, svgH = 380;
    const pxPerIn = Math.min(1.95, 340 / Math.max(170, maxOutWIn), 265 / Math.max(138, maxOutHIn));
    const drawBarrel = (ac, cx, cy) => {
      const clB = calcCabinLayout(ac);
      const hasPrem = !ac.isVip && clB.premRows > 0;
      const hasY = ac.isVip || clB.yRows > 0;
      const isSplit = hasPrem && hasY;
      const cabW = ac.cabW * pxPerIn;
      const outRx = (ac.fusW * 12 * pxPerIn) / 2;
      const outRy = (ac.fusH * 12 * pxPerIn) / 2;
      const humpShiftY = ac.hump ? ((ac.hump.riseFt || 5.3) * 12 * pxPerIn) * 0.42 : 0;
      const mainCy = cy + humpShiftY;
      const vr = getVerticalRatios(ac);
      const floorY = (mainCy - outRy) + (outRy * 2 * vr.floorRatio);
      const famCol = FAMILY_COLORS[ac.family];
      const innerStroke = hasPrem ? '#a855f7' : famCol;

      let b = `<g class="ac-clickable" data-id="${ac.id}">`;
      if (ac.hump && ac.upperDeck) {
        // 747 upper-deck hump lobe fused smoothly atop main-deck barrel
        const uRisePx = (ac.hump.riseFt || 5.3) * 12 * pxPerIn;
        const uCabW0 = ac.upperDeck.cabW || 136;
        const uOutRx = Math.max(outRx * 0.62, (uCabW0 + 24) * pxPerIn * 0.5);
        const uOutRy = uRisePx * 1.02;
        const uCy = mainCy - outRy - uRisePx * 0.10;
        b += `<ellipse cx="${cx}" cy="${uCy.toFixed(1)}" rx="${uOutRx.toFixed(1)}" ry="${uOutRy.toFixed(1)}" fill="${theme.fuseFill}" stroke="${theme.fuseStroke}" stroke-width="2"/>`;
        b += `<ellipse cx="${cx}" cy="${uCy.toFixed(1)}" rx="${(uOutRx - 6).toFixed(1)}" ry="${(uOutRy - 6).toFixed(1)}" fill="${theme.bg}" stroke="${innerStroke}" stroke-width="1.1" stroke-dasharray="3,2"/>`;
      }
      b += `<ellipse cx="${cx}" cy="${mainCy.toFixed(1)}" rx="${outRx.toFixed(1)}" ry="${outRy.toFixed(1)}" fill="${theme.fuseFill}" stroke="${theme.fuseStroke}" stroke-width="2"/>`;
      b += `<ellipse cx="${cx}" cy="${mainCy.toFixed(1)}" rx="${(cabW / 2).toFixed(1)}" ry="${(outRy - 10).toFixed(1)}" fill="${theme.bg}" stroke="${innerStroke}" stroke-width="1.2" stroke-dasharray="3,2"/>`;
      b += `<line x1="${(cx - outRx + 14).toFixed(1)}" y1="${floorY.toFixed(1)}" x2="${(cx + outRx - 14).toFixed(1)}" y2="${floorY.toFixed(1)}" stroke="${theme.fuseStroke}" stroke-width="2.5"/>`;

      // Compute true inner ellipse chord width near lower seat cushion height so window seats clear curved sidewalls
      const inRx = cabW / 2, inRy = outRy - 10;
      const dyFloor = Math.min(inRy * 0.92, Math.abs((floorY - 6) - mainCy));
      const floorChordIn = (2 * inRx * Math.sqrt(Math.max(0.15, 1 - (dyFloor * dyFloor) / (inRy * inRy)))) / pxPerIn;
      const usableIn = Math.min(ac.cabW - 6, floorChordIn + 3.5);

      const calcRowGeom = (layoutStr, isPrem, deckUsableIn = usableIn, deckCabW = ac.cabW) => {
        const blocks = parseLayoutBlocks(layoutStr);
        const aisleCount = Math.max(1, blocks.length - 1);
        const totalSeats = blocks.reduce((s, n) => s + n, 0);
        let seatWIn;
        if (isPrem) {
          if (aisleCount >= 2) seatWIn = Math.min(26.0, Math.max(20.0, (deckUsableIn - aisleCount * 20) / totalSeats));
          else if (totalSeats === 2) seatWIn = Math.min(26.5, Math.max(21.0, (deckUsableIn - 22) / 2));
          else if (totalSeats === 3) seatWIn = Math.min(22.5, Math.max(19.0, (deckUsableIn - 19) / 3));
          else seatWIn = Math.min(22.0, Math.max(19.0, (deckUsableIn - 19) / 4));
        } else {
          seatWIn = layoutStr === '1+1' ? 23 : (aisleCount >= 2 ? 17.8 : (deckCabW >= 108 ? 18.5 : (deckCabW >= 98 ? 17.8 : 17.2)));
        }
        let aisleIn = Math.max(15, (deckUsableIn - totalSeats * seatWIn) / aisleCount);
        if (totalSeats * seatWIn + aisleCount * aisleIn > deckUsableIn) {
          seatWIn = Math.max(16.0, (deckUsableIn - aisleCount * 15) / totalSeats);
          aisleIn = Math.max(15, (deckUsableIn - totalSeats * seatWIn) / aisleCount);
        }
        const seatW = seatWIn * pxPerIn;
        const aisleW = aisleIn * pxPerIn;
        const rowPx = totalSeats * seatW + aisleCount * aisleW;
        const startX = cx - rowPx / 2;
        const blockStarts = [];
        const aisles = [];
        let cursor = startX;
        for (let i = 0; i < blocks.length; i++) {
          blockStarts.push(cursor);
          cursor += blocks[i] * seatW;
          if (i < blocks.length - 1) {
            aisles.push({ left: cursor, right: cursor + aisleW, center: cursor + aisleW / 2 });
            cursor += aisleW;
          }
        }
        const seatHPx = Math.round((isPrem ? 22.5 : 19.5) * pxPerIn);
        return { blocks, aisleCount, aisles, blockStarts, leftN: blocks[0], seatWIn, aisleIn, seatW, aisleW, leftStartX: startX, rightStartX: blockStarts[blocks.length - 1], seatH: seatHPx };
      };

      const drawRow = (g, isPrem, isDashedBg, deckFloorY = floorY) => {
        const col = isPrem ? '#a855f7' : famCol;
        const dashAttr = isDashedBg ? ' stroke-dasharray="4,2.5"' : '';
        const fillOp = isDashedBg ? 0.11 : (isPrem ? 0.34 : 0.30);
        const strokeW = isDashedBg ? 1.35 : (isPrem ? 1.45 : 1.3);
        let sSvg = '';
        const armH = Math.max(5, Math.round(g.seatH * 0.23));
        const armY = deckFloorY - Math.round(g.seatH * 0.39);
        const drawOne = (x) => {
          let out = `<rect x="${(x + 1.2).toFixed(1)}" y="${(deckFloorY - g.seatH).toFixed(1)}" width="${(g.seatW - 2.4).toFixed(1)}" height="${g.seatH}" rx="${isPrem ? 5 : 4}" fill="${col}" fill-opacity="${fillOp}" stroke="${col}" stroke-width="${strokeW}"${dashAttr}/>`;
          if (isPrem && !isDashedBg) {
            out += `<rect x="${(x + g.seatW * 0.18).toFixed(1)}" y="${(deckFloorY - g.seatH - 4).toFixed(1)}" width="${(g.seatW * 0.64).toFixed(1)}" height="5" rx="2.5" fill="${col}" fill-opacity="0.55" stroke="${col}" stroke-width="1"/>`;
            out += `<rect x="${(x + 1.2).toFixed(1)}" y="${armY.toFixed(1)}" width="3" height="${armH}" rx="1.5" fill="${col}" fill-opacity="0.7"/>`;
            out += `<rect x="${(x + g.seatW - 4.2).toFixed(1)}" y="${armY.toFixed(1)}" width="3" height="${armH}" rx="1.5" fill="${col}" fill-opacity="0.7"/>`;
          }
          return out;
        };
        g.blocks.forEach((cnt, bi) => {
          for (let i = 0; i < cnt; i++) sSvg += drawOne(g.blockStarts[bi] + i * g.seatW);
        });
        return sSvg;
      };

      const yGeom = hasY ? calcRowGeom(ac.layout, false) : null;
      const pGeom = hasPrem ? calcRowGeom(clB.premLayout, true) : null;

      // Overhead luggage bins hugging the upper curved cabin liner via exact elliptical arc (commercial airliners)
      const drawArchBins = (refRow, deckCy, deckFloorY, deckInRx, deckInRy, deckCabW, deckCabH) => {
        let bins = '';
        const ceilY = Math.max(deckCy - deckInRy + 2, deckFloorY - deckCabH * pxPerIn);
        const binDrop = (deckCabH >= 80 ? 20.5 : (deckCabH >= 75 ? 18.0 : 15.5)) * pxPerIn;
        const binBotBase = Math.min(deckFloorY - 34 * pxPerIn, ceilY + binDrop);
        const arcRx = deckInRx - 2.2, arcRy = deckInRy - 2.2;
        const yArchAt = (x) => {
          const nx = Math.max(-0.92, Math.min(0.92, (x - cx) / arcRx));
          return deckCy - arcRy * Math.sqrt(Math.max(0.02, 1 - nx * nx));
        };
        const xArchAt = (y, dir) => {
          const ny = Math.max(-0.96, Math.min(0.96, (y - deckCy) / arcRy));
          return cx + dir * arcRx * Math.sqrt(Math.max(0.02, 1 - ny * ny));
        };
        const drawBinAt = (dir, aisleObj, dropScale = 1.0) => {
          const aisleHalfClear = Math.max(10 * pxPerIn, Math.min(13 * pxPerIn, (aisleObj.right - aisleObj.left) * 0.44));
          const rawIn = aisleObj.center + dir * aisleHalfClear;
          const xIn = cx + dir * Math.min(arcRx * 0.66, Math.max(10, dir * (rawIn - cx)));
          const yTopIn = yArchAt(xIn);
          const bBot = Math.max(yTopIn + 10 * pxPerIn * 0.8, ceilY + (binBotBase - ceilY) * dropScale);
          const xOutBot = xArchAt(bBot, dir);
          const spanPx = dir * (xOutBot - xIn);
          if (spanPx < 14) return '';
          const sweepFlag = dir > 0 ? 1 : 0;
          const lipX = xIn + dir * Math.min(7, spanPx * 0.20);
          const d = `M ${xIn.toFixed(1)} ${yTopIn.toFixed(1)} ` +
            `A ${arcRx.toFixed(1)} ${arcRy.toFixed(1)} 0 0 ${sweepFlag} ${xOutBot.toFixed(1)} ${bBot.toFixed(1)} ` +
            `L ${lipX.toFixed(1)} ${(bBot - 1.5).toFixed(1)} ` +
            `Q ${(xIn - dir * 1.5).toFixed(1)} ${(bBot - 4.5).toFixed(1)}, ${xIn.toFixed(1)} ${yTopIn.toFixed(1)} Z`;
          const doorSeam = `<path d="M ${(xIn + dir * 2.4).toFixed(1)} ${(yTopIn + 4).toFixed(1)} Q ${(xIn + dir * 3.5).toFixed(1)} ${(bBot - 5.5).toFixed(1)}, ${(lipX + dir * 3.5).toFixed(1)} ${(bBot - 4.2).toFixed(1)}" fill="none" stroke="${theme.muted}" stroke-width="0.75" opacity="0.6"/>`;
          return `<path d="${d}" fill="${theme.surface2}" fill-opacity="0.65" stroke="${theme.muted}" stroke-width="1.15" opacity="0.9"/>` + doorSeam;
        };

        if (refRow.aisleCount >= 2) {
          const leftAisle = refRow.aisles[0];
          const rightAisle = refRow.aisles[refRow.aisles.length - 1];
          bins += drawBinAt(-1, leftAisle, 1.0);
          bins += drawBinAt(1, rightAisle, 1.0);
          const cHalfClearL = Math.max(10 * pxPerIn, Math.min(13 * pxPerIn, (leftAisle.right - leftAisle.left) * 0.44));
          const cHalfClearR = Math.max(10 * pxPerIn, Math.min(13 * pxPerIn, (rightAisle.right - rightAisle.left) * 0.44));
          const cx1 = leftAisle.center + cHalfClearL;
          const cx2 = rightAisle.center - cHalfClearR;
          if (cx2 - cx1 > 18) {
            const cTop = Math.max(yArchAt(cx) + 4, (yArchAt(cx1) + ceilY) * 0.5);
            const cBot = Math.max(cTop + 14, binBotBase);
            bins += `<rect x="${cx1.toFixed(1)}" y="${cTop.toFixed(1)}" width="${(cx2 - cx1).toFixed(1)}" height="${(cBot - cTop).toFixed(1)}" rx="5" fill="${theme.surface2}" fill-opacity="0.65" stroke="${theme.muted}" stroke-width="1.15" opacity="0.9"/>`;
            bins += `<line x1="${((cx1 + cx2) / 2).toFixed(1)}" y1="${(cTop + 2).toFixed(1)}" x2="${((cx1 + cx2) / 2).toFixed(1)}" y2="${(cBot - 2).toFixed(1)}" stroke="${theme.muted}" stroke-width="0.7" opacity="0.55"/>`;
          }
        } else {
          const onlyAisle = refRow.aisles[0];
          const isNarrowSingleSide = refRow.leftN === 1 && deckCabW < 90;
          if (!isNarrowSingleSide) {
            bins += drawBinAt(-1, onlyAisle, refRow.leftN === 1 ? 0.80 : 1.0);
          }
          bins += drawBinAt(1, onlyAisle, 1.0);
        }
        return bins;
      };

      const isFullDoubleDeck = !ac.hump && !!ac.upperDeck;
      if (!ac.isVip && !isFullDoubleDeck) {
        const refRow = yGeom || calcRowGeom(ac.layout, false);
        b += drawArchBins(refRow, mainCy, floorY, inRx, inRy, ac.cabW, ac.cabH);
      }

      // Looking aft from the nose: Y seats sit behind in dashed outline, C/F seats sit in front in solid fill
      if (yGeom) b += drawRow(yGeom, false, isSplit, floorY);
      if (pGeom) b += drawRow(pGeom, true, false, floorY);

      // Optional Upper-Deck interior (747 hump or A380 full double-deck)
      if (ac.upperDeck) {
        const ud = ac.upperDeck;
        const uCabW = ud.cabW || (ac.hump ? 136 : ac.cabW * 0.84);
        const uCabH = ud.cabH || 82;
        const uLayout = ud.layout || (ac.hump ? '2+2' : '2+4+2');
        const uCl = clB.upper;
        const uHasPrem = !ac.isVip && uCl && uCl.premRows > 0;
        const uHasY = !uCl || uCl.yRows > 0;
        const uSplit = uHasPrem && uHasY;

        let uFloorY, uDeckCy, uInRx, uInRy, uUsableIn;
        if (ac.hump) {
          const uRisePx = (ac.hump.riseFt || 5.3) * 12 * pxPerIn;
          const uOutRx = Math.max(outRx * 0.62, (uCabW + 24) * pxPerIn * 0.5);
          uInRx = uOutRx - 6;
          uInRy = uRisePx * 1.02 - 6;
          uDeckCy = mainCy - outRy - uRisePx * 0.10;
          uFloorY = mainCy - outRy - 2;
          // Cleanly join hump floor across main-deck crown arc
          b += `<rect x="${(cx - uInRx + 4).toFixed(1)}" y="${(uFloorY - 4).toFixed(1)}" width="${(uInRx * 2 - 8).toFixed(1)}" height="5" fill="${theme.bg}"/>`;
          b += `<line x1="${(cx - uInRx + 3).toFixed(1)}" y1="${uFloorY.toFixed(1)}" x2="${(cx + uInRx - 3).toFixed(1)}" y2="${uFloorY.toFixed(1)}" stroke="${theme.fuseStroke}" stroke-width="2.2"/>`;
          const dyU = Math.min(uInRy * 0.88, Math.abs((uFloorY - 4) - uDeckCy));
          const uChordIn = (2 * uInRx * Math.sqrt(Math.max(0.18, 1 - (dyU * dyU) / (uInRy * uInRy)))) / pxPerIn;
          uUsableIn = Math.min(uCabW - 6, uChordIn - 4);
        } else {
          uFloorY = (mainCy - outRy) + (outRy * 2 * 0.42);
          uDeckCy = mainCy;
          uInRx = inRx;
          uInRy = inRy;
          const dyU = Math.min(outRy * 0.92, Math.abs(uFloorY - mainCy));
          const uOuterHalf = outRx * Math.sqrt(Math.max(0.15, 1 - (dyU * dyU) / (outRy * outRy)));
          b += `<line x1="${(cx - uOuterHalf + 8).toFixed(1)}" y1="${uFloorY.toFixed(1)}" x2="${(cx + uOuterHalf - 8).toFixed(1)}" y2="${uFloorY.toFixed(1)}" stroke="${theme.fuseStroke}" stroke-width="2.2"/>`;
          // Main-deck under-ceiling bins neatly tucked below the upper-deck floor on full double-deckers
          if (!ac.isVip && yGeom) {
            const mBinH = Math.max(10, Math.round(14 * pxPerIn));
            const mBinY = uFloorY + 3;
            yGeom.blocks.forEach((cnt, bi) => {
              const bx = yGeom.blockStarts[bi] + 2;
              const bw = cnt * yGeom.seatW - 4;
              if (bw > 14) {
                b += `<rect x="${bx.toFixed(1)}" y="${mBinY.toFixed(1)}" width="${bw.toFixed(1)}" height="${mBinH}" rx="4" fill="${theme.surface2}" fill-opacity="0.6" stroke="${theme.muted}" stroke-width="1" opacity="0.85"/>`;
              }
            });
          }
          const dyUIn = Math.min(inRy * 0.90, Math.abs((uFloorY - 4) - mainCy));
          const uChordIn = (2 * inRx * Math.sqrt(Math.max(0.18, 1 - (dyUIn * dyUIn) / (inRy * inRy)))) / pxPerIn;
          uUsableIn = Math.min(uCabW - 6, uChordIn - 4);
        }
        const uYGeom = uHasY ? calcRowGeom(uLayout, false, uUsableIn, uCabW) : null;
        const uPGeom = uHasPrem ? calcRowGeom(uCl.premLayout, true, uUsableIn, uCabW) : null;
        if (!ac.isVip) {
          b += drawArchBins(uYGeom || uPGeom, uDeckCy, uFloorY, uInRx, uInRy, uCabW, uCabH);
        }
        if (uYGeom) b += drawRow(uYGeom, false, uSplit, uFloorY);
        if (uPGeom) b += drawRow(uPGeom, true, false, uFloorY);
      }

      const barrelCapStr = isSplit
        ? `${clB.premLayout} ${clB.code} / ${ac.layout} Y (dashed) • ${clB.total} pax (${clB.summary})`
        : (hasPrem
          ? `All-${clB.code} ${clB.premLayout} • ${clB.total} pax`
          : `${ac.layout} (${clB.total} pax)`);
      const footStr = isSplit
        ? `Ext ${fmtLen(ac.fusW, 2)}×${fmtLen(ac.fusH, 2)} • ${clB.code}: ${fmtIn(pGeom.seatWIn, 1)} seat • Y: ${fmtIn(yGeom.seatWIn, 1)} seat`
        : `Ext ${fmtLen(ac.fusW, 2)} × ${fmtLen(ac.fusH, 2)} • ${fmtIn((pGeom || yGeom).seatWIn, 1)} seat • ${fmtIn((pGeom || yGeom).aisleIn, 1)} aisle`;

      b += `<text x="${cx}" y="28" fill="${theme.text}" font-size="13.5" font-weight="700" text-anchor="middle">${ac.name}</text>`;
      b += `<text x="${cx}" y="46" fill="${hasPrem ? '#a855f7' : theme.muted}" font-size="10.2" font-family="monospace" text-anchor="middle">${fmtIn(ac.cabW)} W × ${fmtIn(ac.cabH, 1)} H • ${barrelCapStr}</text>`;
      b += `<text x="${cx}" y="${svgH - 16}" fill="${theme.muted}" font-size="9.8" font-family="monospace" text-anchor="middle">${footStr}</text>`;
      b += `</g>`;
      return b;
    };

    stage.innerHTML = `<svg id="activeSvg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${svgW}" height="${svgH}" fill="${theme.bg}"/>
      ${drawBarrel(acA, 235, 200)}
      ${drawBarrel(acB, 665, 200)}
    </svg>`;
    }
  }

  // Wire Click-to-Inspect & Hover HUD Tooltip
  stage.querySelectorAll('.ac-clickable').forEach(el => {
    el.onclick = () => {
      state.selectedId = el.dataset.id;
      state.analyticsTab = 'dossier';
      updateAnalyticsTabButtons();
      renderStage();
      renderAnalytics();
    };
  });

  const hud = document.getElementById('hudTooltip');
  stage.querySelectorAll('.bay-hover').forEach(el => {
    el.addEventListener('mouseenter', (e) => {
      if (el.dataset.hudTitle) {
        hud.innerHTML = `<div class="hud-title">${el.dataset.hudTitle}</div><div>${el.dataset.hudBody || ''}</div>`;
      } else {
        hud.innerHTML = `
          <div class="hud-title">${el.dataset.ac} — ${el.dataset.bay}</div>
          <div>Station: <strong>${isMetric() ? `${(parseFloat(el.dataset.sta) * FT_TO_M).toFixed(1)} m` : `${el.dataset.sta} ft`}</strong></div>
          <div>Clearance: L ${el.dataset.lp} / R ${el.dataset.rp}</div>
        `;
      }
      hud.style.display = 'block';
      moveHud(e);
    });
    el.addEventListener('mousemove', moveHud);
    el.addEventListener('mouseleave', () => { hud.style.display = 'none'; });
  });
}

function moveHud(e) {
  const hud = document.getElementById('hudTooltip');
  hud.style.left = Math.min(window.innerWidth - 280, e.clientX + 14) + 'px';
  hud.style.top = Math.min(window.innerHeight - 125, e.clientY + 14) + 'px';
}

