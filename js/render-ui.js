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

  const groups = [
    { k: 'gulfstream', l: 'Gulfstream RJs' },
    { k: 'falcon', l: 'Dassault Falcon RJs' },
    { k: 'embraer', l: 'Embraer RJ' },
    { k: 'vip', l: 'VIP Donor Baselines' },
    { k: 'benchmark', l: 'Real-World Benchmarks' }
  ];

  const fList = document.getElementById('fleetList');
  fList.innerHTML = groups.map(g => {
    const items = FLEET.filter(a => a.family === g.k);
    return `<div class="fleet-group-hdr">${g.l} (${items.length})</div>` + items.map(ac => `
      <label class="fleet-item">
        <input type="checkbox" data-acid="${ac.id}" ${state.activeIds.has(ac.id) ? 'checked' : ''} />
        <span class="fleet-dot" style="background:${FAMILY_COLORS[ac.family]};"></span>
        <span>${ac.name.replace(/^Gulfstream (?=G)/, '').replace(/^Gulfstream /, 'G-').replace('Dassault ', '').replace('Bombardier ', '').replace('Embraer ', '').replace('Airbus ', '')}</span>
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
          const orStyle = isWarn ? ' style="opacity:0.55;" title="' + (ec.overRange ? 'Stage exceeds full-pax IFR range' : `Spills ${ec.spillPax} pax (cap ${ec.seats})`) + '"' : '';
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
          <td class="mono">${ac.range.toLocaleString()} nm</td>
          <td class="mono"${ec.overRange ? ' style="opacity:0.55;"' : ''}>${fmtFuelMass(ec.blockFuelLb)}${ec.overRange ? ' <span style="color:#f59e0b;font-size:10px;">&gt;R</span>' : ''}</td>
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
      { k: 'blockFuel', l: `Block Fuel @ ${state.stageNm} nm, ${fmtLoadTag()} (${isMetric() ? 'kg' : 'lb'})`, fn: a => calcEconomics(a).blockFuelLb, fmt: (v, ac) => `${fmtFuelMass(v)}${ac && state.stageNm > ac.range ? ' (>R)' : ''}` },
      { k: 'tripCost', l: `Total Trip Cost @ ${state.stageNm} nm, ${fmtLoadTag()} ($)`, fn: a => calcEconomics(a).totTrip, fmt: (v, ac) => `$${Math.round(v).toLocaleString()}${demandNote(ac)}` },
      { k: 'range', l: 'Range (nm)', fn: a => a.range, fmt: v => `${v.toLocaleString()} nm` },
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
    const airlinerPool = lowerBetter ? list.filter(a => !a.isVip && state.stageNm <= a.range && (state.loadMode !== 'fixed' || calcPax(a) >= state.fixedPax)) : [];
    const refPool = airlinerPool.length ? airlinerPool : list;
    const maxVal = Math.max(...refPool.map(m.fn), 1);

    body.innerHTML = `<div class="rankings-wrap">${list.length ? list.map(ac => {
      const val = m.fn(ac);
      const over = lowerBetter && (state.stageNm > ac.range || (state.loadMode === 'fixed' && calcPax(ac) < state.fixedPax));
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
          <span class="kv-k">Cabin (W × H)</span><span class="kv-v">${fmtIn(ac.cabW)} × ${fmtIn(ac.cabH)} (${ac.layout})</span>
          <span class="kv-k">Tail</span><span class="kv-v">${ac.tailType} (${fmtLen(ac.hStabSpan)} span)</span>
          <span class="kv-k">Exits</span><span class="kv-v">${ac.exitsDesc}</span>
          <span class="kv-k">Capacity / FAs</span><span class="kv-v">${(() => { const cl = calcCabinLayout(ac); if (state.cabinClass === 'Y' || ac.isVip) return `${cl.total} pax @ ${fmtPitch()} • ${calcFAs(ac)} FAs`; if (cl.yRows === 0) return `${cl.total} pax (All-${cl.code} ${cl.premLayout} @ ${fmtIn(cl.premPitchIn)}) • ${calcFAs(ac)} FAs`; return `${cl.total} pax (${cl.premPax}${cl.code} ${cl.premLayout}@${fmtIn(cl.premPitchIn)} + ${cl.yPax}Y ${ac.layout}@${fmtPitch()}) • ${calcFAs(ac)} FAs`; })()}</span>
          <span class="kv-k">Range</span><span class="kv-v">${ac.range.toLocaleString()} nm</span>
          <span class="kv-k">LRC / HSC / Mmo</span><span class="kv-v">${fmtSpeeds(ac)}</span>
        </div>
        <p style="font-size:11.5px;line-height:1.5;color:var(--text-muted);margin-top:10px;padding-top:8px;border-top:1px solid var(--border);">${ac.note}</p>
      </div>
      ${(() => {
        const ec = calcEconomics(ac);
        const burnRateStr = isMetric() ? `${Math.round((ec.blockFuelLb / ec.blockHr) * LB_TO_KG).toLocaleString()} kg/h` : `${Math.round(ec.blockFuelLb / ec.blockHr).toLocaleString()} lb/h`;
        const perPaxStr = isMetric() ? `${(ec.fuelPerPaxLb * LB_TO_KG).toFixed(1)} kg/pax` : `${ec.fuelPerPaxLb.toFixed(1)} lb/pax`;
        return `<div class="dossier-box">
        <h3>Operating Economics (@ ${state.stageNm} nm • ${fmtFuelPrice()} • ${fmtLoadTag()})</h3>
        <div class="kv-list">
          <span class="kv-k">Carried / Load Factor</span><span class="kv-v">${ec.carriedPax} / ${ec.seats} seats (${Math.round(ec.effLF * 100)}% LF${ec.spillPax > 0 ? `, ${ec.spillPax} spilled` : ''})</span>
          <span class="kv-k">Cruise L/D • Inst. TSFC</span><span class="kv-v">${ec.ldCruise.toFixed(1)} • ${ec.tsfc.toFixed(3)} lb/lbf·h</span>
          <span class="kv-k">Block Time • Fuel</span><span class="kv-v">${fmtBlockTime(ec.blockHr)} • ${fmtFuelMass(ec.blockFuelLb)} (${burnRateStr})</span>
          <span class="kv-k">Fuel per Carried Pax</span><span class="kv-v">${perPaxStr} (${(ec.fuelPerPaxLb / 6.70).toFixed(1)} US gal)</span>
          <span class="kv-k">Fuel / Crew / Maint</span><span class="kv-v">$${Math.round(ec.fuelCost).toLocaleString()} / $${Math.round(ec.crewCost).toLocaleString()} / $${Math.round(ec.maintCost).toLocaleString()}</span>
          <span class="kv-k">Fees / Est. Lease</span><span class="kv-v">$${Math.round(ec.feesCost).toLocaleString()} / $${Math.round(ec.ownerCost).toLocaleString()}</span>
          <span class="kv-k">Trip Cost (Cash / Total)</span><span class="kv-v">$${Math.round(ec.cashTrip).toLocaleString()} / $${Math.round(ec.totTrip).toLocaleString()}</span>
          <span class="kv-k">CASM (Avail) / CRPM</span><span class="kv-v" style="color:var(--accent);font-weight:700;">${ec.casm.toFixed(2)}¢ / ${ec.crpm.toFixed(2)}¢${ec.overRange ? ' ⚠ &gt;Range' : ''}</span>
        </div>
      </div>`;
      })()}
    </div>`;
  }

  else if (state.analyticsTab === 'lore') {
    body.innerHTML = `<div class="dossier-grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr));">
      <div class="dossier-box">
        <h3>About This Comparator</h3>
        <p style="font-size:12px;line-height:1.6;">This page compares real-world regional airliners alongside <strong>fictional alternate-history concepts</strong> from Gulfstream, Dassault, and Embraer. Real-world benchmarks and VIP donor airframes are included for scale and reference.</p>
      </div>
      <div class="dossier-box">
        <h3>Two Competing Ideas</h3>
        <p style="font-size:12px;line-height:1.6;margin-bottom:8px;"><strong>Gulfstream (General Dynamics)</strong> takes an Airbus style approach: advanced flight decks, shared pilot training across aircraft sizes, heads up displays, and infrared vision systems to help airlines land in bad weather and cut operating costs.</p>
        <p style="font-size:12px;line-height:1.6;"><strong>Dassault</strong> takes an approach closer to Boeing with the 787 or Airbus with the A350: betting on aerodynamics and airframe design, from low speed wing performance in the early years to carbon fiber wings and new cockpit controls in its latest designs.</p>
      </div>
      <div class="dossier-box">
        <h3>The 1990s: Entering the Market</h3>
        <p style="font-size:12px;line-height:1.6;margin-bottom:8px;">Uncertain how big the regional jet market will get, Gulfstream starts cautiously with the unstretched <strong>IV-C</strong> and <strong>IV-SP-C</strong> (33 to 36 seats). Once 50 seat demand takes off against the CRJ100 and ERJ-145, it stretches the fuselage into the <strong>IV-LC</strong> (later renamed <strong>G4500</strong>), winning orders while fuel stays cheap.</p>
        <p style="font-size:12px;line-height:1.6;">Dassault launches the three engine <strong>Falcon 9000</strong>. Major US and European airlines avoid its maintenance costs, but exemption from twin engine overwater rules and strong hot, high altitude climb win steady orders across Africa, Asia, and the Pacific.</p>
      </div>
      <div class="dossier-box">
        <h3>The 2000s: Too Expensive at the Wrong Time</h3>
        <p style="font-size:12px;line-height:1.6;margin-bottom:8px;">When airlines ask for a twin engine Falcon 9000, Dassault builds the <strong>Falcon 4000</strong> from the Falcon 2000EX. Dropping the center engine cuts range and weight capacity, capping it at 40 to 44 seats while giving away the overwater and high altitude edge that kept the 9000 alive. To protect its existing niche operators, Dassault refreshes the 50 seat trijet as the <strong>Falcon 9000EX EASy</strong> with newer TFE731-60 engines and the EASy flight deck.</p>
        <p style="font-size:12px;line-height:1.6;margin-bottom:8px;">General Dynamics stretches the G550 into the 60 and 70 seat <strong>G5500</strong> and <strong>G5700</strong>, but their large engines and high price lose out once Embraer launches the wider four abreast E170 and E175.</p>
        <p style="font-size:12px;line-height:1.6;">Dassault pairs fly by wire controls with the larger Falcon 7X and 8X wing for the <strong>Falcon 70X</strong> and <strong>80X</strong>, which fill a small Arctic, mining, and mountain niche during years of expensive fuel.</p>
      </div>
      <div class="dossier-box">
        <h3>The 2020s: The Scope Clause Opening</h3>
        <p style="font-size:12px;line-height:1.6;margin-bottom:8px;">US pilot union contracts cap regional jets at 50 or 76 seats and 86,000 lb. Gulfstream and Dassault return with wider business jets that fit four abreast seating, launching the only new aircraft legal under those rules against the aging E175.</p>
        <p style="font-size:12px;line-height:1.6;margin-bottom:8px;">Gulfstream fits smaller wings from lighter models onto the standard <strong>G6000</strong> and <strong>G7000</strong> to meet US weight limits, keeping the full wings on extended range <strong>ER</strong> versions. Dassault answers on a single wing with the <strong>Falcon 60X</strong> and stretched <strong>75X</strong>.</p>
        <p style="font-size:12px;line-height:1.6;">To compete at the lower cost end of the 50 seat market, Embraer stretches the Praetor 600 into the <strong>ERJ-550</strong>, and Gulfstream responds with the <strong>G2800</strong>, stretched from the Gulfstream G280.</p>
      </div>
      <div class="dossier-box">
        <h3>Late 2020s and 2030s: Mainline Stretches</h3>
        <p style="font-size:12px;line-height:1.6;margin-bottom:8px;">Above 76 seats, scope clauses no longer apply. Gulfstream enters service with the lighter 100 seat <strong>G7500</strong>, while its geared turbofan <strong>G9000</strong> and <strong>G9500</strong> stretches consolidate lavatories and the main galley behind the wing to avoid placing doors near the rear engines. Evacuation testing, tailstrike software, and touchscreen overhead panels slow certification.</p>
        <p style="font-size:12px;line-height:1.6;">Dassault proposes the wide cabin, carbon wing <strong>Falcon 100X</strong> and <strong>130X</strong> with single lever throttle controls. Like the Falcon 10X itself, both remain paper airplanes while Dassault weighs the cost of new factory lines against Airbus and Embraer.</p>
      </div>
    </div>`;
  }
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
  a.download = `rj-comparator-${state.view}-${state.theme}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function init() {
  try {
    applyTheme(state.theme);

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
    stageNmRange.oninput = (e) => {
      state.stageNm = parseInt(e.target.value, 10);
      stageNmVal.textContent = `${state.stageNm} nm`;
      renderStage();
      renderAnalytics();
    };
    fuelPriceRange.oninput = (e) => {
      state.fuelPrice = parseFloat(e.target.value);
      fuelPriceVal.textContent = fmtFuelPrice();
      renderStage();
      renderAnalytics();
    };

    const loadRange = document.getElementById('loadRange');
    const loadVal = document.getElementById('loadVal');
    const syncLoadControls = () => {
      if (state.loadMode === 'fixed') {
        loadRange.min = '20'; loadRange.max = '150'; loadRange.step = '5';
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
        state.loadMode = btn.dataset.load;
        document.querySelectorAll('#missionGroup button[data-load]').forEach(b => b.classList.toggle('active', b === btn));
        syncLoadControls();
        renderStage();
        renderAnalytics();
      };
    });
    loadRange.oninput = (e) => {
      const v = parseInt(e.target.value, 10);
      if (state.loadMode === 'fixed') state.fixedPax = v;
      else state.loadFactor = v;
      syncLoadControls();
      renderStage();
      renderAnalytics();
    };

    const zoomRange = document.getElementById('zoomRange');
    const zoomVal = document.getElementById('zoomVal');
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
