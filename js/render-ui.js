'use strict';

// =========================================================================
// 10. SIDEBAR & DOCKED ANALYTICS RENDERERS
// =========================================================================
function renderSidebar() {
  const pGrid = document.getElementById('presetGrid');
  pGrid.innerHTML = QUICK_PRESETS.map(p =>
    `<button class="preset-chip ${state.activePreset === p.id ? 'active' : ''}" data-preset="${p.id}">${p.label}</button>`
  ).join('');
  pGrid.querySelectorAll('.preset-chip').forEach(btn => {
    btn.onclick = () => {
      const p = QUICK_PRESETS.find(x => x.id === btn.dataset.preset);
      state.activePreset = p.id;
      state.activeIds = new Set(p.ids);
      renderSidebar();
      renderStage();
      renderAnalytics();
    };
  });

  const groups = DATASET.groups;
  const fmtName = DATASET.formatSidebarName || (n => n);

  const fList = document.getElementById('fleetList');
  fList.innerHTML = groups.map(g => {
    const items = FLEET.filter(a => a.family === g.k);
    return `<div class="fleet-group-hdr">${g.l} (${items.length})</div>` + items.map(ac => `
      <label class="fleet-item">
        <input type="checkbox" data-acid="${ac.id}" ${state.activeIds.has(ac.id) ? 'checked' : ''} />
        <span class="fleet-dot" style="background:${FAMILY_COLORS[ac.family]};"></span>
        <span>${fmtName(ac.name)}</span>
        <span class="fleet-len">${fmtLen(ac.len)}</span>
      </label>
    `).join('');
  }).join('');

  fList.querySelectorAll('input[data-acid]').forEach(inp => {
    inp.onchange = () => {
      state.activePreset = '';
      if (inp.checked) state.activeIds.add(inp.dataset.acid);
      else state.activeIds.delete(inp.dataset.acid);
      renderSidebar();
      renderStage();
      renderAnalytics();
    };
  });

  const showAllBtn = document.getElementById('showAllBtn');
  const hideAllBtn = document.getElementById('hideAllBtn');
  if (showAllBtn) {
    showAllBtn.onclick = () => {
      state.activePreset = 'all';
      state.activeIds = new Set(FLEET.map(a => a.id));
      renderSidebar();
      renderStage();
      renderAnalytics();
    };
  }
  if (hideAllBtn) {
    hideAllBtn.onclick = () => {
      state.activePreset = '';
      state.activeIds.clear();
      renderSidebar();
      renderStage();
      renderAnalytics();
    };
  }
}

function updateAnalyticsTabButtons() {
  document.querySelectorAll('#analyticsTabs button').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === state.analyticsTab);
  });
}

function renderAnalytics() {
  const body = document.getElementById('analyticsBody');
  const right = document.getElementById('analyticsRight');
  right.innerHTML = '';

  if (state.analyticsTab === 'matrix') {
    const list = sortFleetByKey(getAnalyticsFleet(), state.sortKey, state.sortAsc);

    const cols = [
      { k: 'name', l: 'Model' }, { k: 'eis', l: 'EIS' }, { k: 'len', l: 'Length' },
      { k: 'span', l: 'Span' }, { k: 'totalH', l: 'Height' },
      { k: 'pax', l: `Pax (${fmtCabinModeTag()})` }, { k: 'oew', l: isMetric() ? 'OEW (t)' : 'OEW' }, { k: 'mtow', l: isMetric() ? 'MTOW (t)' : 'MTOW' },
      { k: 'wl', l: isMetric() ? 'W/S (kg/m²)' : 'W/S' }, { k: 'tw', l: 'T/W' }, { k: 'range', l: 'Range' },
      { k: 'blockFuel', l: `Fuel (${state.stageNm}nm)` }, { k: 'casm', l: isDemandView() ? `CRPM (${fmtLoadTag()})` : `CASM (${state.stageNm}nm)` }
    ];

    body.innerHTML = `<div class="table-wrap"><table>
      <thead><tr>${cols.map(c => `<th data-sort="${c.k}">${c.l} ${state.sortKey === c.k ? (state.sortAsc ? '▲' : '▼') : ''}</th>`).join('')}<th>LRC / HSC / Mmo</th></tr></thead>
      <tbody>
        ${list.length ? list.map(ac => {
          const ec = calcEconomics(ac);
          const costVal = isDemandView() ? ec.crpm : ec.casm;
          const isWarn = ec.overRange || ec.spillPax > 0;
          const orStyle = isWarn ? ' style="opacity:0.55;" title="' + (ec.overRange ? 'Stage exceeds calculated range for current scenario' : `Spills ${ec.spillPax} pax (cap ${ec.seats})`) + '"' : '';
          const orTag = (ec.overRange ? ' <span style="color:#f59e0b;font-size:10px;">&gt;R</span>' : '') + (ec.spillPax > 0 ? ` <span style="color:#f59e0b;font-size:10px;">−${ec.spillPax}p</span>` : '');
          return `<tr data-id="${ac.id}" class="${ac.id === state.selectedId ? 'selected-row' : ''}">
          <td style="font-weight:700;"><span class="fleet-dot" style="display:inline-block;margin-right:7px;background:${FAMILY_COLORS[ac.family]};"></span>${ac.name}</td>
          <td class="mono">${ac.eis}</td>
          <td class="mono">${fmtLen(ac.len)}</td>
          <td class="mono">${fmtLen(ac.span)}</td>
          <td class="mono">${fmtLen(calcTotalH(ac))}</td>
          <td class="mono">${state.cabinClass === 'Y' || ac.isVip ? calcPax(ac) : `${calcPax(ac)} <span style="opacity:0.7;font-size:10px;">(${calcCabinLayout(ac).summary})</span>`}</td>
          <td class="mono">${fmtMassCol(ac.oew)}</td>
          <td class="mono">${fmtMassCol(ac.mtow)}</td>
          <td class="mono">${fmtWLNum(calcWL(ac))}</td>
          <td class="mono">${calcTW(ac).toFixed(3)}</td>
          <td class="mono">${ec.maxRangeNm.toLocaleString()} nm</td>
          <td class="mono${ec.missionProfile ? ' flight-path-hover' : ''}" data-id="${ac.id}"${ec.overRange ? ' style="opacity:0.55;cursor:help;"' : (ec.missionProfile ? ' style="cursor:help;"' : '')}>${fmtFuelMass(ec.blockFuelLb)}${ec.overRange ? ' <span style="color:#f59e0b;font-size:10px;">&gt;R</span>' : ''}</td>
          <td class="mono"${orStyle}>${costVal.toFixed(2)}¢${orTag}</td>
          <td class="mono">${fmtSpeeds(ac)}</td>
        </tr>`;
        }).join('') : `<tr><td colspan="${cols.length + 1}" style="text-align:center;color:var(--text-muted);padding:18px;">No aircraft selected. Click Show All or choose a preset in the sidebar.</td></tr>`}
      </tbody>
    </table></div>`;

    body.querySelectorAll('th[data-sort]').forEach(th => {
      th.onclick = () => {
        const k = th.dataset.sort;
        if (state.sortKey === k) state.sortAsc = !state.sortAsc;
        else { state.sortKey = k; state.sortAsc = (k === 'name' || k === 'eis' || LOWER_BETTER_KEYS.has(k)); }
        state.orderSource = 'matrix';
        renderStage();
        renderAnalytics();
      };
    });
    body.querySelectorAll('tbody tr').forEach(tr => {
      tr.onclick = () => {
        state.selectedId = tr.dataset.id;
        state.analyticsTab = 'dossier';
        updateAnalyticsTabButtons();
        renderStage();
        renderAnalytics();
      };
    });
  }

  else if (state.analyticsTab === 'rankings') {
    const unitLbl = fmtCostUnitLbl();
    const unitSfx = isDemandView() ? '¢/RPM' : '¢/ASM';
    const demandNote = (ac) => {
      if (!ac) return '';
      const ec = calcEconomics(ac);
      let s = '';
      if (state.loadMode === 'fixed') s += ec.spillPax > 0 ? ` (cap ${ec.seats})` : ` (${Math.round(ec.effLF * 100)}% LF)`;
      if (ec.overRange) s += ' (>R)';
      return s;
    };
    const metrics = [
      { k: 'casm', l: `${unitLbl} — Total DOC @ ${state.stageNm} nm, ${fmtLoadTag()} (${unitSfx})`, fn: a => { const ec = calcEconomics(a); return isDemandView() ? ec.crpm : ec.casm; }, fmt: (v, ac) => `${v.toFixed(2)} ${unitSfx}${demandNote(ac)}` },
      { k: 'cashCasm', l: `Cash ${unitLbl} — Ex-Lease @ ${state.stageNm} nm, ${fmtLoadTag()} (${unitSfx})`, fn: a => { const ec = calcEconomics(a); return isDemandView() ? ec.cashCrpm : ec.cashCasm; }, fmt: (v, ac) => `${v.toFixed(2)} ${unitSfx}${demandNote(ac)}` },
      { k: 'fuelPerPax', l: `Fuel per Carried Pax @ ${state.stageNm} nm, ${fmtLoadTag()} (${isMetric() ? 'kg' : 'lb'}/pax)`, fn: a => calcEconomics(a).fuelPerPaxLb, fmt: (v, ac) => `${isMetric() ? (v * LB_TO_KG).toFixed(1) + ' kg' : v.toFixed(1) + ' lb'}/pax${demandNote(ac)}` },
      { k: 'blockFuel', l: `Block Fuel @ ${state.stageNm} nm, ${fmtLoadTag()} (${isMetric() ? 'kg' : 'lb'})`, fn: a => calcEconomics(a).blockFuelLb, fmt: (v, ac) => `${fmtFuelMass(v)}${ac && state.stageNm > calcRange(ac) ? ' (>R)' : ''}` },
      { k: 'tripCost', l: `Total Trip Cost @ ${state.stageNm} nm, ${fmtLoadTag()} ($)`, fn: a => calcEconomics(a).totTrip, fmt: (v, ac) => `$${Math.round(v).toLocaleString()}${demandNote(ac)}` },
      { k: 'range', l: `Range @ ${fmtLoadTag()} (nm)`, fn: a => calcRange(a), fmt: v => `${v.toLocaleString()} nm` },
      { k: 'oew', l: isMetric() ? 'OEW (kg)' : 'OEW (lb)', fn: a => a.oew, fmt: v => fmtMass(v) },
      { k: 'mtow', l: isMetric() ? 'MTOW (kg)' : 'MTOW (lb)', fn: a => a.mtow, fmt: v => fmtMass(v) },
      { k: 'wl', l: isMetric() ? 'Wing Loading (kg/m²)' : 'Wing Loading (lb/ft²)', fn: a => calcWL(a), fmt: v => fmtWL(v) },
      { k: 'tw', l: 'Thrust-to-Weight (T/W)', fn: a => calcTW(a), fmt: v => v.toFixed(3) },
      { k: 'pax', l: `Capacity (${fmtCabinModeTag()})`, fn: a => calcPax(a), fmt: (v, ac) => (state.cabinClass === 'Y' || !ac || ac.isVip) ? `${v} pax` : `${v} pax (${calcCabinLayout(ac).summary})` }
    ];
    right.innerHTML = `<select id="rankMetricSel">${metrics.map(m => `<option value="${m.k}" ${m.k === state.rankMetric ? 'selected' : ''}>${m.l}</option>`).join('')}</select>`;
    document.getElementById('rankMetricSel').onchange = (e) => { state.rankMetric = e.target.value; state.orderSource = 'rankings'; renderStage(); renderAnalytics(); };

    const m = metrics.find(x => x.k === state.rankMetric) || metrics[0];
    const lowerBetter = LOWER_BETTER_KEYS.has(m.k);
    const list = sortFleetByKey(getAnalyticsFleet(), m.k, lowerBetter);
    const airlinerPool = lowerBetter ? list.filter(a => !a.isVip && state.stageNm <= calcRange(a) && (state.loadMode !== 'fixed' || calcPax(a) >= state.fixedPax)) : [];
    const refPool = airlinerPool.length ? airlinerPool : list;
    const maxVal = Math.max(...refPool.map(m.fn), 1);

    body.innerHTML = `<div class="rankings-wrap">${list.length ? list.map(ac => {
      const val = m.fn(ac);
      const over = lowerBetter && (state.stageNm > calcRange(ac) || (state.loadMode === 'fixed' && calcPax(ac) < state.fixedPax));
      const pct = Math.min(100, (val / maxVal) * 100).toFixed(1);
      return `<div class="rank-row" data-id="${ac.id}" style="${over ? 'opacity:0.52;' : ''}">
        <div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${ac.name}</div>
        <div class="rank-bar-bg"><div class="rank-bar-fill" style="width:${pct}%;background:${FAMILY_COLORS[ac.family]};"></div></div>
        <div class="mono" style="text-align:right;font-size:11.5px;">${m.fmt(val, ac)}</div>
      </div>`;
    }).join('') : `<div style="text-align:center;color:var(--text-muted);padding:18px;">No aircraft selected. Click Show All or choose a preset in the sidebar.</div>`}</div>`;

    body.querySelectorAll('.rank-row').forEach(r => {
      r.onclick = () => {
        state.selectedId = r.dataset.id;
        state.analyticsTab = 'dossier';
        updateAnalyticsTabButtons();
        renderStage();
        renderAnalytics();
      };
    });
  }

  else if (state.analyticsTab === 'dossier') {
    const ac = getById(state.selectedId);
    const ws = WIN_SPECS[ac.winStyle];
    const nm = NOSE_META[ac.noseProfile];
    right.innerHTML = `<select id="dossierSel">${FLEET.map(a => `<option value="${a.id}" ${a.id === ac.id ? 'selected' : ''}>${a.name}</option>`).join('')}</select>`;
    document.getElementById('dossierSel').onchange = (e) => { state.selectedId = e.target.value; renderStage(); renderAnalytics(); };

    body.innerHTML = `<div class="dossier-grid">
      <div class="dossier-box">
        <h3>Dimensions &amp; Performance</h3>
        <div class="kv-list">
          <span class="kv-k">Model / EIS</span><span class="kv-v">${ac.name} (${ac.eis})</span>
          <span class="kv-k">Overall / Fuselage L</span><span class="kv-v">${fmtLen(ac.len)} OA / ${fmtLen(calcFusLen(ac))} Fus</span>
          <span class="kv-k">Wingspan / Area</span><span class="kv-v">${fmtLen(ac.span)} (${fmtArea(ac.wArea)})</span>
          <span class="kv-k">Ext Fuselage (H × W)</span><span class="kv-v">${fmtLen(ac.fusH, 2)} × ${fmtLen(ac.fusW, 2)} (L/D ${calcLD(ac).toFixed(1)})</span>
          <span class="kv-k">Gear / Fin / Overall H</span><span class="kv-v">${fmtLen(ac.gearH)} / ${fmtLen(ac.finAboveCrown)} / ${fmtLen(calcTotalH(ac))}</span>
          <span class="kv-k">MTOW / OEW</span><span class="kv-v">${isMetric() ? `${Math.round(ac.mtow * LB_TO_KG).toLocaleString()} / ${Math.round(ac.oew * LB_TO_KG).toLocaleString()} kg` : `${ac.mtow.toLocaleString()} / ${ac.oew.toLocaleString()} lb`}</span>
          <span class="kv-k">W/S • Static T/W</span><span class="kv-v">${fmtWL(calcWL(ac))} • ${calcTW(ac).toFixed(3)}</span>
          <span class="kv-k">Engines</span><span class="kv-v">${fmtEngines(ac)}</span>
        </div>
      </div>
      <div class="dossier-box">
        <h3>Cabin &amp; Airframe</h3>
        <div class="kv-list">
          <span class="kv-k">Cabin (L × W × H)</span><span class="kv-v">${fmtLen(ac.usableCab)} × ${fmtIn(ac.cabW)} × ${fmtIn(ac.cabH)} (${ac.layout})</span>
          <span class="kv-k">Tail</span><span class="kv-v">${ac.tailType} (${fmtLen(ac.hStabSpan)} span)</span>
          <span class="kv-k">Exits / Cert Cap</span><span class="kv-v">${ac.exitsDesc} • max ${ac.upperDeck ? ac.maxPax + (ac.upperDeck.maxPax || 0) : ac.maxPax} pax</span>
          <span class="kv-k">Capacity / FAs</span><span class="kv-v">${(() => { const cl = calcCabinLayout(ac); const capTag = !ac.isVip && cl.hitCap ? ' (cap)' : ''; if (state.cabinClass === 'Y' || ac.isVip) return `${cl.total} pax @ ${fmtPitch()}${capTag} • ${calcFAs(ac)} FAs`; if (cl.yRows === 0) return `${cl.total} pax (All-${cl.code} ${cl.premLayout} @ ${fmtIn(cl.premPitchIn)})${capTag} • ${calcFAs(ac)} FAs`; return `${cl.total} pax (${cl.premPax}${cl.code} ${cl.premLayout}@${fmtIn(cl.premPitchIn)} + ${cl.yPax}Y ${ac.layout}@${fmtPitch()})${capTag} • ${calcFAs(ac)} FAs`; })()}</span>
          ${ac.cargoCuFt ? `<span class="kv-k">Cargo Hold</span><span class="kv-v">${ac.cargoLoc === 'aft+belly' ? `${fmtVol(ac.cargoCuFt)} (${fmtVol(ac.aftCargoCuFt)} aft ${fmtLen(ac.aftCargoFt)} + ${fmtVol(ac.cargoCuFt - ac.aftCargoCuFt)} belly)` : (ac.cargoLoc === 'aft' ? `${fmtVol(ac.cargoCuFt)} (aft fuselage, ${fmtLen(ac.aftCargoFt)})` : `${fmtVol(ac.cargoCuFt)} (underfloor belly)`)}</span>` : ''}
          <span class="kv-k">Range</span><span class="kv-v">${calcRange(ac).toLocaleString()} nm</span>
          <span class="kv-k">LRC / HSC / Mmo</span><span class="kv-v">${fmtSpeeds(ac)}</span>
        </div>
        <p style="font-size:11.5px;line-height:1.5;color:var(--text-muted);margin-top:10px;padding-top:8px;border-top:1px solid var(--border);">${ac.note}</p>
      </div>
      ${(() => {
        const ec = calcEconomics(ac);
        const scNote = fmtScenarioConstraints();
        const burnRateStr = isMetric() ? `${Math.round((ec.blockFuelLb / ec.blockHr) * LB_TO_KG).toLocaleString()} kg/h` : `${Math.round(ec.blockFuelLb / ec.blockHr).toLocaleString()} lb/h`;
        const perPaxStr = isMetric() ? `${(ec.fuelPerPaxLb * LB_TO_KG).toFixed(1)} kg/pax` : `${ec.fuelPerPaxLb.toFixed(1)} lb/pax`;
        return `<div class="dossier-box">
        <h3>Operating Economics (@ ${state.stageNm} nm • ${fmtFuelPrice()} • ${fmtLoadTag()}${scNote ? ` • ${scNote}` : ''})</h3>
        <div class="kv-list">
          <span class="kv-k">Carried / Load Factor</span><span class="kv-v">${ec.carriedPax} / ${ec.seats} seats (${Math.round(ec.effLF * 100)}% LF${ec.spillPax > 0 ? `, ${ec.spillPax} spilled` : ''})</span>
          <span class="kv-k">Cruise L/D • Inst. TSFC</span><span class="kv-v">${ec.ldCruise.toFixed(1)} • ${ec.tsfc.toFixed(3)} lb/lbf·h${ec.cruiseAltFt ? ` • <span class="flight-path-hover" data-id="${ac.id}" style="border-bottom:1px dashed var(--accent);cursor:help;">FL${Math.round(ec.cruiseAltFt / 100)} M${ec.cruiseMach.toFixed(2)}${state.costIndexOpt ? ` • CI ${ec.costIndex}` : ''}</span>` : ''}</span>
          <span class="kv-k">Block Time • Fuel</span><span class="kv-v">${fmtBlockTime(ec.blockHr)} • ${fmtFuelMass(ec.blockFuelLb)} (${burnRateStr})</span>
          <span class="kv-k">Fuel per Carried Pax</span><span class="kv-v">${perPaxStr} (${(ec.fuelPerPaxLb / 6.70).toFixed(1)} US gal)</span>
          <span class="kv-k">Fuel / Crew / Maint</span><span class="kv-v">$${Math.round(ec.fuelCost).toLocaleString()} / $${Math.round(ec.crewCost).toLocaleString()} / $${Math.round(ec.maintCost).toLocaleString()}</span>
          <span class="kv-k">Fees / Est. Lease</span><span class="kv-v">$${Math.round(ec.feesCost).toLocaleString()} / $${Math.round(ec.ownerCost).toLocaleString()}${DATASET.econ.showPrice ? ` (est. price $${ec.estPriceM.toFixed(1)}M)` : ''}</span>
          <span class="kv-k">Trip Cost (Cash / Total)</span><span class="kv-v">$${Math.round(ec.cashTrip).toLocaleString()} / $${Math.round(ec.totTrip).toLocaleString()}</span>
          <span class="kv-k">CASM (Avail) / CRPM</span><span class="kv-v" style="color:var(--accent);font-weight:700;">${ec.casm.toFixed(2)}¢ / ${ec.crpm.toFixed(2)}¢${ec.overRange ? ' ⚠ &gt;Range' : ''}</span>
        </div>
      </div>`;
      })()}
    </div>
    ${renderPayloadRangeBox(ac)}`;
  }

  else if (state.analyticsTab === 'lore') {
    body.innerHTML = DATASET.loreHtml || '';
  }

  wireFlightPathHovers(body);
  wirePayloadRangeHovers(body);
}

function niceAxisStep(maxVal, targetTicks) {
  const raw = maxVal / Math.max(1, targetTicks);
  const mag = Math.pow(10, Math.floor(Math.log10(Math.max(1, raw))));
  const n = raw / mag;
  if (n <= 1) return mag;
  if (n <= 2) return 2 * mag;
  if (n <= 2.5) return 2.5 * mag;
  if (n <= 5) return 5 * mag;
  return 10 * mag;
}

function renderPayloadRangeBox(ac) {
  const pr = calcPayloadRange(ac);
  const metric = isMetric();
  const W = 760, H = 205;
  const padL = 56, padR = 20, padT = 16, padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const hideD = pr.hasMtowSlope && (pr.ptC.rangeNm === pr.ptD.rangeNm || pr.payMaxFuel <= 50);

  const rawMaxX = Math.max(pr.ptD.rangeNm, pr.cur.rangeNm, 500) * 1.08;
  const xStep = niceAxisStep(rawMaxX, 5);
  const maxX = Math.ceil(rawMaxX / xStep) * xStep;

  const rawMaxY = Math.max(pr.maxPay, pr.cur.payLb, 1000) * 1.18;
  const yDispMax = metric ? rawMaxY * LB_TO_KG : rawMaxY;
  const yDispStep = niceAxisStep(yDispMax, 4);
  const maxYDisp = Math.ceil(yDispMax / yDispStep) * yDispStep;
  const maxY = metric ? maxYDisp / LB_TO_KG : maxYDisp;

  const sx = (nm) => padL + (nm / maxX) * plotW;
  const sy = (lb) => padT + plotH - (lb / maxY) * plotH;

  let grid = '';
  for (let x = 0; x <= maxX + 1; x += xStep) {
    const gx = sx(x).toFixed(1);
    grid += `<line x1="${gx}" y1="${padT}" x2="${gx}" y2="${padT + plotH}" stroke="var(--svg-grid)" stroke-width="1" opacity="0.65"/>`;
    grid += `<text x="${gx}" y="${padT + plotH + 14}" fill="var(--text-muted)" font-size="9.5" text-anchor="middle" font-family="monospace">${Math.round(x).toLocaleString()}</text>`;
  }
  for (let yd = 0; yd <= maxYDisp + 0.001; yd += yDispStep) {
    const lb = metric ? yd / LB_TO_KG : yd;
    const gy = sy(lb).toFixed(1);
    grid += `<line x1="${padL}" y1="${gy}" x2="${padL + plotW}" y2="${gy}" stroke="var(--svg-grid)" stroke-width="1" opacity="0.65"/>`;
    const lbl = metric ? (yd >= 1000 ? `${(yd / 1000).toFixed(yd % 1000 === 0 ? 0 : 1)}t` : `${Math.round(yd)}`) : (yd >= 1000 ? `${(yd / 1000).toFixed(yd % 1000 === 0 ? 0 : 1)}k` : `${Math.round(yd)}`);
    grid += `<text x="${padL - 7}" y="${(+gy + 3).toFixed(1)}" fill="var(--text-muted)" font-size="9.5" text-anchor="end" font-family="monospace">${lbl}</text>`;
  }

  const linePts = pr.pts.map(p => `${sx(p.rangeNm).toFixed(1)},${sy(p.payLb).toFixed(1)}`).join(' ');
  const areaPts = `${sx(0).toFixed(1)},${sy(0).toFixed(1)} ${linePts} ${sx(pr.ptD.rangeNm).toFixed(1)},${sy(0).toFixed(1)}`;

  const cornerMarkers = [
    { key: 'B', pt: pr.ptB, color: 'var(--accent)' },
    ...(pr.hasMtowSlope ? [{ key: 'C', pt: pr.ptC, color: 'var(--accent)' }] : []),
    ...(!hideD ? [{ key: 'D', pt: pr.ptD, color: 'var(--accent-2)' }] : [])
  ];

  const curCol = pr.cur.inEnvelope ? 'var(--status-ok)' : 'var(--status-err)';
  const curX = sx(pr.cur.rangeNm).toFixed(1);
  const curY = sy(pr.cur.payLb).toFixed(1);

  const markerTipAttr = (title, payLb, rangeNm, extra) => {
    const eqPax = Math.round(payLb / 215);
    return `data-title="${title}" data-pay="${fmtMass(payLb)} (~${eqPax} pax)" data-range="${rangeNm.toLocaleString()} nm" data-extra="${extra}"`;
  };

  const dotsSvg = cornerMarkers.map(m => {
    const mx = sx(m.pt.rangeNm).toFixed(1);
    const my = sy(m.pt.payLb).toFixed(1);
    const extra = `Fuel ${fmtFuelMass(m.pt.fuelLb)} • TOW ${fmtMassK(m.pt.towLb)}`;
    return `<g class="pr-hover" style="cursor:help;" ${markerTipAttr(`${ac.name} — ${m.pt.tag}`, m.pt.payLb, m.pt.rangeNm, extra)}>
      <circle cx="${mx}" cy="${my}" r="8" fill="transparent"/>
      <circle cx="${mx}" cy="${my}" r="4" fill="${m.color}" stroke="var(--bg)" stroke-width="1.5"/>
    </g>`;
  }).join('');

  const curTip = markerTipAttr(
    `${ac.name} — Active Mission`,
    pr.cur.payLb,
    pr.cur.rangeNm,
    pr.cur.inEnvelope
      ? `Inside envelope (margin +${(pr.cur.maxRangeAtPay - pr.cur.rangeNm).toLocaleString()} nm)`
      : `Outside envelope (over by ${(pr.cur.rangeNm - pr.cur.maxRangeAtPay).toLocaleString()} nm)`
  );

  const scNote = fmtScenarioConstraints();
  const modeTag = state.cruiseAltOpt ? 'Opt Alt' : `FL${Math.round(state.cruiseAltFt / 100)}`;
  const spdTag = state.cruiseSpeed === 'lrc' ? 'LRC' : (state.cruiseSpeed === 'max' ? 'HSC' : `CI ${state.costIndex}`);

  return `<div class="dossier-box dossier-full">
    <h3>Payload–Range Envelope (${modeTag} • ${spdTag}${scNote ? ` • ${scNote}` : ''})</h3>
    <div class="pr-layout">
      <svg class="pr-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMinYMid meet">
        ${grid}
        <polygon points="${areaPts}" fill="var(--accent)" fill-opacity="0.14"/>
        <polyline points="${linePts}" fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="${padL}" y1="${sy(pr.maxPay).toFixed(1)}" x2="${padL + plotW}" y2="${sy(pr.maxPay).toFixed(1)}" stroke="var(--text-muted)" stroke-width="1" stroke-dasharray="3,4" opacity="0.35"/>
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="var(--text-muted)" stroke-width="1.2"/>
        <line x1="${padL}" y1="${padT + plotH}" x2="${padL + plotW}" y2="${padT + plotH}" stroke="var(--text-muted)" stroke-width="1.2"/>
        <text x="${padL + plotW / 2}" y="${H - 4}" fill="var(--text-muted)" font-size="10" text-anchor="middle" font-family="monospace">Range (nm)</text>
        <text x="14" y="${padT + plotH / 2}" fill="var(--text-muted)" font-size="10" text-anchor="middle" font-family="monospace" transform="rotate(-90 14 ${padT + plotH / 2})">Payload (${metric ? (maxYDisp >= 1000 ? 't' : 'kg') : 'lb'})</text>
        ${dotsSvg}
        <g class="pr-hover" style="cursor:help;" ${curTip}>
          <circle cx="${curX}" cy="${curY}" r="9" fill="${curCol}" fill-opacity="0.18"/>
          <circle cx="${curX}" cy="${curY}" r="4.5" fill="${curCol}" stroke="var(--bg)" stroke-width="1.5"/>
        </g>
      </svg>
      <div class="kv-list">
        <span class="kv-k">Full Cabin (B)</span><span class="kv-v">${pr.ptB.rangeNm.toLocaleString()} nm @ ${pr.seats} pax</span>
        <span class="kv-k">Payload @ Full</span><span class="kv-v">${fmtMassK(pr.maxPay)}</span>
        ${pr.hasMtowSlope
          ? `<span class="kv-k">Max Fuel MTOW (C)</span><span class="kv-v">${pr.ptC.rangeNm.toLocaleString()} nm @ ${fmtMassK(pr.payMaxFuel)}</span>`
          : `<span class="kv-k">Fuel Limit</span><span class="kv-v">Tank-limited @ full pax</span>`}
        ${!hideD ? `<span class="kv-k">Ferry Range (D)</span><span class="kv-v">${pr.ptD.rangeNm.toLocaleString()} nm</span>` : ''}
        ${pr.maxTankLb ? `<span class="kv-k">Usable Fuel Cap</span><span class="kv-v">${fmtFuelMass(pr.maxTankLb)}</span>` : ''}
        <span class="kv-k" style="border-top:1px solid var(--border);padding-top:4px;margin-top:2px;">Active Mission</span>
        <span class="kv-v" style="border-top:1px solid var(--border);padding-top:4px;margin-top:2px;color:${curCol};">${pr.cur.rangeNm.toLocaleString()} nm @ ${pr.cur.pax} pax</span>
      </div>
    </div>
  </div>`;
}

function wirePayloadRangeHovers(root) {
  const hud = document.getElementById('hudTooltip');
  if (!hud || !root) return;
  const movePrHud = (e) => {
    hud.style.left = Math.min(window.innerWidth - 280, Math.max(8, e.clientX + 14)) + 'px';
    hud.style.top = Math.min(window.innerHeight - 110, Math.max(8, e.clientY + 14)) + 'px';
  };
  root.querySelectorAll('.pr-hover').forEach(el => {
    el.addEventListener('mouseenter', (e) => {
      hud.innerHTML = `
        <div class="hud-title">${el.dataset.title}</div>
        <div>Range: <strong>${el.dataset.range}</strong></div>
        <div>Payload: <strong>${el.dataset.pay}</strong></div>
        <div style="color:var(--text-muted);font-size:10.5px;margin-top:2px;">${el.dataset.extra}</div>
      `;
      hud.style.display = 'block';
      movePrHud(e);
    });
    el.addEventListener('mousemove', movePrHud);
    el.addEventListener('mouseleave', () => { hud.style.display = 'none'; });
  });
}

function renderFlightPathTooltipHtml(ac, ec) {
  const p = ec.missionProfile;
  if (!p || !p.pts || p.pts.length < 2) return '';
  const W = 316, H = 122;
  const padL = 36, padR = 12, padT = 14, padB = 22;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxAlt = Math.max(p.certCeilFt, ec.cruiseAltFt || 0, 45000);
  const maxDist = Math.max(p.airDist, 100);
  const sx = (x) => padL + (x / maxDist) * plotW;
  const sy = (h) => padT + plotH - (h / maxAlt) * plotH;

  const linePts = p.pts.map(pt => `${sx(pt.x).toFixed(1)},${sy(pt.h).toFixed(1)}`).join(' ');
  const areaPts = `${sx(0).toFixed(1)},${sy(0).toFixed(1)} ${linePts} ${sx(p.airDist).toFixed(1)},${sy(0).toFixed(1)}`;
  const ceilY = sy(p.certCeilFt).toFixed(1);
  const crzY = sy(ec.cruiseAltFt).toFixed(1);
  const tocX = sx(p.tocNm).toFixed(1);
  const todX = sx(p.todNm).toFixed(1);
  const flLabel = `FL${Math.round(ec.cruiseAltFt / 100)}`;
  const ceilLabel = `FL${Math.round(p.certCeilFt / 100)}`;

  let grid = '';
  for (let fl = 100; fl * 100 < maxAlt; fl += 100) {
    const gy = sy(fl * 100).toFixed(1);
    grid += `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="var(--svg-grid)" stroke-width="1" opacity="${fl === 100 ? '0.85' : '0.6'}"${fl === 100 ? ' stroke-dasharray="2,3"' : ''}/>`;
    if (fl === 100 || fl % 200 === 0) {
      grid += `<text x="${padL - 4}" y="${(+gy + 3).toFixed(1)}" fill="var(--text-muted)" font-size="8.5" text-anchor="end" font-family="monospace">${fl}</text>`;
    }
  }

  const ceilCol = state.theme === 'light' ? '#b45309' : '#f59e0b';
  return `
    <div class="hud-title">${ac.name} — Vertical Flight Path (${state.stageNm} nm • CI ${p.costIndex ?? 50})</div>
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block;margin:4px 0 6px;">
      ${grid}
      <line x1="${padL}" y1="${ceilY}" x2="${W - padR}" y2="${ceilY}" stroke="${ceilCol}" stroke-width="1" stroke-dasharray="3,3" opacity="0.75"/>
      <text x="${W - padR - 2}" y="${Math.max(9, +ceilY - 3).toFixed(1)}" fill="${ceilCol}" font-size="8" text-anchor="end" font-family="monospace">Cert ${ceilLabel}</text>
      <polygon points="${areaPts}" fill="var(--accent)" fill-opacity="0.16"/>
      <polyline points="${linePts}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="${tocX}" cy="${crzY}" r="2.8" fill="var(--accent)"/>
      <circle cx="${todX}" cy="${crzY}" r="2.8" fill="var(--accent)"/>
      <text x="${((+tocX + +todX) / 2).toFixed(1)}" y="${Math.max(9, +crzY - 4).toFixed(1)}" fill="var(--text)" font-size="8.5" text-anchor="middle" font-family="monospace" font-weight="700">${flLabel} • M${ec.cruiseMach.toFixed(2)}</text>
      <line x1="${padL}" y1="${sy(0).toFixed(1)}" x2="${W - padR}" y2="${sy(0).toFixed(1)}" stroke="var(--text-muted)" stroke-width="1"/>
      <text x="${padL}" y="${H - 6}" fill="var(--text-muted)" font-size="8.5" font-family="monospace">0</text>
      <text x="${W - padR}" y="${H - 6}" fill="var(--text-muted)" font-size="8.5" text-anchor="end" font-family="monospace">${Math.round(p.airDist)} nm</text>
    </svg>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;font-size:10px;line-height:1.35;">
      <div><span style="color:var(--text-muted);">Climb</span><br/><strong>${Math.round(p.tocNm)} nm</strong> • ${p.climbMin}m<br/><span style="color:var(--text-muted);">${p.climbFpm ? `${p.climbFpm.toLocaleString()} fpm • ` : ''}${fmtFuelMass(Math.round(p.climbFuel))}</span></div>
      <div><span style="color:var(--text-muted);">Cruise</span><br/><strong>${Math.round(p.cruiseNm)} nm</strong> • ${p.cruiseMin}m<br/><span style="color:var(--text-muted);">${fmtFuelMass(Math.round(p.cruiseFuel))}</span></div>
      <div><span style="color:var(--text-muted);">Descent</span><br/><strong>${Math.round(p.descentNm)} nm</strong> • ${p.descentMin}m<br/><span style="color:var(--text-muted);">${p.descentFpm ? `${p.descentFpm.toLocaleString()} fpm • ` : ''}${fmtFuelMass(Math.round(p.descentFuel))}</span></div>
    </div>
  `;
}

function wireFlightPathHovers(root) {
  const hud = document.getElementById('hudTooltip');
  if (!hud || !root) return;
  const moveFpHud = (e) => {
    const w = 340, h = 215;
    hud.style.left = Math.min(window.innerWidth - w - 12, Math.max(8, e.clientX + 14)) + 'px';
    hud.style.top = Math.min(window.innerHeight - h - 12, Math.max(8, e.clientY - h - 10 < 8 ? e.clientY + 14 : e.clientY - h - 10)) + 'px';
  };
  root.querySelectorAll('.flight-path-hover').forEach(el => {
    el.addEventListener('mouseenter', (e) => {
      const ac = getById(el.dataset.id);
      if (!ac) return;
      const ec = calcEconomics(ac);
      const html = renderFlightPathTooltipHtml(ac, ec);
      if (!html) return;
      hud.innerHTML = html;
      hud.style.display = 'block';
      moveFpHud(e);
    });
    el.addEventListener('mousemove', moveFpHud);
    el.addEventListener('mouseleave', () => { hud.style.display = 'none'; });
  });
}

// =========================================================================
// 11. THEME APPLICATION, EXPORT SVG & DEFENSIVE INITIALIZATION
// =========================================================================
function applyTheme(key) {
  document.documentElement.setAttribute('data-theme', key || 'darkBlue');
}

function exportCurrentSvg() {
  const svgEl = document.getElementById('activeSvg');
  if (!svgEl) return;
  const blob = new Blob([svgEl.outerHTML], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${DATASET.svgExportPrefix || 'comparator'}-${state.view}-${state.theme}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function init() {
  try {
    applyTheme(state.theme);

    // Sync page metadata and dataset-driven slider bounds
    const ctrl = DATASET.controls || {};
    document.title = DATASET.pageTitle || DATASET.title;
    const h1El = document.querySelector('.brand h1');
    const subEl = document.querySelector('.brand .subtitle');
    if (h1El) h1El.textContent = DATASET.title;
    if (subEl) subEl.textContent = DATASET.subtitle;
    const loreTabBtn = document.querySelector('#analyticsTabs button[data-tab="lore"]');
    if (loreTabBtn) {
      if (DATASET.loreHtml) loreTabBtn.textContent = DATASET.loreTabLabel || 'Lore Primer';
      else loreTabBtn.style.display = 'none';
    }

    document.getElementById('toggleSidebarBtn').onclick = () => {
      document.getElementById('fleetSidebar').classList.toggle('collapsed');
    };

    document.getElementById('toggleDrawerBtn').onclick = (e) => {
      state.drawerCollapsed = !state.drawerCollapsed;
      document.getElementById('analyticsBody').classList.toggle('collapsed', state.drawerCollapsed);
      e.target.textContent = state.drawerCollapsed ? '▸ Analytics' : '▾ Analytics';
    };

    document.querySelectorAll('#viewTabs button').forEach(btn => {
      btn.onclick = () => {
        state.view = btn.dataset.view;
        document.querySelectorAll('#viewTabs button').forEach(b => b.classList.toggle('active', b === btn));
        renderStage();
        renderAnalytics();
      };
    });

    document.getElementById('themeSelect').onchange = (e) => {
      state.theme = e.target.value;
      applyTheme(state.theme);
      renderStage();
      renderAnalytics();
    };

    document.querySelectorAll('#alignGroup button').forEach(btn => {
      btn.onclick = () => {
        state.align = btn.dataset.align;
        document.querySelectorAll('#alignGroup button').forEach(b => b.classList.toggle('active', b === btn));
        renderStage();
      };
    });

    const yPitchGroup = document.getElementById('pitchGroup');
    const yPitchRange = document.getElementById('yPitchRange');
    const yPitchVal = document.getElementById('yPitchVal');
    const premPitchWrap = document.getElementById('premPitchWrap');
    const premPitchLbl = document.getElementById('premPitchLbl');
    const premPitchRange = document.getElementById('premPitchRange');
    const premPitchVal = document.getElementById('premPitchVal');
    const cabinSplitWrap = document.getElementById('cabinSplitWrap');
    const cabinSplitRange = document.getElementById('cabinSplitRange');
    const cabinSplitVal = document.getElementById('cabinSplitVal');

    const syncPitchControls = () => {
      yPitchVal.textContent = fmtPitch();
      const hasY = state.cabinClass === 'Y' || state.cabinClass === 'CY' || state.cabinClass === 'FY';
      const hasPrem = state.cabinClass !== 'Y';
      const isSplit = state.cabinClass === 'CY' || state.cabinClass === 'FY';
      const isF = state.cabinClass === 'F' || state.cabinClass === 'FY';
      yPitchGroup.style.display = hasY ? 'inline-flex' : 'none';
      premPitchWrap.style.display = hasPrem ? 'inline-flex' : 'none';
      cabinSplitWrap.style.display = isSplit ? 'inline-flex' : 'none';
      if (hasPrem) {
        premPitchLbl.textContent = `${isF ? 'F' : 'C'} Pitch`;
        premPitchRange.min = isF ? '38' : '34';
        premPitchRange.max = isF ? '64' : '60';
        const curPrem = isF ? state.premPitchF : state.premPitchC;
        premPitchRange.value = String(curPrem);
        premPitchVal.textContent = fmtIn(curPrem);
      }
    };

    yPitchRange.oninput = (e) => {
      state.seatPitch = parseInt(e.target.value, 10);
      yPitchVal.textContent = fmtPitch();
      renderStage();
      renderAnalytics();
    };

    document.querySelectorAll('#cabinClassGroup button').forEach(btn => {
      btn.onclick = () => {
        state.cabinClass = btn.dataset.cls;
        document.querySelectorAll('#cabinClassGroup button').forEach(b => b.classList.toggle('active', b === btn));
        syncPitchControls();
        renderStage();
        renderAnalytics();
      };
    });

    premPitchRange.oninput = (e) => {
      const val = parseInt(e.target.value, 10);
      if (state.cabinClass === 'F' || state.cabinClass === 'FY') state.premPitchF = val;
      else state.premPitchC = val;
      premPitchVal.textContent = fmtIn(val);
      renderStage();
      renderAnalytics();
    };

    cabinSplitRange.oninput = (e) => {
      state.cabinSplit = parseInt(e.target.value, 10);
      cabinSplitVal.textContent = `${state.cabinSplit}%`;
      renderStage();
      renderAnalytics();
    };

    const stageNmRange = document.getElementById('stageNmRange');
    const stageNmVal = document.getElementById('stageNmVal');
    const fuelPriceRange = document.getElementById('fuelPriceRange');
    const fuelPriceVal = document.getElementById('fuelPriceVal');
    const scenarioSelect = document.getElementById('scenarioSelect');
    const scenarios = DATASET.scenarios || [];
    const clearScenario = () => {
      if (state.activeScenario === 'custom') return;
      state.activeScenario = 'custom';
      state.headwindKt = 0;
      state.isaDeltaC = 0;
      state.reserveMin = 45;
      if (scenarioSelect) scenarioSelect.value = 'custom';
    };
    stageNmRange.min = String(ctrl.stageMin ?? 250);
    stageNmRange.max = String(ctrl.stageMax ?? 2500);
    stageNmRange.step = String(ctrl.stageStep ?? 50);
    stageNmRange.value = String(state.stageNm);
    stageNmVal.textContent = `${state.stageNm} nm`;
    stageNmRange.oninput = (e) => {
      clearScenario();
      state.stageNm = parseInt(e.target.value, 10);
      stageNmVal.textContent = `${state.stageNm} nm`;
      renderStage();
      renderAnalytics();
    };
    fuelPriceRange.oninput = (e) => {
      clearScenario();
      state.fuelPrice = parseFloat(e.target.value);
      fuelPriceVal.textContent = fmtFuelPrice();
      renderStage();
      renderAnalytics();
    };

    const loadRange = document.getElementById('loadRange');
    const loadVal = document.getElementById('loadVal');
    const syncLoadControls = () => {
      if (state.loadMode === 'fixed') {
        loadRange.min = String(ctrl.fixedPaxMin ?? 20);
        loadRange.max = String(ctrl.fixedPaxMax ?? 150);
        loadRange.step = String(ctrl.fixedPaxStep ?? 5);
        loadRange.value = String(state.fixedPax);
        loadVal.textContent = `${state.fixedPax} pax`;
      } else {
        loadRange.min = '40'; loadRange.max = '100'; loadRange.step = '5';
        loadRange.value = String(state.loadFactor);
        loadVal.textContent = `${state.loadFactor}%`;
      }
    };
    document.querySelectorAll('#missionGroup button[data-load]').forEach(btn => {
      btn.onclick = () => {
        clearScenario();
        state.loadMode = btn.dataset.load;
        document.querySelectorAll('#missionGroup button[data-load]').forEach(b => b.classList.toggle('active', b === btn));
        syncLoadControls();
        renderStage();
        renderAnalytics();
      };
    });
    loadRange.oninput = (e) => {
      clearScenario();
      const v = parseInt(e.target.value, 10);
      if (state.loadMode === 'fixed') state.fixedPax = v;
      else state.loadFactor = v;
      syncLoadControls();
      renderStage();
      renderAnalytics();
    };

    if (scenarioSelect) {
      if (!scenarios.length) {
        const sg = document.getElementById('scenarioGroup');
        if (sg) sg.style.display = 'none';
      } else {
        scenarioSelect.innerHTML = `<option value="custom">Custom</option>` +
          scenarios.map(s => `<option value="${s.id}" title="${s.desc || ''}">${s.label}</option>`).join('');
        scenarioSelect.value = state.activeScenario;
        scenarioSelect.onchange = (e) => {
          const id = e.target.value;
          const sc = scenarios.find(x => x.id === id);
          if (!sc) {
            state.activeScenario = 'custom';
            state.headwindKt = 0;
            state.isaDeltaC = 0;
            state.reserveMin = 45;
          } else {
            state.activeScenario = sc.id;
            state.stageNm = sc.stageNm;
            stageNmRange.value = String(sc.stageNm);
            stageNmVal.textContent = `${sc.stageNm} nm`;
            state.fuelPrice = sc.fuelPrice;
            fuelPriceRange.value = String(sc.fuelPrice);
            fuelPriceVal.textContent = fmtFuelPrice();
            state.loadMode = sc.loadMode;
            if (sc.loadMode === 'fixed' && sc.fixedPax != null) state.fixedPax = sc.fixedPax;
            if (sc.loadMode === 'lf' && sc.loadFactor != null) state.loadFactor = sc.loadFactor;
            document.querySelectorAll('#missionGroup button[data-load]').forEach(b => b.classList.toggle('active', b.dataset.load === state.loadMode));
            syncLoadControls();
            if (sc.cabinClass) {
              state.cabinClass = sc.cabinClass;
              document.querySelectorAll('#cabinClassGroup button').forEach(b => b.classList.toggle('active', b.dataset.cls === sc.cabinClass));
              syncPitchControls();
            }
            state.headwindKt = sc.headwindKt || 0;
            state.isaDeltaC = sc.isaDeltaC || 0;
            state.reserveMin = sc.reserveMin || 45;
          }
          renderStage();
          renderAnalytics();
        };
      }
    }

    const zoomRange = document.getElementById('zoomRange');
    const zoomVal = document.getElementById('zoomVal');
    zoomRange.min = String(ctrl.zoomMin ?? 4.5);
    zoomRange.max = String(ctrl.zoomMax ?? 9.5);
    zoomRange.step = String(ctrl.zoomStep ?? 0.1);
    zoomRange.value = String(state.zoom);
    zoomVal.textContent = fmtZoom();
    document.querySelectorAll('#cruiseSpeedGroup button').forEach(btn => {
      btn.onclick = () => {
        state.cruiseSpeed = btn.dataset.spd;
        document.querySelectorAll('#cruiseSpeedGroup button').forEach(b => b.classList.toggle('active', b === btn));
        renderStage(); renderAnalytics();
      };
    });

    const cruiseAltOptBtn = document.getElementById('cruiseAltOptBtn');
    const cruiseAltRange = document.getElementById('cruiseAltRange');
    const cruiseAltVal = document.getElementById('cruiseAltVal');
    if (cruiseAltOptBtn && cruiseAltRange && cruiseAltVal) {
      const syncAltUI = () => {
        cruiseAltOptBtn.classList.toggle('active', state.cruiseAltOpt);
        cruiseAltVal.textContent = state.cruiseAltOpt ? 'Opt' : `FL${Math.round(state.cruiseAltFt / 100)}`;
      };
      cruiseAltOptBtn.onclick = () => {
        state.cruiseAltOpt = true;
        syncAltUI();
        renderStage(); renderAnalytics();
      };
      cruiseAltRange.oninput = (e) => {
        state.cruiseAltOpt = false;
        state.cruiseAltFt = parseInt(e.target.value, 10);
        syncAltUI();
        renderStage(); renderAnalytics();
      };
      syncAltUI();
    }

    const costIndexOptBtn = document.getElementById('costIndexOptBtn');
    const costIndexRange = document.getElementById('costIndexRange');
    const costIndexVal = document.getElementById('costIndexVal');
    if (costIndexRange && costIndexVal) {
      const syncCiUI = () => {
        if (costIndexOptBtn) costIndexOptBtn.classList.toggle('active', state.costIndexOpt);
        costIndexVal.textContent = state.costIndexOpt ? 'Opt' : String(state.costIndex);
      };
      costIndexRange.value = String(state.costIndex);
      if (costIndexOptBtn) {
        costIndexOptBtn.onclick = () => {
          state.costIndexOpt = true;
          syncCiUI();
          renderStage(); renderAnalytics();
        };
      }
      costIndexRange.oninput = (e) => {
        state.costIndexOpt = false;
        state.costIndex = parseInt(e.target.value, 10);
        syncCiUI();
        renderStage(); renderAnalytics();
      };
      syncCiUI();
    }

    document.querySelectorAll('#unitGroup button').forEach(btn => {
      btn.onclick = () => {
        state.units = btn.dataset.unit;
        document.querySelectorAll('#unitGroup button').forEach(b => b.classList.toggle('active', b === btn));
        zoomVal.textContent = fmtZoom();
        fuelPriceVal.textContent = fmtFuelPrice();
        syncPitchControls();
        renderSidebar();
        renderStage();
        renderAnalytics();
      };
    });
    zoomRange.oninput = (e) => {
      state.zoom = parseFloat(e.target.value);
      zoomVal.textContent = fmtZoom();
      renderStage();
    };

    const layersBtn = document.getElementById('layersBtn');
    const layersPop = document.getElementById('layersPopover');
    layersBtn.onclick = (e) => { e.stopPropagation(); layersPop.classList.toggle('open'); };
    document.addEventListener('click', (e) => {
      if (!layersPop.contains(e.target) && e.target !== layersBtn) layersPop.classList.remove('open');
    });
    layersPop.querySelectorAll('input[data-layer]').forEach(inp => {
      inp.onchange = () => {
        state.layers[inp.dataset.layer] = inp.checked;
        renderStage();
      };
    });

    document.getElementById('exportSvgBtn').onclick = exportCurrentSvg;

    document.querySelectorAll('#analyticsTabs button').forEach(btn => {
      btn.onclick = () => {
        state.analyticsTab = btn.dataset.tab;
        if (state.analyticsTab === 'matrix' || state.analyticsTab === 'rankings') {
          state.orderSource = state.analyticsTab;
          renderStage();
        }
        updateAnalyticsTabButtons();
        renderAnalytics();
      };
    });

    renderSidebar();
    renderStage();
    renderAnalytics();
  } catch (err) {
    const banner = document.getElementById('errorBanner');
    banner.style.display = 'block';
    banner.textContent = 'Initialization Error: ' + (err && err.message ? err.message : String(err));
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
