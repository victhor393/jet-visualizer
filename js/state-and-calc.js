'use strict';

// Reads the active CSS theme tokens from :root / [data-theme="..."] so SVGs
// stay in sync with css/themes/*.css as the single source of truth.
function getActiveTheme() {
  const cs = getComputedStyle(document.documentElement);
  const v = (name, fb) => cs.getPropertyValue(name).trim() || fb;
  return {
    livery: false,
    bg: v('--bg', '#071324'),
    surface: v('--surface', '#0d1d34'),
    surface2: v('--surface-2', '#152a48'),
    border: v('--border', '#25456f'),
    text: v('--text', '#f0f7ff'),
    muted: v('--text-muted', '#9bc2e6'),
    accent: v('--accent', '#38bdf8'),
    accentFg: v('--accent-fg', '#06101e'),
    accent2: v('--accent-2', '#818cf8'),
    hoverBg: v('--hover-bg', 'rgba(255,255,255,0.09)'),
    grid: v('--svg-grid', '#142c4c'),
    fuseFill: v('--svg-fuse-fill', '#0e2542'),
    fuseStroke: v('--svg-fuse-stroke', '#dceeff'),
    winFill: v('--svg-win-fill', '#030a14'),
    tailColor: v('--svg-tail-color', '#1d4ed8'),
    cheat1: v('--svg-cheat-1', '#38bdf8'),
    cheat2: v('--svg-cheat-2', '#818cf8'),
    wingFill: v('--svg-wing-fill', '#143055')
  };
}

// =========================================================================
// 4. APPLICATION STATE (seeded from active DATASET)
// =========================================================================
const state = {
  view: 'side',
  theme: 'darkBlue',
  activePreset: DATASET.defaults.preset,
  activeIds: new Set((DATASET.presets.find(p => p.id === DATASET.defaults.preset) || DATASET.presets[0]).ids),
  align: 'nose',
  seatPitch: DATASET.defaults.seatPitch,
  premPitchC: DATASET.defaults.premPitchC,
  premPitchF: DATASET.defaults.premPitchF,
  cabinClass: 'Y',
  cabinSplit: 25,
  stageNm: DATASET.defaults.stageNm,
  fuelPrice: 2.80,
  loadMode: 'lf',
  loadFactor: 100,
  fixedPax: DATASET.defaults.fixedPax,
  zoom: DATASET.defaults.zoom,
  selectedId: DATASET.defaults.selectedId,
  compareA: DATASET.defaults.compareA,
  compareB: DATASET.defaults.compareB,
  ghostOpacity: 0.65,
  ghostMode: 'side',
  cabinMode: 'barrel',
  units: 'imp',
  drawerCollapsed: false,
  analyticsTab: 'matrix',
  sortKey: 'len',
  sortAsc: false,
  orderSource: 'matrix',
  rankMetric: 'range',
  layers: {
    datumGuides: true,
    noseCallouts: false,
    exitSpacing: true,
    stretchPlugs: false,
    tailstrike: false,
    dimensions: true,
    livery: true
  }
};

function getById(id) { return FLEET.find(a => a.id === id) || FLEET[0]; }
const LOWER_BETTER_KEYS = new Set(['casm', 'cashCasm', 'blockFuel', 'fuelPerPax', 'tripCost']);

function getBaseTSFC(eng) {
  for (const [re, val] of DATASET.tsfcTable) {
    if (re.test(eng)) return val;
  }
  return DATASET.defaultTsfc;
}

function calcEconomics(ac, stageOverride, fuelOverride) {
  const stageNm = stageOverride || state.stageNm;
  const fuelGalPrice = fuelOverride || state.fuelPrice;
  const seats = Math.max(1, calcPax(ac));
  const carriedPax = state.loadMode === 'fixed'
    ? Math.min(seats, state.fixedPax)
    : Math.max(1, Math.round(seats * (state.loadFactor / 100)));
  const spillPax = state.loadMode === 'fixed' ? Math.max(0, state.fixedPax - seats) : 0;
  const effLF = carriedPax / seats;

  // 1. Installed TSFC (core family + Reynolds/bleed scaling + trijet center-engine duct loss)
  const ec = DATASET.econ;
  const coreScale = Math.pow(ec.coreRefThrust / Math.max(ec.coreMinThrust, Math.min(ec.coreMaxThrust, ac.thrustEa)), ec.coreScaleExp);
  const isSDuct = ac.tailType === 'trijet-cruciform' || (ac.engLayout === 'wing-trijet' && ac.centerEngMount === 's-duct');
  const isStraightThrough = ac.engLayout === 'wing-trijet' && ac.centerEngMount === 'straight-through';
  const sDuctPen = isSDuct ? (ec.sDuctPen ?? 1.018) : (isStraightThrough ? (ec.straightThroughPen ?? 1.005) : 1.0);
  const tsfc = getBaseTSFC(ac.engines) * coreScale * sDuctPen;

  // 2. Wetted-area drag polar & cruise L/D
  const [lrc, hsc] = getSpeeds(ac);
  const mCr = Math.min(hsc, lrc + 0.02);
  const V = mCr * 573.6;
  const fusL = calcFusLen(ac);
  const dAvg = (ac.fusW + ac.fusH) / 2;
  const sWetFus = Math.PI * dAvg * fusL * 0.84;
  const sWetWing = 2.05 * Math.max(120, ac.wArea - ac.fusW * ac.wingRootChord * 0.70);
  const sWetTail = ac.wArea * (ac.tailType === 'conventional' ? 0.35 : 0.40);
  const nacL = ac.nacOD * (ac.nacOD >= 7.0 ? 1.95 : 2.28);
  const sWetNac = ac.engCount * Math.PI * ac.nacOD * nacL * (isSDuct ? 1.26 : 1.18);
  const sWet = sWetFus + sWetWing + sWetTail + sWetNac;

  const mac = ac.wArea / ac.span;
  const reScale = Math.pow((ec.reMacRef ?? 10.0) / Math.max(ec.reMinMac ?? 5.5, mac), ec.reExp ?? 0.14);
  let cfe = (ac.eis >= 2016 ? 0.00315 : (ac.eis >= 2001 ? 0.00340 : 0.00360)) * reScale;
  if (ac.isHighWing) cfe += 0.00040;
  const cd0 = cfe * (sWet / ac.wArea);

  const ar = (ac.span * ac.span) / ac.wArea;
  const wlFactor = (ac.wingtips === 'sharklet' || ac.wingtips === 'blended' || ac.wingtips === 'raked') ? 1.06 : (ac.wingtips !== 'none' ? 1.03 : 1.00);
  const oswald = (ac.eis >= 2015 ? 0.82 : 0.78) * (ac.engCount >= 3 ? 0.95 : 1.0);
  const k = 1 / (Math.PI * ar * wlFactor * oswald);
  const ldMax = 1 / (2 * Math.sqrt(cd0 * k));

  const zfw = ac.oew + carriedPax * 215;
  const wlZfw = zfw / ac.wArea;
  const wlEff = wlZfw < 65 ? 0.87 : (wlZfw < 82 ? 0.90 : 0.925);
  const ldCruise = ldMax * wlEff;

  // 3. Breguet mission fuel integration (45-min IFR reserve carried + SID/STAR airway routing + taxi + climb)
  const totThrust = ac.engCount * ac.thrustEa;
  const resFuel = 0.75 * tsfc * (zfw / ldCruise);
  const landW = zfw + resFuel;
  const airDist = stageNm + ec.airDistPadNm;
  const taxiFuel = ec.taxiBaseLb + ec.taxiThrustCoeff * totThrust * tsfc;
  const climbOverhead = ec.climbCoeff * landW * (tsfc / 0.60);
  const wStart = landW * Math.exp(((airDist - 25) * tsfc) / (V * ldCruise));
  const blockFuelLb = Math.round((wStart - landW) + climbOverhead + taxiFuel);
  const flightHr = stageNm / (V * (ec.flightCruiseEff ?? 0.91)) + (ec.flightPadHr ?? 0.12);
  const blockHr = flightHr + (ec.taxiBlockPadHr ?? 0.22);

  // 4. Direct Operating Cost (Constant-2026-USD new-build airline basis)
  const fuelCost = (blockFuelLb / 6.70) * fuelGalPrice;
  const fas = ac.isVip ? 1 : calcFAs(ac); // FAA Part 121 staffing based on installed seats
  const pilotMult = ec.reliefCrewHr && blockHr > ec.reliefCrewHr ? (blockHr > ec.reliefCrewHr + 4.0 ? 2.0 : 1.5) : 1.0;
  const pilotRate = ((ec.pilotBaseRate ?? 470) + (ec.pilotMtowRate ?? 2.35) * (ac.mtow / 1000)) * pilotMult;
  const crewCost = (pilotRate + fas * (ec.faRate ?? 105)) * blockHr;
  const afMaint = ((ec.afMaintHrBase ?? 155) + (ec.afMaintHrOew ?? 3.4) * (ac.oew / 1000)) * flightHr + ((ec.afMaintCycBase ?? 95) + (ec.afMaintCycOew ?? 1.8) * (ac.oew / 1000));
  const engMaint = ac.engCount * ((ec.engMaintHrPerEng ?? 85) * flightHr + (ec.engMaintCycPerEng ?? 65)) + (totThrust / 1000) * ((ec.engMaintHrThrust ?? 6.2) * flightHr + (ec.engMaintCycThrust ?? 4.4));
  const maintCost = afMaint + engMaint;
  const feesCost = (ec.feeMtowRate ?? 3.30) * (ac.mtow / 1000) + (ec.feeNavRate ?? 0.85) * (stageNm / 100) * Math.sqrt(ac.mtow / 2204.6) + (ec.feeFixed ?? 160) + (ec.feePerPax ?? 2.50) * carriedPax;

  const buildMult = ec.getBuildMult ? ec.getBuildMult(ac) : 1.0;
  const estPriceM = (ec.basePriceM + ec.oewPriceCoeff * (ac.oew / 1000) + ec.thrustPriceCoeff * (totThrust / 1000) + ec.engPriceCoeff * ac.engCount) * buildMult;

  const turnsPerDay = Math.min(ec.maxTurnsPerDay, ec.activeDayHours / (blockHr + ec.turnPadHours));
  const annualBlockHrs = turnsPerDay * blockHr * ec.annualDays;
  const ownerCost = ((estPriceM * (ec.leaseRateAnnual ?? 0.085) * 1e6) / annualBlockHrs) * blockHr;

  const cashTrip = fuelCost + crewCost + maintCost + feesCost;
  const totTrip = cashTrip + ownerCost;
  const stageSm = stageNm * 1.15078;
  const asm = seats * stageSm;
  const rpm = carriedPax * stageSm;
  return {
    seats,
    carriedPax,
    spillPax,
    effLF,
    blockFuelLb,
    fuelPerPaxLb: blockFuelLb / carriedPax,
    blockHr,
    ldCruise,
    tsfc,
    fuelCost,
    crewCost,
    maintCost,
    feesCost,
    ownerCost,
    cashTrip,
    totTrip,
    cashCasm: (cashTrip / asm) * 100,
    casm: (totTrip / asm) * 100,
    cashCrpm: (cashTrip / rpm) * 100,
    crpm: (totTrip / rpm) * 100,
    overRange: stageNm > ac.range
  };
}

const isDemandView = () => state.loadMode === 'fixed' || state.loadFactor < 100;
const fmtLoadTag = () => state.loadMode === 'fixed' ? `${state.fixedPax} pax` : `${state.loadFactor}% LF`;
const fmtCostUnitLbl = () => isDemandView() ? 'CRPM' : 'CASM';
const fmtFuelPrice = () => isMetric() ? `$${(state.fuelPrice / 3.78541).toFixed(2)}/L` : `$${state.fuelPrice.toFixed(2)}/gal`;
const fmtFuelMass = (lb) => isMetric() ? `${Math.round(lb * LB_TO_KG).toLocaleString()} kg` : `${Math.round(lb).toLocaleString()} lb`;
const fmtFuelMassD = (lb) => {
  const v = isMetric() ? Math.round(lb * LB_TO_KG) : Math.round(lb);
  return `${v >= 0 ? '+' : ''}${v.toLocaleString()} ${isMetric() ? 'kg' : 'lb'}`;
};
const fmtBlockTime = (hr) => {
  const totMin = Math.round(hr * 60);
  return `${Math.floor(totMin / 60)}h ${String(totMin % 60).padStart(2, '0')}m`;
};

function getActiveFleet() { return FLEET.filter(a => state.activeIds.has(a.id)); }
function getMetricVal(ac, key) {
  if (key === 'tw') return calcTW(ac);
  if (key === 'wl') return calcWL(ac);
  if (key === 'pax') return calcPax(ac);
  if (key === 'ld') return calcLD(ac);
  if (key === 'totalH') return calcTotalH(ac);
  if (key === 'casm') { const ec = calcEconomics(ac); return isDemandView() ? ec.crpm : ec.casm; }
  if (key === 'cashCasm') { const ec = calcEconomics(ac); return isDemandView() ? ec.cashCrpm : ec.cashCasm; }
  if (key === 'blockFuel') return calcEconomics(ac).blockFuelLb;
  if (key === 'fuelPerPax') return calcEconomics(ac).fuelPerPaxLb;
  if (key === 'tripCost') return calcEconomics(ac).totTrip;
  return ac[key];
}
function sortFleetByKey(list, key, asc) {
  const isEcon = LOWER_BETTER_KEYS.has(key);
  return [...list].sort((a, b) => {
    if (isEcon) {
      const oa = (state.stageNm > a.range ? 2 : 0) + (state.loadMode === 'fixed' && calcPax(a) < state.fixedPax ? 1 : 0);
      const ob = (state.stageNm > b.range ? 2 : 0) + (state.loadMode === 'fixed' && calcPax(b) < state.fixedPax ? 1 : 0);
      if (oa !== ob) return oa - ob;
    }
    const va = getMetricVal(a, key), vb = getMetricVal(b, key);
    if (typeof va === 'string') return asc ? va.localeCompare(vb) : vb.localeCompare(va);
    return asc ? va - vb : vb - va;
  });
}
function getSortedStageFleet() {
  const key = state.orderSource === 'rankings' ? state.rankMetric : state.sortKey;
  const asc = state.orderSource === 'rankings' ? LOWER_BETTER_KEYS.has(key) : state.sortAsc;
  return sortFleetByKey(getActiveFleet(), key, asc);
}
function getAnalyticsFleet() {
  if (state.view === 'cabin' || state.view === 'ghost') {
    const a = getById(state.compareA), b = getById(state.compareB);
    return a.id === b.id ? [a] : [a, b];
  }
  return getActiveFleet();
}
function calcFusLen(ac) { return ac.len - (ac.tailOverhang || 0); }
function calcTW(ac) { return (ac.engCount * ac.thrustEa) / ac.mtow; }
function calcWL(ac) { return ac.mtow / ac.wArea; }
function calcTotalH(ac) { return ac.gearH + ac.fusH + ac.finAboveCrown; }
function calcLD(ac) { return calcFusLen(ac) / ac.fusW; }

function getWheelRadiusFt(ac) {
  const base = ac.mtow > 350000 ? 2.05 : (ac.mtow > 200000 ? 1.75 : (ac.mtow > 120000 ? 1.45 : (ac.mtow > 70000 ? 1.18 : 0.98)));
  return Math.min(base, ac.gearH * 0.44);
}

// 3D wing-dihedral pylon & close-coupled nacelle height for low-wing underwing jets
function getUnderwingNacGeom(ac, spanFrac = 0.30) {
  const halfSpan = ac.span * 0.5;
  const halfW = ac.fusW * 0.5;
  const d = halfSpan * spanFrac;
  const dOut = Math.max(0, d - halfW * 0.72);
  const wingRiseFt = ac.fusH * 0.14 + Math.tan((5.5 * Math.PI) / 180) * dOut;
  // 737NG CFM56-7B has a flattened lower cowl (~90% vertical-to-horizontal ratio)
  const nacVertFt = ac.id === 'B736' ? ac.nacOD * 0.90 : ac.nacOD;
  const closeCouple = ac.id === 'A318' ? 0.02 : (ac.id === 'B736' ? 0.08 : 0.14);
  const nacTopAboveBellyFt = wingRiseFt + closeCouple * nacVertFt;
  return { d, dOut, wingRiseFt, nacVertFt, nacTopAboveBellyFt };
}

// Unit conversion helpers (range stays nm, speed stays Mach)
const FT_TO_M = 0.3048;
const IN_TO_CM = 2.54;
const SQFT_TO_SQM = 0.09290304;
const LB_TO_KG = 0.45359237;
const LBF_TO_KN = 0.0044482216;
const LBFT2_TO_KGM2 = 4.88242764;
const isMetric = () => state.units === 'metric';
const fmtLen = (ft, dec = 1) => isMetric() ? `${(ft * FT_TO_M).toFixed(dec)} m` : `${ft.toFixed(dec)}'`;
const fmtLenD = (ft, dec = 1) => { const v = isMetric() ? ft * FT_TO_M : ft; return `${v >= 0 ? '+' : ''}${v.toFixed(dec)}${isMetric() ? ' m' : "'"}`; };
const fmtIn = (ins, dec = 0) => isMetric() ? `${(ins * IN_TO_CM).toFixed(dec)} cm` : `${ins.toFixed(dec || (Number.isInteger(ins) ? 0 : 1))}"`;
const fmtArea = (sqft) => isMetric() ? `${(sqft * SQFT_TO_SQM).toFixed(1)} m²` : `${sqft.toLocaleString()} ft²`;
const fmtMass = (lb) => isMetric() ? `${Math.round(lb * LB_TO_KG).toLocaleString()} kg` : `${lb.toLocaleString()} lb`;
const fmtMassK = (lb) => isMetric() ? `${((lb * LB_TO_KG) / 1000).toFixed(1)} t` : `${(lb / 1000).toFixed(1)}k lb`;
const fmtMassKD = (lb) => { const v = isMetric() ? (lb * LB_TO_KG) / 1000 : lb / 1000; return `${v >= 0 ? '+' : ''}${v.toFixed(1)}${isMetric() ? ' t' : 'k lb'}`; };
const fmtMassCol = (lb) => isMetric() ? `${((lb * LB_TO_KG) / 1000).toFixed(1)} t` : `${(lb / 1000).toFixed(1)}k`;
const fmtWL = (v) => isMetric() ? `${(v * LBFT2_TO_KGM2).toFixed(0)} kg/m²` : `${v.toFixed(1)} lb/ft²`;
const fmtWLNum = (v) => isMetric() ? `${(v * LBFT2_TO_KGM2).toFixed(0)}` : `${v.toFixed(1)}`;
const fmtThrustEa = (lbf) => isMetric() ? `${(lbf * LBF_TO_KN).toFixed(1)} kN` : `${lbf.toLocaleString()} lbf`;
const fmtPitch = () => isMetric() ? `${Math.round(state.seatPitch * IN_TO_CM)} cm` : `${state.seatPitch}"`;
const fmtZoom = () => isMetric() ? `${(state.zoom / FT_TO_M).toFixed(2)} px/m` : `${state.zoom.toFixed(2)} px/ft`;
const fmtEngines = (ac) => {
  if (!isMetric()) return ac.engines;
  return `${ac.engines.replace(/\s*\([^)]*\)\s*$/, '')} (${fmtThrustEa(ac.thrustEa)} ea)`;
};

function parseLayoutBlocks(layoutStr) {
  return String(layoutStr || '2+2').split('+').map(Number).filter(n => n > 0);
}

function getPremSpec(layout, cls) {
  const isF = cls === 'F' || cls === 'FY';
  const blocks = parseLayoutBlocks(layout);
  const isTwinAisle = blocks.length >= 3;
  if (isF) {
    const map = {
      '1+2': '1+1', '2+2': '1+1', '2+3': '1+2', '3+3': '2+2',
      '2+3+2': '1+2+1', '2+4+2': '1+2+1', '2+5+2': '1+2+1', '3+3+3': '1+2+1', '3+4+3': '1+2+1'
    };
    return { pitchIn: state.premPitchF, layout: map[layout] || (isTwinAisle ? '1+2+1' : '1+1'), code: 'F' };
  }
  const map = {
    '1+2': '1+1', '2+2': '1+2', '2+3': '2+2', '3+3': '2+2',
    '2+3+2': '2+2+2', '2+4+2': '2+2+2', '2+5+2': '2+2+2', '3+3+3': '2+2+2', '3+4+3': '2+2+2'
  };
  return { pitchIn: state.premPitchC, layout: map[layout] || (isTwinAisle ? '2+2+2' : '1+1'), code: 'C' };
}

function fmtCabinModeTag() {
  if (state.cabinClass === 'Y') return fmtPitch();
  if (state.cabinClass === 'C') return `All-C @ ${fmtIn(state.premPitchC)}`;
  if (state.cabinClass === 'F') return `All-F @ ${fmtIn(state.premPitchF)}`;
  if (state.cabinClass === 'CY') return `C/Y ${state.cabinSplit}%`;
  return `F/Y ${state.cabinSplit}%`;
}

function calcSingleDeckLayout(layoutStr, usableCab, maxPax) {
  const yAbreast = parseLayoutBlocks(layoutStr).reduce((s, n) => s + n, 0);
  const yPitchFt = state.seatPitch / 12;
  if (state.cabinClass === 'Y') {
    const rows = Math.min(Math.floor(usableCab / yPitchFt), Math.ceil(maxPax / yAbreast));
    const total = Math.min(rows * yAbreast, maxPax);
    return { total, premPax: 0, yPax: total, premRows: 0, yRows: rows, premLayout: null, premPitchIn: 0, code: 'Y', summary: `${total}Y` };
  }
  const ps = getPremSpec(layoutStr, state.cabinClass);
  const pAbreast = parseLayoutBlocks(ps.layout).reduce((s, n) => s + n, 0);
  const pPitchFt = ps.pitchIn / 12;
  if (state.cabinClass === 'C' || state.cabinClass === 'F') {
    const premRows = Math.max(1, Math.min(Math.floor(usableCab / pPitchFt), Math.ceil(maxPax / pAbreast)));
    const premPax = Math.min(premRows * pAbreast, maxPax);
    return {
      total: premPax, premPax, yPax: 0, premRows, yRows: 0,
      premLayout: ps.layout, premPitchIn: ps.pitchIn, code: ps.code,
      summary: `${premPax}${ps.code}`
    };
  }
  const dividerFt = 1.5;
  const premRows = Math.max(1, Math.floor((usableCab * (state.cabinSplit / 100)) / pPitchFt));
  const remFt = Math.max(0, usableCab - (premRows * pPitchFt + dividerFt));
  const rawYRows = Math.floor(remFt / yPitchFt);
  const premPax = Math.min(premRows * pAbreast, maxPax);
  const yPax = Math.min(rawYRows * yAbreast, Math.max(0, maxPax - premPax));
  const yRows = Math.ceil(yPax / yAbreast);
  const total = premPax + yPax;
  return {
    total, premPax, yPax, premRows, yRows,
    premLayout: ps.layout, premPitchIn: ps.pitchIn, code: ps.code,
    summary: `${premPax}${ps.code}+${yPax}Y`
  };
}

function calcCabinLayout(ac) {
  if (ac.isVip) {
    return { total: ac.maxPax, premPax: 0, yPax: ac.maxPax, premRows: 0, yRows: 0, premLayout: null, premPitchIn: 0, code: 'VIP', summary: `${ac.maxPax} VIP` };
  }
  const main = calcSingleDeckLayout(ac.layout, ac.usableCab, ac.maxPax);
  if (!ac.upperDeck || !ac.upperDeck.usableCab) return main;
  const ud = ac.upperDeck;
  const up = calcSingleDeckLayout(ud.layout || '2+2', ud.usableCab, ud.maxPax || 60);
  const total = main.total + up.total;
  const premPax = main.premPax + up.premPax;
  const yPax = main.yPax + up.yPax;
  const summary = premPax > 0 && yPax > 0 ? `${premPax}${main.code}+${yPax}Y` : (premPax > 0 ? `${premPax}${main.code}` : `${yPax}Y`);
  return { ...main, total, premPax, yPax, upper: up, summary };
}

function calcPax(ac) { return calcCabinLayout(ac).total; }

function calcFAs(ac) {
  if (ac.isVip) return 0;
  return Math.max(1, Math.ceil(calcPax(ac) / 50));
}

// =========================================================================
// 5. VERTICAL DATUM RATIOS, SINGLE-CHAIN BAY ENGINE & WINDOW RENDERER
// =========================================================================
function getVerticalRatios(ac) {
  if (ac.upperDeck && !ac.hump) {
    // Full double-deck (e.g. A380): main deck occupies lower half, upper deck sits above
    return {
      winCYRatio: ac.winCYRatio ?? 0.61,
      floorRatio: 0.72,
      doorTopRatio: 0.50,
      doorBotRatio: 0.72,
      exitTopRatio: 0.52,
      exitBotRatio: 0.70,
      wingRootTopRatio: 0.76,
      cheatTopRatio: 0.68,
      cheatBotRatio: 0.74
    };
  }
  if (ac.isUnderwing) {
    return {
      winCYRatio: ac.winCYRatio ?? 0.39,
      floorRatio: 0.62,
      doorTopRatio: 0.18,
      doorBotRatio: 0.62,
      exitTopRatio: 0.23,
      exitBotRatio: 0.59,
      wingRootTopRatio: 0.68,
      cheatTopRatio: 0.56,
      cheatBotRatio: 0.65
    };
  }
  return {
    winCYRatio: ac.winCYRatio ?? (ac.winStyle === 'gulf_oval' ? 0.40 : 0.42),
    floorRatio: 0.78,
    doorTopRatio: 0.21,
    doorBotRatio: 0.80,
    exitTopRatio: 0.23,
    exitBotRatio: 0.73,
    wingRootTopRatio: 0.76,
    cheatTopRatio: 0.64,
    cheatBotRatio: 0.74
  };
}

function buildDeckChain(chainStr, startX, l1X, pitch, doorW, ws, isVip, deckTag) {
  const tokens = chainStr.split(',');
  const items = [];
  let cursor = startX;
  let winIdx = 0;
  let exitIdx = 0;
  const doorPillar = Math.max(1.10, pitch - ws.w);

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const isDoor = /^(L[1-5]C?|U[1-5])$/.test(tok);
    let cx = 0;
    let halfW = isDoor ? doorW / 2 : ws.w / 2;
    let label = '';

    if ((tok === 'L1' || tok === 'U1') && i === 0) {
      cx = l1X;
      label = tok === 'U1' ? 'U1 / UR1 Upper Deck Door' : (isVip ? 'L1 Forward Airstair Door' : 'L1 / R1 Forward Door');
    } else if (isDoor) {
      const prev = items[items.length - 1];
      cx = prev ? (prev.cx + prev.halfW + doorPillar + halfW) : l1X;
      cursor = cx + halfW + doorPillar + ws.w / 2;
      const isAft = i === tokens.length - 1;
      const prefix = deckTag ? `${deckTag} ` : '';
      label = tok === 'L2C'
        ? (isAft ? 'L2 / R2 Aft Type C Door' : 'L2 / R2 Mid-Forward Type C Door')
        : `${prefix}${tok} / ${tok.replace(/^L/, 'R').replace(/^U/, 'UR')} ${isAft ? 'Aft' : 'Cabin'} Door`;
    } else if (tok === 'E') {
      exitIdx++;
      cx = cursor;
      cursor += pitch;
      label = `${deckTag ? deckTag + ' ' : ''}Type III Overwing Exit #${exitIdx}`;
    } else {
      winIdx++;
      cx = cursor;
      cursor += pitch;
      label = `${deckTag ? deckTag + ' ' : ''}Cabin Window #${winIdx}`;
    }

    items.push({ tok, cx, halfW, isDoor, label, leftPillar: null, rightPillar: null });
  }

  for (let i = 0; i < items.length; i++) {
    if (i > 0) items[i].leftPillar = (items[i].cx - items[i].halfW) - (items[i - 1].cx + items[i - 1].halfW);
    if (i < items.length - 1) items[i].rightPillar = (items[i + 1].cx - items[i + 1].halfW) - (items[i].cx + items[i].halfW);
  }

  const exitNodes = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.isDoor) {
      exitNodes.push({ cx: it.cx, tag: it.tok });
    } else if (it.tok === 'E') {
      if (i === 0 || items[i - 1].tok !== 'E') exitNodes.push({ cx: it.cx, tag: 'E' });
      else exitNodes[exitNodes.length - 1].endCx = it.cx;
    }
  }

  const exitGaps = [];
  for (let i = 0; i < exitNodes.length - 1; i++) {
    const a = exitNodes[i], b = exitNodes[i + 1];
    const x1 = a.endCx !== undefined ? a.endCx : a.cx;
    const x2 = b.cx;
    exitGaps.push({ x1, x2, dist: x2 - x1, lbl: `${a.tag}→${b.tag}: ${fmtLen(x2 - x1)}` });
  }
  return { items, exitGaps };
}

function buildCabinChain(ac) {
  const ws = WIN_SPECS[ac.winStyle] || WIN_SPECS.airliner_sm;
  const main = buildDeckChain(ac.chain, ac.startX, ac.l1X, ac.pitch, ac.doorW, ws, ac.isVip, '');
  let upperItems = [], upperExitGaps = [];
  if (ac.upperDeck && ac.upperDeck.chain) {
    const ud = ac.upperDeck;
    const uws = WIN_SPECS[ud.winStyle || ac.winStyle] || ws;
    const up = buildDeckChain(ud.chain, ud.startX, ud.l1X ?? ud.startX, ud.pitch ?? ac.pitch, ud.doorW ?? ac.doorW, uws, false, 'Upper Deck');
    upperItems = up.items;
    upperExitGaps = up.exitGaps;
  }

  // Always honor explicit wingCenter so overwing exits never hijack wing/gear forward
  // Overwing exits / wingCenter sit ~32% back from wing-root LE on swept wings
  const wingCenterFt = ac.wingCenter;
  const wingLE = wingCenterFt - ac.wingRootChord * 0.32;
  const wingTE = wingLE + ac.wingRootChord;

  return { items: main.items, wingCenterFt, wingLE, wingTE, exitGaps: main.exitGaps, upperItems, upperExitGaps };
}

