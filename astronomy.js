/* ==========================================================================
   星空・星座アトラス — Astronomical Calculation Engine (J2000 / JST)
   Real-time Equatorial -> Horizontal coordinates, Sun, Moon, 5 Planets,
   Rise/Transit/Set times, Twilight detection, and Galactic plane geometry.
   ========================================================================== */

(function (global) {
  "use strict";

  const DEG = Math.PI / 180;
  const RAD = 180 / Math.PI;
  const JST_OFFSET_MS = 9 * 3600 * 1000;

  function normDeg(deg) {
    let r = deg % 360;
    if (r < 0) r += 360;
    return r;
  }

  function normHours(h) {
    let r = h % 24;
    if (r < 0) r += 24;
    return r;
  }

  /* ------------------------------------------------------------------------
     Japan Representative Locations (North -> South)
     ------------------------------------------------------------------------ */
  const JAPAN_LOCATIONS = [
    { id: "sapporo",   name: "札幌",   pref: "北海道",   region: "北海道", lat: 43.0642, lon: 141.3469 },
    { id: "asahikawa", name: "旭川",   pref: "北海道",   region: "北海道", lat: 43.7706, lon: 142.3650 },
    { id: "aomori",    name: "青森",   pref: "青森県",   region: "東北",   lat: 40.8244, lon: 140.7400 },
    { id: "sendai",    name: "仙台",   pref: "宮城県",   region: "東北",   lat: 38.2682, lon: 140.8694 },
    { id: "niigata",   name: "新潟",   pref: "新潟県",   region: "中部",   lat: 37.9162, lon: 139.0364 },
    { id: "kanazawa",  name: "金沢",   pref: "石川県",   region: "中部",   lat: 36.5944, lon: 136.6256 },
    { id: "nagano",    name: "長野",   pref: "長野県",   region: "中部",   lat: 36.6486, lon: 138.1942 },
    { id: "tokyo",     name: "東京",   pref: "東京都",   region: "関東",   lat: 35.6762, lon: 139.6503 },
    { id: "yokohama",  name: "横浜",   pref: "神奈川県", region: "関東",   lat: 35.4437, lon: 139.6380 },
    { id: "shizuoka",  name: "静岡",   pref: "静岡県",   region: "中部",   lat: 34.9756, lon: 138.3828 },
    { id: "nagoya",    name: "名古屋", pref: "愛知県",   region: "中部",   lat: 35.1815, lon: 136.9066 },
    { id: "kyoto",     name: "京都",   pref: "京都府",   region: "近畿",   lat: 35.0116, lon: 135.7681 },
    { id: "osaka",     name: "大阪",   pref: "大阪府",   region: "近畿",   lat: 34.6937, lon: 135.5023 },
    { id: "kobe",      name: "神戸",   pref: "兵庫県",   region: "近畿",   lat: 34.6901, lon: 135.1955 },
    { id: "hiroshima", name: "広島",   pref: "広島県",   region: "中国",   lat: 34.3853, lon: 132.4553 },
    { id: "takamatsu", name: "高松",   pref: "香川県",   region: "四国",   lat: 34.3428, lon: 134.0466 },
    { id: "fukuoka",   name: "福岡",   pref: "福岡県",   region: "九州",   lat: 33.5902, lon: 130.4017 },
    { id: "kumamoto",  name: "熊本",   pref: "熊本県",   region: "九州",   lat: 32.8032, lon: 130.7079 },
    { id: "kagoshima", name: "鹿児島", pref: "鹿児島県", region: "九州",   lat: 31.5966, lon: 130.5571 },
    { id: "naha",      name: "那覇",   pref: "沖縄県",   region: "沖縄",   lat: 26.2124, lon: 127.6809 },
    { id: "ishigaki",  name: "石垣島", pref: "沖縄県",   region: "沖縄",   lat: 24.3407, lon: 124.1556 }
  ];

  function findNearestJapanLocation(lat, lon) {
    let best = JAPAN_LOCATIONS[7]; // Tokyo
    let bestDist = Infinity;
    for (const loc of JAPAN_LOCATIONS) {
      const dLat = loc.lat - lat;
      const dLon = (loc.lon - lon) * Math.cos(lat * DEG);
      const dist = dLat * dLat + dLon * dLon;
      if (dist < bestDist) {
        bestDist = dist;
        best = loc;
      }
    }
    return best;
  }

  /* ------------------------------------------------------------------------
     JST Date Helpers (Consistent Japan Standard Time UTC+9)
     ------------------------------------------------------------------------ */
  function getJSTParts(date) {
    const jst = new Date(date.getTime() + JST_OFFSET_MS);
    return {
      year: jst.getUTCFullYear(),
      month: jst.getUTCMonth() + 1,
      day: jst.getUTCDate(),
      hour: jst.getUTCHours(),
      minute: jst.getUTCMinutes(),
      second: jst.getUTCSeconds()
    };
  }

  function dateFromJST(year, month, day, hour, minute) {
    const utcMs = Date.UTC(year, month - 1, day, hour, minute || 0, 0) - JST_OFFSET_MS;
    return new Date(utcMs);
  }

  function formatJSTDate(date) {
    const p = getJSTParts(date);
    return `${p.year}年${p.month}月${p.day}日`;
  }

  function formatJSTDateISO(date) {
    const p = getJSTParts(date);
    return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
  }

  function formatJSTTime(date, withSeconds) {
    const p = getJSTParts(date);
    const hh = String(p.hour).padStart(2, "0");
    const mm = String(p.minute).padStart(2, "0");
    if (withSeconds) {
      const ss = String(p.second).padStart(2, "0");
      return `${hh}:${mm}:${ss}`;
    }
    return `${hh}:${mm}`;
  }

  function formatJSTFull(date) {
    return `${formatJSTDate(date)} ${formatJSTTime(date)} JST`;
  }

  /* ------------------------------------------------------------------------
     Core Coordinate Conversions
     ------------------------------------------------------------------------ */
  function toJulianDate(date) {
    return date.getTime() / 86400000 + 2440587.5;
  }

  function gmstDeg(jd) {
    const d = jd - 2451545.0;
    const T = d / 36525.0;
    return normDeg(280.46061837 + 360.98564736629 * d + 0.000387933 * T * T);
  }

  function lstDeg(jd, lonDeg) {
    return normDeg(gmstDeg(jd) + lonDeg);
  }

  /**
   * Convert Equatorial (RA in hours, Dec in degrees) to Horizontal (alt, az in degrees)
   * Azimuth: 0 = North, 90 = East, 180 = South, 270 = West
   */
  function equatorialToHorizontal(raHours, decDeg, latDeg, lonDeg, date) {
    const jd = toJulianDate(date);
    const lst = lstDeg(jd, lonDeg);
    const raDeg = raHours * 15;
    const haDeg = normDeg(lst - raDeg);
    const haRad = haDeg * DEG;
    const decRad = decDeg * DEG;
    const latRad = latDeg * DEG;

    const sinAlt = Math.sin(decRad) * Math.sin(latRad) +
                   Math.cos(decRad) * Math.cos(latRad) * Math.cos(haRad);
    const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt))) * RAD;

    const y = -Math.sin(haRad) * Math.cos(decRad);
    const x = Math.sin(decRad) * Math.cos(latRad) -
              Math.cos(decRad) * Math.sin(latRad) * Math.cos(haRad);
    const az = normDeg(Math.atan2(y, x) * RAD);

    return { alt, az, lst, haDeg };
  }

  function eclipticToEquatorial(lonDeg, latDeg, obliquityDeg) {
    const l = lonDeg * DEG;
    const b = latDeg * DEG;
    const eps = obliquityDeg * DEG;

    const sinDec = Math.sin(b) * Math.cos(eps) + Math.cos(b) * Math.sin(eps) * Math.sin(l);
    const dec = Math.asin(Math.max(-1, Math.min(1, sinDec))) * RAD;

    const y = Math.sin(l) * Math.cos(eps) - Math.tan(b) * Math.sin(eps);
    const x = Math.cos(l);
    const ra = normHours((Math.atan2(y, x) * RAD) / 15);
    return { ra, dec };
  }

  /* ------------------------------------------------------------------------
     Japanese Compass & Visual Altitude Helpers
     ------------------------------------------------------------------------ */
  const COMPASS_16 = [
    "北", "北北東", "北東", "東北東",
    "東", "東南東", "南東", "南南東",
    "南", "南南西", "南西", "西南西",
    "西", "西北西", "北西", "北北西"
  ];

  const COMPASS_8 = ["北", "北東", "東", "南東", "南", "南西", "西", "北西"];

  function azimuthToCompass16(azDeg) {
    const idx = Math.round(normDeg(azDeg) / 22.5) % 16;
    return COMPASS_16[idx];
  }

  function azimuthToCompass8(azDeg) {
    const idx = Math.round(normDeg(azDeg) / 45) % 8;
    return COMPASS_8[idx];
  }

  function altitudeToFistText(altDeg) {
    if (altDeg < 0) return "地平線の下";
    if (altDeg < 8) return "地平線すれすれ（開けた場所が必要）";
    if (altDeg < 18) return `低空（腕を伸ばしてこぶし約${Math.max(1, Math.round(altDeg / 10))}個分）`;
    if (altDeg < 45) return `見やすい高さ（こぶし約${Math.round(altDeg / 10)}個分）`;
    if (altDeg < 75) return `高い空（首を上げて見上げる高さ）`;
    return "ほぼ真上（天頂付近）";
  }

  function formatRA(raHours) {
    const h = Math.floor(normHours(raHours));
    const m = Math.round((normHours(raHours) - h) * 60);
    return `${String(h).padStart(2, "0")}h ${String(m % 60).padStart(2, "0")}m`;
  }

  function formatDec(decDeg) {
    const sign = decDeg >= 0 ? "+" : "−";
    const abs = Math.abs(decDeg);
    const d = Math.floor(abs);
    const m = Math.round((abs - d) * 60);
    return `${sign}${String(d).padStart(2, "0")}°${String(m % 60).padStart(2, "0")}′`;
  }

  /* ------------------------------------------------------------------------
     Sun Position & Sky Condition (Day / Twilight / Night)
     ------------------------------------------------------------------------ */
  function getSunPosition(date, latDeg, lonDeg) {
    const jd = toJulianDate(date);
    const d = jd - 2451545.0;
    const g = normDeg(357.52911 + 0.98560028 * d);
    const q = normDeg(280.459 + 0.98564736 * d);
    const L = normDeg(q + 1.9146 * Math.sin(g * DEG) + 0.02 * Math.sin(2 * g * DEG));
    const eps = 23.43929 - 0.00000036 * d;
    const eq = eclipticToEquatorial(L, 0, eps);
    const horiz = equatorialToHorizontal(eq.ra, eq.dec, latDeg, lonDeg, date);
    return {
      id: "sun",
      nameJa: "太陽",
      nameEn: "Sun",
      ra: eq.ra,
      dec: eq.dec,
      eclLon: L,
      alt: horiz.alt,
      az: horiz.az,
      mag: -26.7
    };
  }

  function getSkyCondition(sunAlt) {
    if (sunAlt > 0) {
      return {
        code: "day",
        label: "昼間（日照中）",
        shortLabel: "昼間",
        starsVisible: false,
        note: "太陽が出ているため肉眼では見えませんが、空のこの位置に星が並んでいます。「今夜21時」ボタンで夜の星空に切り替えられます。"
      };
    }
    if (sunAlt > -6) {
      return {
        code: "civil",
        label: "夕暮れ・明け方（市民薄明）",
        shortLabel: "薄明",
        starsVisible: true,
        note: "まだ空が明るく、金星・木星などの明るい惑星や一部の1等星がうっすら見え始める時間帯です。"
      };
    }
    if (sunAlt > -12) {
      return {
        code: "nautical",
        label: "薄明（航海薄明）",
        shortLabel: "薄明",
        starsVisible: true,
        note: "1〜2等星と主要な星座の形がはっきり見えてくる時間帯です。空のグラデーションと星を楽しめます。"
      };
    }
    if (sunAlt > -18) {
      return {
        code: "astronomical",
        label: "天文薄明（もうすぐ夜）",
        shortLabel: "天文薄明",
        starsVisible: true,
        note: "肉眼ではほぼ夜空です。主要な星座のほとんどがきれいに観察できます。"
      };
    }
    return {
      code: "night",
      label: "星空観察に最適（天文夜）",
      shortLabel: "夜間",
      starsVisible: true,
      note: "太陽の薄明の影響がない真っ暗な夜空です。街明かりを避ければ暗い星や天の川まで観察できます。"
    };
  }

  /* ------------------------------------------------------------------------
     Moon Position & Phase (Meeus simplified analytical terms)
     ------------------------------------------------------------------------ */
  function getMoonPosition(date, latDeg, lonDeg) {
    const jd = toJulianDate(date);
    const d = jd - 2451545.0;
    const T = d / 36525.0;

    const L0 = normDeg(218.3164477 + 481267.88123421 * T); // Mean longitude
    const M  = normDeg(134.9633964 + 477198.8675055 * T);  // Moon mean anomaly
    const Ms = normDeg(357.5291092 + 35999.0502909 * T);   // Sun mean anomaly
    const F  = normDeg(93.2720950  + 483202.0175233 * T);  // Argument of latitude
    const D  = normDeg(297.8501921 + 445267.1114034 * T);  // Mean elongation

    const eclLon = normDeg(
      L0
      + 6.289 * Math.sin(M * DEG)
      + 1.274 * Math.sin((2 * D - M) * DEG)
      + 0.658 * Math.sin(2 * D * DEG)
      + 0.214 * Math.sin(2 * M * DEG)
      - 0.186 * Math.sin(Ms * DEG)
      - 0.114 * Math.sin(2 * F * DEG)
    );

    const eclLat =
      5.128 * Math.sin(F * DEG)
      + 0.281 * Math.sin((M + F) * DEG)
      + 0.278 * Math.sin((M - F) * DEG)
      + 0.173 * Math.sin((2 * D - F) * DEG);

    const eps = 23.43929 - 0.00000036 * d;
    const eq = eclipticToEquatorial(eclLon, eclLat, eps);
    const horiz = equatorialToHorizontal(eq.ra, eq.dec, latDeg, lonDeg, date);

    const sun = getSunPosition(date, latDeg, lonDeg);
    const elongation = normDeg(eclLon - sun.eclLon);
    const illumination = (1 - Math.cos(elongation * DEG)) / 2;
    const ageDays = (elongation / 360) * 29.53059;

    let phaseName = "新月";
    if (ageDays < 1.5 || ageDays >= 28.0) phaseName = "新月";
    else if (ageDays < 6.0) phaseName = "三日月・細い月";
    else if (ageDays < 9.0) phaseName = "上弦の月";
    else if (ageDays < 13.5) phaseName = "十三夜・満ちゆく月";
    else if (ageDays < 16.5) phaseName = "満月";
    else if (ageDays < 21.0) phaseName = "十六夜〜更待月";
    else if (ageDays < 24.0) phaseName = "下弦の月";
    else phaseName = "有明の月（細い月）";

    return {
      id: "moon",
      type: "moon",
      nameJa: "月",
      nameEn: "Moon",
      ra: eq.ra,
      dec: eq.dec,
      alt: horiz.alt,
      az: horiz.az,
      mag: -12.6 + (1 - illumination) * 5.0,
      illumination,
      ageDays,
      elongation,
      phaseName
    };
  }

  /* ------------------------------------------------------------------------
     Major Naked-Eye Planets (JPL Approximate Positions 1800-2050)
     ------------------------------------------------------------------------ */
  const PLANET_ELEMENTS = {
    earth: {
      a: [1.00000261, 0.00000562],
      e: [0.01671123, -0.00004392],
      I: [-0.00001531, -0.01294668],
      L: [100.46457166, 35999.37244981],
      wbar: [102.93768193, 0.32327364],
      O: [0.0, 0.0]
    },
    mercury: {
      nameJa: "水星", nameEn: "Mercury", symbol: "☿", color: "#d5dce6", baseMag: -0.4,
      a: [0.38709927, 0.00000037],
      e: [0.20563593, 0.00001906],
      I: [7.00497902, -0.00594749],
      L: [252.25032350, 149472.67411175],
      wbar: [77.45779628, 0.16047689],
      O: [48.33076593, -0.12534081],
      tip: "太陽のすぐ近くを動くため、日没直後の西の低空か明け方の東の低空でのみ観察できます。"
    },
    venus: {
      nameJa: "金星", nameEn: "Venus", symbol: "♀", color: "#fff2c2", baseMag: -4.1,
      a: [0.72333566, 0.00000390],
      e: [0.00677672, -0.00004107],
      I: [3.39467605, -0.00078890],
      L: [181.97909950, 58517.81538729],
      wbar: [131.60246718, 0.00268329],
      O: [76.67984255, -0.27769418],
      tip: "夜空で月の次に明るい「宵の明星・明けの明星」。都会の薄明中でも白く圧倒的に輝きます。"
    },
    mars: {
      nameJa: "火星", nameEn: "Mars", symbol: "♂", color: "#f08a62", baseMag: 0.4,
      a: [1.52371034, 0.00001847],
      e: [0.09339410, 0.00007882],
      I: [1.84969142, -0.00813131],
      L: [-4.55343205, 19140.30268499],
      wbar: [-23.94362959, 0.44441088],
      O: [49.55953891, -0.29257343],
      tip: "赤橙色に光る惑星。恒星と違って瞬きが少なく、赤く落ち着いた輝きが目印です。"
    },
    jupiter: {
      nameJa: "木星", nameEn: "Jupiter", symbol: "♃", color: "#f5dfb0", baseMag: -2.4,
      a: [5.20288700, -0.00011607],
      e: [0.04838624, -0.00013253],
      I: [1.30439695, -0.00183714],
      L: [34.39644051, 3034.74612775],
      wbar: [14.72847983, 0.21252668],
      O: [100.47390909, 0.20469106],
      tip: "太陽系最大の惑星。−2等台のクリーム色の強い輝きで、双眼鏡でも4大ガリレオ衛星が見えます。"
    },
    saturn: {
      nameJa: "土星", nameEn: "Saturn", symbol: "♄", color: "#e5cb94", baseMag: 0.6,
      a: [9.53667594, -0.00125060],
      e: [0.05386179, -0.00050991],
      I: [2.48599187, 0.00193609],
      L: [49.95424423, 1222.49362201],
      wbar: [92.59887831, -0.41897216],
      O: [113.66242448, -0.28867794],
      tip: "落ち着いた黄金色の0〜1等星ほどの明るさ。小型の天体望遠鏡で美しい環が観察できます。"
    }
  };

  function heliocentricEcliptic(elem, T) {
    const a = elem.a[0] + elem.a[1] * T;
    const e = elem.e[0] + elem.e[1] * T;
    const I = (elem.I[0] + elem.I[1] * T) * DEG;
    const L = elem.L[0] + elem.L[1] * T;
    const wbar = elem.wbar[0] + elem.wbar[1] * T;
    const O = (elem.O[0] + elem.O[1] * T) * DEG;
    const w = (wbar - (elem.O[0] + elem.O[1] * T)) * DEG;

    let M = normDeg(L - wbar);
    if (M > 180) M -= 360;
    const Mrad = M * DEG;

    // Solve Kepler's Equation E - e*sin(E) = M
    let E = Mrad + e * Math.sin(Mrad);
    for (let k = 0; k < 6; k++) {
      const dE = (E - e * Math.sin(E) - Mrad) / (1 - e * Math.cos(E));
      E -= dE;
    }

    const xPrime = a * (Math.cos(E) - e);
    const yPrime = a * Math.sqrt(1 - e * e) * Math.sin(E);

    const cosO = Math.cos(O), sinO = Math.sin(O);
    const cosw = Math.cos(w), sinw = Math.sin(w);
    const cosI = Math.cos(I), sinI = Math.sin(I);

    const x = (cosw * cosO - sinw * sinO * cosI) * xPrime + (-sinw * cosO - cosw * sinO * cosI) * yPrime;
    const y = (cosw * sinO + sinw * cosO * cosI) * xPrime + (-sinw * sinO + cosw * cosO * cosI) * yPrime;
    const z = (sinw * sinI) * xPrime + (cosw * sinI) * yPrime;
    return { x, y, z };
  }

  function getPlanets(date, latDeg, lonDeg) {
    const jd = toJulianDate(date);
    const T = (jd - 2451545.0) / 36525.0;
    const eps = (23.43929 - 0.0130042 * T) * DEG;
    const earth = heliocentricEcliptic(PLANET_ELEMENTS.earth, T);

    const keys = ["mercury", "venus", "mars", "jupiter", "saturn"];
    const result = [];

    for (const key of keys) {
      const elem = PLANET_ELEMENTS[key];
      const pos = heliocentricEcliptic(elem, T);
      const gx = pos.x - earth.x;
      const gy = pos.y - earth.y;
      const gz = pos.z - earth.z;
      const distAU = Math.sqrt(gx * gx + gy * gy + gz * gz);

      // Ecliptic -> Equatorial Cartesian
      const eqX = gx;
      const eqY = gy * Math.cos(eps) - gz * Math.sin(eps);
      const eqZ = gy * Math.sin(eps) + gz * Math.cos(eps);

      const ra = normHours((Math.atan2(eqY, eqX) * RAD) / 15);
      const dec = Math.asin(Math.max(-1, Math.min(1, eqZ / distAU))) * RAD;
      const horiz = equatorialToHorizontal(ra, dec, latDeg, lonDeg, date);

      // Rough dynamic magnitude adjustment for Mars/Venus/Jupiter
      let mag = elem.baseMag;
      if (key === "mars") {
        // Mars brightness varies strongly with distance (0.5 AU ~ -2.0, 2.5 AU ~ +1.8)
        mag = -1.52 + 5 * Math.log10(Math.max(0.4, distAU) * 1.52);
      }

      result.push({
        id: key,
        type: "planet",
        nameJa: elem.nameJa,
        nameEn: elem.nameEn,
        symbol: elem.symbol,
        color: elem.color,
        tip: elem.tip,
        ra,
        dec,
        alt: horiz.alt,
        az: horiz.az,
        mag: Number(mag.toFixed(1)),
        distAU: Number(distAU.toFixed(2))
      });
    }
    return result;
  }

  /* ------------------------------------------------------------------------
     Rise / Transit / Set Calculation (JST)
     ------------------------------------------------------------------------ */
  function getRiseTransitSet(raHours, decDeg, latDeg, lonDeg, date) {
    const p = getJSTParts(date);
    // Start of selected JST day (00:00 JST)
    const midnightJST = dateFromJST(p.year, p.month, p.day, 0, 0);
    const jd0 = toJulianDate(midnightJST);
    const lst0Hours = lstDeg(jd0, lonDeg) / 15;

    // Sidereal day = 23.9344696 solar hours
    const transitSolarHours = normHours(raHours - lst0Hours) * (23.9344696 / 24);
    const maxAlt = 90 - Math.abs(latDeg - decDeg);

    const latRad = latDeg * DEG;
    const decRad = decDeg * DEG;
    const h0 = 0; // geometric horizon
    const cosH = (Math.sin(h0 * DEG) - Math.sin(latRad) * Math.sin(decRad)) /
                 (Math.cos(latRad) * Math.cos(decRad));

    function fmtClock(hours) {
      const hNorm = normHours(hours);
      const hh = Math.floor(hNorm);
      const mm = Math.floor((hNorm - hh) * 60);
      return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
    }

    if (cosH < -1) {
      return {
        status: "circumpolar",
        statusLabel: "周極星（一年中沈まず見える）",
        riseStr: "沈まない",
        transitStr: fmtClock(transitSolarHours),
        setStr: "沈まない",
        maxAlt: Math.round(maxAlt)
      };
    }
    if (cosH > 1) {
      return {
        status: "never",
        statusLabel: "この緯度では地平線下にあり見えません",
        riseStr: "—",
        transitStr: "—",
        setStr: "—",
        maxAlt: Math.round(maxAlt)
      };
    }

    const halfArcHours = (Math.acos(cosH) * RAD / 15) * (23.9344696 / 24);
    const riseHours = normHours(transitSolarHours - halfArcHours);
    const setHours = normHours(transitSolarHours + halfArcHours);

    return {
      status: "normal",
      statusLabel: "毎日昇って沈む",
      riseStr: fmtClock(riseHours),
      transitStr: fmtClock(transitSolarHours),
      setStr: fmtClock(setHours),
      maxAlt: Math.round(maxAlt)
    };
  }

  /* ------------------------------------------------------------------------
     Celestial Reference Curves (Ecliptic, Celestial Equator, Galactic Plane)
     ------------------------------------------------------------------------ */
  function galacticToEquatorial(lDeg, bDeg) {
    // IAU J2000 Galactic North Pole: RA = 192.85948 deg, Dec = +27.12825 deg, l_NCP = 122.93192 deg
    const raG = 192.85948 * DEG;
    const decG = 27.12825 * DEG;
    const lNCP = 122.93192 * DEG;

    const l = lDeg * DEG;
    const b = bDeg * DEG;

    const sinDec = Math.sin(b) * Math.sin(decG) + Math.cos(b) * Math.cos(decG) * Math.cos(lNCP - l);
    const dec = Math.asin(Math.max(-1, Math.min(1, sinDec))) * RAD;

    const y = Math.cos(b) * Math.sin(lNCP - l);
    const x = Math.sin(b) * Math.cos(decG) - Math.cos(b) * Math.sin(decG) * Math.cos(lNCP - l);
    const ra = normHours(normDeg((Math.atan2(y, x) + raG) * RAD) / 15);
    return { ra, dec };
  }

  const GALACTIC_POINTS = [];
  for (let l = 0; l < 360; l += 4) {
    // Galactic center is at l=0 (Sagittarius), brightest around l=330..30 and Cygnus l=60..90
    const distFromCenter = Math.min(l, 360 - l);
    const intensity = 0.35 + 0.65 * Math.exp(-Math.pow(distFromCenter / 85, 2));
    GALACTIC_POINTS.push({
      center: galacticToEquatorial(l, 0),
      north: galacticToEquatorial(l, 8),
      south: galacticToEquatorial(l, -8),
      intensity
    });
  }

  const ECLIPTIC_POINTS = [];
  for (let lon = 0; lon < 360; lon += 5) {
    ECLIPTIC_POINTS.push(eclipticToEquatorial(lon, 0, 23.439));
  }

  const EQUATOR_POINTS = [];
  for (let h = 0; h < 24; h += 0.5) {
    EQUATOR_POINTS.push({ ra: h, dec: 0 });
  }

  /* ------------------------------------------------------------------------
     Export API
     ------------------------------------------------------------------------ */
  global.ASTRO = {
    DEG,
    RAD,
    JAPAN_LOCATIONS,
    findNearestJapanLocation,
    getJSTParts,
    dateFromJST,
    formatJSTDate,
    formatJSTDateISO,
    formatJSTTime,
    formatJSTFull,
    toJulianDate,
    gmstDeg,
    lstDeg,
    equatorialToHorizontal,
    azimuthToCompass16,
    azimuthToCompass8,
    altitudeToFistText,
    formatRA,
    formatDec,
    getSunPosition,
    getSkyCondition,
    getMoonPosition,
    getPlanets,
    getRiseTransitSet,
    GALACTIC_POINTS,
    ECLIPTIC_POINTS,
    EQUATOR_POINTS
  };
})(window);
