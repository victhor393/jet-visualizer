'use strict';

// =========================================================================
// DATASET: REGIONAL JET COMPARATOR (1983–2032)
// Loaded before js/state-and-calc.js. Swap this file on another HTML page
// (e.g. widebody.html -> js/datasets/widebody.js) to reuse the core viewer.
// =========================================================================
const FAMILY_COLORS = {
  gulfstream: '#38bdf8',
  falcon: '#c084fc',
  embraer: '#34d399',
  vip: '#fbbf24',
  benchmark: '#94a3b8'
};

// =========================================================================
// 2. AUTHENTIC FAMILY-SPECIFIC WINDOW & NOSE PROFILE METADATA
// =========================================================================
const WIN_SPECS = {
  gulf_oval:   { w: 2.33, h: 1.56, r: 0.75, desc: '2.33\' × 1.56\'' },
  g280_oval:   { w: 1.12, h: 1.44, r: 0.56, desc: '1.12\' × 1.44\'' },
  fokker_oval: { w: 0.90, h: 1.28, r: 0.45, desc: '0.90\' × 1.28\'' },
  falcon_6x:   { w: 1.56, h: 2.02, r: 0.36, desc: '1.56\' × 2.02\'' },
  falcon_8x:   { w: 1.04, h: 1.40, r: 0.34, desc: '1.04\' × 1.40\'' },
  falcon_10x:  { w: 1.62, h: 2.12, r: 0.38, desc: '1.62\' × 2.12\'' },
  praetor_win: { w: 1.08, h: 1.42, r: 0.28, desc: '1.08\' × 1.42\'' },
  airliner_sm: { w: 0.94, h: 1.28, r: 0.26, desc: '0.94\' × 1.28\'' },
  airliner_lg: { w: 1.12, h: 1.50, r: 0.28, desc: '1.12\' × 1.50\'' }
};

const NOSE_META = {
  gulf_classic:    { tag: 'Gulfstream G-IV / G550 Classic' },
  gulf_g280:       { tag: 'Gulfstream G280 / G2800' },
  gulf_g7:         { tag: 'Gulfstream G-VII Symmetry Ogive' },
  gulf_g8:         { tag: 'Gulfstream G-VIII Symmetry Ogive' },
  falcon_6x:       { tag: 'Falcon 6X' },
  falcon_900:      { tag: 'Falcon 900/2000' },
  falcon_8x:       { tag: 'Falcon 7X/8X' },
  falcon_10x:      { tag: 'Falcon 10X' },
  praetor:         { tag: 'Praetor / ERJ-550' },
  erj145:          { tag: 'ERJ-135/140/145' },
  crj:             { tag: 'Challenger / CRJ' },
  ejet:            { tag: 'Embraer E-Jet' },
  e195_e2:         { tag: 'Embraer E-Jet' },
  a220:            { tag: 'Airbus A220' },
  boeing_737:      { tag: 'Boeing 737NG' },
  airbus_a320:     { tag: 'Airbus A320 Family' },
  douglas_dc9_717: { tag: 'DC-9 / 717 / C909' },
  fokker_70_100:   { tag: 'Fokker 70 / 100' },
  bae_146:         { tag: 'BAe 146 / Avro RJ' },
  dornier_328:     { tag: 'Dornier 328JET' }
};

function repW(n) { return Array(n).fill('W').join(','); }

// =========================================================================
// 3. AIRCRAFT CATALOG (41 AIRCRAFT, 1983–2032)
//    `len` = overall length; `tailOverhang` = empennage overhang past APU tailcone.
// =========================================================================
const FLEET = [
  // --- GULFSTREAM LEGACY RJs (1990s–2000s, 4) ---
  {
    id: 'GIVC', name: 'Gulfstream IV-C / SP-C', family: 'gulfstream', eis: 1991, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 88.3, tailOverhang: 7.5, span: 77.8, fusH: 7.90, fusW: 7.90, gearH: 3.7, finAboveCrown: 11.3,
    noseProfile: 'gulf_classic', noseLen: 13.4, tailLen: 19.0, tailType: 't-tail', finRoot: 13.0, finTip: 6.4, finSweep: 39, hStabSpan: 28.0,
    winStyle: 'gulf_oval', l1X: 16.8, startX: 24.4, pitch: 6.1, doorW: 2.40, chain: 'L1,W,W,W,E,W,W',
    wingCenter: 44.5, wingRootChord: 17.2, wingTipChord: 4.6, wingSweep: 27.7, wingtips: 'winglet', wArea: 950,
    nacX: 59.3, nacOD: 4.5, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 87, cabH: 73, usableCab: 39.0, layout: '1+2', maxPax: 48, exitsDesc: 'L1/R1 + 1×III',
    aftCargoFt: 7.5, cargoCuFt: 240, cargoLoc: 'aft',
    mtow: 74600, oew: 36800, maxFuelLb: 29500, range: 3750, ceilingFt: 45000, aeroEis: 1987, mach: 0.80, engines: '2× RR Tay 611-8 (13.85k)', engCount: 2, thrustEa: 13850,
    note: 'Unstretched commercial regional derivative of the Gulfstream IV / IV-SP.'
  },
  {
    id: 'GIVLC', name: 'Gulfstream IV-LC (G4500)', family: 'gulfstream', eis: 1995, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 98.3, tailOverhang: 7.5, span: 77.8, fusH: 7.90, fusW: 7.90, gearH: 3.7, finAboveCrown: 11.3,
    noseProfile: 'gulf_classic', noseLen: 13.4, tailLen: 19.5, tailType: 't-tail', finRoot: 13.0, finTip: 6.4, finSweep: 39, hStabSpan: 28.0,
    winStyle: 'gulf_oval', l1X: 16.8, startX: 22.8, pitch: 4.85, doorW: 2.45, chain: 'L1,W,W,W,W,W,W,E,W,W,W',
    wingCenter: 52.8, wingRootChord: 17.2, wingTipChord: 4.6, wingSweep: 27.7, wingtips: 'winglet', wArea: 950,
    nacX: 69, nacOD: 4.5, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 32, w: 10.0, lbl: '+10\' FWD' }],
    cabW: 87, cabH: 73, usableCab: 47.5, layout: '1+2', maxPax: 57, exitsDesc: 'L1/R1 + 1×III',
    aftCargoFt: 8.5, cargoCuFt: 275, cargoLoc: 'aft',
    mtow: 74600, oew: 39000, maxFuelLb: 29500, range: 3000, ceilingFt: 45000, aeroEis: 1987, mach: 0.80, engines: '2× RR Tay 611-8C (13.85k)', engCount: 2, thrustEa: 13850,
    note: 'Stretched Gulfstream IV-SP regional airliner; updated in 2005 with PlaneView avionics and renamed G4500.'
  },
  {
    id: 'G5500', name: 'Gulfstream G5500', family: 'gulfstream', eis: 2004, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 106.4, tailOverhang: 8.2, span: 93.5, fusH: 7.90, fusW: 7.90, gearH: 3.7, finAboveCrown: 11.3,
    noseProfile: 'gulf_classic', noseLen: 14.2, tailLen: 20.5, tailType: 't-tail', finRoot: 13.8, finTip: 6.7, finSweep: 39, hStabSpan: 30.0,
    winStyle: 'gulf_oval', l1X: 17.6, startX: 23.4, pitch: 4.9, doorW: 2.45, chain: 'L1,' + repW(6) + ',E,' + repW(4),
    wingCenter: 55.6, wingRootChord: 18.6, wingTipChord: 4.7, wingSweep: 30, wingtips: 'winglet', wArea: 1137,
    nacX: 74.9, nacOD: 4.9, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 33, w: 10.0, lbl: '+10\' FWD' }],
    cabW: 87, cabH: 73, usableCab: 53.0, layout: '1+2', maxPax: 63, exitsDesc: 'L1/R1 + 1×III',
    aftCargoFt: 9.0, cargoCuFt: 290, cargoLoc: 'aft',
    mtow: 91000, oew: 51000, maxFuelLb: 41300, range: 3150, ceilingFt: 51000, aeroEis: 2003, mach: 0.85, engines: '2× RR BR710-C4-11 (15.4k)', engCount: 2, thrustEa: 15385,
    note: 'Stretched commercial derivative of the Gulfstream G550 with PlaneView avionics, HUD, and EVS.'
  },
  {
    id: 'G5700', name: 'Gulfstream G5700', family: 'gulfstream', eis: 2005, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 116.4, tailOverhang: 8.2, span: 93.5, fusH: 7.90, fusW: 7.90, gearH: 3.7, finAboveCrown: 11.3,
    noseProfile: 'gulf_classic', noseLen: 14.2, tailLen: 21.0, tailType: 't-tail', finRoot: 13.8, finTip: 6.7, finSweep: 39, hStabSpan: 30.0,
    winStyle: 'gulf_oval', l1X: 17.6, startX: 23.2, pitch: 4.8, doorW: 2.45, chain: 'L1,' + repW(7) + ',E,E,' + repW(4),
    wingCenter: 59.5, wingRootChord: 18.6, wingTipChord: 4.7, wingSweep: 30, wingtips: 'winglet', wArea: 1137,
    nacX: 84.6, nacOD: 4.9, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 33, w: 16.0, lbl: '+16\' FWD' }, { x: 64, w: 4.0, lbl: '+4\' AFT' }],
    cabW: 87, cabH: 73, usableCab: 61.5, layout: '1+2', maxPax: 75, exitsDesc: 'L1/R1 + 2×III',
    aftCargoFt: 9.5, cargoCuFt: 310, cargoLoc: 'aft',
    mtow: 91000, oew: 53500, maxFuelLb: 41300, range: 2500, ceilingFt: 51000, aeroEis: 2003, mach: 0.85, engines: '2× RR BR710-C4-11 (15.4k)', engCount: 2, thrustEa: 15385,
    note: 'Further-stretched Gulfstream G550 regional derivative with PlaneView avionics, HUD, and EVS.'
  },

  // --- GULFSTREAM MODERN VIP DONORS (4) & RJs (8) ---
  {
    id: 'G2800', name: 'Gulfstream G2800', family: 'gulfstream', eis: 2026, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 96.5, tailOverhang: 6.4, span: 63.0, fusH: 7.60, fusW: 7.60, gearH: 3.4, finAboveCrown: 10.3,
    noseProfile: 'gulf_g280', noseLen: 12.8, tailLen: 18.0, tailType: 't-tail', finRoot: 11.0, finTip: 5.5, finSweep: 38, hStabSpan: 23.5,
    winStyle: 'g280_oval', l1X: 14.6, startX: 19.2, pitch: 2.55, doorW: 2.40, chain: 'L1,' + repW(12) + ',E,' + repW(6),
    wingCenter: 50.8, wingRootChord: 13.4, wingTipChord: 3.5, wingSweep: 27, wingtips: 'blended', wArea: 495,
    nacX: 70.9, nacOD: 4.2, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 24, w: 18.0, lbl: '+18\' FWD' }, { x: 54, w: 11.7, lbl: '+11.7\' AFT' }],
    cabW: 83, cabH: 73, usableCab: 50.0, layout: '1+2', maxPax: 60, exitsDesc: 'L1/R1 + 1×III',
    aftCargoFt: 8.5, cargoCuFt: 265, cargoLoc: 'aft',
    mtow: 51000, oew: 29800, maxFuelLb: 14600, range: 1600, ceilingFt: 45000, aeroEis: 2012, mach: 0.80, engines: '2× HTF7250G-C (8.1k)', engCount: 2, thrustEa: 8100,
    note: 'Stretched commercial regional derivative of the Gulfstream G280 with PlaneView280 avionics.'
  },
  {
    id: 'G500', name: 'Gulfstream G500 (VIP)', family: 'vip', eis: 2018, isVip: true, isUnderwing: false, raisedFloor: false,
    len: 91.2, tailOverhang: 8.2, span: 86.3, fusH: 8.20, fusW: 8.42, gearH: 3.8, finAboveCrown: 13.5,
    noseProfile: 'gulf_g7', noseLen: 14.0, tailLen: 19.5, tailType: 't-tail', finRoot: 13.4, finTip: 6.7, finSweep: 39, hStabSpan: 29.5,
    winStyle: 'gulf_oval', l1X: 16.4, startX: 22, pitch: 4.7, doorW: 2.45, chain: 'L1,' + repW(7),
    wingCenter: 45.2, wingRootChord: 17.5, wingTipChord: 4.5, wingSweep: 34, wingtips: 'blended', wArea: 910,
    nacX: 56, nacOD: 5.0, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 91, cabH: 74, usableCab: 41.5, layout: '1+1', maxPax: 19, exitsDesc: 'L1 + Type IV',
    aftCargoFt: 5.5, cargoCuFt: 175, cargoLoc: 'aft',
    mtow: 79600, oew: 46850, maxFuelLb: 30250, range: 5300, ceilingFt: 51000, mach: 0.85, engines: '2× PW814GA (15.1k)', engCount: 2, thrustEa: 15144,
    note: 'Large-cabin Gulfstream G-VII business jet; supplies the wing and tail used on the G6000.'
  },
  {
    id: 'G600', name: 'Gulfstream G600 (VIP)', family: 'vip', eis: 2019, isVip: true, isUnderwing: false, raisedFloor: false,
    len: 96.1, tailOverhang: 8.5, span: 94.2, fusH: 8.20, fusW: 8.42, gearH: 3.8, finAboveCrown: 13.3,
    noseProfile: 'gulf_g7', noseLen: 14.2, tailLen: 20.0, tailType: 't-tail', finRoot: 13.5, finTip: 6.8, finSweep: 39, hStabSpan: 30.5,
    winStyle: 'gulf_oval', l1X: 16.8, startX: 22.8, pitch: 4.95, doorW: 2.45, chain: 'L1,' + repW(7),
    wingCenter: 48.2, wingRootChord: 18.8, wingTipChord: 4.8, wingSweep: 35, wingtips: 'blended', wArea: 1040,
    nacX: 59.2, nacOD: 5.1, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 91, cabH: 74, usableCab: 45.2, layout: '1+1', maxPax: 19, exitsDesc: 'L1 + Type IV',
    aftCargoFt: 5.5, cargoCuFt: 175, cargoLoc: 'aft',
    mtow: 94600, oew: 51430, maxFuelLb: 41500, range: 6600, ceilingFt: 51000, mach: 0.85, engines: '2× PW815GA (15.7k)', engCount: 2, thrustEa: 15680,
    note: 'Large-cabin Gulfstream G-VII business jet; supplies the fuselage for the G6000 series and the wing for the G6000ER and G7000.'
  },
  {
    id: 'G6000', name: 'Gulfstream G6000', family: 'gulfstream', eis: 2024, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 96.1, tailOverhang: 8.5, span: 86.3, fusH: 8.20, fusW: 8.42, gearH: 3.8, finAboveCrown: 13.3,
    noseProfile: 'gulf_g7', noseLen: 14.4, tailLen: 20.0, tailType: 't-tail', finRoot: 13.4, finTip: 6.7, finSweep: 39, hStabSpan: 29.5,
    winStyle: 'gulf_oval', l1X: 18, startX: 23.6, pitch: 5.05, doorW: 2.50, chain: 'L1,W,W,W,W,W,E,W,W,W',
    wingCenter: 48, wingRootChord: 17.5, wingTipChord: 4.5, wingSweep: 34, wingtips: 'blended', wArea: 910,
    nacX: 66.5, nacOD: 5.0, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 94, cabH: 74, usableCab: 44.0, layout: '1+2', maxPax: 54, exitsDesc: 'L1/R1 + 1×III',
    aftCargoFt: 7.5, cargoCuFt: 270, cargoLoc: 'aft',
    mtow: 70000, oew: 46500, maxFuelLb: 30250, range: 1630, ceilingFt: 51000, aeroEis: 2018, mach: 0.85, engines: '2× PW812GA (13.5k)', engCount: 2, thrustEa: 13500,
    note: 'Unstretched commercial derivative of the G600 fitted with the lighter G500 wing and Symmetry flight deck.'
  },
  {
    id: 'G6000ER', name: 'Gulfstream G6000ER', family: 'gulfstream', eis: 2024, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 96.1, tailOverhang: 8.5, span: 94.2, fusH: 8.20, fusW: 8.42, gearH: 3.8, finAboveCrown: 13.3,
    noseProfile: 'gulf_g7', noseLen: 14.4, tailLen: 20.0, tailType: 't-tail', finRoot: 13.5, finTip: 6.8, finSweep: 39, hStabSpan: 30.5,
    winStyle: 'gulf_oval', l1X: 18, startX: 23.6, pitch: 5.05, doorW: 2.50, chain: 'L1,W,W,W,W,W,E,W,W,W',
    wingCenter: 48, wingRootChord: 18.8, wingTipChord: 4.8, wingSweep: 35, wingtips: 'blended', wArea: 1040,
    nacX: 66.5, nacOD: 5.1, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 94, cabH: 74, usableCab: 44.0, layout: '1+2', maxPax: 54, exitsDesc: 'L1/R1 + 1×III',
    aftCargoFt: 7.5, cargoCuFt: 270, cargoLoc: 'aft',
    mtow: 94600, oew: 49000, maxFuelLb: 41500, range: 4750, ceilingFt: 51000, aeroEis: 2019, mach: 0.85, engines: '2× PW815GA (15.7k)', engCount: 2, thrustEa: 15680,
    note: 'Extended-range commercial derivative of the G600 retaining the full-span G600 wing and Symmetry flight deck.'
  },
  {
    id: 'G800', name: 'Gulfstream G800 (VIP)', family: 'vip', eis: 2025, isVip: true, isUnderwing: false, raisedFloor: false,
    len: 99.9, tailOverhang: 9.0, span: 103.0, fusH: 8.70, fusW: 9.00, gearH: 3.9, finAboveCrown: 12.9,
    noseProfile: 'gulf_g8', noseLen: 14.8, tailLen: 21.0, tailType: 't-tail', finRoot: 14.4, finTip: 7.1, finSweep: 39, hStabSpan: 32.5,
    winStyle: 'gulf_oval', l1X: 17.2, startX: 23.2, pitch: 5.1, doorW: 2.50, chain: 'L1,' + repW(8),
    wingCenter: 50.2, wingRootChord: 20.4, wingTipChord: 5.0, wingSweep: 36, wingtips: 'blended', wArea: 1283,
    nacX: 62.5, nacOD: 5.4, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 98, cabH: 75, usableCab: 46.9, layout: '1+1', maxPax: 19, exitsDesc: 'L1 + Type IV',
    aftCargoFt: 5.5, cargoCuFt: 195, cargoLoc: 'aft',
    mtow: 105600, oew: 54300, maxFuelLb: 49400, range: 8000, ceilingFt: 51000, aeroEis: 2024, mach: 0.85, engines: '2× RR Pearl 700 (18.25k)', engCount: 2, thrustEa: 18250,
    note: 'Ultra-long-range Gulfstream G-VIII business jet pairing the shorter G650-length fuselage with the G700 wing.'
  },
  {
    id: 'G700', name: 'Gulfstream G700 (VIP)', family: 'vip', eis: 2024, isVip: true, isUnderwing: false, raisedFloor: false,
    len: 109.8, tailOverhang: 9.2, span: 103.0, fusH: 8.70, fusW: 9.00, gearH: 3.9, finAboveCrown: 12.8,
    noseProfile: 'gulf_g8', noseLen: 15.0, tailLen: 21.5, tailType: 't-tail', finRoot: 14.5, finTip: 7.2, finSweep: 39, hStabSpan: 32.5,
    winStyle: 'gulf_oval', l1X: 17.4, startX: 23.6, pitch: 5.15, doorW: 2.50, chain: 'L1,' + repW(10),
    wingCenter: 55.8, wingRootChord: 20.4, wingTipChord: 5.0, wingSweep: 36, wingtips: 'blended', wArea: 1283,
    nacX: 71.5, nacOD: 5.4, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 98, cabH: 75, usableCab: 56.9, layout: '1+1', maxPax: 19, exitsDesc: 'L1 + Type IV',
    aftCargoFt: 5.5, cargoCuFt: 195, cargoLoc: 'aft',
    mtow: 107600, oew: 56365, maxFuelLb: 49400, range: 7750, ceilingFt: 51000, mach: 0.85, engines: '2× RR Pearl 700 (18.25k)', engCount: 2, thrustEa: 18250,
    note: 'Ultra-long-range Gulfstream G-VIII business jet; serves as the structural baseline for the G7000 through G9500.'
  },
  {
    id: 'G7000', name: 'Gulfstream G7000', family: 'gulfstream', eis: 2026, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 109.8, tailOverhang: 9.2, span: 94.2, fusH: 8.70, fusW: 9.00, gearH: 3.9, finAboveCrown: 12.8,
    noseProfile: 'gulf_g8', noseLen: 15.2, tailLen: 21.5, tailType: 't-tail', finRoot: 14.5, finTip: 7.2, finSweep: 39, hStabSpan: 32.5,
    winStyle: 'gulf_oval', l1X: 19, startX: 24.8, pitch: 5, doorW: 2.50, chain: 'L1,' + repW(6) + ',E,' + repW(4),
    wingCenter: 55.2, wingRootChord: 18.8, wingTipChord: 4.8, wingSweep: 35, wingtips: 'blended', wArea: 1040,
    nacX: 77.3, nacOD: 5.1, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 102, cabH: 77, usableCab: 53.0, layout: '2+2', maxPax: 80, exitsDesc: 'L1/R1 + 1×III (2×III opt.)',
    aftCargoFt: 9.0, cargoCuFt: 375, cargoLoc: 'aft',
    mtow: 86000, oew: 52500, maxFuelLb: 41500, range: 2080, ceilingFt: 51000, aeroEis: 2019, mach: 0.85, engines: '2× PW815GA (15.7k)', engCount: 2, thrustEa: 15680,
    note: 'Unstretched commercial derivative of the G700 fitted with the smaller G600 wing and Symmetry flight deck to stay within US regional weight limits.'
  },
  {
    id: 'G7000ER', name: 'Gulfstream G7000ER', family: 'gulfstream', eis: 2026, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 109.8, tailOverhang: 9.2, span: 103.0, fusH: 8.70, fusW: 9.00, gearH: 3.9, finAboveCrown: 12.8,
    noseProfile: 'gulf_g8', noseLen: 15.2, tailLen: 21.5, tailType: 't-tail', finRoot: 14.5, finTip: 7.2, finSweep: 39, hStabSpan: 32.5,
    winStyle: 'gulf_oval', l1X: 19, startX: 24.8, pitch: 5, doorW: 2.50, chain: 'L1,' + repW(6) + ',E,' + repW(4),
    wingCenter: 55.2, wingRootChord: 20.4, wingTipChord: 5.0, wingSweep: 36, wingtips: 'blended', wArea: 1283,
    nacX: 77.3, nacOD: 5.4, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 102, cabH: 77, usableCab: 53.0, layout: '2+2', maxPax: 80, exitsDesc: 'L1/R1 + 1×III (2×III opt.)',
    aftCargoFt: 9.0, cargoCuFt: 375, cargoLoc: 'aft',
    mtow: 107600, oew: 55500, maxFuelLb: 49400, range: 4500, ceilingFt: 51000, aeroEis: 2024, mach: 0.85, engines: '2× RR Pearl 700 (18.25k)', engCount: 2, thrustEa: 18250,
    note: 'Extended-range commercial derivative of the G700 retaining the full-span G700 wing and Symmetry flight deck.'
  },
  {
    id: 'G7500', name: 'Gulfstream G7500', family: 'gulfstream', eis: 2027, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 118.5, tailOverhang: 9.3, span: 103.0, fusH: 8.70, fusW: 9.00, gearH: 3.9, finAboveCrown: 12.8,
    noseProfile: 'gulf_g8', noseLen: 15.2, tailLen: 22.0, tailType: 't-tail', finRoot: 14.8, finTip: 7.3, finSweep: 39, hStabSpan: 32.8,
    winStyle: 'gulf_oval', l1X: 19, startX: 24.6, pitch: 4.85, doorW: 2.50, chain: 'L1,' + repW(7) + ',E,E,' + repW(4),
    wingCenter: 60.8, wingRootChord: 20.4, wingTipChord: 5.0, wingSweep: 36, wingtips: 'blended', wArea: 1283,
    nacX: 85.3, nacOD: 5.4, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 34, w: 8.7, lbl: '+8.7\' FWD' }],
    cabW: 102, cabH: 77, usableCab: 61.5, layout: '2+2', maxPax: 100, exitsDesc: 'L1/R1 + 2×III',
    aftCargoFt: 9.0, cargoCuFt: 375, cargoLoc: 'aft',
    mtow: 114000, oew: 59000, maxFuelLb: 49400, range: 3880, ceilingFt: 51000, aeroEis: 2024, mach: 0.85, engines: '2× RR Pearl 700 (18.25k)', engCount: 2, thrustEa: 18250,
    note: 'Stretched commercial derivative of the G700 retaining the G700 wing and Symmetry flight deck.'
  },
  {
    id: 'G9000', name: 'Gulfstream G9000', family: 'gulfstream', eis: 2029, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 132.5, tailOverhang: 9.8, span: 103.0, fusH: 8.70, fusW: 9.00, gearH: 4.0, finAboveCrown: 13.4,
    noseProfile: 'gulf_g8', noseLen: 15.2, tailLen: 22.5, tailType: 't-tail', finRoot: 15.8, finTip: 7.9, finSweep: 39, hStabSpan: 34.0,
    winStyle: 'gulf_oval', l1X: 18.8, startX: 24, pitch: 4.1, doorW: 2.50, chain: 'L1,' + repW(5) + ',L2,' + repW(6) + ',E,E,' + repW(3),
    wingCenter: 74.6, wingRootChord: 20.6, wingTipChord: 5.1, wingSweep: 36, wingtips: 'blended', wArea: 1283,
    nacX: 95.7, nacOD: 7.25, ventralCanoe: false, tailSkid: true, stretchPlugs: [{ x: 34, w: 19.5, lbl: '+19.5\' FWD' }, { x: 84, w: 3.2, lbl: '+3.2\' AFT' }],
    cabW: 102, cabH: 77, usableCab: 74.5, layout: '2+2', maxPax: 128, exitsDesc: 'L1/R1 + Mid-L2 + 2×III (Aft Galley/Lav)',
    aftCargoFt: 7.5, cargoCuFt: 315, cargoLoc: 'aft',
    mtow: 130000, oew: 69000, maxFuelLb: 49400, range: 3750, ceilingFt: 45000, aeroEis: 2024, mach: 0.80, engines: '2× PW1921G (22.6k)', engCount: 2, thrustEa: 22600,
    note: 'Stretched geared-turbofan derivative of the G700 with aft-consolidated galley and lavatories behind the wing.'
  },
  {
    id: 'G9500', name: 'Gulfstream G9500', family: 'gulfstream', eis: 2030, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 144.5, tailOverhang: 10.2, span: 103.0, fusH: 8.70, fusW: 9.00, gearH: 4.0, finAboveCrown: 13.4,
    noseProfile: 'gulf_g8', noseLen: 15.2, tailLen: 23.0, tailType: 't-tail', finRoot: 16.6, finTip: 8.4, finSweep: 39, hStabSpan: 35.0,
    winStyle: 'gulf_oval', l1X: 18.8, startX: 24, pitch: 4.05, doorW: 2.75, chain: 'L1,' + repW(6) + ',L2C,' + repW(7) + ',E,E,' + repW(4),
    wingCenter: 82.3, wingRootChord: 20.8, wingTipChord: 5.2, wingSweep: 36, wingtips: 'blended', wArea: 1283,
    nacX: 107, nacOD: 7.25, ventralCanoe: false, tailSkid: true, stretchPlugs: [{ x: 34, w: 31.5, lbl: '+31.5\' FWD' }, { x: 94, w: 3.2, lbl: '+3.2\' AFT' }],
    cabW: 102, cabH: 77, usableCab: 86.0, layout: '2+2', maxPax: 144, exitsDesc: 'Type C L1/L2 + 2×III (Aft Galley/Lav)',
    aftCargoFt: 7.5, cargoCuFt: 315, cargoLoc: 'aft',
    mtow: 142000, oew: 75500, maxFuelLb: 49400, range: 3650, ceilingFt: 45000, aeroEis: 2024, mach: 0.80, engines: '2× PW1525G-3 (24.4k)', engCount: 2, thrustEa: 24400,
    note: 'Maximum-length geared-turbofan derivative of the G700 with aft-consolidated galley and lavatories and tailstrike protection.'
  },

  // --- DASSAULT FALCON LEGACY RJs (1990s–2000s, 4) ---
  {
    id: 'F9000', name: 'Dassault Falcon 9000', family: 'falcon', eis: 1993, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 89.5, tailOverhang: 2.5, span: 63.4, fusH: 8.20, fusW: 8.20, gearH: 3.4, finAboveCrown: 13.2,
    noseProfile: 'falcon_900', noseLen: 11.8, tailLen: 19.5, tailType: 'trijet-cruciform', finRoot: 13.6, finTip: 4.5, finSweep: 38, hStabSpan: 27.5,
    winStyle: 'falcon_8x', l1X: 14.6, startX: 18.8, pitch: 2.36, doorW: 2.40, chain: 'L1,' + repW(11) + ',E,' + repW(8),
    wingCenter: 46.2, wingRootChord: 15.2, wingTipChord: 3.8, wingSweep: 29, wingtips: 'none', wArea: 527,
    nacX: 66.2, nacOD: 3.8, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 26, w: 15.2, lbl: '+15.2\' FWD' }, { x: 52, w: 8.0, lbl: '+8\' AFT' }],
    cabW: 92, cabH: 74, usableCab: 44.5, layout: '1+2', maxPax: 54, exitsDesc: 'L1/R1 + 1×III',
    aftCargoFt: 7.5, cargoCuFt: 260, cargoLoc: 'aft',
    mtow: 51000, oew: 29300, maxFuelLb: 19165, range: 1280, ceilingFt: 51000, aeroEis: 1986, mach: 0.79, engines: '3× TFE731-5BR (14.25k tot)', engCount: 3, thrustEa: 4750,
    note: 'Stretched commercial trijet derivative of the Dassault Falcon 900B.'
  },
  {
    id: 'F9000EX', name: 'Dassault Falcon 9000EX EASy', family: 'falcon', eis: 2004, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 89.5, tailOverhang: 2.5, span: 63.4, fusH: 8.20, fusW: 8.20, gearH: 3.4, finAboveCrown: 13.2,
    noseProfile: 'falcon_900', noseLen: 11.8, tailLen: 19.5, tailType: 'trijet-cruciform', finRoot: 13.6, finTip: 4.5, finSweep: 38, hStabSpan: 27.5,
    winStyle: 'falcon_8x', l1X: 14.6, startX: 18.8, pitch: 2.36, doorW: 2.40, chain: 'L1,' + repW(11) + ',E,' + repW(8),
    wingCenter: 46.2, wingRootChord: 15.2, wingTipChord: 3.8, wingSweep: 29, wingtips: 'none', wArea: 527,
    nacX: 66.2, nacOD: 3.8, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 26, w: 15.2, lbl: '+15.2\' FWD' }, { x: 52, w: 8.0, lbl: '+8\' AFT' }],
    cabW: 92, cabH: 74, usableCab: 44.5, layout: '1+2', maxPax: 54, exitsDesc: 'L1/R1 + 1×III',
    aftCargoFt: 7.5, cargoCuFt: 260, cargoLoc: 'aft',
    mtow: 53000, oew: 29600, maxFuelLb: 21000, range: 1620, ceilingFt: 51000, aeroEis: 1986, mach: 0.79, engines: '3× TFE731-60 (15.0k tot)', engCount: 3, thrustEa: 5000,
    note: 'Updated Falcon 9000 fitted with TFE731-60 engines and the Honeywell Primus Epic EASy flight deck.'
  },
  {
    id: 'F4000', name: 'Dassault Falcon 4000', family: 'falcon', eis: 2002, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 83.2, tailOverhang: 3.0, span: 63.4, fusH: 8.20, fusW: 8.20, gearH: 3.4, finAboveCrown: 11.6,
    noseProfile: 'falcon_900', noseLen: 11.8, tailLen: 18.0, tailType: 'cruciform', finRoot: 13.0, finTip: 4.4, finSweep: 38, hStabSpan: 27.5,
    winStyle: 'falcon_8x', l1X: 14.6, startX: 18.8, pitch: 2.38, doorW: 2.40, chain: 'L1,' + repW(10) + ',E,' + repW(6),
    wingCenter: 43, wingRootChord: 15.2, wingTipChord: 3.8, wingSweep: 29, wingtips: 'none', wArea: 527,
    nacX: 59.8, nacOD: 4.1, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 26, w: 11.9, lbl: '+11.9\' FWD' }, { x: 48, w: 5.0, lbl: '+5\' AFT' }],
    cabW: 92, cabH: 74, usableCab: 39.5, layout: '1+2', maxPax: 48, exitsDesc: 'L1/R1 + 1×III',
    aftCargoFt: 7.0, cargoCuFt: 240, cargoLoc: 'aft',
    mtow: 45500, oew: 28400, maxFuelLb: 16660, range: 1020, ceilingFt: 47000, aeroEis: 1995, mach: 0.80, engines: '2× PW308C (7.0k)', engCount: 2, thrustEa: 7000,
    note: 'Stretched twin-engine commercial derivative of the Dassault Falcon 2000EX.'
  },
  {
    id: 'F70X_TRI', name: 'Dassault Falcon 70X', family: 'falcon', eis: 2010, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 108.8, tailOverhang: 2.8, span: 86.0, fusH: 8.20, fusW: 8.20, gearH: 3.4, finAboveCrown: 14.2,
    noseProfile: 'falcon_8x', noseLen: 13.0, tailLen: 20.5, tailType: 'trijet-cruciform', finRoot: 14.2, finTip: 4.6, finSweep: 38, hStabSpan: 29.5,
    winStyle: 'falcon_8x', l1X: 16.0, startX: 20.2, pitch: 2.33, doorW: 2.40, chain: 'L1,' + repW(15) + ',E,E,' + repW(10),
    wingCenter: 57.6, wingRootChord: 16.5, wingTipChord: 4.1, wingSweep: 33.5, wingtips: 'angled', wArea: 761,
    nacX: 83.5, nacOD: 4.1, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 28, w: 22.1, lbl: '+22.1\' FWD' }, { x: 64, w: 10.0, lbl: '+10\' AFT' }],
    cabW: 92, cabH: 74, usableCab: 60.5, layout: '1+2', maxPax: 75, exitsDesc: 'L1/R1 + 2×III',
    aftCargoFt: 8.5, cargoCuFt: 295, cargoLoc: 'aft',
    mtow: 72000, oew: 41200, maxFuelLb: 31940, range: 1830, ceilingFt: 51000, aeroEis: 2007, mach: 0.82, engines: '3× PW307A (19.2k tot)', engCount: 3, thrustEa: 6402,
    note: 'Fly-by-wire trijet regional airliner combining the Falcon 900/7X fuselage cross-section with the larger Falcon 7X wing.'
  },

  // --- DASSAULT FALCON MODERN VIP DONORS (3) & RJs (6) ---
  {
    id: 'F6X', name: 'Dassault Falcon 6X (VIP)', family: 'vip', eis: 2023, isVip: true, isUnderwing: false, raisedFloor: false,
    len: 84.3, tailOverhang: 4.5, span: 85.1, fusH: 9.10, fusW: 9.10, gearH: 3.5, finAboveCrown: 12.2,
    noseProfile: 'falcon_6x', noseLen: 14, tailLen: 18.0, tailType: 'cruciform', finRoot: 12.8, finTip: 6.2, finSweep: 37, hStabSpan: 29.0,
    winStyle: 'falcon_6x', l1X: 16.8, startX: 21.4, pitch: 2.65, doorW: 2.50, chain: 'L1,' + repW(15),
    wingCenter: 44.3, wingRootChord: 16.8, wingTipChord: 4.3, wingSweep: 33, wingtips: 'angled', wArea: 761,
    nacX: 61.1, nacOD: 4.9, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 102, cabH: 78, usableCab: 40.3, layout: '1+1', maxPax: 16, exitsDesc: 'L1 + Type IV',
    aftCargoFt: 4.5, cargoCuFt: 155, cargoLoc: 'aft',
    mtow: 77460, oew: 42270, maxFuelLb: 33790, range: 5500, ceilingFt: 51000, mach: 0.85, engines: '2× PW812D (13.5k)', engCount: 2, thrustEa: 13500,
    note: 'Wide-cabin Dassault business jet with digital fly-by-wire controls; serves as the baseline for the Falcon 60X and 75X.'
  },
  {
    id: 'F60X', name: 'Dassault Falcon 60X', family: 'falcon', eis: 2026, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 84.3, tailOverhang: 4.5, span: 85.1, fusH: 9.10, fusW: 9.10, gearH: 3.5, finAboveCrown: 12.2,
    noseProfile: 'falcon_6x', noseLen: 14, tailLen: 18.0, tailType: 'cruciform', finRoot: 12.8, finTip: 6.2, finSweep: 37, hStabSpan: 29.0,
    winStyle: 'falcon_6x', l1X: 16.8, startX: 21.4, pitch: 2.65, doorW: 2.50, chain: 'L1,' + repW(8) + ',E,' + repW(6),
    wingCenter: 43, wingRootChord: 16.8, wingTipChord: 4.3, wingSweep: 33, wingtips: 'angled', wArea: 761,
    nacX: 60.6, nacOD: 4.9, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 102, cabH: 78, usableCab: 38.0, layout: '2+2', maxPax: 60, exitsDesc: 'L1/R1 + 1×III',
    aftCargoFt: 7.5, cargoCuFt: 315, cargoLoc: 'aft',
    mtow: 77500, oew: 42000, maxFuelLb: 33790, range: 3600, ceilingFt: 51000, aeroEis: 2023, mach: 0.85, engines: '2× PW812D (13.5k)', engCount: 2, thrustEa: 13500,
    note: 'Unstretched commercial regional derivative of the Falcon 6X with digital fly-by-wire controls.'
  },
  {
    id: 'F75X', name: 'Dassault Falcon 75X', family: 'falcon', eis: 2027, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 102.3, tailOverhang: 4.5, span: 85.1, fusH: 9.10, fusW: 9.10, gearH: 3.5, finAboveCrown: 12.2,
    noseProfile: 'falcon_6x', noseLen: 14, tailLen: 19.0, tailType: 'cruciform', finRoot: 13.0, finTip: 6.3, finSweep: 37, hStabSpan: 29.0,
    winStyle: 'falcon_6x', l1X: 16.8, startX: 21.2, pitch: 2.52, doorW: 2.50, chain: 'L1,' + repW(12) + ',E,E,' + repW(8),
    wingCenter: 53, wingRootChord: 16.8, wingTipChord: 4.3, wingSweep: 33, wingtips: 'angled', wArea: 761,
    nacX: 76.2, nacOD: 4.9, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 28, w: 14.0, lbl: '+14\' FWD' }, { x: 62, w: 4.0, lbl: '+4\' AFT' }],
    cabW: 102, cabH: 78, usableCab: 53.5, layout: '2+2', maxPax: 88, exitsDesc: 'L1/R1 + 2×III',
    aftCargoFt: 9.0, cargoCuFt: 380, cargoLoc: 'aft',
    mtow: 84500, oew: 46800, maxFuelLb: 33790, range: 2700, ceilingFt: 51000, aeroEis: 2023, mach: 0.85, engines: '2× PW814D (15.1k)', engCount: 2, thrustEa: 15100,
    note: 'Stretched commercial regional derivative of the Falcon 6X with digital fly-by-wire controls.'
  },
  {
    id: 'F8X', name: 'Dassault Falcon 8X (VIP)', family: 'vip', eis: 2016, isVip: true, isUnderwing: false, raisedFloor: false,
    len: 80.2, tailOverhang: 2.8, span: 86.2, fusH: 8.20, fusW: 8.20, gearH: 3.4, finAboveCrown: 14.2,
    noseProfile: 'falcon_8x', noseLen: 13.0, tailLen: 19.5, tailType: 'trijet-cruciform', finRoot: 14.2, finTip: 4.6, finSweep: 38, hStabSpan: 29.5,
    winStyle: 'falcon_8x', l1X: 16.0, startX: 20.2, pitch: 2.38, doorW: 2.40, chain: 'L1,' + repW(16),
    wingCenter: 42.2, wingRootChord: 16.5, wingTipChord: 4.1, wingSweep: 33.5, wingtips: 'angled', wArea: 761,
    nacX: 57.6, nacOD: 4.1, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 92, cabH: 74, usableCab: 42.7, layout: '1+1', maxPax: 16, exitsDesc: 'L1 + Type IV',
    aftCargoFt: 4.0, cargoCuFt: 140, cargoLoc: 'aft',
    mtow: 73000, oew: 36100, maxFuelLb: 35140, range: 6450, ceilingFt: 51000, mach: 0.80, engines: '3× PW307D (20.2k tot)', engCount: 3, thrustEa: 6722,
    note: 'Ultra-long-range trijet Dassault business jet; serves as the structural baseline for the Falcon 80X.'
  },
  {
    id: 'F80X', name: 'Dassault Falcon 80X', family: 'falcon', eis: 2017, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 115.5, tailOverhang: 2.8, span: 86.2, fusH: 8.20, fusW: 8.20, gearH: 3.4, finAboveCrown: 14.2,
    noseProfile: 'falcon_8x', noseLen: 13.0, tailLen: 20.5, tailType: 'trijet-cruciform', finRoot: 14.4, finTip: 4.6, finSweep: 38, hStabSpan: 29.5,
    winStyle: 'falcon_8x', l1X: 16.0, startX: 20.2, pitch: 2.34, doorW: 2.40, chain: 'L1,' + repW(16) + ',E,E,' + repW(10) + ',L2',
    wingCenter: 61.5, wingRootChord: 16.5, wingTipChord: 4.1, wingSweep: 33.5, wingtips: 'angled', wArea: 761,
    nacX: 90.2, nacOD: 4.1, ventralCanoe: false, tailSkid: true, stretchPlugs: [{ x: 28, w: 23.1, lbl: '+23.1\' FWD' }, { x: 70, w: 12.0, lbl: '+12\' AFT' }],
    cabW: 92, cabH: 74, usableCab: 67.5, layout: '1+2', maxPax: 82, exitsDesc: 'L1/R1 + 2×III + Aft-L2',
    aftCargoFt: 7.5, cargoCuFt: 260, cargoLoc: 'aft',
    mtow: 78000, oew: 44800, maxFuelLb: 35140, range: 1630, ceilingFt: 51000, aeroEis: 2016, mach: 0.82, engines: '3× PW307D (20.2k tot)', engCount: 3, thrustEa: 6722,
    note: 'Stretched commercial trijet derivative of the Falcon 8X with digital fly-by-wire controls.'
  },
  {
    id: 'F10X', name: 'Dassault Falcon 10X (VIP)', family: 'vip', eis: 2029, isVip: true, isUnderwing: false, raisedFloor: false,
    len: 109.6, tailOverhang: 9.4, span: 110.3, fusH: 9.70, fusW: 9.70, gearH: 3.8, finAboveCrown: 13.8,
    noseProfile: 'falcon_10x', noseLen: 16.2, tailLen: 21.5, tailType: 't-tail', finRoot: 15.0, finTip: 7.4, finSweep: 40, hStabSpan: 34.5,
    winStyle: 'falcon_10x', l1X: 19.2, startX: 24, pitch: 2.85, doorW: 2.60, chain: 'L1,' + repW(19),
    wingCenter: 56, wingRootChord: 21.0, wingTipChord: 4.8, wingSweep: 33.7, wingtips: 'raked', wArea: 1300,
    nacX: 77.9, nacOD: 5.3, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 109, cabH: 80, usableCab: 53.8, layout: '1+1', maxPax: 19, exitsDesc: 'L1 + Type IV',
    aftCargoFt: 5.0, cargoCuFt: 198, cargoLoc: 'aft',
    mtow: 115000, oew: 61300, maxFuelLb: 51800, range: 7500, ceilingFt: 51000, mach: 0.85, engines: '2× RR Pearl 10X (18.3k)', engCount: 2, thrustEa: 18300,
    note: 'Ultra-long-range Dassault business jet featuring a carbon-fiber wing and single-lever throttle; baseline for the Falcon 100X and 130X.'
  },
  {
    id: 'F100X', name: 'Dassault Falcon 100X', family: 'falcon', eis: 2031, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 131.6, tailOverhang: 9.4, span: 110.3, fusH: 9.70, fusW: 9.70, gearH: 3.8, finAboveCrown: 13.8,
    noseProfile: 'falcon_10x', noseLen: 16.2, tailLen: 22.5, tailType: 't-tail', finRoot: 15.0, finTip: 7.4, finSweep: 40, hStabSpan: 34.5,
    winStyle: 'falcon_10x', l1X: 19.2, startX: 24, pitch: 2.55, doorW: 2.60, chain: 'L1,' + repW(18) + ',E,E,' + repW(9),
    wingCenter: 70.4, wingRootChord: 21.0, wingTipChord: 4.8, wingSweep: 33.7, wingtips: 'raked', wArea: 1300,
    nacX: 97.5, nacOD: 5.3, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 32, w: 19.0, lbl: '+19\' FWD' }, { x: 82, w: 3.0, lbl: '+3\' AFT' }],
    cabW: 109, cabH: 80, usableCab: 72.0, layout: '2+2', maxPax: 110, exitsDesc: 'L1/R1 + 2×III',
    aftCargoFt: 10.0, cargoCuFt: 450, cargoLoc: 'aft',
    mtow: 122000, oew: 68500, maxFuelLb: 51800, range: 3550, ceilingFt: 51000, aeroEis: 2029, mach: 0.85, engines: '2× RR Pearl 10X-C (19.5k)', engCount: 2, thrustEa: 19500,
    note: 'Stretched commercial derivative of the Falcon 10X with a carbon-fiber wing, aluminum fuselage, and single-lever Smart Throttle.'
  },
  {
    id: 'F130X', name: 'Dassault Falcon 130X', family: 'falcon', eis: 2032, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 145.6, tailOverhang: 9.8, span: 110.3, fusH: 9.70, fusW: 9.70, gearH: 3.8, finAboveCrown: 13.8,
    noseProfile: 'falcon_10x', noseLen: 16.2, tailLen: 23.0, tailType: 't-tail', finRoot: 15.2, finTip: 7.5, finSweep: 40, hStabSpan: 34.8,
    winStyle: 'falcon_10x', l1X: 19.2, startX: 24, pitch: 2.52, doorW: 2.60, chain: 'L1,' + repW(14) + ',L2,' + repW(9) + ',E,E,' + repW(6),
    wingCenter: 86.3, wingRootChord: 21.0, wingTipChord: 4.8, wingSweep: 33.7, wingtips: 'raked', wArea: 1300,
    nacX: 110.1, nacOD: 5.3, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 32, w: 33.0, lbl: '+33\' FWD' }, { x: 94, w: 3.0, lbl: '+3\' AFT' }],
    cabW: 109, cabH: 80, usableCab: 81.5, layout: '2+2', maxPax: 136, exitsDesc: 'L1/R1 + Mid-L2 + 2×III (Aft Galley/Lav)',
    aftCargoFt: 9.5, cargoCuFt: 430, cargoLoc: 'aft',
    mtow: 124000, oew: 72500, maxFuelLb: 51800, range: 2400, ceilingFt: 51000, aeroEis: 2029, mach: 0.84, engines: '2× RR Pearl 10X-C (19.5k)', engCount: 2, thrustEa: 19500,
    note: 'Further-stretched commercial derivative of the Falcon 10X with an aft galley and lavatory block behind the wing.'
  },
  {
    id: 'F130XER', name: 'Dassault Falcon 130X-ER', family: 'falcon', eis: 2032, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 145.6, tailOverhang: 9.8, span: 110.3, fusH: 9.70, fusW: 9.70, gearH: 3.8, finAboveCrown: 13.8,
    noseProfile: 'falcon_10x', noseLen: 16.2, tailLen: 23.0, tailType: 't-tail', finRoot: 16.2, finTip: 8.1, finSweep: 40, hStabSpan: 35.8,
    winStyle: 'falcon_10x', l1X: 19.2, startX: 24, pitch: 2.52, doorW: 2.60, chain: 'L1,' + repW(14) + ',L2,' + repW(9) + ',E,E,' + repW(6),
    wingCenter: 86.3, wingRootChord: 21.2, wingTipChord: 4.9, wingSweep: 33.7, wingtips: 'raked', wArea: 1300,
    nacX: 108.5, nacOD: 7.25, ventralCanoe: false, tailSkid: true, stretchPlugs: [{ x: 32, w: 33.0, lbl: '+33\' FWD' }, { x: 94, w: 3.0, lbl: '+3\' AFT' }],
    cabW: 109, cabH: 80, usableCab: 81.5, layout: '2+2', maxPax: 136, exitsDesc: 'L1/R1 + Mid-L2 + 2×III (Aft Galley/Lav)',
    aftCargoFt: 9.5, cargoCuFt: 430, cargoLoc: 'aft',
    mtow: 142000, oew: 76500, maxFuelLb: 51800, range: 4100, ceilingFt: 45000, aeroEis: 2029, mach: 0.80, engines: '2× PW1923G (24.1k)', engCount: 2, thrustEa: 24100,
    note: 'Extended-range geared-turbofan variant of the Falcon 130X with reinforced landing gear and tailstrike protection.'
  },

  // --- EMBRAER VIP DONOR (1) & RJ (1) ---
  {
    id: 'P600', name: 'Embraer Praetor 600 (VIP)', family: 'vip', eis: 2019, isVip: true, isUnderwing: false, raisedFloor: false,
    len: 68.1, tailOverhang: 5.5, span: 70.5, fusH: 7.50, fusW: 7.50, gearH: 3.6, finAboveCrown: 10.3,
    noseProfile: 'praetor', noseLen: 12.6, tailLen: 15.5, tailType: 't-tail', finRoot: 10.8, finTip: 5.4, finSweep: 37, hStabSpan: 23.0,
    winStyle: 'praetor_win', l1X: 14.6, startX: 18.8, pitch: 3.15, doorW: 2.35, chain: 'L1,' + repW(9),
    wingCenter: 35.4, wingRootChord: 13.0, wingTipChord: 3.4, wingSweep: 27, wingtips: 'blended', wArea: 483,
    nacX: 46.3, nacOD: 4.1, ventralCanoe: true, tailSkid: false, stretchPlugs: null,
    cabW: 82, cabH: 72, usableCab: 26.8, layout: '1+1', maxPax: 12, exitsDesc: 'L1 + Type IV',
    aftCargoFt: 5.0, cargoCuFt: 155, cargoLoc: 'aft',
    mtow: 42900, oew: 24658, maxFuelLb: 16138, range: 4018, ceilingFt: 45000, aeroEis: 2014, mach: 0.80, engines: '2× HTF7500E (7.53k)', engCount: 2, thrustEa: 7528,
    note: 'Super-midsize Embraer fly-by-wire business jet; serves as the baseline for the ERJ-550.'
  },
  {
    id: 'ERJ550', name: 'Embraer ERJ-550', family: 'embraer', eis: 2025, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 98.1, tailOverhang: 5.6, span: 70.5, fusH: 7.50, fusW: 7.50, gearH: 3.6, finAboveCrown: 10.3,
    noseProfile: 'praetor', noseLen: 13.0, tailLen: 18.0, tailType: 't-tail', finRoot: 10.8, finTip: 5.4, finSweep: 37, hStabSpan: 23.0,
    winStyle: 'praetor_win', l1X: 15, startX: 19.2, pitch: 2.5, doorW: 2.40, chain: 'L1,' + repW(13) + ',E,' + repW(8),
    wingCenter: 51.2, wingRootChord: 13.0, wingTipChord: 3.4, wingSweep: 27, wingtips: 'blended', wArea: 483,
    nacX: 73.5, nacOD: 4.1, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 24, w: 18.0, lbl: '+18\' FWD' }, { x: 58, w: 12.0, lbl: '+12\' AFT' }],
    cabW: 82, cabH: 72, usableCab: 51.0, layout: '1+2', maxPax: 63, exitsDesc: 'L1/R1 + 1×III',
    aftCargoFt: 9.0, cargoCuFt: 280, cargoLoc: 'aft',
    mtow: 51500, oew: 30200, maxFuelLb: 16138, range: 1620, ceilingFt: 45000, aeroEis: 2014, mach: 0.80, engines: '2× HTF7500E-C (8.1k)', engCount: 2, thrustEa: 8100,
    note: 'Stretched commercial regional derivative of the Praetor 600 with fly-by-wire controls, ventral tank deleted, and leading-edge droops.'
  },

  // --- LEGACY & ADDITIONAL VIP DONOR BASELINES (5) ---
  {
    id: 'GIVSP', name: 'Gulfstream IV-SP (VIP)', family: 'vip', eis: 1992, isVip: true, isUnderwing: false, raisedFloor: false,
    len: 88.3, tailOverhang: 7.5, span: 77.8, fusH: 7.90, fusW: 7.90, gearH: 3.7, finAboveCrown: 11.3,
    noseProfile: 'gulf_classic', noseLen: 12.2, tailLen: 19.0, tailType: 't-tail', finRoot: 13.0, finTip: 6.4, finSweep: 39, hStabSpan: 28.0,
    winStyle: 'gulf_oval', l1X: 14.8, startX: 20.8, pitch: 5, doorW: 2.40, chain: 'L1,' + repW(6),
    wingCenter: 43, wingRootChord: 17.2, wingTipChord: 4.6, wingSweep: 27.7, wingtips: 'winglet', wArea: 950,
    nacX: 52.5, nacOD: 4.5, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 87, cabH: 73, usableCab: 45.1, layout: '1+1', maxPax: 16, exitsDesc: 'L1 + Type IV',
    aftCargoFt: 4.5, cargoCuFt: 169, cargoLoc: 'aft',
    mtow: 74600, oew: 35500, maxFuelLb: 29500, range: 4220, ceilingFt: 45000, aeroEis: 1987, mach: 0.80, engines: '2× RR Tay 611-8 (13.85k)', engCount: 2, thrustEa: 13850,
    note: 'Large-cabin Gulfstream business jet; serves as the baseline for the IV-C, IV-SP-C, and IV-LC (G4500).'
  },
  {
    id: 'G550', name: 'Gulfstream G550 (VIP)', family: 'vip', eis: 2003, isVip: true, isUnderwing: false, raisedFloor: false,
    len: 96.4, tailOverhang: 8.2, span: 93.5, fusH: 7.90, fusW: 7.90, gearH: 3.7, finAboveCrown: 11.3,
    noseProfile: 'gulf_classic', noseLen: 13, tailLen: 20.5, tailType: 't-tail', finRoot: 13.8, finTip: 6.7, finSweep: 39, hStabSpan: 30.0,
    winStyle: 'gulf_oval', l1X: 15.6, startX: 21.4, pitch: 4.85, doorW: 2.45, chain: 'L1,' + repW(7),
    wingCenter: 48, wingRootChord: 18.6, wingTipChord: 4.7, wingSweep: 30, wingtips: 'winglet', wArea: 1137,
    nacX: 59.4, nacOD: 4.9, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 87, cabH: 73, usableCab: 43.9, layout: '1+1', maxPax: 19, exitsDesc: 'L1 + Type IV',
    aftCargoFt: 5.5, cargoCuFt: 170, cargoLoc: 'aft',
    mtow: 91000, oew: 48300, maxFuelLb: 41300, range: 6750, ceilingFt: 51000, mach: 0.85, engines: '2× RR BR710-C4-11 (15.4k)', engCount: 2, thrustEa: 15385,
    note: 'Ultra-long-range Gulfstream business jet with PlaneView avionics; serves as the baseline for the G5500 and G5700.'
  },
  {
    id: 'G280', name: 'Gulfstream G280 (VIP)', family: 'vip', eis: 2012, isVip: true, isUnderwing: false, raisedFloor: false,
    len: 66.8, tailOverhang: 6.4, span: 63.0, fusH: 7.60, fusW: 7.60, gearH: 3.4, finAboveCrown: 10.3,
    noseProfile: 'gulf_g280', noseLen: 12.8, tailLen: 15.5, tailType: 't-tail', finRoot: 11.0, finTip: 5.5, finSweep: 38, hStabSpan: 23.5,
    winStyle: 'g280_oval', l1X: 14.2, startX: 18.8, pitch: 2.55, doorW: 2.40, chain: 'L1,' + repW(9),
    wingCenter: 35.4, wingRootChord: 13.4, wingTipChord: 3.5, wingSweep: 27, wingtips: 'blended', wArea: 495,
    nacX: 43.9, nacOD: 4.2, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 83, cabH: 73, usableCab: 25.8, layout: '1+1', maxPax: 10, exitsDesc: 'L1 + Type IV',
    aftCargoFt: 4.5, cargoCuFt: 120, cargoLoc: 'aft',
    mtow: 39600, oew: 24150, maxFuelLb: 14600, range: 3600, ceilingFt: 45000, mach: 0.80, engines: '2× HTF7250G (7.62k)', engCount: 2, thrustEa: 7624,
    note: 'Super-midsize Gulfstream business jet (airframe built under contract by IAI); serves as the baseline for the G2800.'
  },
  {
    id: 'F900EX', name: 'Dassault Falcon 900EX (VIP)', family: 'vip', eis: 1996, isVip: true, isUnderwing: false, raisedFloor: false,
    len: 66.3, tailOverhang: 2.5, span: 63.4, fusH: 8.20, fusW: 8.20, gearH: 3.4, finAboveCrown: 13.2,
    noseProfile: 'falcon_900', noseLen: 11.4, tailLen: 19.0, tailType: 'trijet-cruciform', finRoot: 13.6, finTip: 4.5, finSweep: 38, hStabSpan: 27.5,
    winStyle: 'falcon_8x', l1X: 14.2, startX: 18.8, pitch: 2.05, doorW: 2.40, chain: 'L1,' + repW(10),
    wingCenter: 32.5, wingRootChord: 15.2, wingTipChord: 3.8, wingSweep: 29, wingtips: 'none', wArea: 527,
    nacX: 42.6, nacOD: 3.8, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 92, cabH: 74, usableCab: 33.2, layout: '1+1', maxPax: 14, exitsDesc: 'L1 + Type IV',
    aftCargoFt: 3.8, cargoCuFt: 127, cargoLoc: 'aft',
    mtow: 48300, oew: 24500, maxFuelLb: 21000, range: 4500, ceilingFt: 51000, aeroEis: 1986, mach: 0.80, engines: '3× TFE731-60 (5.0k)', engCount: 3, thrustEa: 5000,
    note: 'Large-cabin Dassault trijet business jet; serves as the baseline for the Falcon 9000EX EASy.'
  },
  {
    id: 'F2000EX', name: 'Dassault Falcon 2000EX (VIP)', family: 'vip', eis: 2003, isVip: true, isUnderwing: false, raisedFloor: false,
    len: 66.3, tailOverhang: 3.0, span: 63.4, fusH: 8.20, fusW: 8.20, gearH: 3.4, finAboveCrown: 11.6,
    noseProfile: 'falcon_900', noseLen: 11.4, tailLen: 18.0, tailType: 'cruciform', finRoot: 13.0, finTip: 4.4, finSweep: 38, hStabSpan: 27.5,
    winStyle: 'falcon_8x', l1X: 14.2, startX: 19.2, pitch: 2.25, doorW: 2.40, chain: 'L1,' + repW(10),
    wingCenter: 32.5, wingRootChord: 15.2, wingTipChord: 3.8, wingSweep: 29, wingtips: 'none', wArea: 527,
    nacX: 42.6, nacOD: 4.1, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 92, cabH: 74, usableCab: 26.2, layout: '1+1', maxPax: 10, exitsDesc: 'L1 + Type IV',
    aftCargoFt: 4.0, cargoCuFt: 134, cargoLoc: 'aft',
    mtow: 41300, oew: 23700, maxFuelLb: 16660, range: 3800, ceilingFt: 47000, aeroEis: 1995, mach: 0.80, engines: '2× PW308C (7.0k)', engCount: 2, thrustEa: 7000,
    note: 'Twin-engine Dassault business jet derived from the Falcon 900; serves as the baseline for the Falcon 4000.'
  },

  // --- REAL-WORLD & PROPOSED BENCHMARKS (29) ---
  {
    id: 'D328J', name: 'Dornier 328JET', family: 'benchmark', eis: 1999, isVip: false, isUnderwing: true, isHighWing: true, raisedFloor: false,
    len: 69.8, tailOverhang: 5.5, span: 68.8, fusH: 7.90, fusW: 7.90, gearH: 3.5, finAboveCrown: 12.4,
    noseProfile: 'dornier_328', noseLen: 11.2, tailLen: 16.5, tailType: 't-tail', finRoot: 11.5, finTip: 5.4, finSweep: 32, hStabSpan: 22.0,
    winStyle: 'airliner_sm', l1X: 13.5, startX: 17.5, pitch: 2.5, doorW: 2.30, chain: 'L1,' + repW(6) + ',E,' + repW(5),
    wingCenter: 34.8, wingRootChord: 9.8, wingTipChord: 4.2, wingSweep: 4.0, wingtips: 'none', wArea: 430,
    nacX: 25.6, nacOD: 3.4, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 86, cabH: 74, usableCab: 29.5, layout: '1+2', maxPax: 33, exitsDesc: 'Type II L1 + R1 Service + 2×III',
    aftCargoFt: 6.5, cargoCuFt: 228, cargoLoc: 'aft',
    mtow: 34524, oew: 20767, maxFuelLb: 8030, range: 740, ceilingFt: 35000, mach: 0.66, engines: '2× PW306B (6.05k)', engCount: 2, thrustEa: 6050,
    note: 'High-wing regional jet derivative of the Dornier 328 turboprop.'
  },
  {
    id: 'BAE146', name: 'BAe 146-100 / Avro RJ70', family: 'benchmark', eis: 1983, isVip: false, isUnderwing: true, isHighWing: true, raisedFloor: false,
    len: 85.9, tailOverhang: 6.4, span: 86.4, fusH: 11.68, fusW: 11.68, gearH: 2.8, finAboveCrown: 13.8,
    noseProfile: 'bae_146', noseLen: 15.4, tailLen: 19.5, tailType: 't-tail', finRoot: 14.2, finTip: 6.8, finSweep: 38, hStabSpan: 36.4,
    winStyle: 'airliner_sm', l1X: 16.5, startX: 20.4, pitch: 2.15, doorW: 2.60, chain: 'L1,' + repW(18) + ',L2',
    wingCenter: 42, wingRootChord: 15.0, wingTipChord: 4.5, wingSweep: 15.0, wingtips: 'none', wArea: 832,
    nacX: 29.6, nacOD: 3.9, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 135, cabH: 79, usableCab: 50.6, layout: '2+3', maxPax: 82, exitsDesc: 'L1/R1 + L2/R2',
    cargoCuFt: 479, cargoLoc: 'belly',
    mtow: 84000, oew: 51300, maxFuelLb: 20760, range: 1600, ceilingFt: 35000, mach: 0.73, engines: '4× ALF 502R-5 (6.97k)', engCount: 4, thrustEa: 6970,
    note: 'Short-fuselage high-wing four-engine STOL regional airliner with rear clamshell airbrake.'
  },
  {
    id: 'BAE146_2', name: 'BAe 146-200 / Avro RJ85', family: 'benchmark', eis: 1987, isVip: false, isUnderwing: true, isHighWing: true, raisedFloor: false,
    len: 93.7, tailOverhang: 6.4, span: 86.4, fusH: 11.68, fusW: 11.68, gearH: 2.8, finAboveCrown: 13.8,
    noseProfile: 'bae_146', noseLen: 15.4, tailLen: 19.5, tailType: 't-tail', finRoot: 14.2, finTip: 6.8, finSweep: 38, hStabSpan: 36.4,
    winStyle: 'airliner_sm', l1X: 16.5, startX: 20.4, pitch: 2.15, doorW: 2.60, chain: 'L1,' + repW(21) + ',L2',
    wingCenter: 46, wingRootChord: 15.0, wingTipChord: 4.5, wingSweep: 15.0, wingtips: 'none', wArea: 832,
    nacX: 33.6, nacOD: 3.9, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 28.0, w: 4.6, lbl: '+4.6\' FWD' }, { x: 56.0, w: 3.2, lbl: '+3.2\' AFT' }],
    cabW: 135, cabH: 79, usableCab: 58.4, layout: '2+3', maxPax: 112, exitsDesc: 'L1/R1 + L2/R2',
    cargoCuFt: 645, cargoLoc: 'belly',
    mtow: 93000, oew: 52640, maxFuelLb: 20760, range: 1570, ceilingFt: 35000, aeroEis: 1983, mach: 0.73, engines: '4× ALF 502R-5 (6.97k)', engCount: 4, thrustEa: 6970,
    note: 'Mid-length high-wing four-engine STOL regional airliner (Avro RJ85 equivalent).'
  },
  {
    id: 'BAE146_3', name: 'BAe 146-300 / Avro RJ100', family: 'benchmark', eis: 1988, isVip: false, isUnderwing: true, isHighWing: true, raisedFloor: false,
    len: 101.7, tailOverhang: 6.4, span: 86.4, fusH: 11.68, fusW: 11.68, gearH: 2.8, finAboveCrown: 13.8,
    noseProfile: 'bae_146', noseLen: 15.4, tailLen: 19.5, tailType: 't-tail', finRoot: 14.2, finTip: 6.8, finSweep: 38, hStabSpan: 36.4,
    winStyle: 'airliner_sm', l1X: 16.5, startX: 20.4, pitch: 2.15, doorW: 2.60, chain: 'L1,' + repW(25) + ',L2',
    wingCenter: 50, wingRootChord: 15.0, wingTipChord: 4.5, wingSweep: 15.0, wingtips: 'none', wArea: 832,
    nacX: 37.6, nacOD: 3.9, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 27.5, w: 8.6, lbl: '+8.6\' FWD' }, { x: 60.0, w: 7.2, lbl: '+7.2\' AFT' }],
    cabW: 135, cabH: 79, usableCab: 66.2, layout: '2+3', maxPax: 128, exitsDesc: 'L1/R1 + L2/R2',
    cargoCuFt: 812, cargoLoc: 'belly',
    mtow: 97500, oew: 54700, maxFuelLb: 20760, range: 1520, ceilingFt: 35000, aeroEis: 1983, mach: 0.73, engines: '4× ALF 502R-5 (6.97k)', engCount: 4, thrustEa: 6970,
    note: 'Longest-fuselage high-wing four-engine STOL regional airliner (Avro RJ100 equivalent).'
  },
  {
    id: 'F70', name: 'Fokker 70', family: 'benchmark', eis: 1994, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 101.4, tailOverhang: 7.4, span: 92.1, fusH: 10.83, fusW: 10.83, gearH: 3.8, finAboveCrown: 13.3,
    noseProfile: 'fokker_70_100', noseLen: 15.0, tailLen: 20.0, tailType: 't-tail', finRoot: 13.8, finTip: 6.6, finSweep: 39, hStabSpan: 32.9,
    winStyle: 'fokker_oval', l1X: 17.2, startX: 21.6, pitch: 2.3, doorW: 2.55, chain: 'L1,' + repW(12) + ',E,' + repW(9),
    wingCenter: 51, wingRootChord: 16.5, wingTipChord: 4.4, wingSweep: 17.4, wingtips: 'none', wArea: 1006,
    nacX: 72, nacOD: 4.5, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 122, cabH: 79, usableCab: 54.3, layout: '2+3', maxPax: 80, exitsDesc: 'L1/R1 + 1×III',
    cargoCuFt: 451, cargoLoc: 'belly',
    mtow: 83775, oew: 50000, maxFuelLb: 23660, range: 1840, ceilingFt: 35000, aeroEis: 1988, mach: 0.77, engines: '2× RR Tay 620-15 (13.85k)', engCount: 2, thrustEa: 13850,
    note: 'Shortened regional airliner derivative of the Fokker 100.'
  },
  {
    id: 'F100', name: 'Fokker 100', family: 'benchmark', eis: 1988, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 116.6, tailOverhang: 7.4, span: 92.1, fusH: 10.83, fusW: 10.83, gearH: 3.9, finAboveCrown: 13.2,
    noseProfile: 'fokker_70_100', noseLen: 15.0, tailLen: 20.0, tailType: 't-tail', finRoot: 13.8, finTip: 6.6, finSweep: 39, hStabSpan: 32.9,
    winStyle: 'fokker_oval', l1X: 17.2, startX: 21.6, pitch: 2.3, doorW: 2.55, chain: 'L1,' + repW(14) + ',E,E,' + repW(12),
    wingCenter: 58.6, wingRootChord: 16.5, wingTipChord: 4.4, wingSweep: 17.4, wingtips: 'none', wArea: 1006,
    nacX: 86.9, nacOD: 4.6, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 32.0, w: 10.3, lbl: '+10.3\' FWD' }, { x: 72.0, w: 4.9, lbl: '+4.9\' AFT' }],
    cabW: 122, cabH: 79, usableCab: 67.2, layout: '2+3', maxPax: 122, exitsDesc: 'L1/R1 + 2×III',
    cargoCuFt: 710, cargoLoc: 'belly',
    mtow: 101000, oew: 54100, maxFuelLb: 23660, range: 1710, ceilingFt: 35000, mach: 0.77, engines: '2× RR Tay 650-15 (15.1k)', engCount: 2, thrustEa: 15100,
    note: 'Medium-range regional airliner developed from the Fokker F28 Fellowship.'
  },
  {
    id: 'CRJ100', name: 'Bombardier CRJ100', family: 'benchmark', eis: 1992, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 87.8, tailOverhang: 6.4, span: 69.6, fusH: 8.83, fusW: 8.83, gearH: 3.3, finAboveCrown: 8.7,
    noseProfile: 'crj', noseLen: 11.6, tailLen: 18.0, tailType: 't-tail', finRoot: 10.6, finTip: 5.5, finSweep: 38, hStabSpan: 20.5,
    winStyle: 'airliner_sm', l1X: 14.2, startX: 18.2, pitch: 2.8, doorW: 2.40, chain: 'L1,' + repW(10) + ',E,' + repW(5),
    wingCenter: 45.4, wingRootChord: 13.5, wingTipChord: 3.8, wingSweep: 25, wingtips: 'winglet', wArea: 587,
    nacX: 62, nacOD: 4.2, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 99, cabH: 73, usableCab: 39.5, layout: '2+2', maxPax: 50, exitsDesc: 'L1/R1 + 1×III',
    aftCargoFt: 9.0, cargoCuFt: 330, cargoLoc: 'aft',
    mtow: 53000, oew: 30200, maxFuelLb: 14305, range: 1650, ceilingFt: 41000, aeroEis: 1992, mach: 0.78, engines: '2× CF34-3A1 (8.73k)', engCount: 2, thrustEa: 8729,
    note: 'Original commercial regional jet derivative of the Canadair Challenger 600.'
  },
  {
    id: 'CRJ200', name: 'Bombardier CRJ200', family: 'benchmark', eis: 1996, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 87.8, tailOverhang: 6.4, span: 69.6, fusH: 8.83, fusW: 8.83, gearH: 3.3, finAboveCrown: 8.7,
    noseProfile: 'crj', noseLen: 11.6, tailLen: 18.0, tailType: 't-tail', finRoot: 10.6, finTip: 5.5, finSweep: 38, hStabSpan: 20.5,
    winStyle: 'airliner_sm', l1X: 14.2, startX: 18.2, pitch: 2.8, doorW: 2.40, chain: 'L1,' + repW(10) + ',E,' + repW(5),
    wingCenter: 45.4, wingRootChord: 13.5, wingTipChord: 3.8, wingSweep: 25, wingtips: 'winglet', wArea: 587,
    nacX: 62, nacOD: 4.2, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 99, cabH: 73, usableCab: 39.5, layout: '2+2', maxPax: 50, exitsDesc: 'L1/R1 + 1×III',
    aftCargoFt: 9.0, cargoCuFt: 330, cargoLoc: 'aft',
    mtow: 53000, oew: 30500, maxFuelLb: 14305, range: 1700, ceilingFt: 41000, aeroEis: 1992, mach: 0.78, engines: '2× CF34-3B1 (8.73k)', engCount: 2, thrustEa: 8729,
    note: 'Updated CRJ100 equipped with improved CF34-3B1 turbofans.'
  },
  {
    id: 'ERJ135', name: 'Embraer ERJ-135LR', family: 'benchmark', eis: 1999, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 86.4, tailOverhang: 6.2, span: 65.8, fusH: 7.50, fusW: 7.50, gearH: 3.6, finAboveCrown: 10.3,
    noseProfile: 'erj145', noseLen: 13.4, tailLen: 18.0, tailType: 't-tail', finRoot: 11.6, finTip: 5.8, finSweep: 37, hStabSpan: 24.8,
    winStyle: 'airliner_sm', l1X: 15, startX: 19.2, pitch: 2.55, doorW: 2.35, chain: 'L1,' + repW(9) + ',E,' + repW(6),
    wingCenter: 44, wingRootChord: 13.8, wingTipChord: 3.6, wingSweep: 22.3, wingtips: 'none', wArea: 551,
    nacX: 60.2, nacOD: 4.1, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 83, cabH: 72, usableCab: 38.0, layout: '1+2', maxPax: 37, exitsDesc: 'L1/R1 + 1×III',
    aftCargoFt: 9.8, cargoCuFt: 325, cargoLoc: 'aft',
    mtow: 44092, oew: 25355, maxFuelLb: 11323, range: 1750, ceilingFt: 37000, aeroEis: 1996, mach: 0.78, engines: '2× AE 3007A1/3 (7.58k)', engCount: 2, thrustEa: 7580,
    note: 'Shortened regional jet derivative of the Embraer ERJ-145.'
  },
  {
    id: 'ERJ140', name: 'Embraer ERJ-140LR', family: 'benchmark', eis: 2001, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 93.3, tailOverhang: 6.2, span: 65.8, fusH: 7.50, fusW: 7.50, gearH: 3.6, finAboveCrown: 10.3,
    noseProfile: 'erj145', noseLen: 13.4, tailLen: 18.5, tailType: 't-tail', finRoot: 11.6, finTip: 5.8, finSweep: 37, hStabSpan: 24.8,
    winStyle: 'airliner_sm', l1X: 15, startX: 19.2, pitch: 2.55, doorW: 2.35, chain: 'L1,' + repW(11) + ',E,' + repW(7),
    wingCenter: 47.6, wingRootChord: 13.8, wingTipChord: 3.6, wingSweep: 22.3, wingtips: 'none', wArea: 551,
    nacX: 66.9, nacOD: 4.1, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 28.0, w: 4.6, lbl: '+4.6\' FWD' }, { x: 58.0, w: 2.3, lbl: '+2.3\' AFT' }],
    cabW: 83, cabH: 72, usableCab: 44.5, layout: '1+2', maxPax: 44, exitsDesc: 'L1/R1 + 1×III',
    aftCargoFt: 9.8, cargoCuFt: 325, cargoLoc: 'aft',
    mtow: 46517, oew: 26032, maxFuelLb: 11323, range: 1650, ceilingFt: 37000, aeroEis: 1996, mach: 0.78, engines: '2× AE 3007A1/3 (7.58k)', engCount: 2, thrustEa: 7580,
    note: 'Intermediate-length regional jet derivative of the Embraer ERJ-145.'
  },
  {
    id: 'ERJ145XR', name: 'Embraer ERJ-145XR', family: 'benchmark', eis: 2002, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 98.0, tailOverhang: 6.2, span: 68.9, fusH: 7.50, fusW: 7.50, gearH: 3.6, finAboveCrown: 10.3,
    noseProfile: 'erj145', noseLen: 13.4, tailLen: 18.5, tailType: 't-tail', finRoot: 11.6, finTip: 5.8, finSweep: 37, hStabSpan: 24.8,
    winStyle: 'airliner_sm', l1X: 15, startX: 19.2, pitch: 2.55, doorW: 2.35, chain: 'L1,' + repW(12) + ',E,' + repW(8),
    wingCenter: 50.2, wingRootChord: 13.8, wingTipChord: 3.6, wingSweep: 22.3, wingtips: 'winglet', wArea: 551,
    nacX: 72, nacOD: 4.1, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 27.5, w: 7.6, lbl: '+7.6\' FWD' }, { x: 60.5, w: 4.0, lbl: '+4.0\' AFT' }],
    cabW: 83, cabH: 72, usableCab: 49.5, layout: '1+2', maxPax: 50, exitsDesc: 'L1/R1 + 1×III',
    aftCargoFt: 9.8, cargoCuFt: 325, cargoLoc: 'aft',
    mtow: 53100, oew: 27758, maxFuelLb: 13168, range: 2000, ceilingFt: 37000, aeroEis: 1996, mach: 0.78, engines: '2× AE 3007A1E (8.92k)', engCount: 2, thrustEa: 8917,
    note: 'Extended-range variant of the Embraer ERJ-145 with winglets, ventral tank, and uprated engines.'
  },
  {
    id: 'CRJ700', name: 'Bombardier CRJ700', family: 'benchmark', eis: 2001, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 106.7, tailOverhang: 8.6, span: 76.3, fusH: 8.83, fusW: 8.83, gearH: 3.6, finAboveCrown: 12.2,
    noseProfile: 'crj', noseLen: 12, tailLen: 19.0, tailType: 't-tail', finRoot: 12.6, finTip: 6.2, finSweep: 39, hStabSpan: 25.0,
    winStyle: 'airliner_sm', l1X: 14.6, startX: 18.8, pitch: 2.55, doorW: 2.45, chain: 'L1,' + repW(14) + ',E,E,' + repW(7),
    wingCenter: 55.2, wingRootChord: 15.4, wingTipChord: 4.1, wingSweep: 25, wingtips: 'winglet', wArea: 760,
    nacX: 76.7, nacOD: 4.7, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 28.0, w: 10.5, lbl: '+10.5\' FWD' }, { x: 67.0, w: 5.0, lbl: '+5.0\' AFT' }],
    cabW: 100.5, cabH: 74, usableCab: 54.5, layout: '2+2', maxPax: 78, exitsDesc: 'L1/R1 + 2×III',
    aftCargoFt: 10.0, cargoCuFt: 547, aftCargoCuFt: 438, cargoLoc: 'aft+belly',
    mtow: 75000, oew: 44245, maxFuelLb: 19595, range: 1378, ceilingFt: 41000, mach: 0.80, engines: '2× CF34-8C1 (12.67k)', engCount: 2, thrustEa: 12670,
    note: 'Stretched CRJ derivative featuring a lengthened wing with leading-edge slats and a lowered cabin floor.'
  },
  {
    id: 'CRJ900', name: 'Bombardier CRJ900', family: 'benchmark', eis: 2003, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 118.8, tailOverhang: 8.9, span: 81.5, fusH: 8.83, fusW: 8.83, gearH: 3.6, finAboveCrown: 11.7,
    noseProfile: 'crj', noseLen: 12, tailLen: 19.5, tailType: 't-tail', finRoot: 13.0, finTip: 6.4, finSweep: 39, hStabSpan: 26.0,
    winStyle: 'airliner_sm', l1X: 14.6, startX: 18.8, pitch: 2.6, doorW: 2.45, chain: 'L1,' + repW(16) + ',E,E,' + repW(9),
    wingCenter: 61.2, wingRootChord: 15.8, wingTipChord: 4.2, wingSweep: 25, wingtips: 'winglet', wArea: 765,
    nacX: 88.2, nacOD: 4.8, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 27.0, w: 18.0, lbl: '+18.0\' FWD' }, { x: 74.0, w: 10.3, lbl: '+10.3\' AFT' }],
    cabW: 100.5, cabH: 74, usableCab: 65.5, layout: '2+2', maxPax: 90, exitsDesc: 'L1/R1 + 2×III',
    aftCargoFt: 10.0, cargoCuFt: 594, aftCargoCuFt: 438, cargoLoc: 'aft+belly',
    mtow: 84500, oew: 48160, maxFuelLb: 19595, range: 1550, ceilingFt: 41000, aeroEis: 2001, mach: 0.80, engines: '2× CF34-8C5 (13.36k)', engCount: 2, thrustEa: 13360,
    note: 'Further-stretched derivative of the CRJ700 with uprated CF34-8C5 engines.'
  },
  {
    id: 'CRJ1000', name: 'Bombardier CRJ1000', family: 'benchmark', eis: 2010, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 128.4, tailOverhang: 8.9, span: 85.9, fusH: 8.83, fusW: 8.83, gearH: 3.6, finAboveCrown: 12.1,
    noseProfile: 'crj', noseLen: 12, tailLen: 19.5, tailType: 't-tail', finRoot: 13.0, finTip: 6.4, finSweep: 39, hStabSpan: 26.8,
    winStyle: 'airliner_sm', l1X: 14.6, startX: 18.8, pitch: 2.6, doorW: 2.45, chain: 'L1,' + repW(18) + ',E,E,' + repW(11),
    wingCenter: 66.8, wingRootChord: 15.8, wingTipChord: 4.2, wingSweep: 25, wingtips: 'winglet', wArea: 833,
    nacX: 98.6, nacOD: 4.8, ventralCanoe: false, tailSkid: true, stretchPlugs: [{ x: 27.0, w: 22.5, lbl: '+22.5\' FWD' }, { x: 79.0, w: 15.4, lbl: '+15.4\' AFT' }],
    cabW: 100.5, cabH: 74, usableCab: 74.0, layout: '2+2', maxPax: 104, exitsDesc: 'L1/R1 + 2×III',
    aftCargoFt: 11.2, cargoCuFt: 683, aftCargoCuFt: 509, cargoLoc: 'aft+belly',
    mtow: 91800, oew: 51100, maxFuelLb: 19450, range: 1620, ceilingFt: 41000, aeroEis: 2001, mach: 0.80, engines: '2× CF34-8C5A1 (13.63k)', engCount: 2, thrustEa: 13630,
    note: 'Longest-fuselage variant of the Bombardier CRJ family.'
  },
  {
    id: 'C909', name: 'Comac C909 (ARJ21)', family: 'benchmark', eis: 2016, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 109.8, tailOverhang: 8.4, span: 89.5, fusH: 11.00, fusW: 10.97, gearH: 4.3, finAboveCrown: 12.5,
    noseProfile: 'douglas_dc9_717', noseLen: 14.6, tailLen: 21.0, tailType: 't-tail', finRoot: 15.5, finTip: 6.8, finSweep: 38, hStabSpan: 34.0,
    winStyle: 'airliner_sm', l1X: 16.5, startX: 20.6, pitch: 2.42, doorW: 2.65, chain: 'L1,' + repW(22) + ',L2',
    wingCenter: 55.3, wingRootChord: 17.8, wingTipChord: 4.2, wingSweep: 25, wingtips: 'winglet', wArea: 860,
    nacX: 78.1, nacOD: 5.1, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 124, cabH: 80, usableCab: 58.5, layout: '2+3', maxPax: 97, exitsDesc: '4× Type I (L1/R1 + Aft L2/R2, ELOS)',
    cargoCuFt: 711, cargoLoc: 'belly',
    mtow: 95900, oew: 55000, maxFuelLb: 22897, range: 2000, ceilingFt: 39000, mach: 0.78, engines: '2× CF34-10A (18.5k)', engCount: 2, thrustEa: 18500,
    note: 'Chinese regional airliner built on a DC-9/MD-80 derived fuselage cross-section.'
  },
  {
    id: 'E170', name: 'Embraer E170', family: 'benchmark', eis: 2004, isVip: false, isUnderwing: true, raisedFloor: false,
    len: 98.1, tailOverhang: 2.2, span: 85.3, fusH: 11.00, fusW: 9.90, gearH: 4.2, finAboveCrown: 17.1,
    noseProfile: 'ejet', noseLen: 14.8, tailLen: 22.0, tailType: 'conventional', finRoot: 16.0, finTip: 5.0, finSweep: 36, hStabSpan: 32.8,
    winStyle: 'airliner_lg', l1X: 17.8, startX: 22, pitch: 2.48, doorW: 2.60, chain: 'L1,' + repW(8) + ',E,' + repW(12) + ',L2',
    wingCenter: 42.5, wingRootChord: 17.2, wingTipChord: 4.0, wingSweep: 23.5, wingtips: 'winglet', wArea: 783,
    nacX: 33.8, nacOD: 5.5, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 108, cabH: 79, usableCab: 49.2, layout: '2+2', maxPax: 78, exitsDesc: 'L1/R1 + 1×III + L2/R2',
    cargoCuFt: 508, cargoLoc: 'belly',
    mtow: 82012, oew: 46606, maxFuelLb: 20785, range: 2150, ceilingFt: 41000, mach: 0.78, engines: '2× CF34-8E (13.8k)', engCount: 2, thrustEa: 13800,
    note: 'Base member of the Embraer E-Jet family with an underwing-engine double-bubble fuselage.'
  },
  {
    id: 'E175', name: 'Embraer E175-E1', family: 'benchmark', eis: 2005, isVip: false, isUnderwing: true, raisedFloor: false,
    len: 103.9, tailOverhang: 2.2, span: 94.0, fusH: 11.00, fusW: 9.90, gearH: 4.2, finAboveCrown: 17.2,
    noseProfile: 'ejet', noseLen: 14.8, tailLen: 22.0, tailType: 'conventional', finRoot: 16.0, finTip: 5.0, finSweep: 36, hStabSpan: 32.8,
    winStyle: 'airliner_lg', l1X: 17.8, startX: 22, pitch: 2.48, doorW: 2.60, chain: 'L1,' + repW(9) + ',E,' + repW(13) + ',L2',
    wingCenter: 45, wingRootChord: 17.2, wingTipChord: 4.0, wingSweep: 23.5, wingtips: 'angled', wArea: 783,
    nacX: 36.2, nacOD: 5.5, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 27.5, w: 2.9, lbl: '+2.9\' FWD' }, { x: 62.0, w: 2.9, lbl: '+2.9\' AFT' }],
    cabW: 108, cabH: 79, usableCab: 55.0, layout: '2+2', maxPax: 88, exitsDesc: 'L1/R1 + 1×III + L2/R2',
    cargoCuFt: 604, cargoLoc: 'belly',
    mtow: 85517, oew: 48300, maxFuelLb: 20785, range: 1900, ceilingFt: 41000, aeroEis: 2004, mach: 0.78, engines: '2× CF34-8E (13.8k)', engCount: 2, thrustEa: 13800,
    note: 'Stretched E170 with extended wingtips designed to comply with US 76-seat regional weight limits.'
  },
  {
    id: 'E175E2', name: 'Embraer E175-E2 (Paused)', family: 'benchmark', eis: 2028, isVip: false, isUnderwing: true, raisedFloor: false,
    len: 106.5, tailOverhang: 2.2, span: 101.7, fusH: 11.00, fusW: 9.90, gearH: 4.8, finAboveCrown: 17.7,
    noseProfile: 'ejet', noseLen: 15.0, tailLen: 22.5, tailType: 'conventional', finRoot: 16.2, finTip: 5.1, finSweep: 36, hStabSpan: 33.5,
    winStyle: 'airliner_lg', l1X: 18, startX: 22.2, pitch: 2.48, doorW: 2.60, chain: 'L1,' + repW(10) + ',E,' + repW(13) + ',L2',
    wingCenter: 46.2, wingRootChord: 17.5, wingTipChord: 3.8, wingSweep: 24.5, wingtips: 'raked', wArea: 860,
    nacX: 37.2, nacOD: 6.3, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 26.5, w: 5.5, lbl: '+5.5\' FWD' }, { x: 63.0, w: 2.9, lbl: '+2.9\' AFT' }],
    cabW: 108, cabH: 79, usableCab: 57.5, layout: '2+2', maxPax: 90, exitsDesc: 'L1/R1 + 1×III + L2/R2',
    cargoCuFt: 640, cargoLoc: 'belly',
    mtow: 98326, oew: 57761, maxFuelLb: 21605, range: 2010, ceilingFt: 41000, aeroEis: 2018, mach: 0.80, engines: '2× PW1715G (15.0k)', engCount: 2, thrustEa: 15000,
    note: 'Geared-turbofan re-engined derivative of the E175; program paused due to US regional weight limits.'
  },
  {
    id: 'E190E1', name: 'Embraer E190-E1', family: 'benchmark', eis: 2005, isVip: false, isUnderwing: true, raisedFloor: false,
    len: 118.9, tailOverhang: 2.3, span: 94.2, fusH: 11.00, fusW: 9.90, gearH: 4.6, finAboveCrown: 19.1,
    noseProfile: 'ejet', noseLen: 15.0, tailLen: 24.0, tailType: 'conventional', finRoot: 17.2, finTip: 5.3, finSweep: 36, hStabSpan: 34.5,
    winStyle: 'airliner_lg', l1X: 18.4, startX: 23, pitch: 2.38, doorW: 2.65, chain: 'L1,' + repW(12) + ',E,E,' + repW(15) + ',L2',
    wingCenter: 52.5, wingRootChord: 18.8, wingTipChord: 4.0, wingSweep: 24, wingtips: 'winglet', wArea: 996,
    nacX: 43.2, nacOD: 5.9, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 27.0, w: 10.4, lbl: '+10.4\' FWD' }, { x: 70.0, w: 10.4, lbl: '+10.4\' AFT' }],
    cabW: 108, cabH: 79, usableCab: 69.0, layout: '2+2', maxPax: 114, exitsDesc: 'L1/R1 + 2×III + L2/R2',
    cargoCuFt: 697, cargoLoc: 'belly',
    mtow: 114199, oew: 61862, maxFuelLb: 28596, range: 2450, ceilingFt: 41000, aeroEis: 2005, mach: 0.78, engines: '2× CF34-10E (18.5k)', engCount: 2, thrustEa: 18500,
    note: 'Stretched, larger-wing member of the first-generation Embraer E-Jet family.'
  },
  {
    id: 'E190E2', name: 'Embraer E190-E2', family: 'benchmark', eis: 2018, isVip: false, isUnderwing: true, raisedFloor: false,
    len: 118.9, tailOverhang: 2.3, span: 110.6, fusH: 11.00, fusW: 9.90, gearH: 5.1, finAboveCrown: 19.8,
    noseProfile: 'ejet', noseLen: 15.2, tailLen: 24.5, tailType: 'conventional', finRoot: 17.6, finTip: 5.4, finSweep: 36, hStabSpan: 35.0,
    winStyle: 'airliner_lg', l1X: 18.8, startX: 23.4, pitch: 2.38, doorW: 2.65, chain: 'L1,' + repW(12) + ',E,E,' + repW(15) + ',L2',
    wingCenter: 52.5, wingRootChord: 19.5, wingTipChord: 3.6, wingSweep: 26, wingtips: 'raked', wArea: 1109,
    nacX: 43, nacOD: 7.25, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 27.0, w: 10.4, lbl: '+10.4\' FWD' }, { x: 70.0, w: 10.4, lbl: '+10.4\' AFT' }],
    cabW: 108, cabH: 79, usableCab: 69.0, layout: '2+2', maxPax: 114, exitsDesc: 'L1/R1 + 2×III + L2/R2',
    cargoCuFt: 697, cargoLoc: 'belly',
    mtow: 124340, oew: 72750, maxFuelLb: 30181, range: 2850, ceilingFt: 41000, mach: 0.80, engines: '2× PW1900G (22.0k)', engCount: 2, thrustEa: 22000,
    note: 'Geared-turbofan re-engined E190 with a new high-aspect-ratio wing and fly-by-wire controls.'
  },
  {
    id: 'E195E1', name: 'Embraer E195-E1', family: 'benchmark', eis: 2006, isVip: false, isUnderwing: true, raisedFloor: false,
    len: 126.8, tailOverhang: 2.3, span: 94.2, fusH: 11.00, fusW: 9.90, gearH: 4.6, finAboveCrown: 18.9,
    noseProfile: 'ejet', noseLen: 15.0, tailLen: 24.5, tailType: 'conventional', finRoot: 17.2, finTip: 5.3, finSweep: 36, hStabSpan: 34.5,
    winStyle: 'airliner_lg', l1X: 18.4, startX: 23, pitch: 2.38, doorW: 2.65, chain: 'L1,' + repW(14) + ',E,E,' + repW(16) + ',L2',
    wingCenter: 56.5, wingRootChord: 18.8, wingTipChord: 4.0, wingSweep: 24, wingtips: 'winglet', wArea: 996,
    nacX: 47, nacOD: 5.9, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 27.0, w: 14.4, lbl: '+14.4\' FWD' }, { x: 74.0, w: 14.3, lbl: '+14.3\' AFT' }],
    cabW: 108, cabH: 79, usableCab: 76.5, layout: '2+2', maxPax: 124, exitsDesc: 'L1/R1 + 2×III + L2/R2',
    cargoCuFt: 906, cargoLoc: 'belly',
    mtow: 115280, oew: 63868, maxFuelLb: 28596, range: 2300, ceilingFt: 41000, aeroEis: 2005, mach: 0.78, engines: '2× CF34-10E (18.5k)', engCount: 2, thrustEa: 18500,
    note: 'Longest member of the first-generation Embraer E-Jet family.'
  },
  {
    id: 'B736', name: 'Boeing 737-600', family: 'benchmark', eis: 1998, isVip: false, isUnderwing: true, raisedFloor: false,
    len: 102.5, tailOverhang: 4.5, span: 112.6, fusH: 13.16, fusW: 12.33, gearH: 4.05, finAboveCrown: 23.2,
    noseProfile: 'boeing_737', noseLen: 17.2, tailLen: 23.5, tailType: 'conventional', finRoot: 18.5, finTip: 5.1, finSweep: 35, hStabSpan: 47.1,
    winStyle: 'airliner_lg', l1X: 16.2, startX: 20.8, pitch: 2.50, doorW: 2.80, chain: 'L1,' + repW(10) + ',E,' + repW(11) + ',L2',
    wingCenter: 44.8, wingRootChord: 20.8, wingTipChord: 4.5, wingSweep: 25, wingtips: 'none', wArea: 1346,
    nacX: 30.0, nacOD: 6.5, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 139, cabH: 84, usableCab: 57.5, layout: '3+3', maxPax: 132, exitsDesc: 'L1/R1 + 1×III + L2/R2',
    cargoCuFt: 720, cargoLoc: 'belly',
    mtow: 144500, oew: 80200, maxFuelLb: 46063, range: 3225, ceilingFt: 41000, mach: 0.78, engines: '2× CFM56-7B22 (22.7k)', engCount: 2, thrustEa: 22700,
    note: 'Shortest-fuselage variant of the Boeing 737 Next Generation family.'
  },
  {
    id: 'A318', name: 'Airbus A318', family: 'benchmark', eis: 2003, isVip: false, isUnderwing: true, raisedFloor: false,
    len: 103.2, tailOverhang: 3.2, span: 111.9, fusH: 13.58, fusW: 12.96, gearH: 5.6, finAboveCrown: 21.9,
    noseProfile: 'airbus_a320', noseLen: 17.0, tailLen: 23.5, tailType: 'conventional', finRoot: 19.2, finTip: 4.8, finSweep: 35, hStabSpan: 40.8,
    winStyle: 'airliner_lg', l1X: 17.4, startX: 22.0, pitch: 2.44, doorW: 2.80, chain: 'L1,' + repW(10) + ',E,' + repW(11) + ',L2',
    wingCenter: 46.8, wingRootChord: 20.8, wingTipChord: 4.5, wingSweep: 25, wingtips: 'fence', wArea: 1320,
    nacX: 31.2, nacOD: 6.6, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 146, cabH: 87, usableCab: 57.5, layout: '3+3', maxPax: 132, exitsDesc: 'L1/R1 + 1×III + L2/R2',
    cargoCuFt: 749, cargoLoc: 'belly',
    mtow: 150000, oew: 87080, maxFuelLb: 42850, range: 3100, ceilingFt: 41000, aeroEis: 1988, mach: 0.78, engines: '2× CFM56-5B (23.8k)', engCount: 2, thrustEa: 23800,
    note: 'Shortest-fuselage variant of the Airbus A320 family, fitted with a taller vertical stabilizer.'
  },
  {
    id: 'B717_BGW', name: 'Boeing 717-200 (BGW)', family: 'benchmark', eis: 1999, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 124.0, tailOverhang: 10.2, span: 93.3, fusH: 11.50, fusW: 10.97, gearH: 3.8, finAboveCrown: 13.6,
    noseProfile: 'douglas_dc9_717', noseLen: 15.6, tailLen: 22.0, tailType: 't-tail', finRoot: 16.5, finTip: 7.4, finSweep: 38, hStabSpan: 36.8,
    winStyle: 'airliner_sm', l1X: 18, startX: 22.2, pitch: 2.38, doorW: 2.75, chain: 'L1,' + repW(16) + ',E,E,' + repW(10),
    wingCenter: 62.5, wingRootChord: 19.8, wingTipChord: 4.5, wingSweep: 24.5, wingtips: 'none', wArea: 1001,
    nacX: 88.2, nacOD: 5.9, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 124, cabH: 81, usableCab: 70.0, layout: '2+3', maxPax: 134, exitsDesc: 'L1/R1 + 2×III + Tailcone',
    cargoCuFt: 935, cargoLoc: 'belly',
    mtow: 110000, oew: 67500, maxFuelLb: 24609, range: 1430, ceilingFt: 37000, mach: 0.77, engines: '2× RR BR715-A1-30 (18.5k)', engCount: 2, thrustEa: 18500,
    note: 'Basic Gross Weight variant of the Boeing 717-200 (originally developed as the McDonnell Douglas MD-95).'
  },
  {
    id: 'B717_HGW', name: 'Boeing 717-200 (HGW)', family: 'benchmark', eis: 2000, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 124.0, tailOverhang: 10.2, span: 93.3, fusH: 11.50, fusW: 10.97, gearH: 3.8, finAboveCrown: 13.6,
    noseProfile: 'douglas_dc9_717', noseLen: 15.6, tailLen: 22.0, tailType: 't-tail', finRoot: 16.5, finTip: 7.4, finSweep: 38, hStabSpan: 36.8,
    winStyle: 'airliner_sm', l1X: 18, startX: 22.2, pitch: 2.38, doorW: 2.75, chain: 'L1,' + repW(16) + ',E,E,' + repW(10),
    wingCenter: 62.5, wingRootChord: 19.8, wingTipChord: 4.5, wingSweep: 24.5, wingtips: 'none', wArea: 1001,
    nacX: 88.2, nacOD: 5.9, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 124, cabH: 81, usableCab: 70.0, layout: '2+3', maxPax: 134, exitsDesc: 'L1/R1 + 2×III + Tailcone',
    cargoCuFt: 935, cargoLoc: 'belly',
    mtow: 121000, oew: 69500, maxFuelLb: 29500, range: 2060, ceilingFt: 37000, aeroEis: 1999, mach: 0.77, engines: '2× RR BR715-C1-30 (21.0k)', engCount: 2, thrustEa: 21000,
    note: 'High Gross Weight Boeing 717-200 fitted with auxiliary fuel tanks and uprated engines.'
  },
  {
    id: 'B717_300X', name: 'Boeing 717-300X (Proposed)', family: 'benchmark', eis: 2006, isVip: false, isUnderwing: false, raisedFloor: false,
    len: 138.3, tailOverhang: 10.2, span: 93.3, fusH: 11.50, fusW: 10.97, gearH: 3.8, finAboveCrown: 13.6,
    noseProfile: 'douglas_dc9_717', noseLen: 15.6, tailLen: 22.0, tailType: 't-tail', finRoot: 16.5, finTip: 7.4, finSweep: 38, hStabSpan: 36.8,
    winStyle: 'airliner_sm', l1X: 18, startX: 22.2, pitch: 2.38, doorW: 2.75, chain: 'L1,' + repW(19) + ',E,E,' + repW(12) + ',L2',
    wingCenter: 70.4, wingRootChord: 19.8, wingTipChord: 4.5, wingSweep: 24.5, wingtips: 'none', wArea: 1001,
    nacX: 104.3, nacOD: 5.9, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 30, w: 7.9, lbl: '+7.9\' FWD' }, { x: 82, w: 6.3, lbl: '+6.3\' AFT' }],
    cabW: 124, cabH: 81, usableCab: 77.5, layout: '2+3', maxPax: 145, exitsDesc: 'L1/R1 + 2×III + Aft-L2 + Tailcone',
    cargoCuFt: 1120, cargoLoc: 'belly',
    mtow: 128000, oew: 74000, maxFuelLb: 29500, range: 1610, ceilingFt: 37000, aeroEis: 1999, mach: 0.77, engines: '2× RR BR715-C1-30 (21.0k)', engCount: 2, thrustEa: 21000,
    note: 'Proposed stretched derivative of the Boeing 717-200; never built.'
  },
  {
    id: 'E195E2', name: 'Embraer E195-E2', family: 'benchmark', eis: 2019, isVip: false, isUnderwing: true, raisedFloor: false,
    len: 136.2, tailOverhang: 2.3, span: 115.2, fusH: 11.00, fusW: 9.90, gearH: 5.1, finAboveCrown: 19.7,
    noseProfile: 'ejet', noseLen: 15.2, tailLen: 25.5, tailType: 'conventional', finRoot: 17.6, finTip: 5.4, finSweep: 36, hStabSpan: 35.0,
    winStyle: 'airliner_lg', l1X: 18.8, startX: 23.4, pitch: 2.38, doorW: 2.65, chain: 'L1,' + repW(15) + ',E,E,' + repW(18) + ',L2',
    wingCenter: 61, wingRootChord: 19.5, wingTipChord: 3.6, wingSweep: 26, wingtips: 'raked', wArea: 1109,
    nacX: 51.5, nacOD: 7.25, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 27.0, w: 19.1, lbl: '+19.1\' FWD' }, { x: 79.0, w: 19.0, lbl: '+19.0\' AFT' }],
    cabW: 108, cabH: 79, usableCab: 86.0, layout: '2+2', maxPax: 146, exitsDesc: 'L1/R1 + 2×III + L2/R2',
    cargoCuFt: 980, cargoLoc: 'belly',
    mtow: 135600, oew: 78705, maxFuelLb: 30181, range: 3000, ceilingFt: 41000, aeroEis: 2018, mach: 0.82, engines: '2× PW1923G (24.1k)', engCount: 2, thrustEa: 24100,
    note: 'Longest member of the Embraer E-Jet E2 family with a high-aspect-ratio wing and geared turbofans.'
  },
  {
    id: 'A220_100', name: 'Airbus A220-100', family: 'benchmark', eis: 2016, isVip: false, isUnderwing: true, raisedFloor: false,
    len: 114.8, tailOverhang: 2.2, span: 115.1, fusH: 12.10, fusW: 11.50, gearH: 4.8, finAboveCrown: 20.5,
    noseProfile: 'a220', noseLen: 16.0, tailLen: 25.0, tailType: 'conventional', finRoot: 18.2, finTip: 5.6, finSweep: 35, hStabSpan: 38.0,
    winStyle: 'airliner_lg', l1X: 19.2, startX: 23.8, pitch: 2.38, doorW: 2.75, chain: 'L1,' + repW(11) + ',E,' + repW(14) + ',L2',
    wingCenter: 52.8, wingRootChord: 20.5, wingTipChord: 4.5, wingSweep: 27, wingtips: 'sharklet', wArea: 1209,
    nacX: 34.8, nacOD: 7.25, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 129, cabH: 84, usableCab: 65.5, layout: '2+3', maxPax: 135, exitsDesc: 'L1/R1 + 1×III + L2/R2',
    cargoCuFt: 733, cargoLoc: 'belly',
    mtow: 139100, oew: 71000, maxFuelLb: 38870, range: 3600, ceilingFt: 41000, mach: 0.82, engines: '2× PW1524G (23.3k)', engCount: 2, thrustEa: 23300,
    note: 'Base member of the Airbus A220 (formerly Bombardier CS100) narrowbody family with a carbon-fiber wing.'
  },
  {
    id: 'A220_300', name: 'Airbus A220-300', family: 'benchmark', eis: 2016, isVip: false, isUnderwing: true, raisedFloor: false,
    len: 127.0, tailOverhang: 2.2, span: 115.1, fusH: 12.10, fusW: 11.50, gearH: 4.8, finAboveCrown: 20.5,
    noseProfile: 'a220', noseLen: 16.0, tailLen: 25.5, tailType: 'conventional', finRoot: 18.2, finTip: 5.6, finSweep: 35, hStabSpan: 38.0,
    winStyle: 'airliner_lg', l1X: 19.2, startX: 23.8, pitch: 2.38, doorW: 2.75, chain: 'L1,' + repW(13) + ',E,E,' + repW(16) + ',L2',
    wingCenter: 58.8, wingRootChord: 20.5, wingTipChord: 4.5, wingSweep: 27, wingtips: 'sharklet', wArea: 1209,
    nacX: 40.2, nacOD: 7.25, ventralCanoe: false, tailSkid: false, stretchPlugs: [{ x: 30.0, w: 7.6, lbl: '+7.6\' FWD' }, { x: 76.0, w: 4.5, lbl: '+4.5\' AFT' }],
    cabW: 129, cabH: 84, usableCab: 77.5, layout: '2+3', maxPax: 160, exitsDesc: 'L1/R1 + 2×III + L2/R2',
    cargoCuFt: 1100, cargoLoc: 'belly',
    mtow: 156300, oew: 81750, maxFuelLb: 38870, range: 3400, ceilingFt: 41000, mach: 0.82, engines: '2× PW1524G (24.4k)', engCount: 2, thrustEa: 24400,
    note: 'Stretched member of the Airbus A220 (formerly Bombardier CS300) narrowbody family with a carbon-fiber wing.'
  }
];

const SPEEDS = {
  GIVC:     [0.80, 0.85, 0.88],  GIVLC:    [0.80, 0.85, 0.88],
  G5500:    [0.80, 0.85, 0.885], G5700:    [0.80, 0.85, 0.885],
  G2800:    [0.80, 0.84, 0.85],  G500:     [0.85, 0.90, 0.925],
  G600:     [0.85, 0.90, 0.925], G6000:    [0.85, 0.90, 0.925],
  G6000ER:  [0.85, 0.90, 0.925], G800:     [0.85, 0.90, 0.925],
  G700:     [0.85, 0.90, 0.925], G7000:    [0.85, 0.90, 0.925],
  G7000ER:  [0.85, 0.90, 0.925], G7500:    [0.85, 0.90, 0.925],
  G9000:    [0.78, 0.82, 0.85],  G9500:    [0.78, 0.82, 0.85],
  F9000:    [0.71, 0.78, 0.87],  F9000EX:  [0.75, 0.84, 0.87],
  F4000:    [0.80, 0.83, 0.862],
  F70X_TRI: [0.80, 0.85, 0.90],  F6X:      [0.85, 0.88, 0.90],
  F60X:     [0.85, 0.88, 0.90],  F75X:     [0.85, 0.88, 0.90],
  F8X:      [0.80, 0.85, 0.90],  F80X:     [0.80, 0.85, 0.90],
  F10X:     [0.85, 0.90, 0.925], F100X:    [0.85, 0.90, 0.925],
  F130X:    [0.85, 0.90, 0.925], F130XER:  [0.78, 0.82, 0.85],
  P600:     [0.78, 0.82, 0.83],  ERJ550:   [0.78, 0.82, 0.83],
  GIVSP:    [0.80, 0.85, 0.88],  G550:     [0.80, 0.85, 0.885],
  G280:     [0.80, 0.84, 0.85],  F900EX:   [0.75, 0.84, 0.87],
  F2000EX:  [0.80, 0.83, 0.862], D328J:    [0.62, 0.66, 0.66],
  BAE146:   [0.68, 0.73, 0.73],  BAE146_2: [0.68, 0.73, 0.73],
  BAE146_3: [0.68, 0.73, 0.73],  F70:      [0.73, 0.77, 0.77],
  F100:     [0.73, 0.77, 0.77],  CRJ100:   [0.74, 0.81, 0.81],
  CRJ200:   [0.74, 0.81, 0.81],  ERJ135:   [0.74, 0.78, 0.78],
  ERJ140:   [0.74, 0.78, 0.78],  ERJ145XR: [0.74, 0.78, 0.80],
  CRJ700:   [0.78, 0.82, 0.825], CRJ900:   [0.78, 0.82, 0.825],
  CRJ1000:  [0.78, 0.82, 0.825], C909:     [0.74, 0.78, 0.82],
  E170:     [0.78, 0.80, 0.82],  E175:     [0.78, 0.80, 0.82],
  E175E2:   [0.78, 0.80, 0.82],  E190E1:   [0.78, 0.80, 0.82],
  E190E2:   [0.78, 0.80, 0.82],  E195E1:   [0.78, 0.80, 0.82],
  E195E2:   [0.78, 0.80, 0.82],  B736:     [0.78, 0.80, 0.82],
  A318:     [0.78, 0.80, 0.82],  B717_BGW: [0.74, 0.77, 0.82],
  B717_HGW: [0.74, 0.77, 0.82],  B717_300X:[0.74, 0.77, 0.82],
  A220_100: [0.78, 0.82, 0.82],  A220_300: [0.78, 0.82, 0.82]
};
function getSpeeds(ac) { return SPEEDS[ac.id] || [ac.mach, ac.mach, ac.mach]; }
function fmtSpeeds(ac) { const [l, h, m] = getSpeeds(ac); return `${l.toFixed(2)} / ${h.toFixed(2)} / ${m}`; }

const QUICK_PRESETS = [
  { id: 'fvg', label: 'Modern Falcon vs Gulfstream', ids: ['G2800','G6000','G7000','G7500','G9500','F60X','F75X','F100X','F130XER'] },
  { id: 'legacy', label: '1990s–2000s Era', ids: ['GIVC','GIVLC','G5500','G5700','F9000','F9000EX','F4000','F70X_TRI','BAE146','F70','ERJ135','ERJ140','ERJ145XR','CRJ200','CRJ700'] },
  { id: 'seat50', label: '50-Seat Market', ids: ['ERJ550','G2800','G6000','F60X','CRJ200','ERJ145XR'] },
  { id: 'scope76', label: '76-Seat US Scope', ids: ['G7000','F75X','E170','E175','CRJ700','CRJ900'] },
  { id: 'gulfstream', label: 'All Gulfstream RJs', ids: ['GIVC','GIVLC','G5500','G5700','G2800','G6000','G6000ER','G7000','G7000ER','G7500','G9000','G9500'] },
  { id: 'falcon', label: 'All Dassault Falcon RJs', ids: ['F9000','F9000EX','F4000','F70X_TRI','F60X','F75X','F80X','F100X','F130X','F130XER'] },
  { id: 'heavy', label: '100–145 Seat Stretches', ids: ['G7500','G9000','G9500','F100X','F130X','F130XER','B717_BGW','B717_HGW','B717_300X','E190E2','E195E2','A220_100','A220_300'] },
  { id: 'all', label: 'All 65 Aircraft', ids: FLEET.map(a => a.id) }
];

const GHOST_PRESETS = [
  { label: 'G7500 vs Falcon 100X', a: 'G7500', b: 'F100X' },
  { label: 'G9500 vs Falcon 130X-ER', a: 'G9500', b: 'F130XER' },
  { label: 'ERJ-550 vs Gulfstream G2800', a: 'ERJ550', b: 'G2800' },
  { label: 'G7000 vs Falcon 75X', a: 'G7000', b: 'F75X' },
  { label: 'Falcon 75X vs Embraer E175', a: 'F75X', b: 'E175' },
  { label: 'Falcon 60X vs G6000', a: 'F60X', b: 'G6000' },
  { label: 'G4500 (IV-LC) vs Falcon 9000', a: 'GIVLC', b: 'F9000' },
  { label: 'G5700 vs Embraer E175', a: 'G5700', b: 'E175' },
  { label: 'Falcon 4000 vs ERJ-550', a: 'F4000', b: 'ERJ550' },
  { label: 'ERJ-550 vs ERJ-145XR', a: 'ERJ550', b: 'ERJ145XR' }
];


const DATASET = {
  id: 'regional',
  pageTitle: 'Regional Jet Comparator (1983–2032)',
  title: 'Regional Jet Comparator',
  subtitle: `Side-by-side comparison of ${FLEET.length} real-world and fictional regional airliners (1983–2032)`,
  svgExportPrefix: 'rj-comparator',
  loreTabLabel: 'Lore Primer',

  defaults: {
    preset: 'fvg',
    selectedId: 'G7000',
    compareA: 'G7500',
    compareB: 'F100X',
    zoom: 7.4,
    stageNm: 500,
    fixedPax: 70,
    seatPitch: 29,
    premPitchC: 36,
    premPitchF: 42
  },

  controls: {
    stageMin: 250, stageMax: 2500, stageStep: 50,
    zoomMin: 4.5, zoomMax: 9.5, zoomStep: 0.1,
    fixedPaxMin: 20, fixedPaxMax: 150, fixedPaxStep: 5,
    maxScaleLenFt: 155,
    ghostMinLenFt: 120,
    frontMaxHeightFt: 42
  },

  groups: [
    { k: 'gulfstream', l: 'Gulfstream RJs' },
    { k: 'falcon', l: 'Dassault Falcon RJs' },
    { k: 'embraer', l: 'Embraer RJ' },
    { k: 'vip', l: 'VIP Donor Baselines' },
    { k: 'benchmark', l: 'Real-World Benchmarks' }
  ],

  familyColors: FAMILY_COLORS,
  winSpecs: WIN_SPECS,
  noseMeta: NOSE_META,
  fleet: FLEET,
  speeds: SPEEDS,
  presets: QUICK_PRESETS,
  ghostPresets: GHOST_PRESETS,
  scenarios: [
    {
      id: 'essential_hop',
      label: 'Essential Air Hop (300 nm • 50 pax)',
      stageNm: 300, fuelPrice: 2.9, loadMode: 'fixed', fixedPax: 50,
      headwindKt: 0, isaDeltaC: 0, reserveMin: 45,
      desc: 'Short thin spoke with fixed 50-passenger demand.'
    },
    {
      id: 'hub_bank',
      label: 'Hub-to-Spoke Bank (500 nm • 75 pax)',
      stageNm: 500, fuelPrice: 2.8, loadMode: 'fixed', fixedPax: 75,
      headwindKt: 10, isaDeltaC: 0, reserveMin: 45,
      desc: 'Typical feeder sector with 10 kt headwind.'
    },
    {
      id: 'hot_high',
      label: 'Hot & High Alpine (450 nm • ISA+20°C)',
      stageNm: 450, fuelPrice: 3.2, loadMode: 'fixed', fixedPax: 70,
      headwindKt: 0, isaDeltaC: 20, reserveMin: 60,
      desc: 'Warm ambient air reduces climb thrust; 60-min alternate reserve.'
    },
    {
      id: 'transcon_thin',
      label: 'Transcon Thin Route (1,400 nm • +15 kt HW)',
      stageNm: 1400, fuelPrice: 2.8, loadMode: 'lf', loadFactor: 85,
      headwindKt: 15, isaDeltaC: 0, reserveMin: 60,
      desc: 'Long regional sector into westbound headwind with 60-min reserve.'
    },
    {
      id: 'biz_premium',
      label: 'High-Yield Business (800 nm • C/Y)',
      stageNm: 800, fuelPrice: 3.0, loadMode: 'lf', loadFactor: 80, cabinClass: 'CY',
      headwindKt: 10, isaDeltaC: 0, reserveMin: 45,
      desc: 'Two-class C/Y corporate shuttle at 80% load factor.'
    },
    {
      id: 'oil_shock',
      label: 'Oil Shock Stress (750 nm • $4.50/gal)',
      stageNm: 750, fuelPrice: 4.5, loadMode: 'lf', loadFactor: 85,
      headwindKt: 10, isaDeltaC: 5, reserveMin: 45,
      desc: 'High Jet-A price sensitivity test.'
    }
  ],

  formatSidebarName(name) {
    return name
      .replace(/^Gulfstream (?=G)/, '')
      .replace(/^Gulfstream /, 'G-')
      .replace('Dassault ', '')
      .replace('Bombardier ', '')
      .replace('Embraer ', '')
      .replace('Airbus ', '');
  },

  tsfcTable: [
    [/PW15|PW19/, 0.515],
    [/PW17/, 0.532],
    [/Pearl/, 0.555],
    [/PW81/, 0.572],
    [/CFM56/, 0.612],
    [/BR715/, 0.635],
    [/CF34-10/, 0.632],
    [/HTF7/, 0.630],
    [/BR710/, 0.648],
    [/CF34-8/, 0.658],
    [/AE 3007/, 0.655],
    [/TFE731-60/, 0.660],
    [/PW306|PW307|PW308/, 0.668],
    [/CF34-3B/, 0.690],
    [/ALF 502/, 0.690],
    [/CF34-3A/, 0.708],
    [/TFE731-5/, 0.710],
    [/Tay/, 0.722]
  ],
  defaultTsfc: 0.64,

  econ: {
    coreRefThrust: 15000,
    coreMinThrust: 4500,
    coreMaxThrust: 22000,
    coreScaleExp: 0.045,
    sDuctPen: 1.018,
    straightThroughPen: 1.005,
    // Trijet losses are already modeled by sDuctPen + larger nacelle wetted area;
    // engine count has no bearing on wing span efficiency.
    multiEngineOswaldPen: 1.0,
    // Smooth technology curves keyed by `aeroEis` (year the wing/airframe design entered service)
    cfeByYear: [[1983, 0.00365], [2000, 0.00345], [2016, 0.00318], [2030, 0.00305]],
    oswaldByYear: [[1983, 0.775], [2005, 0.79], [2018, 0.82]],
    // Altitude-aware mission profile (replaces the old wing-loading step + flat climb overhead)
    profile: {
      defaultCeilingFt: 41000, // used only if an aircraft has no `ceilingFt`
      takeoffHr: 0.025,        // takeoff roll + initial climb to 1,500 ft
      takeoffNm: 3,
      climbStartFt: 1500,
      climbCas: 290,           // kt, above 10,000 ft until Mach crossover
      climbRating: 0.85,       // max-climb thrust as a fraction of takeoff rating at the same condition
      cruiseRating: 0.81,      // max-cruise thrust fraction
      lapseExp: 0.85,          // troposphere thrust ~ sigma^0.85 (stratosphere linear with delta)
      minRocFpm: 300,          // residual climb required to accept a cruise level
      cruiseCasMax: 310,       // kt, caps cruise speed at low levels
      minCruiseFt: 8000,
      clBuffet: 0.62,          // max initial-cruise CL (≈1.3 g buffet margin)
      mddBelowMmo: 0.02,       // drag-divergence Mach at the reference CL = Mmo - 0.02
      mddRefCl: 0.45,
      korn: 0.10,              // dMdd/dCL = -0.10 / cos³(sweep)
      tsfcRefMach: 0.80,       // TSFC table values are referenced to M0.80 at the tropopause
      tsfcMachExp: 0.5,        // TSFC ~ M^0.5 (faster cruise is not free)
      descentLdFrac: 1.0,      // idle descent distance ≈ altitude × L/Dmax
      idleThrustFrac: 0.05,
      holdFt: 15000,           // 45-min reserve hold
      holdMach: 0.45,
      holdHr: 0.75,
      terminalPadHr: 0.12      // departure/arrival maneuvering not covered by the profile
    },
    reMacRef: 10.0,
    reMinMac: 5.5,
    reExp: 0.14,
    airDistPadNm: 22,
    taxiBaseLb: 110,
    taxiThrustCoeff: 0.011,
    climbCoeff: 0.0135,
    flightCruiseEff: 0.91,
    flightPadHr: 0.12,
    taxiBlockPadHr: 0.22,
    pilotBaseRate: 470,
    pilotMtowRate: 2.35,
    faRate: 105,
    reliefCrewHr: null,
    afMaintHrBase: 155,
    afMaintHrOew: 3.4,
    afMaintCycBase: 95,
    afMaintCycOew: 1.8,
    engMaintHrPerEng: 85,
    engMaintCycPerEng: 65,
    engMaintHrThrust: 6.2,
    engMaintCycThrust: 4.4,
    feeMtowRate: 3.30,
    feeNavRate: 0.85,
    feeFixed: 160,
    feePerPax: 2.50,
    leaseRateAnnual: 0.085,
    maxTurnsPerDay: 8,
    activeDayHours: 13.5,
    turnPadHours: 0.58,
    annualDays: 335,
    basePriceM: 5.5,
    oewPriceCoeff: 0.64,
    thrustPriceCoeff: 0.22,
    engPriceCoeff: 0.9,
    // Price comes only from OEW, thrust and engine count for every airliner. VIP
    // airframes carry a completed executive interior, hence the single explicit premium.
    vipPriceMult: 1.45,
    getBuildMult(ac) { return ac.isVip ? this.vipPriceMult : 1.0; },
    showPrice: true
  },

  loreHtml: `<div class="dossier-grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr));">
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
        <p style="font-size:12px;line-height:1.6;margin-bottom:8px;">Uncertain how big the regional jet market will get, Gulfstream starts cautiously with the unstretched <strong>IV-C</strong> and <strong>IV-SP-C</strong> (39 to 48 seats). Once 50 seat demand takes off against the CRJ100 and ERJ-145, it stretches the fuselage into the <strong>IV-LC</strong> (later renamed <strong>G4500</strong>), winning orders while fuel stays cheap.</p>
        <p style="font-size:12px;line-height:1.6;">Dassault launches the three engine <strong>Falcon 9000</strong>. Major US and European airlines avoid its maintenance costs, but exemption from twin engine overwater rules and strong hot, high altitude climb win steady orders across Africa, Asia, and the Pacific.</p>
      </div>
      <div class="dossier-box">
        <h3>The 2000s: Too Expensive at the Wrong Time</h3>
        <p style="font-size:12px;line-height:1.6;margin-bottom:8px;">When airlines ask for a twin engine Falcon 9000, Dassault builds the <strong>Falcon 4000</strong> from the Falcon 2000EX. Dropping the center engine cuts range and weight capacity, capping it at 42 to 48 seats while giving away the overwater and high altitude edge that kept the 9000 alive. To protect its existing niche operators, Dassault refreshes the 50 seat trijet as the <strong>Falcon 9000EX EASy</strong> with newer TFE731-60 engines and the EASy flight deck.</p>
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
    </div>`
};
