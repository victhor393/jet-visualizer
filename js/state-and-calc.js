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
  cruiseSpeed: 'opt',
  cruiseAltOpt: true,
  cruiseAltFt: 35000,
  costIndexOpt: false,
  costIndex: 50,
  fuelPrice: 2.80,
  loadMode: 'lf',
  loadFactor: 100,
  fixedPax: DATASET.defaults.fixedPax,
  activeScenario: 'custom',
  headwindKt: 0,
  isaDeltaC: 0,
  reserveMin: 45,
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
    livery: true,
    showCabin: false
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

// Piecewise-linear lookup on [[x, y], ...] tables (clamped at both ends)
function lerpTable(tbl, x) {
  if (x <= tbl[0][0]) return tbl[0][1];
  for (let i = 1; i < tbl.length; i++) {
    if (x <= tbl[i][0]) {
      const [x0, y0] = tbl[i - 1], [x1, y1] = tbl[i];
      return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    }
  }
  return tbl[tbl.length - 1][1];
}

// ISA standard atmosphere (h in ft). delta = p/p0, theta = T/T0, sigma = rho/rho0.
const ISA_TROP_FT = 36089;
const ISA_TROP_THETA = 0.751865;
function isaAt(h, isaDeltaC = 0) {
  const dTheta = isaDeltaC / 288.15;
  if (h <= ISA_TROP_FT) {
    const theta = (1 - 6.87559e-6 * h) + dTheta;
    const delta = Math.pow(Math.max(0.01, 1 - 6.87559e-6 * h), 5.25588);
    return { theta, delta, sigma: delta / theta, aKt: 661.48 * Math.sqrt(theta) };
  }
  const theta = ISA_TROP_THETA + dTheta;
  const delta = 0.223361 * Math.exp(-(h - ISA_TROP_FT) / 20806.7);
  return { theta, delta, sigma: delta / theta, aKt: 661.48 * Math.sqrt(theta) };
}
// Calibrated airspeed (kt) -> Mach at pressure ratio delta (compressible pitot relation)
function casToMach(casKt, delta) {
  const qcP0 = Math.pow(1 + 0.2 * Math.pow(casKt / 661.48, 2), 3.5) - 1;
  return Math.sqrt(5 * (Math.pow(qcP0 / delta + 1, 2 / 7) - 1));
}

// Altitude-aware mission: integrates the climb in 1,000 ft steps (thrust lapse, drag polar
// at actual CL, 300 fpm residual-climb ceiling), then tries every feasible cruise level and
// keeps the one with the lowest trip fuel. A level is only feasible if climb + descent fit
// inside the sector, the wing is clear of buffet, and cruise thrust covers drag. Big, lightly
// loaded wings only pay off where the sector is long enough to climb high enough to use them.
// Missions are pure functions of their inputs; cache them so table sorts stay fast.
const MISSION_CACHE = new Map();
function flyProfileMission(ac, m) {
  const key = [ac.id, m.cd0, m.k, m.zfw, m.tsfcRef, m.mCr, m.stageNm, m.headwindKt || 0, m.isaDeltaC || 0, m.reserveMin || 45, Math.round(m.timeLbPerHr || 0), m.targetAltFt || 0, m.costIndex ?? 50].join('|');
  const hit = MISSION_CACHE.get(key);
  if (hit) return hit;
  if (MISSION_CACHE.size > 20000) MISSION_CACHE.clear();
  const res = flyProfileMissionUncached(ac, m);
  MISSION_CACHE.set(key, res);
  return res;
}
// Shared propulsion/aerodynamics/profile helpers for both fixed-stage mission and max-range solvers.
function createProfilePhysics(ac, m) {
  const { cd0, k, ldMax, zfw, tsfcRef, mCr, lrc, ec } = m;
  const mLrc = lrc || mCr;
  const headwindKt = m.headwindKt || 0;
  const isaDeltaC = m.isaDeltaC || 0;
  const reserveHr = (m.reserveMin || 45) / 60;
  const ci = Math.max(0, Math.min(100, m.costIndex ?? 50));
  const ciFrac = ci / 100;
  const pf = ec.profile;
  const S = ac.wArea;
  const sls = ac.engCount * ac.thrustEa;
  const certCeil = ac.ceilingFt || pf.defaultCeilingFt;
  const windFactor = headwindKt > 0 ? (mCr * 573.6) / Math.max(200, mCr * 573.6 - headwindKt) : 1;
  const clOpt = Math.sqrt(cd0 / k);

  const tsfcAt = (isa, M) => tsfcRef * Math.pow(Math.max(0.25, M) / pf.tsfcRefMach, pf.tsfcMachExp) * Math.sqrt(isa.theta / ISA_TROP_THETA);
  // Turbofan thrust lapse: lapses as sigma^lapseExp in the troposphere, then linearly with
  // pressure (delta) in the isothermal stratosphere; Mach curve captures initial ram-drag
  // drop followed by high-Mach ram pressure recovery (flat/slightly rising past M0.65).
  const tropSig = 0.223361 / ISA_TROP_THETA;
  const thrustAt = (isa, M, rating) => {
    const altLapse = isa.delta >= 0.223361
      ? Math.pow(isa.sigma, pf.lapseExp)
      : Math.pow(tropSig, pf.lapseExp) * (isa.delta / 0.223361) * (ISA_TROP_THETA / isa.theta);
    const machLapse = Math.max(0.55, 1 - 0.72 * M + 0.52 * M * M);
    return sls * rating * altLapse * machLapse;
  };
  // Wave drag (Lock's 4th-power law). Drag-divergence Mach sits just under Mmo at a
  // reference CL and falls as CL rises (Korn relation), so flying a small wing high and
  // fast at high CL costs drag instead of being free.
  const mmo = getSpeeds(ac)[2] || mCr;
  const cos3 = Math.pow(Math.cos(((ac.wingSweep ?? 25) * Math.PI) / 180), 3);
  const polar = (W, isa, M) => {
    const qS = 1481.35 * isa.delta * M * M * S;
    const cl = W / qS;
    const mdd = mmo - pf.mddBelowMmo - (pf.korn * (cl - pf.mddRefCl)) / cos3;
    const mcrit = mdd - 0.108;
    const cdw = M > mcrit ? 20 * Math.pow(M - mcrit, 4) : 0;
    const cd = cd0 + k * cl * cl + cdw;
    return { cl, drag: qS * cd, ld: cl / cd };
  };
  // Speed limits: 250 KCAS below 10,000 ft, otherwise the lower of the cruise Mach and a CAS cap
  const machAt = (h, isa, casCap) => Math.min(mCr, casToMach(h < 10000 ? 250 : casCap, isa.delta));

  // Hold at max L/D, flown low and slow (uses scenario reserveMin, default 45 min)
  const holdIsa = isaAt(pf.holdFt, isaDeltaC);
  const resFuel = reserveHr * tsfcAt(holdIsa, pf.holdMach) * (zfw / ldMax);
  const landTarget = zfw + resFuel;

  const buildClimb = (W0) => {
    // Lower-TWR aircraft transition from constant-CAS to constant-Mach earlier (at a gentler
    // climb Mach) so they don't spend excess thrust accelerating in thick mid-altitude air.
    const twClimb = sls / W0;
    const twFrac = Math.max(0, Math.min(1, (twClimb - 0.26) / 0.14));
    const mClimbCap = Math.min(mCr, mLrc * (0.93 + 0.07 * twFrac) + (mCr - mLrc) * twFrac * ciFrac);
    const toIsa = isaAt(0, isaDeltaC);
    const toFuel = thrustAt(toIsa, 0.25, 0.95) * tsfcAt(toIsa, 0.25) * pf.takeoffHr;
    let W = W0 - toFuel;
    const lv = [{ h: pf.climbStartFt, x: pf.takeoffNm, t: pf.takeoffHr, f: toFuel, W }];
    for (let h1 = pf.climbStartFt; h1 < certCeil;) {
      const h2 = Math.min(certCeil, Math.floor(h1 / 1000) * 1000 + 1000);
      const hm = (h1 + h2) / 2;
      const isa = isaAt(hm, isaDeltaC);
      const climbCasTarget = Math.max(230, (pf.climbCas - 45) + ciFrac * 90);
      let M = 0, V = 0, thr = 0, roc = -Infinity;
      const evalClimbCas = (cas) => {
        const casM = casToMach(cas, isa.delta);
        const mT = Math.min(casM, mClimbCap);
        const vT = mT * isa.aKt;
        const tT = thrustAt(isa, mT, pf.climbRating);
        const { drag } = polar(W, isa, mT);
        const accel = casM < mClimbCap ? (hm < ISA_TROP_FT ? 1 + 0.566 * mT * mT : 1 + 0.7 * mT * mT) : (hm < ISA_TROP_FT ? 1 - 0.133 * mT * mT : 1);
        const rT = ((tT - drag) / W) * vT * 101.269 / accel;
        return { mT, vT, tT, rT };
      };
      if (hm < 10000) {
        const r = evalClimbCas(250);
        M = r.mT; V = r.vT; thr = r.tT; roc = r.rT;
      } else if (ci === 0) {
        for (const cas of [pf.climbCas - 60, pf.climbCas - 40, pf.climbCas - 20, pf.climbCas]) {
          const r = evalClimbCas(cas);
          if (r.rT > roc) { roc = r.rT; M = r.mT; V = r.vT; thr = r.tT; }
        }
      } else {
        const casOpts = [climbCasTarget, pf.climbCas, pf.climbCas - 30, pf.climbCas - 60];
        for (const cas of casOpts) {
          const r = evalClimbCas(cas);
          if (r.rT > roc) { roc = r.rT; M = r.mT; V = r.vT; thr = r.tT; }
          if (r.rT >= pf.minRocFpm) { roc = r.rT; M = r.mT; V = r.vT; thr = r.tT; break; }
        }
      }
      if (roc < pf.minRocFpm) break;
      const dt = (h2 - h1) / roc / 60;
      const df = tsfcAt(isa, M) * thr * dt;
      W -= df;
      const prev = lv[lv.length - 1];
      lv.push({ h: h2, x: prev.x + V * dt, t: prev.t + dt, f: prev.f + df, W });
      h1 = h2;
    }
    return lv;
  };

  const buildDescent = () => {
    const descCasMin = Math.max(220, pf.climbCas - 55);
    const descCasMax = Math.min(305, pf.cruiseCasMax - 5);
    const descCas = descCasMin + ciFrac * (descCasMax - descCasMin);
    const descMachCap = Math.min(mCr + 0.01, mmo - 0.03);
    const descLv = [{ h: 0, x: 0, t: 0, f: 0 }];
    for (let h1 = 0; h1 < certCeil;) {
      const h2 = Math.min(certCeil, Math.floor(h1 / 1000) * 1000 + 1000);
      const hm = (h1 + h2) / 2;
      const isa = isaAt(hm, isaDeltaC);
      const mOpt = Math.sqrt(landTarget / (1481.35 * isa.delta * S * clOpt));
      const cas = hm < 10000 ? Math.min(250, descCas) : descCas;
      const mDesc = Math.min(descMachCap, Math.max(mOpt, casToMach(cas, isa.delta)));
      const baseGlide = Math.max(15.5, ldMax * pf.descentLdFrac);
      const ldStep = baseGlide * (1.12 - 0.24 * ciFrac);
      const dx = ((h2 - h1) / 6076.1) * ldStep;
      const vStep = mDesc * isa.aKt;
      const dt = dx / vStep;
      const df = sls * pf.idleThrustFrac * tsfcAt(isa, Math.max(0.35, mDesc)) * dt;
      const prev = descLv[descLv.length - 1];
      descLv.push({ h: h2, x: prev.x + dx, t: prev.t + dt, f: prev.f + df });
      h1 = h2;
    }
    return descLv;
  };

  // Returns { M, toc } if level flight is sustainable at (c.h, c.W), 'buffet' if past buffet
  // (caller should break), or null if thrust-limited at this level (caller should continue).
  const solveCruiseAt = (c, isa) => {
    let M = machAt(c.h, isa, pf.cruiseCasMax);
    let toc = polar(c.W, isa, M);
    if (toc.cl > pf.clBuffet) return 'buffet';
    if (toc.drag > thrustAt(isa, M, pf.cruiseRating)) {
      const mMinBuffet = Math.sqrt(c.W / (1481.35 * isa.delta * S * pf.clBuffet));
      const mMd = Math.sqrt(c.W / (1481.35 * isa.delta * S * clOpt));
      const mFloor = Math.max(0.50, mMinBuffet, Math.min(M, mMd));
      if (polar(c.W, isa, mFloor).drag > thrustAt(isa, mFloor, pf.cruiseRating)) return null;
      let lo = mFloor, hi = M;
      for (let b = 0; b < 8; b++) {
        const mid = (lo + hi) * 0.5;
        if (polar(c.W, isa, mid).drag <= thrustAt(isa, mid, pf.cruiseRating)) lo = mid;
        else hi = mid;
      }
      M = lo;
      toc = polar(c.W, isa, M);
    }
    return { M, toc };
  };

  return { pf, ci, certCeil, isaDeltaC, windFactor, tsfcAt, polar, resFuel, landTarget, buildClimb, buildDescent, solveCruiseAt };
}

function flyProfileMissionUncached(ac, m) {
  const { ldMax, tsfcRef, mCr, stageNm, ec } = m;
  const ph = createProfilePhysics(ac, m);
  const { pf, ci, certCeil, isaDeltaC, windFactor, tsfcAt, polar, resFuel, landTarget, buildClimb, buildDescent, solveCruiseAt } = ph;
  const airDist = (stageNm + ec.airDistPadNm) * windFactor;
  const descLv = buildDescent();

  let W0 = landTarget * (1 + (airDist * tsfcRef) / (mCr * 573.6 * ldMax * 0.85)) + 0.004 * landTarget;
  let best = null;
  for (let iter = 0; iter < 5; iter++) {
    const lv = buildClimb(W0);

    // --- evaluate each candidate cruise level
    best = null;
    let fallback = null;
    for (const c of lv) {
      if (c.h < pf.minCruiseFt || c.h % 1000 !== 0) continue;
      const isa = isaAt(c.h, isaDeltaC);
      const solved = solveCruiseAt(c, isa);
      if (solved === 'buffet') break;
      if (!solved) continue;
      const { M, toc } = solved;
      const V = M * isa.aKt;
      const dIdx = Math.min(descLv.length - 1, Math.round(c.h / 1000));
      const d = descLv[dIdx];
      const xd = d.x, td = d.t, fd = d.f;
      const xcr = airDist - c.x - xd;
      if (xcr < 0) {
        if (!fallback) fallback = { c, isa, M, V, xd, td, fd, dIdx };
        break;
      }
      const tsfcC = tsfcAt(isa, M);
      let wEnd = c.W, ld = toc.ld;
      for (let j = 0; j < 3; j++) {
        wEnd = c.W * Math.exp(-(xcr * tsfcC) / (V * ld));
        ld = polar((c.W + wEnd) / 2, isa, M).ld;
      }
      const tripFuel = c.f + (c.W - wEnd) + fd;
      // Cost-index choice: trade fuel against time-driven crew + maintenance cost
      const timeHr = c.t + xcr / V + td;
      const score = tripFuel + timeHr * (m.timeLbPerHr || 0);
      const isBetter = m.targetAltFt
        ? (c.h <= m.targetAltFt && (!best || c.h > best.alt))
        : (!best || score < best.score);
      if (isBetter) {
        const tocIdx = lv.indexOf(c);
        const climbPts = lv.slice(0, tocIdx + 1).map(p => ({ x: p.x, h: p.h }));
        const todNm = c.x + xcr;
        const totalDist = todNm + xd;
        const descPts = [];
        for (let di = dIdx; di >= 0; di--) {
          descPts.push({ x: totalDist - descLv[di].x, h: descLv[di].h });
        }
        const pts = [{ x: 0, h: 0 }, ...climbPts, ...descPts];
        const cruiseFuel = c.W - wEnd;
        best = {
          score, tripFuel, timeHr, landW: wEnd - fd, ld, tsfc: tsfcC, alt: c.h, mach: M,
          profile: {
            pts,
            airDist: totalDist,
            certCeilFt: certCeil,
            tocNm: c.x,
            todNm,
            climbMin: Math.round(c.t * 60),
            climbFpm: Math.round((c.h - pf.climbStartFt) / Math.max(0.005, c.t - pf.takeoffHr) / 60),
            cruiseNm: xcr,
            cruiseMin: Math.round((xcr / V) * 60),
            descentNm: xd,
            descentMin: Math.round(td * 60),
            descentFpm: Math.round(c.h / Math.max(0.005, td) / 60),
            costIndex: ci,
            climbFuel: c.f,
            cruiseFuel,
            descentFuel: fd
          }
        };
      }
    }
    if (!best) {
      // Sector too short for even the lowest cruise level: climb, then descend immediately
      const f = fallback || { c: lv[lv.length - 1], isa: isaAt(lv[lv.length - 1].h), M: mCr, V: mCr * 573.6, xd: 0, td: 0, fd: 0, dIdx: 0 };
      const p = polar(f.c.W, f.isa, f.M);
      const tocIdx = lv.indexOf(f.c);
      const climbPts = lv.slice(0, tocIdx >= 0 ? tocIdx + 1 : lv.length).map(pt => ({ x: pt.x, h: pt.h }));
      const totalDist = f.c.x + f.xd;
      const descPts = [];
      for (let di = f.dIdx ?? 0; di >= 0; di--) {
        descPts.push({ x: totalDist - descLv[di].x, h: descLv[di].h });
      }
      const pts = [{ x: 0, h: 0 }, ...climbPts, ...(descPts.length ? descPts : [{ x: totalDist, h: 0 }])];
      best = {
        tripFuel: f.c.f + f.fd, timeHr: f.c.t + f.td, landW: f.c.W - f.fd, ld: p.ld, tsfc: tsfcAt(f.isa, f.M), alt: f.c.h, mach: f.M,
        profile: {
          pts,
          airDist: totalDist,
          certCeilFt: certCeil,
          tocNm: f.c.x,
          todNm: f.c.x,
          climbMin: Math.round(f.c.t * 60),
          climbFpm: Math.round((f.c.h - pf.climbStartFt) / Math.max(0.005, f.c.t - pf.takeoffHr) / 60),
          cruiseNm: 0,
          cruiseMin: 0,
          descentNm: f.xd,
          descentMin: Math.round(f.td * 60),
          descentFpm: Math.round(f.c.h / Math.max(0.005, f.td) / 60),
          costIndex: ci,
          climbFuel: f.c.f,
          cruiseFuel: 0,
          descentFuel: f.fd
        }
      };
    }
    const err = landTarget - best.landW;
    W0 += err;
    if (Math.abs(err) < 2) break;
  }
  return { ...best, resFuel, takeoffW: W0, climbCeilFt: best.alt };
}

// Forward maximum-range solver: starts at exact available takeoff weight
// W0 = ZFW + min(MTOW - ZFW, maxFuelLb - taxiFuel) and integrates climb, multi-step
// Breguet cruise, and descent directly using the same physics & active scenario settings.
const RANGE_CACHE = new Map();
function flyProfileRange(ac, m) {
  const key = [ac.id, m.cd0, m.k, m.zfw, m.tsfcRef, m.mCr, m.headwindKt || 0, m.isaDeltaC || 0, m.reserveMin || 45, m.targetAltFt || 0, m.costIndex ?? 50, m.taxiFuel || 0].join('|');
  const hit = RANGE_CACHE.get(key);
  if (hit !== undefined) return hit;
  if (RANGE_CACHE.size > 20000) RANGE_CACHE.clear();
  const res = flyProfileRangeUncached(ac, m);
  RANGE_CACHE.set(key, res);
  return res;
}
function flyProfileRangeUncached(ac, m) {
  const { zfw, ec, taxiFuel } = m;
  const maxTankTakeoff = ac.maxFuelLb ? Math.max(0, ac.maxFuelLb - (taxiFuel || 0)) : Infinity;
  const takeoffFuelAvail = Math.min(Math.max(0, ac.mtow - zfw), maxTankTakeoff);
  const W0 = zfw + takeoffFuelAvail;
  const ph = createProfilePhysics(ac, m);
  const { pf, isaDeltaC, windFactor, tsfcAt, polar, landTarget, buildClimb, buildDescent, solveCruiseAt } = ph;
  if (W0 <= landTarget) return 0;

  const lv = buildClimb(W0);
  const descLv = buildDescent();
  let bestNm = 0, bestAlt = 0;
  for (const c of lv) {
    if (c.h < pf.minCruiseFt || c.h % 1000 !== 0) continue;
    if (m.targetAltFt && c.h > m.targetAltFt) break;
    const isa = isaAt(c.h, isaDeltaC);
    const solved = solveCruiseAt(c, isa);
    if (solved === 'buffet') break;
    if (!solved) continue;
    const { M } = solved;
    const d = descLv[Math.min(descLv.length - 1, Math.round(c.h / 1000))];
    const wTod = landTarget + d.f;
    if (c.W <= wTod) continue;
    const V = M * isa.aKt;
    const tsfcC = tsfcAt(isa, M);
    // 4-step Breguet integration over [wTod, c.W] so L/D tracks fuel burn on long sectors
    let xcr = 0;
    const steps = 4;
    for (let s = 0; s < steps; s++) {
      const w1 = c.W - (c.W - wTod) * (s / steps);
      const w2 = c.W - (c.W - wTod) * ((s + 1) / steps);
      const ldMid = polar((w1 + w2) / 2, isa, M).ld;
      xcr += ((V * ldMid) / tsfcC) * Math.log(w1 / w2);
    }
    const gndNm = (c.x + xcr + d.x) / windFactor - ec.airDistPadNm;
    if (m.targetAltFt ? (c.h >= bestAlt) : (gndNm > bestNm)) {
      bestNm = gndNm;
      bestAlt = c.h;
    }
  }
  return Math.max(0, Math.round(bestNm));
}

function calcAeroBase(ac, ciOverride) {
  const effCI = ciOverride !== undefined ? ciOverride : state.costIndex;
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

  // 2. Wetted-area drag polar & cruise L/D (Optimal = Cost Index driven: 0=LRC, 50=Opt, 100=HSC)
  const [lrc, hsc] = getSpeeds(ac);
  const mOptCr = lrc + Math.min(0.02, (hsc - lrc) * 0.5);
  const mCi = effCI <= 50
    ? lrc + (mOptCr - lrc) * (effCI / 50)
    : mOptCr + (hsc - mOptCr) * ((effCI - 50) / 50);
  const mCr = state.cruiseSpeed === 'lrc' ? lrc : (state.cruiseSpeed === 'max' ? hsc : mCi);
  const V = mCr * 573.6;
  const fusL = calcFusLen(ac);
  const dAvg = (ac.fusW + ac.fusH) / 2;
  const sWetFus = Math.PI * dAvg * fusL * 0.84;
  const sWetWing = 2.05 * Math.max(120, ac.wArea - ac.fusW * ac.wingRootChord * 0.70);
  const sWetTail = ac.wArea * (ac.tailType === 'conventional' ? 0.35 : 0.40);
  const nacL = ac.nacOD * (ac.nacOD >= 7.0 ? 1.95 : 2.28);
  // S-duct trijets bury the center engine inside the aft fuselage/tailcone, so only the
  // outer pods plus a dorsal intake fairing add external nacelle wetted area.
  const nacEquiv = isSDuct ? ((ac.engCount - 1) * 1.18 + 0.55) : (ac.engCount * 1.18);
  const sWetNac = Math.PI * ac.nacOD * nacL * nacEquiv;
  const sWet = sWetFus + sWetWing + sWetTail + sWetNac;

  const mac = ac.wArea / ac.span;
  const reScale = Math.pow((ec.reMacRef ?? 10.0) / Math.max(ec.reMinMac ?? 5.5, mac), ec.reExp ?? 0.14);
  // Aero technology level follows the year the wing/airframe design entered service
  // (`aeroEis`), so refreshed derivatives don't get a free drag cut from a later EIS date.
  const aeroYear = ac.aeroEis ?? ac.eis;
  let cfe = (ec.cfeByYear
    ? lerpTable(ec.cfeByYear, aeroYear)
    : (ac.eis >= 2016 ? 0.00315 : (ac.eis >= 2001 ? 0.00340 : 0.00360))) * reScale;
  if (ac.isHighWing) cfe += 0.00040;
  const cd0 = cfe * (sWet / ac.wArea);

  const ar = (ac.span * ac.span) / ac.wArea;
  const wlFactor = (ac.wingtips === 'sharklet' || ac.wingtips === 'blended' || ac.wingtips === 'raked') ? 1.06 : (ac.wingtips !== 'none' ? 1.03 : 1.00);
  const oswald = (ec.oswaldByYear ? lerpTable(ec.oswaldByYear, aeroYear) : (ac.eis >= 2015 ? 0.82 : 0.78))
    * (ac.engCount >= 3 ? (ec.multiEngineOswaldPen ?? 0.95) : 1.0);
  const k = 1 / (Math.PI * ar * wlFactor * oswald);
  const ldMax = 1 / (2 * Math.sqrt(cd0 * k));

  const zfw = ac.oew + carriedPax * 215;
  const totThrust = ac.engCount * ac.thrustEa;
  const taxiFuel = ec.taxiBaseLb + ec.taxiThrustCoeff * totThrust * tsfc;
  const buildMult = ec.getBuildMult ? ec.getBuildMult(ac) : 1.0;
  const estPriceM = (ec.basePriceM + ec.oewPriceCoeff * (ac.oew / 1000) + ec.thrustPriceCoeff * (totThrust / 1000) + ec.engPriceCoeff * ac.engCount) * buildMult;

  return { seats, carriedPax, spillPax, effLF, ec, tsfc, lrc, mCr, V, cd0, k, ldMax, zfw, totThrust, taxiFuel, estPriceM };
}

function calcRange(ac, ciOverride) {
  const effCI = ciOverride !== undefined ? ciOverride : (state.costIndexOpt ? findOptimalCI(ac, state.stageNm, state.fuelPrice) : state.costIndex);
  const b = calcAeroBase(ac, effCI);
  const { ec, tsfc, lrc, mCr, V, cd0, k, ldMax, zfw, taxiFuel } = b;
  if (ec.profile) {
    return flyProfileRange(ac, {
      cd0, k, ldMax, zfw, tsfcRef: tsfc, mCr, lrc, ec, taxiFuel,
      headwindKt: state.headwindKt, isaDeltaC: state.isaDeltaC, reserveMin: state.reserveMin,
      targetAltFt: state.cruiseAltOpt ? null : state.cruiseAltFt,
      costIndex: effCI
    });
  }
  const wlZfw = zfw / ac.wArea;
  const wlEff = wlZfw < 65 ? 0.87 : (wlZfw < 82 ? 0.90 : 0.925);
  const ldCruise = ldMax * wlEff;
  const resHr = (state.reserveMin || 45) / 60;
  const resFuel = resHr * tsfc * (zfw / ldCruise);
  const landW = zfw + resFuel;
  const maxTankTakeoff = ac.maxFuelLb ? Math.max(0, ac.maxFuelLb - taxiFuel) : Infinity;
  const W0 = zfw + Math.min(Math.max(0, ac.mtow - zfw), maxTankTakeoff);
  const climbOverhead = ec.climbCoeff * landW * (tsfc / 0.60);
  const wCruiseStart = W0 - climbOverhead;
  if (wCruiseStart <= landW) return 0;
  const airDist = 25 + ((V * ldCruise) / tsfc) * Math.log(wCruiseStart / landW);
  const vGnd = Math.max(200, V - (state.headwindKt || 0));
  return Math.max(0, Math.round(airDist * (vGnd / V) - ec.airDistPadNm));
}

function calcPayloadRange(ac) {
  const b = calcAeroBase(ac);
  const { ec, tsfc, lrc, mCr, V, cd0, k, ldMax, taxiFuel } = b;
  const maxTankTakeoff = ac.maxFuelLb ? Math.max(0, ac.maxFuelLb - taxiFuel) : Infinity;
  const maxPay = Math.min(Math.max(0, ac.mtow - ac.oew), b.seats * 215);
  const payMaxFuel = Math.max(0, Math.min(maxPay, ac.mtow - ac.oew - maxTankTakeoff));

  const rangeAt = (payLb) => {
    const zfw = ac.oew + payLb;
    if (ec.profile) {
      return flyProfileRange(ac, {
        cd0, k, ldMax, zfw, tsfcRef: tsfc, mCr, lrc, ec, taxiFuel,
        headwindKt: state.headwindKt, isaDeltaC: state.isaDeltaC, reserveMin: state.reserveMin,
        targetAltFt: state.cruiseAltOpt ? null : state.cruiseAltFt,
        costIndex: state.costIndex
      });
    }
    const wlZfw = zfw / ac.wArea;
    const wlEff = wlZfw < 65 ? 0.87 : (wlZfw < 82 ? 0.90 : 0.925);
    const ldCruise = ldMax * wlEff;
    const resHr = (state.reserveMin || 45) / 60;
    const resFuel = resHr * tsfc * (zfw / ldCruise);
    const landW = zfw + resFuel;
    const W0 = zfw + Math.min(Math.max(0, ac.mtow - zfw), maxTankTakeoff);
    const climbOverhead = ec.climbCoeff * landW * (tsfc / 0.60);
    const wCruiseStart = W0 - climbOverhead;
    if (wCruiseStart <= landW) return 0;
    const airDist = 25 + ((V * ldCruise) / tsfc) * Math.log(wCruiseStart / landW);
    const vGnd = Math.max(200, V - (state.headwindKt || 0));
    return Math.max(0, Math.round(airDist * (vGnd / V) - ec.airDistPadNm));
  };

  const makePt = (payLb, tag) => {
    const fuelLb = Math.min(Math.max(0, ac.mtow - ac.oew - payLb), maxTankTakeoff);
    return {
      payLb: Math.round(payLb),
      rangeNm: rangeAt(payLb),
      fuelLb: Math.round(fuelLb + taxiFuel),
      towLb: Math.round(ac.oew + payLb + fuelLb),
      tag: tag || null
    };
  };

  const pts = [{ payLb: Math.round(maxPay), rangeNm: 0, fuelLb: 0, towLb: Math.round(ac.oew + maxPay), tag: 'Max Payload' }];
  const ptB = makePt(maxPay, 'Full Pax');
  pts.push(ptB);

  const hasMtowSlope = payMaxFuel < maxPay - 50;
  let ptC = ptB;
  if (hasMtowSlope) {
    for (const f of [0.25, 0.5, 0.75]) {
      pts.push(makePt(maxPay - (maxPay - payMaxFuel) * f));
    }
    ptC = makePt(payMaxFuel, 'Max Fuel (MTOW)');
    pts.push(ptC);
  }
  if (payMaxFuel > 50) {
    for (const f of [0.25, 0.5, 0.75]) {
      pts.push(makePt(payMaxFuel * (1 - f)));
    }
  }
  const ptD = makePt(0, 'Ferry Range');
  pts.push(ptD);

  const curPay = Math.round(b.carriedPax * 215);
  const curMaxRange = rangeAt(curPay);
  return {
    pts,
    seats: b.seats,
    hasMtowSlope,
    maxPay: Math.round(maxPay),
    payMaxFuel: Math.round(payMaxFuel),
    ptB, ptC, ptD,
    maxTankLb: Number.isFinite(maxTankTakeoff) ? Math.round(maxTankTakeoff + taxiFuel) : null,
    cur: {
      payLb: curPay,
      pax: b.carriedPax,
      rangeNm: state.stageNm,
      maxRangeAtPay: curMaxRange,
      inEnvelope: state.stageNm <= curMaxRange
    }
  };
}

// Per-aircraft optimal Cost Index search: finds the CI (0–100, step 5) that minimizes
// total trip DOC for the current stage, fuel price, payload, and scenario conditions.
const OPT_CI_CACHE = new Map();
function findOptimalCI(ac, stageNm, fuelGalPrice) {
  const seats = Math.max(1, calcPax(ac));
  const carriedPax = state.loadMode === 'fixed'
    ? Math.min(seats, state.fixedPax)
    : Math.max(1, Math.round(seats * (state.loadFactor / 100)));
  const key = [ac.id, stageNm, fuelGalPrice.toFixed(2), carriedPax, state.headwindKt || 0, state.isaDeltaC || 0, state.reserveMin || 45, state.cruiseSpeed, state.cruiseAltOpt ? 0 : state.cruiseAltFt].join('|');
  const hit = OPT_CI_CACHE.get(key);
  if (hit !== undefined) return hit;
  if (OPT_CI_CACHE.size > 10000) OPT_CI_CACHE.clear();

  let bestCi = 50, bestTrip = Infinity;
  for (const ci of [0, 20, 40, 60, 80, 100]) {
    const t = calcEconomicsAtCI(ac, stageNm, fuelGalPrice, ci, true).totTrip;
    if (t < bestTrip) { bestTrip = t; bestCi = ci; }
  }
  const center = bestCi;
  for (const d of [-10, -5, 5, 10]) {
    const ci = center + d;
    if (ci < 0 || ci > 100) continue;
    const t = calcEconomicsAtCI(ac, stageNm, fuelGalPrice, ci, true).totTrip;
    if (t < bestTrip) { bestTrip = t; bestCi = ci; }
  }
  OPT_CI_CACHE.set(key, bestCi);
  return bestCi;
}

function calcEconomics(ac, stageOverride, fuelOverride) {
  const stageNm = stageOverride || state.stageNm;
  const fuelGalPrice = fuelOverride || state.fuelPrice;
  const effCI = state.costIndexOpt ? findOptimalCI(ac, stageNm, fuelGalPrice) : state.costIndex;
  return calcEconomicsAtCI(ac, stageNm, fuelGalPrice, effCI, false);
}

function calcEconomicsAtCI(ac, stageNm, fuelGalPrice, effCI, skipRange) {
  const { seats, carriedPax, spillPax, effLF, ec, tsfc, lrc, mCr, V, cd0, k, ldMax, zfw, totThrust, taxiFuel, estPriceM } = calcAeroBase(ac, effCI);

  let ldCruise, blockFuelLb, flightHr, cruiseTsfc = tsfc, cruiseAltFt = null, cruiseMach = null, missionProfile = null;
  if (ec.profile) {
    // 3a. Altitude-aware climb / cruise / descent mission (see flyProfileMission)
    // Hourly time cost (crew + hourly maintenance + lease, which is spread over the
    // block hours the day can hold) expressed in lb of fuel, i.e. a cost index
    const hrCost = (ec.pilotBaseRate ?? 470) + (ec.pilotMtowRate ?? 2.35) * (ac.mtow / 1000)
      + (ac.isVip ? 1 : calcFAs(ac)) * (ec.faRate ?? 105)
      + (ec.afMaintHrBase ?? 155) + (ec.afMaintHrOew ?? 3.4) * (ac.oew / 1000)
      + ac.engCount * (ec.engMaintHrPerEng ?? 85) + (totThrust / 1000) * (ec.engMaintHrThrust ?? 6.2)
      + (estPriceM * (ec.leaseRateAnnual ?? 0.085) * 1e6) / (ec.activeDayHours * ec.annualDays);
    // Reference $2.80/gal so the Cost Index slider alone controls the fuel-vs-time profile
    // while the Fuel Price slider only changes monetary costs (never physical burn or FL).
    const timeLbPerHr = (hrCost / (2.80 / 6.70)) * (effCI / 50);
    const mis = flyProfileMission(ac, {
      cd0, k, ldMax, zfw, tsfcRef: tsfc, mCr, lrc, stageNm, ec, timeLbPerHr,
      headwindKt: state.headwindKt, isaDeltaC: state.isaDeltaC, reserveMin: state.reserveMin,
      targetAltFt: state.cruiseAltOpt ? null : state.cruiseAltFt,
      costIndex: effCI
    });
    ldCruise = mis.ld;
    cruiseTsfc = mis.tsfc;
    cruiseAltFt = mis.alt;
    cruiseMach = mis.mach;
    missionProfile = mis.profile;
    blockFuelLb = Math.round(mis.tripFuel + taxiFuel);
    flightHr = mis.timeHr + (ec.profile.terminalPadHr ?? 0.10);
  } else {
    // 3b. Legacy single-segment Breguet (reserve carried + SID/STAR airway routing + taxi + climb)
    const wlZfw = zfw / ac.wArea;
    const wlEff = wlZfw < 65 ? 0.87 : (wlZfw < 82 ? 0.90 : 0.925);
    ldCruise = ldMax * wlEff;
    const resHr = (state.reserveMin || 45) / 60;
    const vGnd = Math.max(200, V - (state.headwindKt || 0));
    const resFuel = resHr * tsfc * (zfw / ldCruise);
    const landW = zfw + resFuel;
    const airDist = (stageNm + ec.airDistPadNm) * (V / vGnd);
    const climbOverhead = ec.climbCoeff * landW * (tsfc / 0.60);
    const wStart = landW * Math.exp(((airDist - 25) * tsfc) / (V * ldCruise));
    blockFuelLb = Math.round((wStart - landW) + climbOverhead + taxiFuel);
    flightHr = stageNm / (vGnd * (ec.flightCruiseEff ?? 0.91)) + (ec.flightPadHr ?? 0.12);
  }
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


  const turnsPerDay = Math.min(ec.maxTurnsPerDay, ec.activeDayHours / (blockHr + ec.turnPadHours));
  const annualBlockHrs = turnsPerDay * blockHr * ec.annualDays;
  const ownerCost = ((estPriceM * (ec.leaseRateAnnual ?? 0.085) * 1e6) / annualBlockHrs) * blockHr;

  const cashTrip = fuelCost + crewCost + maintCost + feesCost;
  const totTrip = cashTrip + ownerCost;
  const stageSm = stageNm * 1.15078;
  const asm = seats * stageSm;
  const rpm = carriedPax * stageSm;
  const maxRangeNm = skipRange ? 0 : calcRange(ac, effCI);
  return {
    seats,
    carriedPax,
    spillPax,
    effLF,
    blockFuelLb,
    fuelPerPaxLb: blockFuelLb / carriedPax,
    blockHr,
    ldCruise,
    tsfc: cruiseTsfc,
    cruiseAltFt,
    cruiseMach,
    costIndex: effCI,
    missionProfile,
    estPriceM,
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
    maxRangeNm,
    overRange: stageNm > maxRangeNm
  };
}

const isDemandView = () => state.loadMode === 'fixed' || state.loadFactor < 100;
const fmtLoadTag = () => state.loadMode === 'fixed' ? `${state.fixedPax} pax` : `${state.loadFactor}% LF`;
const fmtScenarioConstraints = () => {
  const parts = [];
  if (state.headwindKt > 0) parts.push(`+${state.headwindKt}kt HW`);
  if (state.isaDeltaC > 0) parts.push(`ISA+${state.isaDeltaC}°C`);
  if (state.reserveMin && state.reserveMin !== 45) parts.push(`${state.reserveMin}m res`);
  return parts.join(' • ');
};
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
  if (key === 'range') return calcRange(ac);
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
      const oa = (state.stageNm > calcRange(a) ? 2 : 0) + (state.loadMode === 'fixed' && calcPax(a) < state.fixedPax ? 1 : 0);
      const ob = (state.stageNm > calcRange(b) ? 2 : 0) + (state.loadMode === 'fixed' && calcPax(b) < state.fixedPax ? 1 : 0);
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
  if (ac.id === 'B736') return 1.54;
  const base = ac.mtow > 350000 ? 2.05 : (ac.mtow > 200000 ? 1.75 : (ac.mtow > 120000 ? 1.48 : (ac.mtow > 70000 ? 1.18 : 0.98)));
  return Math.min(base, ac.gearH * 0.42);
}

// 3D wing-dihedral pylon & close-coupled nacelle height for low-wing underwing jets
function getUnderwingNacGeom(ac, spanFrac = 0.30) {
  const halfSpan = ac.span * 0.5;
  const halfW = ac.fusW * 0.5;
  const d = halfSpan * spanFrac;
  const dOut = Math.max(0, d - halfW * 0.72);
  const wingRiseFt = ac.fusH * 0.24 + Math.tan((4.8 * Math.PI) / 180) * dOut;
  // 737NG CFM56-7B has a flattened lower cowl (~94% vertical-to-horizontal ratio) slung forward with ~1.8 ft ground clearance!
  // Embraer E-Jet E1 (CF34-8E/10E) sits cleanly beneath the low double-bubble wing (`0.255*H`, ~1.5 ft clearance); E2 GTF sits close-coupled with ~1.55 ft clearance!
  const nacVertFt = ac.id === 'B736' ? ac.nacOD * 0.94 : ac.nacOD;
  const isEJet = ac.noseProfile === 'ejet' || ac.noseProfile === 'e195_e2';
  const isE2 = isEJet && ac.wingtips === 'raked';
  const nacTopAboveBellyFt = ac.id === 'B736'
    ? ac.fusH * 0.305
    : (isE2
      ? Math.max(ac.fusH * 0.24, nacVertFt - (ac.gearH - 1.55))
      : (isEJet
        ? ac.fusH * 0.255
        : (wingRiseFt + (ac.id === 'A318' ? 0.02 : 0.08) * nacVertFt)));
  return { d, dOut, wingRiseFt, nacVertFt, nacTopAboveBellyFt };
}

// Unit conversion helpers (range stays nm, speed stays Mach)
const FT_TO_M = 0.3048;
const IN_TO_CM = 2.54;
const SQFT_TO_SQM = 0.09290304;
const CUFT_TO_CUM = 0.0283168466;
const LB_TO_KG = 0.45359237;
const LBF_TO_KN = 0.0044482216;
const LBFT2_TO_KGM2 = 4.88242764;
const isMetric = () => state.units === 'metric';
const fmtLen = (ft, dec = 1) => isMetric() ? `${(ft * FT_TO_M).toFixed(dec)} m` : `${ft.toFixed(dec)}'`;
const fmtLenD = (ft, dec = 1) => { const v = isMetric() ? ft * FT_TO_M : ft; return `${v >= 0 ? '+' : ''}${v.toFixed(dec)}${isMetric() ? ' m' : "'"}`; };
const fmtIn = (ins, dec = 0) => isMetric() ? `${(ins * IN_TO_CM).toFixed(dec)} cm` : `${ins.toFixed(dec || (Number.isInteger(ins) ? 0 : 1))}"`;
const fmtArea = (sqft) => isMetric() ? `${(sqft * SQFT_TO_SQM).toFixed(1)} m²` : `${sqft.toLocaleString()} ft²`;
const fmtVol = (cuft) => isMetric() ? `${(cuft * CUFT_TO_CUM).toFixed(1)} m³` : `${Math.round(cuft).toLocaleString()} ft³`;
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
    const rawRows = Math.floor(usableCab / yPitchFt);
    const rows = Math.min(rawRows, Math.ceil(maxPax / yAbreast));
    const total = Math.min(rows * yAbreast, maxPax);
    const hitCap = rawRows * yAbreast > maxPax;
    return { total, premPax: 0, yPax: total, premRows: 0, yRows: rows, premLayout: null, premPitchIn: 0, code: 'Y', hitCap, summary: `${total}Y` };
  }
  const ps = getPremSpec(layoutStr, state.cabinClass);
  const pAbreast = parseLayoutBlocks(ps.layout).reduce((s, n) => s + n, 0);
  const pPitchFt = ps.pitchIn / 12;
  if (state.cabinClass === 'C' || state.cabinClass === 'F') {
    const rawPrem = Math.floor(usableCab / pPitchFt);
    const premRows = Math.max(1, Math.min(rawPrem, Math.ceil(maxPax / pAbreast)));
    const premPax = Math.min(premRows * pAbreast, maxPax);
    const hitCap = rawPrem * pAbreast > maxPax;
    return {
      total: premPax, premPax, yPax: 0, premRows, yRows: 0,
      premLayout: ps.layout, premPitchIn: ps.pitchIn, code: ps.code, hitCap,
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
  const hitCap = premPax + rawYRows * yAbreast > maxPax;
  return {
    total, premPax, yPax, premRows, yRows,
    premLayout: ps.layout, premPitchIn: ps.pitchIn, code: ps.code, hitCap,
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
    const hiWin = ac.noseProfile === 'ejet';
    return {
      winCYRatio: ac.winCYRatio ?? (hiWin ? 0.365 : 0.385),
      floorRatio: 0.62,
      doorTopRatio: hiWin ? 0.16 : 0.165,
      doorBotRatio: hiWin ? 0.60 : 0.62,
      exitTopRatio: hiWin ? 0.21 : 0.225,
      exitBotRatio: hiWin ? 0.57 : 0.585,
      wingRootTopRatio: 0.68,
      cheatTopRatio: 0.56,
      cheatBotRatio: 0.65
    };
  }
  return {
    winCYRatio: ac.winCYRatio ?? (ac.winStyle === 'gulf_oval' ? 0.40 : (ac.winStyle === 'g280_oval' ? 0.375 : (ac.winStyle === 'fokker_oval' ? 0.405 : 0.42))),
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

