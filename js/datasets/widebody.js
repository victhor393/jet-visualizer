'use strict';

// =========================================================================
// DATASET: WIDEBODY COMPARATOR (1972–2030)
// Real-world widebody baselines alongside classic alternate-history concepts:
//   DC-10 Twin, L-1011 Twin, MD-11 Twin, 777 Trijet,
//   A340-600neo GTF, A380-900, A380neo, 747-500X, 747-600X.
// =========================================================================
const FAMILY_COLORS = {
  trijet_twins: '#34d399',
  boeing_alt:   '#38bdf8',
  airbus_alt:   '#c084fc',
  benchmark:    '#94a3b8'
};

// =========================================================================
// 2. WINDOW & NOSE PROFILE METADATA
// =========================================================================
const WIN_SPECS = {
  airliner_sm: { w: 0.94, h: 1.28, r: 0.26, desc: '0.94\' × 1.28\'' },
  airliner_lg: { w: 1.08, h: 1.48, r: 0.28, desc: '1.08\' × 1.48\'' },
  boeing_787:  { w: 1.22, h: 1.66, r: 0.34, desc: '1.22\' × 1.66\'' },
  wb_classic:  { w: 0.98, h: 1.34, r: 0.28, desc: '0.98\' × 1.34\'' }
};

const NOSE_META = {
  boeing_767_777:     { tag: 'Boeing 767 / 777' },
  boeing_787:         { tag: 'Boeing 787 Ogive' },
  boeing_747:         { tag: 'Boeing 747 Hump' },
  airbus_widebody:    { tag: 'Airbus Widebody' },
  airbus_a380:        { tag: 'Airbus A380 Double-Deck' },
  mcdonnell_dc10_md11:{ tag: 'Douglas DC-10 / MD-11' },
  lockheed_l1011:     { tag: 'Lockheed L-1011' }
};

function repW(n) { return Array(n).fill('W').join(','); }

// =========================================================================
// 3. AIRCRAFT CATALOG (22 AIRCRAFT, 1972–2030)
//    `len` = overall length; `tailOverhang` = empennage overhang past APU cone.
// =========================================================================
const FLEET = [
  // --- TRIJET-TO-TWIN CONVERSIONS (3) ---
  {
    id: 'DC10_TWIN', name: 'DC-10-30 Twin (Concept)', family: 'trijet_twins', eis: 1984,
    isVip: false, isUnderwing: true, engLayout: 'wing-twin', mainBogie: 4,
    len: 182.2, tailOverhang: 6.5, span: 165.3, fusH: 19.75, fusW: 19.75, gearH: 9.0, finAboveCrown: 29.4,
    noseProfile: 'mcdonnell_dc10_md11', noseLen: 24.0, tailLen: 36.0, tailType: 'conventional',
    finRoot: 31.0, finTip: 12.0, finSweep: 38, hStabSpan: 71.2,
    winStyle: 'wb_classic', l1X: 27.5, startX: 31.5, pitch: 2.30, doorW: 3.50,
    chain: 'L1,' + repW(10) + ',L2,' + repW(13) + ',L3,' + repW(13) + ',L4',
    wingCenter: 90.0, wingRootChord: 38.0, wingTipChord: 8.6, wingSweep: 35.0, wingtips: 'none', wArea: 3647,
    nacX: 74.0, nacOD: 9.2, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 218, cabH: 95, usableCab: 112.0, layout: '2+5+2', maxPax: 380,
    exitsDesc: '4× Type A (L1–L4) • No #2 Tail Engine',
    mtow: 475000, oew: 248000, maxFuelLb: 245550, range: 4400, ceilingFt: 42000, aeroEis: 1972, mach: 0.82,
    engines: '2× GE CF6-80C2B6F (61.5k)', engCount: 2, thrustEa: 61500,
    note: 'Twinjet study deleting the DC-10-30 tail-mounted #2 engine and uprating the underwing pair to CF6-80C2s. Cuts empty weight and fuel burn by ~11% on regional-long-haul routes, at the cost of payload-range and early ETOPS limits.'
  },
  {
    id: 'L1011_TWIN', name: 'L-1011-250 Twin (Concept)', family: 'trijet_twins', eis: 1986,
    isVip: false, isUnderwing: true, engLayout: 'wing-twin', mainBogie: 4,
    len: 177.7, tailOverhang: 6.2, span: 164.3, fusH: 19.60, fusW: 19.60, gearH: 9.0, finAboveCrown: 26.8,
    noseProfile: 'lockheed_l1011', noseLen: 23.5, tailLen: 36.5, tailType: 'conventional',
    finRoot: 29.0, finTip: 11.0, finSweep: 36, hStabSpan: 71.6,
    winStyle: 'wb_classic', l1X: 27.0, startX: 31.0, pitch: 2.30, doorW: 3.50,
    chain: 'L1,' + repW(9) + ',L2,' + repW(12) + ',L3,' + repW(12) + ',L4',
    wingCenter: 88.0, wingRootChord: 37.5, wingTipChord: 8.5, wingSweep: 35.0, wingtips: 'none', wArea: 3540,
    nacX: 73.0, nacOD: 9.1, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 217, cabH: 94, usableCab: 108.0, layout: '2+5+2', maxPax: 360,
    exitsDesc: '4× Type A (L1–L4) • S-Duct Deleted',
    mtow: 440000, oew: 229500, maxFuelLb: 212000, range: 4350, ceilingFt: 43000, aeroEis: 1979, mach: 0.82,
    engines: '2× RR RB211-524G (58.0k)', engCount: 2, thrustEa: 58000,
    note: 'Lockheed TriStar twinjet derivative inspired by the proposed L-1011-400 "Bi-Star". Removing the heavy S-duct #2 engine and pairing the long-span -500 wing with RB211-524Gs turns it into a direct A300-600R / 767-300ER rival.'
  },
  {
    id: 'MD11_TWIN', name: 'MD-11 Twin (Concept)', family: 'trijet_twins', eis: 1996,
    isVip: false, isUnderwing: true, engLayout: 'wing-twin', mainBogie: 4,
    len: 200.9, tailOverhang: 6.5, span: 169.5, fusH: 19.75, fusW: 19.75, gearH: 9.6, finAboveCrown: 28.4,
    noseProfile: 'mcdonnell_dc10_md11', noseLen: 24.0, tailLen: 36.5, tailType: 'conventional',
    finRoot: 31.0, finTip: 12.2, finSweep: 38, hStabSpan: 71.2,
    winStyle: 'wb_classic', l1X: 27.5, startX: 31.5, pitch: 2.30, doorW: 3.50,
    chain: 'L1,' + repW(13) + ',L2,' + repW(15) + ',L3,' + repW(15) + ',L4',
    wingCenter: 100.0, wingRootChord: 38.0, wingTipChord: 8.6, wingSweep: 35.0, wingtips: 'blended', wArea: 3647,
    nacX: 83.5, nacOD: 9.8, ventralCanoe: false, tailSkid: false,
    stretchPlugs: [{ x: 45, w: 9.5, lbl: '+9.5\' FWD' }, { x: 112, w: 9.2, lbl: '+9.2\' AFT' }],
    cabW: 218, cabH: 95, usableCab: 130.5, layout: '3+3+3', maxPax: 410,
    exitsDesc: '4× Type A (L1–L4) • No #2 Tail Engine',
    mtow: 560000, oew: 266000, maxFuelLb: 258720, range: 6250, ceilingFt: 43000, aeroEis: 1990, mach: 0.83,
    engines: '2× RR Trent 892 (91.5k)', engCount: 2, thrustEa: 91500,
    note: 'Re-engined MD-11 deleting the fin-mounted banjo #2 engine and substituting twin 90k-class Trent 892s. Eliminates center-engine maintenance and saves ~19,000 lb OEW to challenge the 777-200ER and A330-300.'
  },

  // --- BOEING WIDEBODY CONCEPTS (3) ---
  {
    id: 'B777_TRI', name: 'Boeing 777-300T Trijet (Concept)', family: 'boeing_alt', eis: 1999,
    isVip: false, isUnderwing: true, engLayout: 'wing-trijet', centerEngMount: 's-duct', mainBogie: 6,
    len: 242.3, tailOverhang: 7.5, span: 199.9, fusH: 20.33, fusW: 20.33, gearH: 9.2, finAboveCrown: 31.2,
    noseProfile: 'boeing_767_777', noseLen: 26.0, tailLen: 44.0, tailType: 'conventional',
    finRoot: 35.0, finTip: 13.0, finSweep: 39, hStabSpan: 70.6,
    winStyle: 'airliner_lg', l1X: 29.0, startX: 33.2, pitch: 2.38, doorW: 3.55,
    chain: 'L1,' + repW(15) + ',L2,' + repW(16) + ',L3,' + repW(14) + ',L4,' + repW(13) + ',L5',
    wingCenter: 112.0, wingRootChord: 42.5, wingTipChord: 9.2, wingSweep: 31.6, wingtips: 'none', wArea: 4605,
    nacX: 96.5, nacOD: 9.2, ventralCanoe: false, tailSkid: false,
    stretchPlugs: [{ x: 46, w: 17.5, lbl: '+17.5\' FWD' }, { x: 140, w: 15.7, lbl: '+15.7\' AFT' }],
    cabW: 231, cabH: 97, usableCab: 162.0, layout: '3+4+3', maxPax: 550,
    exitsDesc: '5× Type A (L1–L5) • S-Duct #2 Tail Engine',
    mtow: 750000, oew: 368000, maxFuelLb: 302974, range: 7600, ceilingFt: 43000, aeroEis: 1995, mach: 0.84,
    engines: '3× RR Trent 877 (76.0k)', engCount: 3, thrustEa: 76000,
    note: 'What-if 1990s trijet 777-300 built with an L-1011-style dorsal S-duct #2 engine so Boeing could offer ultra-long-haul range and polar routing before ETOPS-180+ matured. Trades higher fuel burn and engine count for redundancy and hot-and-high climb.'
  },
  {
    id: 'B747_500X', name: 'Boeing 747-500X (Proposed)', family: 'boeing_alt', eis: 2001,
    isVip: false, isUnderwing: true, engLayout: 'wing-quad', mainBogie: 4,
    len: 250.2, tailOverhang: 8.5, span: 251.0, fusH: 21.30, fusW: 21.30, gearH: 9.6, finAboveCrown: 36.2,
    noseProfile: 'boeing_747', noseLen: 27.5, tailLen: 46.5, tailType: 'conventional',
    finRoot: 40.0, finTip: 14.5, finSweep: 43, hStabSpan: 76.0,
    hump: { riseFt: 5.3, endFt: 94.0, fairLenFt: 24.0 },
    winStyle: 'airliner_sm', l1X: 29.0, startX: 33.4, pitch: 2.34, doorW: 3.55,
    chain: 'L1,' + repW(12) + ',L2,' + repW(16) + ',L3,' + repW(18) + ',L4,' + repW(15) + ',L5',
    upperDeck: {
      startX: 33.5, l1X: 33.5, pitch: 2.34, doorW: 3.00, winStyle: 'airliner_sm',
      winCYRatio: -0.135, doorTopRatio: -0.22, doorBotRatio: -0.02,
      chain: 'U1,' + repW(18) + ',U2',
      cabW: 136, cabH: 81, usableCab: 54.0, layout: '2+2', maxPax: 72
    },
    wingCenter: 112.0, wingRootChord: 49.0, wingTipChord: 8.8, wingSweep: 35.0, wingtips: 'raked', wArea: 7300,
    nacX: 96.0, nacOD: 8.8, ventralCanoe: false, tailSkid: false,
    stretchPlugs: [{ x: 42, w: 12.0, lbl: '+12\' FWD' }, { x: 146, w: 6.4, lbl: '+6.4\' AFT' }],
    cabW: 240, cabH: 98, usableCab: 158.0, layout: '3+4+3', maxPax: 530,
    exitsDesc: '5× Type A Main + 2× Upper Deck',
    mtow: 1038000, oew: 432000, maxFuelLb: 505000, range: 8700, ceilingFt: 45000, mach: 0.85,
    engines: '4× GP7172 (72.0k)', engCount: 4, thrustEa: 72000,
    note: 'Boeing\'s mid-1990s ultra-long-range 747-500X study pairing a 747-8-length fuselage with an all-new 251 ft super-wing and 72k-class turbofans—shelved when airlines resisted the massive development bill and airport gate limits.'
  },
  {
    id: 'B747_600X', name: 'Boeing 747-600X (Proposed)', family: 'boeing_alt', eis: 2001,
    isVip: false, isUnderwing: true, engLayout: 'wing-quad', mainBogie: 4,
    len: 279.0, tailOverhang: 8.8, span: 251.0, fusH: 21.30, fusW: 21.30, gearH: 9.8, finAboveCrown: 37.5,
    noseProfile: 'boeing_747', noseLen: 27.5, tailLen: 46.5, tailType: 'conventional',
    finRoot: 41.0, finTip: 15.0, finSweep: 43, hStabSpan: 76.0,
    hump: { riseFt: 5.3, endFt: 112.0, fairLenFt: 26.0 },
    winStyle: 'airliner_sm', l1X: 29.0, startX: 33.4, pitch: 2.34, doorW: 3.55,
    chain: 'L1,' + repW(14) + ',L2,' + repW(17) + ',L3,' + repW(18) + ',L4,' + repW(18) + ',L5',
    upperDeck: {
      startX: 33.5, l1X: 33.5, pitch: 2.34, doorW: 3.00, winStyle: 'airliner_sm',
      winCYRatio: -0.135, doorTopRatio: -0.22, doorBotRatio: -0.02,
      chain: 'U1,' + repW(25) + ',U2',
      cabW: 136, cabH: 81, usableCab: 72.0, layout: '2+2', maxPax: 96
    },
    wingCenter: 126.0, wingRootChord: 49.0, wingTipChord: 8.8, wingSweep: 35.0, wingtips: 'raked', wArea: 7300,
    nacX: 110.0, nacOD: 9.0, ventralCanoe: false, tailSkid: false,
    stretchPlugs: [{ x: 42, w: 26.0, lbl: '+26\' FWD' }, { x: 154, w: 21.2, lbl: '+21.2\' AFT' }],
    cabW: 240, cabH: 98, usableCab: 185.0, layout: '3+4+3', maxPax: 680,
    exitsDesc: '5× Type A Main + 2× Upper Deck',
    mtow: 1180000, oew: 472000, maxFuelLb: 505000, range: 7750, ceilingFt: 45000, mach: 0.85,
    engines: '4× GP7176 (76.0k)', engCount: 4, thrustEa: 76000,
    note: 'Maximum-stretch 747-600X concept built to beat the A3XX/A380 on trunk routes: 279 ft long (longest airliner ever proposed), 251 ft wing, and extended upper deck carrying up to ~680 passengers on a single-main-deck widebody.'
  },

  // --- AIRBUS WIDEBODY CONCEPTS (3) ---
  {
    id: 'A340NEO_GTF', name: 'Airbus A340-600neo GTF (Concept)', family: 'airbus_alt', eis: 2028,
    isVip: false, isUnderwing: true, engLayout: 'wing-quad', mainBogie: 4,
    len: 247.2, tailOverhang: 6.5, span: 212.4, fusH: 18.50, fusW: 18.50, gearH: 9.4, finAboveCrown: 29.8,
    noseProfile: 'airbus_widebody', noseLen: 23.0, tailLen: 41.0, tailType: 'conventional',
    finRoot: 33.0, finTip: 12.0, finSweep: 37, hStabSpan: 74.1,
    winStyle: 'airliner_lg', l1X: 25.0, startX: 29.2, pitch: 2.34, doorW: 3.45,
    chain: 'L1,' + repW(17) + ',L2,' + repW(19) + ',L3,' + repW(19) + ',L4,' + repW(10) + ',L5',
    wingCenter: 116.5, wingRootChord: 42.0, wingTipChord: 8.4, wingSweep: 31.1, wingtips: 'sharklet', wArea: 4729,
    nacX: 101.0, nacOD: 9.1, ventralCanoe: false, tailSkid: false,
    stretchPlugs: [{ x: 42, w: 18.5, lbl: '+18.5\' FWD' }, { x: 140, w: 19.8, lbl: '+19.8\' AFT' }],
    cabW: 208, cabH: 94, usableCab: 168.0, layout: '2+4+2', maxPax: 475,
    exitsDesc: '4× Type A + 1× Type C (L3)',
    mtow: 855000, oew: 396000, maxFuelLb: 346700, range: 8650, ceilingFt: 41000, aeroEis: 2002, mach: 0.83,
    engines: '4× PW UltraFan-340 GTF (54.0k)', engCount: 4, thrustEa: 54000,
    note: 'Re-engined A340-600 fitted with four large ultra-high-bypass geared turbofans and composite sharklets. Drops fuel burn dramatically versus Trent 556s while retaining the classic low-drag 2+4+2 fuselage and 4-engine flexibility.'
  },
  {
    id: 'A380_900', name: 'Airbus A380-900 (Proposed)', family: 'airbus_alt', eis: 2020,
    isVip: false, isUnderwing: true, engLayout: 'wing-quad', mainBogie: 6,
    len: 260.4, tailOverhang: 6.8, span: 261.8, fusH: 27.60, fusW: 23.43, gearH: 9.5, finAboveCrown: 42.0,
    noseProfile: 'airbus_a380', noseLen: 28.0, tailLen: 46.0, tailType: 'conventional',
    finRoot: 45.0, finTip: 18.0, finSweep: 38, hStabSpan: 99.6,
    winStyle: 'airliner_lg', l1X: 30.0, startX: 34.4, pitch: 2.34, doorW: 3.60,
    chain: 'L1,' + repW(14) + ',L2,' + repW(17) + ',L3,' + repW(17) + ',L4,' + repW(15) + ',L5',
    upperDeck: {
      startX: 35.0, l1X: 35.0, pitch: 2.34, doorW: 3.30, winStyle: 'airliner_lg',
      winCYRatio: 0.25, doorTopRatio: 0.16, doorBotRatio: 0.37,
      chain: 'U1,' + repW(28) + ',U2,' + repW(28) + ',U3',
      cabW: 228, cabH: 88, usableCab: 162.0, layout: '2+4+2', maxPax: 365
    },
    wingCenter: 118.0, wingRootChord: 56.0, wingTipChord: 13.0, wingSweep: 33.5, wingtips: 'winglet', wArea: 9100,
    nacX: 103.5, nacOD: 10.1, ventralCanoe: false, tailSkid: false,
    stretchPlugs: [{ x: 48, w: 11.0, lbl: '+11\' FWD' }, { x: 164, w: 10.8, lbl: '+10.8\' AFT' }],
    cabW: 259, cabH: 91, usableCab: 175.0, layout: '3+4+3', maxPax: 580,
    exitsDesc: '5× Type A Main + 3× Type A Upper',
    mtow: 1300000, oew: 635000, maxFuelLb: 566385, range: 7650, ceilingFt: 43000, aeroEis: 2007, mach: 0.85,
    engines: '4× RR Trent 980-84 (80.0k)', engCount: 4, thrustEa: 80000,
    note: 'Planned +21.8 ft double-deck stretch of the A380-800 offering the lowest seat-mile cost ever designed for slot-constrained hubs—carrying up to ~960 in all-economy or ~650+ in 3-class layout.'
  },
  {
    id: 'A380NEO', name: 'Airbus A380neo (Concept)', family: 'airbus_alt', eis: 2027,
    isVip: false, isUnderwing: true, engLayout: 'wing-quad', mainBogie: 6,
    len: 238.6, tailOverhang: 6.8, span: 261.8, fusH: 27.60, fusW: 23.43, gearH: 9.5, finAboveCrown: 42.0,
    noseProfile: 'airbus_a380', noseLen: 28.0, tailLen: 46.0, tailType: 'conventional',
    finRoot: 45.0, finTip: 18.0, finSweep: 38, hStabSpan: 99.6,
    winStyle: 'airliner_lg', l1X: 30.0, startX: 34.4, pitch: 2.34, doorW: 3.60,
    chain: 'L1,' + repW(12) + ',L2,' + repW(14) + ',L3,' + repW(15) + ',L4,' + repW(13) + ',L5',
    upperDeck: {
      startX: 35.0, l1X: 35.0, pitch: 2.34, doorW: 3.30, winStyle: 'airliner_lg',
      winCYRatio: 0.25, doorTopRatio: 0.16, doorBotRatio: 0.37,
      chain: 'U1,' + repW(25) + ',U2,' + repW(25) + ',U3',
      cabW: 228, cabH: 88, usableCab: 146.0, layout: '2+4+2', maxPax: 315
    },
    wingCenter: 107.0, wingRootChord: 56.0, wingTipChord: 13.0, wingSweep: 33.5, wingtips: 'sharklet', wArea: 9100,
    nacX: 93.0, nacOD: 10.6, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 259, cabH: 91, usableCab: 156.0, layout: '3+4+3', maxPax: 538,
    exitsDesc: '5× Type A Main + 3× Type A Upper',
    mtow: 1285000, oew: 602000, maxFuelLb: 566385, range: 8850, ceilingFt: 43000, aeroEis: 2007, mach: 0.85,
    engines: '4× RR Trent XWB-84 (84.2k)', engCount: 4, thrustEa: 84200,
    note: 'Re-engined A380-800 proposed with next-generation Trent XWB/Advance turbofans and A380plus split sharklets, targeting a ~13% block-fuel cut per seat and ultra-long-haul range.'
  },

  // --- REAL-WORLD WIDEBODY BASELINES & DONORS (13) ---
  {
    id: 'A300_600R', name: 'Airbus A300-600R', family: 'benchmark', eis: 1988,
    isVip: false, isUnderwing: true, engLayout: 'wing-twin', mainBogie: 4,
    len: 177.4, tailOverhang: 5.5, span: 147.1, fusH: 18.50, fusW: 18.50, gearH: 8.4, finAboveCrown: 27.6,
    noseProfile: 'airbus_widebody', noseLen: 22.5, tailLen: 36.5, tailType: 'conventional',
    finRoot: 28.0, finTip: 10.5, finSweep: 36, hStabSpan: 59.5,
    winStyle: 'airliner_sm', l1X: 24.5, startX: 28.8, pitch: 2.34, doorW: 3.45,
    chain: 'L1,' + repW(12) + ',L2,' + repW(14) + ',L3,' + repW(13) + ',L4',
    wingCenter: 86.0, wingRootChord: 35.0, wingTipChord: 7.4, wingSweep: 28.0, wingtips: 'winglet', wArea: 2800,
    nacX: 72.0, nacOD: 8.7, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 208, cabH: 94, usableCab: 112.0, layout: '2+4+2', maxPax: 361,
    exitsDesc: '3× Type A + 1× Type I (L3)',
    mtow: 378500, oew: 195300, maxFuelLb: 120620, range: 4050, ceilingFt: 41000, mach: 0.78,
    engines: '2× GE CF6-80C2A5 (61.5k)', engCount: 2, thrustEa: 61500,
    note: 'The original widebody twinjet evolved with a two-crew EFIS cockpit and extended-range center tank—benchmark for DC-10 and L-1011 twin conversions.'
  },
  {
    id: 'B767_300ER', name: 'Boeing 767-300ER', family: 'benchmark', eis: 1988,
    isVip: false, isUnderwing: true, engLayout: 'wing-twin', mainBogie: 4,
    len: 180.3, tailOverhang: 5.5, span: 156.1, fusH: 17.75, fusW: 16.50, gearH: 8.2, finAboveCrown: 26.1,
    noseProfile: 'boeing_767_777', noseLen: 23.0, tailLen: 36.5, tailType: 'conventional',
    finRoot: 27.0, finTip: 9.8, finSweep: 35, hStabSpan: 61.1,
    winStyle: 'airliner_sm', l1X: 25.0, startX: 29.2, pitch: 2.34, doorW: 3.30,
    chain: 'L1,' + repW(14) + ',L2,' + repW(12) + ',E,E,' + repW(13) + ',L3',
    wingCenter: 87.0, wingRootChord: 33.0, wingTipChord: 7.2, wingSweep: 31.5, wingtips: 'none', wArea: 3050,
    nacX: 73.0, nacOD: 8.5, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 186, cabH: 87, usableCab: 118.0, layout: '2+3+2', maxPax: 351,
    exitsDesc: '2× Type A + 2× Type III + Aft-L3',
    mtow: 412000, oew: 198440, maxFuelLb: 161740, range: 5980, ceilingFt: 43000, aeroEis: 1982, mach: 0.80,
    engines: '2× PW4060 (60.0k)', engCount: 2, thrustEa: 60000,
    note: 'The ETOPS transatlantic pioneer whose narrow 2+3+2 widebody cross-section reshaped long-haul economics and ended the trijet era.'
  },
  {
    id: 'DC10_30', name: 'McDonnell Douglas DC-10-30', family: 'benchmark', eis: 1972,
    isVip: false, isUnderwing: true, engLayout: 'wing-trijet', centerEngMount: 'straight-through', mainBogie: 4,
    len: 182.2, tailOverhang: 6.5, span: 165.3, fusH: 19.75, fusW: 19.75, gearH: 9.0, finAboveCrown: 29.4,
    noseProfile: 'mcdonnell_dc10_md11', noseLen: 24.0, tailLen: 36.0, tailType: 'conventional',
    finRoot: 31.0, finTip: 12.0, finSweep: 38, hStabSpan: 71.2,
    winStyle: 'wb_classic', l1X: 27.5, startX: 31.5, pitch: 2.30, doorW: 3.50,
    chain: 'L1,' + repW(10) + ',L2,' + repW(13) + ',L3,' + repW(13) + ',L4',
    wingCenter: 90.0, wingRootChord: 38.0, wingTipChord: 8.6, wingSweep: 35.0, wingtips: 'none', wArea: 3647,
    nacX: 74.0, nacOD: 8.9, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 218, cabH: 95, usableCab: 112.0, layout: '2+5+2', maxPax: 380,
    exitsDesc: '4× Type A (L1–L4) + #2 Straight-Through',
    mtow: 572000, oew: 266190, maxFuelLb: 245550, range: 5730, ceilingFt: 42000, mach: 0.82,
    engines: '3× GE CF6-50C2 (52.5k)', engCount: 3, thrustEa: 52500,
    note: 'Intercontinental trijet fitted with a centerline main gear bogie and Douglas\'s signature straight-through banjo #2 tail engine.'
  },
  {
    id: 'L1011_250', name: 'Lockheed L-1011-250 TriStar', family: 'benchmark', eis: 1979,
    isVip: false, isUnderwing: true, engLayout: 'wing-trijet', centerEngMount: 's-duct', mainBogie: 4,
    len: 177.7, tailOverhang: 6.2, span: 155.3, fusH: 19.60, fusW: 19.60, gearH: 9.0, finAboveCrown: 26.8,
    noseProfile: 'lockheed_l1011', noseLen: 23.5, tailLen: 36.5, tailType: 'conventional',
    finRoot: 29.0, finTip: 11.0, finSweep: 36, hStabSpan: 71.6,
    winStyle: 'wb_classic', l1X: 27.0, startX: 31.0, pitch: 2.30, doorW: 3.50,
    chain: 'L1,' + repW(9) + ',L2,' + repW(12) + ',L3,' + repW(12) + ',L4',
    wingCenter: 88.0, wingRootChord: 37.5, wingTipChord: 8.5, wingSweep: 35.0, wingtips: 'none', wArea: 3456,
    nacX: 73.0, nacOD: 8.5, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 217, cabH: 94, usableCab: 108.0, layout: '2+5+2', maxPax: 360,
    exitsDesc: '4× Type A (L1–L4) + #2 S-Duct',
    mtow: 496000, oew: 249700, maxFuelLb: 212000, range: 5200, ceilingFt: 43000, aeroEis: 1972, mach: 0.82,
    engines: '3× RR RB211-524B (50.0k)', engCount: 3, thrustEa: 50000,
    note: 'Extended-range standard-length TriStar featuring Lockheed\'s low-drag dorsal S-duct #2 engine, full-authority Autoland, and DLC spoilers.'
  },
  {
    id: 'L1011_500', name: 'Lockheed L-1011-500 TriStar', family: 'benchmark', eis: 1979,
    isVip: false, isUnderwing: true, engLayout: 'wing-trijet', centerEngMount: 's-duct', mainBogie: 4,
    len: 164.2, tailOverhang: 6.2, span: 164.3, fusH: 19.60, fusW: 19.60, gearH: 9.0, finAboveCrown: 26.8,
    noseProfile: 'lockheed_l1011', noseLen: 23.5, tailLen: 36.5, tailType: 'conventional',
    finRoot: 29.0, finTip: 11.0, finSweep: 36, hStabSpan: 71.6,
    winStyle: 'wb_classic', l1X: 27.0, startX: 31.0, pitch: 2.30, doorW: 3.50,
    chain: 'L1,' + repW(8) + ',L2,' + repW(11) + ',L3,' + repW(9) + ',L4',
    wingCenter: 81.5, wingRootChord: 37.5, wingTipChord: 8.5, wingSweep: 35.0, wingtips: 'none', wArea: 3540,
    nacX: 66.5, nacOD: 8.5, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 217, cabH: 94, usableCab: 95.0, layout: '2+5+2', maxPax: 315,
    exitsDesc: '4× Type A (L1–L4) + #2 S-Duct',
    mtow: 510000, oew: 245400, maxFuelLb: 212000, range: 5345, ceilingFt: 43000, mach: 0.83,
    engines: '3× RR RB211-524B4 (50.0k)', engCount: 3, thrustEa: 50000,
    note: 'Short-fuselage, long-wing ultra-long-haul variant of the TriStar—donor of the active-control extended span wing.'
  },
  {
    id: 'MD11', name: 'McDonnell Douglas MD-11', family: 'benchmark', eis: 1990,
    isVip: false, isUnderwing: true, engLayout: 'wing-trijet', centerEngMount: 'straight-through', mainBogie: 4,
    len: 200.9, tailOverhang: 6.5, span: 169.5, fusH: 19.75, fusW: 19.75, gearH: 9.2, finAboveCrown: 28.4,
    noseProfile: 'mcdonnell_dc10_md11', noseLen: 24.0, tailLen: 36.5, tailType: 'conventional',
    finRoot: 31.0, finTip: 12.2, finSweep: 38, hStabSpan: 71.2,
    winStyle: 'wb_classic', l1X: 27.5, startX: 31.5, pitch: 2.30, doorW: 3.50,
    chain: 'L1,' + repW(13) + ',L2,' + repW(15) + ',L3,' + repW(15) + ',L4',
    wingCenter: 100.0, wingRootChord: 38.0, wingTipChord: 8.6, wingSweep: 35.0, wingtips: 'blended', wArea: 3647,
    nacX: 83.5, nacOD: 9.1, ventralCanoe: false, tailSkid: false,
    stretchPlugs: [{ x: 45, w: 9.5, lbl: '+9.5\' FWD' }, { x: 112, w: 9.2, lbl: '+9.2\' AFT' }],
    cabW: 218, cabH: 95, usableCab: 130.5, layout: '3+3+3', maxPax: 410,
    exitsDesc: '4× Type A (L1–L4) + #2 Straight-Through',
    mtow: 602500, oew: 283975, maxFuelLb: 258720, range: 6840, ceilingFt: 43000, mach: 0.83,
    engines: '3× GE CF6-80C2D1F (61.5k)', engCount: 3, thrustEa: 61500,
    note: 'Stretched, wingletted evolution of the DC-10 with a two-crew glass cockpit and smaller horizontal tail—last Western passenger trijet.'
  },
  {
    id: 'A330_300', name: 'Airbus A330-300', family: 'benchmark', eis: 1994,
    isVip: false, isUnderwing: true, engLayout: 'wing-twin', mainBogie: 4,
    len: 208.9, tailOverhang: 5.8, span: 197.8, fusH: 18.50, fusW: 18.50, gearH: 9.2, finAboveCrown: 27.6,
    noseProfile: 'airbus_widebody', noseLen: 23.0, tailLen: 40.5, tailType: 'conventional',
    finRoot: 31.5, finTip: 11.4, finSweep: 37, hStabSpan: 63.6,
    winStyle: 'airliner_lg', l1X: 25.0, startX: 29.2, pitch: 2.34, doorW: 3.45,
    chain: 'L1,' + repW(14) + ',L2,' + repW(16) + ',L3,' + repW(13) + ',L4',
    wingCenter: 98.0, wingRootChord: 40.5, wingTipChord: 8.2, wingSweep: 30.0, wingtips: 'winglet', wArea: 3892,
    nacX: 83.5, nacOD: 8.9, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 208, cabH: 94, usableCab: 136.0, layout: '2+4+2', maxPax: 440,
    exitsDesc: '3× Type A + 1× Type C (L3)',
    mtow: 533500, oew: 274500, maxFuelLb: 172625, range: 6350, ceilingFt: 41000, mach: 0.82,
    engines: '2× RR Trent 772B (71.1k)', engCount: 2, thrustEa: 71100,
    note: 'High-efficiency twin-engine sister to the A340 sharing the same 2+4+2 fuselage cross-section and wing architecture.'
  },
  {
    id: 'A340_600', name: 'Airbus A340-600', family: 'benchmark', eis: 2002,
    isVip: false, isUnderwing: true, engLayout: 'wing-quad', mainBogie: 4,
    len: 247.2, tailOverhang: 6.5, span: 208.2, fusH: 18.50, fusW: 18.50, gearH: 9.4, finAboveCrown: 29.8,
    noseProfile: 'airbus_widebody', noseLen: 23.0, tailLen: 41.0, tailType: 'conventional',
    finRoot: 33.0, finTip: 12.0, finSweep: 37, hStabSpan: 74.1,
    winStyle: 'airliner_lg', l1X: 25.0, startX: 29.2, pitch: 2.34, doorW: 3.45,
    chain: 'L1,' + repW(17) + ',L2,' + repW(19) + ',L3,' + repW(19) + ',L4,' + repW(10) + ',L5',
    wingCenter: 116.5, wingRootChord: 42.0, wingTipChord: 8.4, wingSweep: 31.1, wingtips: 'winglet', wArea: 4729,
    nacX: 101.0, nacOD: 8.8, ventralCanoe: false, tailSkid: false,
    stretchPlugs: [{ x: 42, w: 18.5, lbl: '+18.5\' FWD' }, { x: 140, w: 19.8, lbl: '+19.8\' AFT' }],
    cabW: 208, cabH: 94, usableCab: 168.0, layout: '2+4+2', maxPax: 475,
    exitsDesc: '4× Type A + 1× Type C (L3)',
    mtow: 837750, oew: 392000, maxFuelLb: 346700, range: 7800, ceilingFt: 41000, mach: 0.83,
    engines: '4× RR Trent 556 (56.0k)', engCount: 4, thrustEa: 56000,
    note: 'Airbus\'s long-bodied 4-engine competitor to the 747-400—real-world baseline for the A340-600neo GTF concept.'
  },
  {
    id: 'B777_200ER', name: 'Boeing 777-200ER', family: 'benchmark', eis: 1997,
    isVip: false, isUnderwing: true, engLayout: 'wing-twin', mainBogie: 6,
    len: 209.1, tailOverhang: 6.5, span: 199.9, fusH: 20.33, fusW: 20.33, gearH: 9.2, finAboveCrown: 31.2,
    noseProfile: 'boeing_767_777', noseLen: 26.0, tailLen: 44.0, tailType: 'conventional',
    finRoot: 35.0, finTip: 13.0, finSweep: 39, hStabSpan: 70.6,
    winStyle: 'airliner_lg', l1X: 29.0, startX: 33.2, pitch: 2.38, doorW: 3.55,
    chain: 'L1,' + repW(14) + ',L2,' + repW(15) + ',L3,' + repW(16) + ',L4',
    wingCenter: 98.0, wingRootChord: 42.5, wingTipChord: 9.2, wingSweep: 31.6, wingtips: 'none', wArea: 4605,
    nacX: 83.0, nacOD: 11.2, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 231, cabH: 97, usableCab: 130.0, layout: '3+3+3', maxPax: 440,
    exitsDesc: '4× Type A (L1–L4) • 6-Wheel Bogies',
    mtow: 656000, oew: 304500, maxFuelLb: 302974, range: 7065, ceilingFt: 43000, aeroEis: 1995, mach: 0.84,
    engines: '2× GE GE90-94B (93.7k)', engCount: 2, thrustEa: 93700,
    note: 'The ETOPS-180 twin that displaced the DC-10, L-1011, and MD-11 on intercontinental trunk routes.'
  },
  {
    id: 'B777_300ER', name: 'Boeing 777-300ER', family: 'benchmark', eis: 2004,
    isVip: false, isUnderwing: true, engLayout: 'wing-twin', mainBogie: 6,
    len: 242.3, tailOverhang: 7.5, span: 212.6, fusH: 20.33, fusW: 20.33, gearH: 9.4, finAboveCrown: 31.2,
    noseProfile: 'boeing_767_777', noseLen: 26.0, tailLen: 44.0, tailType: 'conventional',
    finRoot: 35.0, finTip: 13.0, finSweep: 39, hStabSpan: 70.6,
    winStyle: 'airliner_lg', l1X: 29.0, startX: 33.2, pitch: 2.38, doorW: 3.55,
    chain: 'L1,' + repW(15) + ',L2,' + repW(16) + ',L3,' + repW(14) + ',L4,' + repW(13) + ',L5',
    wingCenter: 112.0, wingRootChord: 42.5, wingTipChord: 9.2, wingSweep: 31.6, wingtips: 'raked', wArea: 4702,
    nacX: 96.5, nacOD: 11.9, ventralCanoe: false, tailSkid: true,
    stretchPlugs: [{ x: 46, w: 17.5, lbl: '+17.5\' FWD' }, { x: 140, w: 15.7, lbl: '+15.7\' AFT' }],
    cabW: 231, cabH: 97, usableCab: 162.0, layout: '3+4+3', maxPax: 550,
    exitsDesc: '5× Type A (L1–L5) • Tail Skid',
    mtow: 775000, oew: 370000, maxFuelLb: 320863, range: 7370, ceilingFt: 43000, mach: 0.84,
    engines: '2× GE GE90-115B (115.3k)', engCount: 2, thrustEa: 115300,
    note: 'Flagship twinjet powered by the massive 115,300 lbf GE90-115B—gold-standard benchmark against the 777 Trijet, A340-600neo GTF, and 747-400.'
  },
  {
    id: 'B747_400', name: 'Boeing 747-400', family: 'benchmark', eis: 1989,
    isVip: false, isUnderwing: true, engLayout: 'wing-quad', mainBogie: 4,
    len: 231.8, tailOverhang: 8.5, span: 211.4, fusH: 21.30, fusW: 21.30, gearH: 9.5, finAboveCrown: 36.2,
    noseProfile: 'boeing_747', noseLen: 27.5, tailLen: 46.5, tailType: 'conventional',
    finRoot: 40.0, finTip: 14.5, finSweep: 43, hStabSpan: 73.5,
    hump: { riseFt: 5.3, endFt: 74.0, fairLenFt: 24.0 },
    winStyle: 'airliner_sm', l1X: 29.0, startX: 33.4, pitch: 2.34, doorW: 3.55,
    chain: 'L1,' + repW(12) + ',L2,' + repW(14) + ',L3,' + repW(14) + ',L4,' + repW(12) + ',L5',
    upperDeck: {
      startX: 33.5, l1X: 33.5, pitch: 2.34, doorW: 3.00, winStyle: 'airliner_sm',
      winCYRatio: -0.135, doorTopRatio: -0.22, doorBotRatio: -0.02,
      chain: 'U1,' + repW(12) + ',U2',
      cabW: 136, cabH: 81, usableCab: 38.0, layout: '2+2', maxPax: 52
    },
    wingCenter: 103.0, wingRootChord: 46.0, wingTipChord: 8.2, wingSweep: 37.5, wingtips: 'winglet', wArea: 5650,
    nacX: 88.5, nacOD: 8.6, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 240, cabH: 98, usableCab: 142.0, layout: '3+4+3', maxPax: 560,
    exitsDesc: '5× Type A Main + Upper Deck Door',
    mtow: 875000, oew: 394088, maxFuelLb: 383810, range: 7260, ceilingFt: 45000, mach: 0.85,
    engines: '4× GE CF6-80C2B1F (58.0k)', engCount: 4, thrustEa: 58000,
    note: 'The iconic Queen of the Skies long-haul quadjet with a stretched upper deck and winglets—donor baseline for the 747-500X/600X proposals.'
  },
  {
    id: 'B747_8', name: 'Boeing 747-8 Intercontinental', family: 'benchmark', eis: 2012,
    isVip: false, isUnderwing: true, engLayout: 'wing-quad', mainBogie: 4,
    len: 250.2, tailOverhang: 8.5, span: 224.4, fusH: 21.30, fusW: 21.30, gearH: 9.6, finAboveCrown: 36.2,
    noseProfile: 'boeing_747', noseLen: 27.5, tailLen: 46.5, tailType: 'conventional',
    finRoot: 40.0, finTip: 14.5, finSweep: 43, hStabSpan: 73.5,
    hump: { riseFt: 5.3, endFt: 94.0, fairLenFt: 24.0 },
    winStyle: 'airliner_lg', l1X: 29.0, startX: 33.4, pitch: 2.34, doorW: 3.55,
    chain: 'L1,' + repW(12) + ',L2,' + repW(16) + ',L3,' + repW(18) + ',L4,' + repW(15) + ',L5',
    upperDeck: {
      startX: 33.5, l1X: 33.5, pitch: 2.34, doorW: 3.00, winStyle: 'airliner_lg',
      winCYRatio: -0.135, doorTopRatio: -0.22, doorBotRatio: -0.02,
      chain: 'U1,' + repW(18) + ',U2',
      cabW: 136, cabH: 81, usableCab: 54.0, layout: '2+2', maxPax: 72
    },
    wingCenter: 112.0, wingRootChord: 46.5, wingTipChord: 8.0, wingSweep: 37.5, wingtips: 'raked', wArea: 5963,
    nacX: 96.0, nacOD: 9.1, ventralCanoe: false, tailSkid: false,
    stretchPlugs: [{ x: 42, w: 12.0, lbl: '+12\' FWD' }, { x: 146, w: 6.4, lbl: '+6.4\' AFT' }],
    cabW: 240, cabH: 98, usableCab: 158.0, layout: '3+4+3', maxPax: 530,
    exitsDesc: '5× Type A Main + 2× Upper Deck',
    mtow: 987000, oew: 485300, maxFuelLb: 422330, range: 7730, ceilingFt: 45000, mach: 0.855,
    engines: '4× GE GEnx-2B67 (66.5k)', engCount: 4, thrustEa: 66500,
    note: 'Final production 747 featuring GEnx-2B engines, raked wingtips, and the same 250.2 ft length as the earlier 747-500X study.'
  },
  {
    id: 'A380_800', name: 'Airbus A380-800', family: 'benchmark', eis: 2007,
    isVip: false, isUnderwing: true, engLayout: 'wing-quad', mainBogie: 6,
    len: 238.6, tailOverhang: 6.8, span: 261.8, fusH: 27.60, fusW: 23.43, gearH: 9.5, finAboveCrown: 42.0,
    noseProfile: 'airbus_a380', noseLen: 28.0, tailLen: 46.0, tailType: 'conventional',
    finRoot: 45.0, finTip: 18.0, finSweep: 38, hStabSpan: 99.6,
    winStyle: 'airliner_lg', l1X: 30.0, startX: 34.4, pitch: 2.34, doorW: 3.60,
    chain: 'L1,' + repW(12) + ',L2,' + repW(14) + ',L3,' + repW(15) + ',L4,' + repW(13) + ',L5',
    upperDeck: {
      startX: 35.0, l1X: 35.0, pitch: 2.34, doorW: 3.30, winStyle: 'airliner_lg',
      winCYRatio: 0.25, doorTopRatio: 0.16, doorBotRatio: 0.37,
      chain: 'U1,' + repW(25) + ',U2,' + repW(25) + ',U3',
      cabW: 228, cabH: 88, usableCab: 146.0, layout: '2+4+2', maxPax: 315
    },
    wingCenter: 107.0, wingRootChord: 56.0, wingTipChord: 13.0, wingSweep: 33.5, wingtips: 'winglet', wArea: 9100,
    nacX: 93.0, nacOD: 9.8, ventralCanoe: false, tailSkid: false, stretchPlugs: null,
    cabW: 259, cabH: 91, usableCab: 156.0, layout: '3+4+3', maxPax: 538,
    exitsDesc: '5× Type A Main + 3× Type A Upper',
    mtow: 1268000, oew: 610000, maxFuelLb: 566385, range: 8000, ceilingFt: 43000, mach: 0.85,
    engines: '4× RR Trent 970-84 (75.2k)', engCount: 4, thrustEa: 75200,
    note: 'The world\'s largest passenger airliner—full double-deck donor for the A380-900 stretch and A380neo re-engine concepts.'
  }
];

const SPEEDS = {
  DC10_TWIN:  [0.80, 0.82, 0.88],
  L1011_TWIN: [0.80, 0.82, 0.88],
  MD11_TWIN:  [0.81, 0.83, 0.87],
  B777_TRI:   [0.82, 0.84, 0.89],
  B747_500X:  [0.83, 0.85, 0.90],
  B747_600X:  [0.83, 0.85, 0.90],
  A340NEO_GTF:[0.81, 0.83, 0.86],
  A380_900:   [0.83, 0.85, 0.89],
  A380NEO:    [0.83, 0.85, 0.89],
  A300_600R:  [0.78, 0.80, 0.82],
  B767_300ER: [0.79, 0.80, 0.86],
  DC10_30:    [0.80, 0.82, 0.88],
  L1011_250:  [0.80, 0.82, 0.88],
  L1011_500:  [0.81, 0.83, 0.88],
  MD11:       [0.81, 0.83, 0.87],
  A330_300:   [0.80, 0.82, 0.86],
  A340_600:   [0.81, 0.83, 0.86],
  B777_200ER: [0.82, 0.84, 0.89],
  B777_300ER: [0.82, 0.84, 0.89],
  B747_400:   [0.83, 0.85, 0.90],
  B747_8:     [0.84, 0.855, 0.90],
  A380_800:   [0.83, 0.85, 0.89]
};
function getSpeeds(ac) { return SPEEDS[ac.id] || [ac.mach, ac.mach, ac.mach]; }
function fmtSpeeds(ac) { const [l, h, m] = getSpeeds(ac); return `${l.toFixed(2)} / ${h.toFixed(2)} / ${m}`; }

const QUICK_PRESETS = [
  { id: 'concepts', label: 'All What-If Concepts', ids: ['DC10_TWIN','L1011_TWIN','MD11_TWIN','B777_TRI','A340NEO_GTF','B747_500X','B747_600X','A380_900','A380NEO'] },
  { id: 'tritwin', label: 'Trijets vs Twin Conversions', ids: ['DC10_30','DC10_TWIN','L1011_250','L1011_TWIN','MD11','MD11_TWIN','A300_600R','B767_300ER'] },
  { id: 'b777_a340', label: '777 Trijet & A340neo GTF', ids: ['B777_200ER','B777_300ER','B777_TRI','A330_300','A340_600','A340NEO_GTF','MD11'] },
  { id: 'jumbos', label: 'Superjumbos (747 & A380)', ids: ['B747_400','B747_8','B747_500X','B747_600X','A380_800','A380_900','A380NEO'] },
  { id: 'benchmarks', label: 'Classic Twins vs Trijets', ids: ['A300_600R','B767_300ER','DC10_30','L1011_500','MD11','A330_300','B777_200ER'] },
  { id: 'all', label: `All ${FLEET.length} Aircraft`, ids: FLEET.map(a => a.id) }
];

const GHOST_PRESETS = [
  { label: 'MD-11 Twin vs MD-11', a: 'MD11_TWIN', b: 'MD11' },
  { label: '777 Trijet vs 777-300ER', a: 'B777_TRI', b: 'B777_300ER' },
  { label: 'A340-600neo GTF vs A340-600', a: 'A340NEO_GTF', b: 'A340_600' },
  { label: 'A380-900 vs A380-800', a: 'A380_900', b: 'A380_800' },
  { label: 'A380neo vs A380-800', a: 'A380NEO', b: 'A380_800' },
  { label: '747-600X vs A380-900', a: 'B747_600X', b: 'A380_900' },
  { label: '747-500X vs 747-8I', a: 'B747_500X', b: 'B747_8' },
  { label: 'DC-10 Twin vs A300-600R', a: 'DC10_TWIN', b: 'A300_600R' },
  { label: 'L-1011 Twin vs 767-300ER', a: 'L1011_TWIN', b: 'B767_300ER' }
];

const DATASET = {
  id: 'widebody',
  pageTitle: 'Widebody Comparator (1972–2030)',
  title: 'Widebody Comparator',
  subtitle: `Side-by-side comparison of ${FLEET.length} real-world and alternate-history widebody airliners (1972–2030)`,
  svgExportPrefix: 'wb-comparator',
  loreTabLabel: 'Concept Notes',

  defaults: {
    preset: 'concepts',
    selectedId: 'MD11_TWIN',
    compareA: 'B777_TRI',
    compareB: 'B777_300ER',
    zoom: 3.6,
    stageNm: 4500,
    fixedPax: 350,
    seatPitch: 31,
    premPitchC: 44,
    premPitchF: 60
  },

  controls: {
    stageMin: 1000, stageMax: 9000, stageStep: 250,
    zoomMin: 2.2, zoomMax: 5.5, zoomStep: 0.1,
    fixedPaxMin: 180, fixedPaxMax: 850, fixedPaxStep: 10,
    maxScaleLenFt: 280,
    ghostMinLenFt: 210,
    frontMaxHeightFt: 85
  },

  groups: [
    { k: 'trijet_twins', l: 'Trijet → Twin Conversions' },
    { k: 'boeing_alt',   l: 'Boeing Studies & Concepts' },
    { k: 'airbus_alt',   l: 'Airbus Studies & Concepts' },
    { k: 'benchmark',    l: 'Real-World Baselines' }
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
      id: 'nat_westbound',
      label: 'Atlantic Night Crossing (3,450 nm • +20 kt HW)',
      stageNm: 3450, fuelPrice: 2.8, loadMode: 'lf', loadFactor: 85,
      headwindKt: 20, isaDeltaC: 0, reserveMin: 60,
      desc: 'Westbound North Atlantic track with 20 kt headwind and ETOPS reserve.'
    },
    {
      id: 'transpac',
      label: 'Transpacific Long-Haul (5,800 nm • +25 kt HW)',
      stageNm: 5800, fuelPrice: 2.9, loadMode: 'lf', loadFactor: 85,
      headwindKt: 25, isaDeltaC: 0, reserveMin: 75,
      desc: 'Long Pacific crossing with strong headwind and 75-min reserve.'
    },
    {
      id: 'ulh_nonstop',
      label: 'Ultra-Long-Haul Nonstop (7,600 nm • C/Y)',
      stageNm: 7600, fuelPrice: 3.1, loadMode: 'lf', loadFactor: 80, cabinClass: 'CY',
      headwindKt: 30, isaDeltaC: 0, reserveMin: 90,
      desc: 'Two-class ULH flagship sector with 30 kt headwind and 90-min reserve.'
    },
    {
      id: 'regional_trunk',
      label: 'High-Density Trunk (1,500 nm • 300 pax)',
      stageNm: 1500, fuelPrice: 2.7, loadMode: 'fixed', fixedPax: 300, cabinClass: 'Y',
      headwindKt: 0, isaDeltaC: 0, reserveMin: 45,
      desc: 'All-Y high-density domestic/regional trunk route.'
    },
    {
      id: 'hot_gulf',
      label: 'Hot & High Gulf Hub (3,200 nm • ISA+20°C)',
      stageNm: 3200, fuelPrice: 2.6, loadMode: 'lf', loadFactor: 85,
      headwindKt: 10, isaDeltaC: 20, reserveMin: 60,
      desc: 'Hot ambient conditions reduce density and climb thrust margin.'
    },
    {
      id: 'oil_shock',
      label: 'Oil Shock Stress (4,500 nm • $4.50/gal)',
      stageNm: 4500, fuelPrice: 4.5, loadMode: 'lf', loadFactor: 82,
      headwindKt: 15, isaDeltaC: 0, reserveMin: 60,
      desc: 'High Jet-A price sensitivity test on core widebody stage.'
    }
  ],

  formatSidebarName(name) {
    return name
      .replace('McDonnell Douglas ', '')
      .replace('Lockheed ', '')
      .replace('Boeing ', '')
      .replace('Airbus ', '')
      .replace(' (Concept)', '')
      .replace(' (Proposed)', '')
      .replace(' Intercontinental', '')
      .replace(' TriStar', '');
  },

  // Widebody installed cruise TSFC (lb/lbf·h, constant reference altitude/Mach basis)
  tsfcTable: [
    [/UltraFan/, 0.455],
    [/Trent XWB/, 0.482],
    [/GEnx/, 0.492],
    [/Trent 980/, 0.508],
    [/Trent 970/, 0.514],
    [/GP71/, 0.520],
    [/GE90-115/, 0.520],
    [/GE90-94/, 0.532],
    [/Trent 892|Trent 877/, 0.538],
    [/Trent 772/, 0.552],
    [/Trent 556/, 0.556],
    [/CF6-80C2/, 0.578],
    [/PW4060/, 0.585],
    [/RB211-524G/, 0.602],
    [/RB211-524B/, 0.625],
    [/CF6-50/, 0.638]
  ],
  defaultTsfc: 0.55,

  econ: {
    coreRefThrust: 65000,
    coreMinThrust: 35000,
    coreMaxThrust: 120000,
    coreScaleExp: 0.035,
    sDuctPen: 1.016,
    straightThroughPen: 1.006,
    // Trijet losses are already modeled by sDuctPen + larger nacelle wetted area;
    // engine count has no bearing on wing span efficiency.
    multiEngineOswaldPen: 1.0,
    // Smooth technology curves keyed by `aeroEis` (year the wing/airframe design entered service)
    cfeByYear: [[1972, 0.00380], [1988, 0.00355], [2004, 0.00332], [2015, 0.00318], [2030, 0.00305]],
    oswaldByYear: [[1972, 0.76], [1995, 0.785], [2012, 0.81], [2025, 0.825]],
    // Altitude-aware mission profile (replaces the old wing-loading step + flat climb overhead)
    profile: {
      defaultCeilingFt: 43000, // used only if an aircraft has no `ceilingFt`
      takeoffHr: 0.03,         // takeoff roll + initial climb to 1,500 ft
      takeoffNm: 3,
      climbStartFt: 1500,
      climbCas: 300,           // kt, above 10,000 ft until Mach crossover
      climbRating: 0.85,       // max-climb thrust as a fraction of takeoff rating at the same condition
      cruiseRating: 0.81,      // max-cruise thrust fraction
      lapseExp: 0.85,          // troposphere thrust ~ sigma^0.85 (stratosphere linear with delta)
      minRocFpm: 300,          // residual climb required to accept a cruise level
      cruiseCasMax: 320,       // kt, caps cruise speed at low levels
      minCruiseFt: 10000,
      clBuffet: 0.62,          // max initial-cruise CL (≈1.3 g buffet margin)
      mddBelowMmo: 0.02,       // drag-divergence Mach at the reference CL = Mmo - 0.02
      mddRefCl: 0.45,
      korn: 0.10,              // dMdd/dCL = -0.10 / cos³(sweep)
      tsfcRefMach: 0.82,       // TSFC table values are referenced to M0.82 at the tropopause
      tsfcMachExp: 0.5,        // TSFC ~ M^0.5 (faster cruise is not free)
      descentLdFrac: 1.0,      // idle descent distance ≈ altitude × L/Dmax
      idleThrustFrac: 0.05,
      holdFt: 15000,           // 45-min reserve hold
      holdMach: 0.48,
      holdHr: 0.75,
      terminalPadHr: 0.15      // departure/arrival maneuvering not covered by the profile
    },
    reMacRef: 22.0,
    reMinMac: 14.0,
    reExp: 0.12,
    airDistPadNm: 45,
    taxiBaseLb: 480,
    taxiThrustCoeff: 0.013,
    climbCoeff: 0.0155,
    flightCruiseEff: 0.94,
    flightPadHr: 0.15,
    taxiBlockPadHr: 0.35,
    pilotBaseRate: 780,
    pilotMtowRate: 1.55,
    faRate: 125,
    reliefCrewHr: 8.5,
    afMaintHrBase: 360,
    afMaintHrOew: 2.2,
    afMaintCycBase: 260,
    afMaintCycOew: 1.6,
    engMaintHrPerEng: 165,
    engMaintCycPerEng: 140,
    engMaintHrThrust: 4.5,
    engMaintCycThrust: 3.8,
    feeMtowRate: 4.20,
    feeNavRate: 1.10,
    feeFixed: 420,
    feePerPax: 4.50,
    leaseRateAnnual: 0.078,
    maxTurnsPerDay: 2.4,
    activeDayHours: 16.0,
    turnPadHours: 1.65,
    annualDays: 340,
    basePriceM: 28.0,
    oewPriceCoeff: 0.44,
    thrustPriceCoeff: 0.14,
    engPriceCoeff: 3.8,
    // Price comes only from OEW, thrust and engine count for every airliner.
    getBuildMult() { return 1.0; },
    showPrice: true
  },

  loreHtml: `<div class="dossier-grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr));">
      <div class="dossier-box">
        <h3>About This Comparator</h3>
        <p style="font-size:12px;line-height:1.6;">Side-by-side geometric and operating-economics comparison of real-world widebody airliners (<strong>A300-600R</strong>, <strong>767-300ER</strong>, <strong>DC-10</strong>, <strong>L-1011</strong>, <strong>MD-11</strong>, <strong>A330/A340</strong>, <strong>777</strong>, <strong>747</strong>, <strong>A380</strong>) alongside classic proposed and alternate-history derivatives.</p>
      </div>
      <div class="dossier-box">
        <h3>Trijet → Twin Conversions</h3>
        <p style="font-size:12px;line-height:1.6;margin-bottom:8px;">Both Lockheed (<strong>L-1011-400 / Bi-Star</strong>) and McDonnell Douglas studied deleting the #2 tail engine from their trijets to counter the A300 and 767. Removing the fin-mounted banjo engine (DC-10/MD-11) or dorsal S-duct (L-1011) slashes OEW, drag, and engine overhaul cost—while forcing higher underwing thrust ratings and exposing the airframes to 1980s ETOPS rules.</p>
        <p style="font-size:12px;line-height:1.6;">A mid-1990s <strong>MD-11 Twin</strong> on 90k-class Trent 892s closes much of the efficiency gap with the 777-200ER and A330-300.</p>
      </div>
      <div class="dossier-box">
        <h3>The Boeing 777-300T Trijet</h3>
        <p style="font-size:12px;line-height:1.6;">What if ETOPS-180+ approval had slipped in the late 1990s? Adding an L-1011-style dorsal <strong>S-duct #2</strong> lets a 777-300 fly on three smaller 76k-class Trent 877s instead of two massive GE90-115Bs. Compare it in Ghost Overlay against the real 777-300ER to see the exact CASM and burn penalty of that third engine.</p>
      </div>
      <div class="dossier-box">
        <h3>A340-600neo GTF</h3>
        <p style="font-size:12px;line-height:1.6;">Pairing the slender 2+4+2 A340-600 fuselage with four scaled <strong>UltraFan-340</strong> geared turbofans and composite sharklets rescues one of the most graceful quadjets ever built—cutting block fuel per seat significantly versus the Trent 556 baseline while keeping quad-engine polar routing freedom.</p>
      </div>
      <div class="dossier-box">
        <h3>Superjumbo Showdown: 747-500X/600X vs A380-900/neo</h3>
        <p style="font-size:12px;line-height:1.6;">In 1996, Boeing studied the <strong>747-500X</strong> (250.2 ft) and towering <strong>747-600X</strong> (279.0 ft) on a brand-new 251 ft super-wing to block Airbus's A3XX. Both were shelved, leaving the A380-800 alone—and later spawning unbuilt <strong>A380-900</strong> stretch and <strong>A380neo</strong> re-engine studies. Try the <strong>Cross-Section</strong> and <strong>Front End-On</strong> tabs to see the sheer fuselage volume difference.</p>
      </div>
    </div>`
};
