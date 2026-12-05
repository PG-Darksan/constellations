/* ==========================================================================
   星空・星座アトラス — Interactive Sky Dome, Horizon View & Mini Star Chart Engine
   High-DPI HTML5 Canvas renderer with genuine astronomical projection.
   ========================================================================== */

(function (global) {
  "use strict";

  const ASTRO = global.ASTRO;
  const DATA = global.SKY_DATA;
  const DEG = Math.PI / 180;

  function wrapAngle180(deg) {
    let d = ((deg + 180) % 360 + 360) % 360 - 180;
    return d;
  }

  /* ------------------------------------------------------------------------
     Star visual radius from apparent magnitude
     ------------------------------------------------------------------------ */
  function magToRadius(mag, scale) {
    const s = scale || 1;
    const clamped = Math.max(-1.6, Math.min(5.2, mag));
    return Math.max(0.85, (4.35 - clamped * 0.68) * s);
  }

  /* ------------------------------------------------------------------------
     Mini / Detail Constellation Chart Renderer (Tangent-Plane Sky Projection)
     ------------------------------------------------------------------------ */
  function renderConstellationChart(canvas, constellation, opts) {
    if (!canvas || !constellation) return;
    const options = opts || {};
    const showLabels = Boolean(options.showLabels);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(160, Math.round(rect.width || options.width || 280));
    const cssH = Math.max(120, Math.round(rect.height || options.height || 176));

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Rich observatory slate-indigo chart backdrop
    const bgGrad = ctx.createRadialGradient(cssW * 0.5, cssH * 0.45, 10, cssW * 0.5, cssH * 0.5, Math.max(cssW, cssH) * 0.72);
    bgGrad.addColorStop(0, "#13223c");
    bgGrad.addColorStop(1, "#070d19");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    // Subtle concentric celestial reticle
    ctx.save();
    ctx.strokeStyle = "rgba(226, 184, 107, 0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Compute spherical centroid of constellation stars
    let sx = 0, sy = 0, sz = 0;
    for (const s of constellation.stars) {
      const raRad = s[1] * 15 * DEG;
      const decRad = s[2] * DEG;
      sx += Math.cos(decRad) * Math.cos(raRad);
      sy += Math.cos(decRad) * Math.sin(raRad);
      sz += Math.sin(decRad);
    }
    const len = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
    const ra0 = Math.atan2(sy / len, sx / len);
    const dec0 = Math.asin(Math.max(-1, Math.min(1, sz / len)));

    // Project onto tangent plane (East left, North up — true sky orientation)
    const proj = {};
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const s of constellation.stars) {
      const raRad = s[1] * 15 * DEG;
      const decRad = s[2] * DEG;
      const dRA = raRad - ra0;
      const px = -Math.cos(decRad) * Math.sin(dRA);
      const py = -(Math.sin(decRad) * Math.cos(dec0) - Math.cos(decRad) * Math.sin(dec0) * Math.cos(dRA));
      proj[s[0]] = { px, py, s };
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }

    const spanX = Math.max(0.06, maxX - minX);
    const spanY = Math.max(0.06, maxY - minY);
    const padX = showLabels ? 46 : 26;
    const padY = showLabels ? 36 : 24;
    const scale = Math.min((cssW - padX * 2) / spanX, (cssH - padY * 2) / spanY);
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;

    const screenPts = {};
    for (const id of Object.keys(proj)) {
      const p = proj[id];
      screenPts[id] = {
        x: cssW / 2 + (p.px - midX) * scale,
        y: cssH / 2 + (p.py - midY) * scale,
        s: p.s
      };
    }

    // Subtle decorative background stars seeded deterministically by constellation id
    let seed = 0;
    for (let i = 0; i < constellation.id.length; i++) seed = (seed * 31 + constellation.id.charCodeAt(i)) >>> 0;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    ctx.fillStyle = "rgba(210, 228, 255, 0.28)";
    for (let i = 0; i < 28; i++) {
      const bx = rand() * cssW;
      const by = rand() * cssH;
      const br = 0.5 + rand() * 0.85;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw constellation stick lines
    ctx.save();
    ctx.strokeStyle = "rgba(126, 200, 242, 0.58)";
    ctx.lineWidth = showLabels ? 1.65 : 1.3;
    ctx.lineCap = "round";
    for (const [aId, bId] of constellation.lines) {
      const a = screenPts[aId];
      const b = screenPts[bId];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();

    // Draw stars with realistic spectral glow
    const starScale = showLabels ? 1.18 : 0.92;
    for (const s of constellation.stars) {
      const pt = screenPts[s[0]];
      if (!pt) continue;
      const mag = s[3];
      const col = DATA.specColor(s[4]);
      const r = magToRadius(mag, starScale);

      // Soft halo for bright stars
      if (mag <= 2.3) {
        const glowR = r * (mag <= 1.0 ? 4.2 : 2.9);
        const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, glowR);
        grad.addColorStop(0, col);
        grad.addColorStop(0.35, col + "66");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Star core
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();

      // White hot center for 1st-magnitude stars
      if (mag <= 1.4) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw star names if detail chart (outward from centroid + collision-free + dark halo)
    if (showLabels) {
      ctx.save();
      ctx.font = '500 11px "Zen Kaku Gothic New", sans-serif';
      ctx.textBaseline = "middle";
      const placedBoxes = [];
      const sorted = [...constellation.stars].sort((a, b) => a[3] - b[3]);
      for (const s of sorted) {
        const pt = screenPts[s[0]];
        if (!pt) continue;
        const label = s[5].replace(/（.*?）/g, "");
        if (!label || (s[3] > 3.9 && placedBoxes.length >= 6)) continue;

        const r = magToRadius(s[3], starScale);
        const tw = ctx.measureText(label).width;
        const th = 13;
        const pad = 6;
        // Prefer outward side from center so labels stay clear of interior stick lines
        const preferLeft = pt.x < cssW * 0.48;
        const preferTop = pt.y < cssH * 0.48;
        const candidates = preferLeft
          ? [
              { x: pt.x - r - pad, y: pt.y, align: "right" },
              { x: pt.x, y: pt.y + (preferTop ? -r - 10 : r + 11), align: "center" },
              { x: pt.x + r + pad, y: pt.y, align: "left" },
              { x: pt.x, y: pt.y + (preferTop ? r + 11 : -r - 10), align: "center" }
            ]
          : [
              { x: pt.x + r + pad, y: pt.y, align: "left" },
              { x: pt.x, y: pt.y + (preferTop ? -r - 10 : r + 11), align: "center" },
              { x: pt.x - r - pad, y: pt.y, align: "right" },
              { x: pt.x, y: pt.y + (preferTop ? r + 11 : -r - 10), align: "center" }
            ];

        for (const cand of candidates) {
          const x1 = cand.align === "left" ? cand.x : cand.align === "right" ? cand.x - tw : cand.x - tw / 2;
          const x2 = x1 + tw;
          const y1 = cand.y - th / 2;
          const y2 = cand.y + th / 2;
          if (x1 < 6 || x2 > cssW - 6 || y1 < 6 || y2 > cssH - 22) continue;
          const hits = placedBoxes.some((b) => !(x2 + 4 < b.x1 || x1 - 4 > b.x2 || y2 + 2 < b.y1 || y1 - 2 > b.y2));
          if (hits) continue;

          placedBoxes.push({ x1, y1, x2, y2 });
          ctx.textAlign = cand.align;
          ctx.strokeStyle = "rgba(7, 13, 25, 0.9)";
          ctx.lineWidth = 3;
          ctx.lineJoin = "round";
          ctx.strokeText(label, cand.x, cand.y);
          ctx.fillStyle = s[3] <= 1.5 ? "#f4d898" : "rgba(226, 236, 250, 0.92)";
          ctx.fillText(label, cand.x, cand.y);
          break;
        }
      }
      // Compass orientation legend
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.fillStyle = "rgba(154, 168, 190, 0.72)";
      ctx.textAlign = "left";
      ctx.fillText("N ↑  E ←", 10, cssH - 10);
      ctx.textAlign = "right";
      ctx.fillText(`${constellation.abbr} · J2000`, cssW - 10, cssH - 10);
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------------
     Main Live Interactive Sky Dome & Horizon View Renderer
     ------------------------------------------------------------------------ */
  class LiveSkyMap {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.callbacks = callbacks || {};

      this.state = {
        lat: 35.6762,
        lon: 139.6503,
        locationName: "東京",
        date: new Date(),
        viewMode: "dome",        // "dome" | "horizon"
        facingAz: 180,           // 180 = South at bottom (dome) or center (horizon)
        lightMode: "suburb",     // "city" (2.9) | "suburb" (4.0) | "dark" (5.2)
        showLines: true,
        showConstNames: true,
        showStarNames: true,
        showAsterisms: true,
        showMilkyWay: true,
        showPlanets: true,
        showDSO: false,
        showGrid: false,
        highlightConstId: null,
        selectedTarget: null,
        hoverTarget: null
      };

      this.hitTargets = [];
      this.pulseUntil = 0;
      this.isDragging = false;
      this.dragStartX = 0;
      this.dragStartAz = 180;
      this.dragMoved = false;

      this._bindEvents();
    }

    getMagLimit() {
      if (this.state.lightMode === "city") return 2.85;
      if (this.state.lightMode === "suburb") return 4.05;
      return 5.5;
    }

    setState(partial) {
      Object.assign(this.state, partial);
      this.render();
    }

    pulseConstellation(constId) {
      this.state.highlightConstId = constId;
      this.pulseUntil = performance.now() + 3600;
      // Rotate facingAz toward that constellation if above horizon
      const c = DATA.CONSTELLATIONS.find((x) => x.id === constId);
      if (c) {
        const horiz = ASTRO.equatorialToHorizontal(c.center.ra, c.center.dec, this.state.lat, this.state.lon, this.state.date);
        if (horiz.alt > -5) {
          this.state.facingAz = Math.round(horiz.az);
        }
      }
      this._animatePulse();
    }

    _animatePulse() {
      this.render();
      if (performance.now() < this.pulseUntil) {
        window.requestAnimationFrame(() => this._animatePulse());
      }
    }

    _bindEvents() {
      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return { x: clientX - rect.left, y: clientY - rect.top };
      };

      this.canvas.addEventListener("pointerdown", (e) => {
        this.isDragging = true;
        this.dragMoved = false;
        this.dragStartX = e.clientX;
        this.dragStartAz = this.state.facingAz;
        this.canvas.setPointerCapture && this.canvas.setPointerCapture(e.pointerId);
      });

      this.canvas.addEventListener("pointermove", (e) => {
        const pos = getPos(e);
        if (this.isDragging) {
          const dx = e.clientX - this.dragStartX;
          if (Math.abs(dx) > 4) this.dragMoved = true;
          if (this.dragMoved) {
            const sensitivity = this.state.viewMode === "horizon" ? -0.35 : 0.42;
            const nextAz = ((this.dragStartAz + dx * sensitivity) % 360 + 360) % 360;
            this.state.facingAz = Math.round(nextAz);
            if (this.callbacks.onFacingChange) this.callbacks.onFacingChange(this.state.facingAz);
            this.render();
            return;
          }
        }
        const hit = this._findHit(pos.x, pos.y);
        const prevId = this.state.hoverTarget ? this.state.hoverTarget.uid : null;
        const nextId = hit ? hit.uid : null;
        this.canvas.style.cursor = hit ? "pointer" : (this.isDragging ? "grabbing" : "grab");
        if (prevId !== nextId) {
          this.state.hoverTarget = hit;
          this.render();
        }
      });

      this.canvas.addEventListener("pointerup", (e) => {
        const wasDrag = this.dragMoved;
        this.isDragging = false;
        this.dragMoved = false;
        if (!wasDrag) {
          const pos = getPos(e);
          const hit = this._findHit(pos.x, pos.y);
          this.state.selectedTarget = hit;
          if (hit && hit.constId) {
            this.state.highlightConstId = hit.constId;
          } else if (!hit) {
            this.state.highlightConstId = null;
          }
          if (this.callbacks.onSelectTarget) {
            this.callbacks.onSelectTarget(hit);
          }
          this.render();
        }
      });

      this.canvas.addEventListener("pointerleave", () => {
        this.isDragging = false;
        if (this.state.hoverTarget) {
          this.state.hoverTarget = null;
          this.render();
        }
      });
    }

    _findHit(mx, my) {
      let best = null;
      let bestScore = Infinity;
      for (const t of this.hitTargets) {
        const dx = mx - t.x;
        const dy = my - t.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= t.hitR) {
          // Prefer closer & higher priority (planets/moon/bright stars over labels)
          const score = dist + (t.priority || 0) * 6;
          if (score < bestScore) {
            bestScore = score;
            best = t;
          }
        }
      }
      return best;
    }

    /**
     * Project (alt, az) -> { x, y, visible } for current viewMode
     */
    _project(alt, az, geom) {
      if (this.state.viewMode === "dome") {
        if (alt < -2) return { visible: false };
        const r = geom.R * Math.max(0, (90 - alt) / 90);
        const theta = (az - this.state.facingAz) * DEG;
        return {
          visible: alt >= 0,
          x: geom.cx + r * Math.sin(theta),
          y: geom.cy + r * Math.cos(theta)
        };
      } else {
        // Horizon Panorama View: ±75° around facingAz, alt 0°..88°
        const dAz = wrapAngle180(az - this.state.facingAz);
        if (Math.abs(dAz) > 78 || alt < -2 || alt > 89.5) return { visible: false };
        const halfFov = 75;
        const x = geom.padL + ((dAz + halfFov) / (halfFov * 2)) * geom.plotW;
        const y = geom.horizonY - (alt / 86) * geom.plotH;
        return {
          visible: alt >= 0 && Math.abs(dAz) <= 75,
          x,
          y
        };
      }
    }

    render() {
      const canvas = this.canvas;
      const ctx = this.ctx;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(300, Math.round(rect.width || 620));
      const cssH = Math.max(340, Math.round(rect.height || 580));

      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      const { lat, lon, date, viewMode, facingAz } = this.state;
      const magLimit = this.getMagLimit();
      const sun = ASTRO.getSunPosition(date, lat, lon);
      const moon = ASTRO.getMoonPosition(date, lat, lon);
      const planets = ASTRO.getPlanets(date, lat, lon);
      const skyCond = ASTRO.getSkyCondition(sun.alt);

      this.hitTargets = [];

      // Compute sky geometry
      let geom;
      if (viewMode === "dome") {
        const margin = Math.min(cssW, cssH) < 420 ? 34 : 42;
        const R = Math.min(cssW, cssH) / 2 - margin;
        geom = { cx: cssW / 2, cy: cssH / 2, R, cssW, cssH };
      } else {
        const padL = 44;
        const padR = 20;
        const padT = 26;
        const padB = 52;
        geom = {
          padL, padR, padT, padB,
          plotW: cssW - padL - padR,
          plotH: cssH - padT - padB,
          horizonY: cssH - padB,
          cssW, cssH
        };
      }

      // 1) Outer Frame Backdrop
      ctx.fillStyle = "#060b14";
      ctx.fillRect(0, 0, cssW, cssH);

      // 2) Sky Fill & Clipping Region
      ctx.save();
      if (viewMode === "dome") {
        ctx.beginPath();
        ctx.arc(geom.cx, geom.cy, geom.R, 0, Math.PI * 2);
        ctx.clip();

        const skyGrad = ctx.createRadialGradient(geom.cx, geom.cy, geom.R * 0.05, geom.cx, geom.cy, geom.R);
        if (skyCond.code === "day") {
          skyGrad.addColorStop(0, "#183359");
          skyGrad.addColorStop(0.75, "#234a78");
          skyGrad.addColorStop(1, "#356594");
        } else if (skyCond.code === "civil" || skyCond.code === "nautical") {
          skyGrad.addColorStop(0, "#0b162d");
          skyGrad.addColorStop(0.7, "#132645");
          skyGrad.addColorStop(1, "#2a3e5e");
        } else {
          skyGrad.addColorStop(0, "#060c18");
          skyGrad.addColorStop(0.7, "#0b1528");
          skyGrad.addColorStop(1, "#13223b");
        }
        ctx.fillStyle = skyGrad;
        ctx.fillRect(geom.cx - geom.R, geom.cy - geom.R, geom.R * 2, geom.R * 2);
      } else {
        ctx.beginPath();
        ctx.rect(geom.padL, geom.padT, geom.plotW, geom.plotH);
        ctx.clip();

        const skyGrad = ctx.createLinearGradient(0, geom.padT, 0, geom.horizonY);
        if (skyCond.code === "day") {
          skyGrad.addColorStop(0, "#153054");
          skyGrad.addColorStop(0.65, "#234c7a");
          skyGrad.addColorStop(1, "#3d6e9e");
        } else if (skyCond.code === "civil" || skyCond.code === "nautical") {
          skyGrad.addColorStop(0, "#091326");
          skyGrad.addColorStop(0.65, "#152a4c");
          skyGrad.addColorStop(1, "#3a455d");
        } else {
          skyGrad.addColorStop(0, "#060b17");
          skyGrad.addColorStop(0.7, "#0c172c");
          skyGrad.addColorStop(1, "#172844");
        }
        ctx.fillStyle = skyGrad;
        ctx.fillRect(geom.padL, geom.padT, geom.plotW, geom.plotH);
      }

      // 3) Subtle Altitude / Azimuth Guide Rings
      this._drawGuideLines(ctx, geom, viewMode, facingAz);

      // 4) Milky Way Band
      if (this.state.showMilkyWay && skyCond.code !== "day" && this.state.lightMode !== "city") {
        this._drawMilkyWay(ctx, geom, lat, lon, date);
      }

      // 5) Optional Ecliptic & Celestial Equator
      if (this.state.showGrid) {
        this._drawCurve(ctx, ASTRO.EQUATOR_POINTS, geom, lat, lon, date, "rgba(126, 200, 242, 0.25)", [4, 4]);
        this._drawCurve(ctx, ASTRO.ECLIPTIC_POINTS, geom, lat, lon, date, "rgba(226, 184, 107, 0.34)", [6, 4]);
      }

      // 6) Precompute Horizontal Coordinates for all Constellation Stars
      const starCoords = {};
      for (const c of DATA.CONSTELLATIONS) {
        for (const s of c.stars) {
          if (!starCoords[s[0]]) {
            const h = ASTRO.equatorialToHorizontal(s[1], s[2], lat, lon, date);
            const p = this._project(h.alt, h.az, geom);
            starCoords[s[0]] = { ...h, ...p, raw: s, constId: c.id, constNameJa: c.nameJa };
          }
        }
      }

      // 7) Draw Background Field Stars
      for (const fs of DATA.FIELD_STARS) {
        if (fs[2] > magLimit) continue;
        const h = ASTRO.equatorialToHorizontal(fs[0], fs[1], lat, lon, date);
        if (h.alt < 0) continue;
        const p = this._project(h.alt, h.az, geom);
        if (!p.visible) continue;
        const r = magToRadius(fs[2], 0.72);
        ctx.fillStyle = DATA.specColor(fs[3]);
        ctx.globalAlpha = skyCond.code === "day" ? 0.45 : 0.78;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 8) Draw Seasonal Asterisms Overlay
      if (this.state.showAsterisms) {
        this._drawAsterisms(ctx, starCoords);
      }

      // 9) Draw Constellation Stick Lines & Collect Constellation Label Candidates
      const nowMs = performance.now();
      const pulseFactor = nowMs < this.pulseUntil ? 0.5 + 0.5 * Math.sin(nowMs * 0.012) : 0;
      const constLabelQueue = [];

      for (const c of DATA.CONSTELLATIONS) {
        const isHighlighted = this.state.highlightConstId === c.id;
        if (this.state.showLines || isHighlighted) {
          ctx.save();
          ctx.strokeStyle = isHighlighted
            ? `rgba(240, 204, 133, ${0.72 + pulseFactor * 0.28})`
            : "rgba(126, 200, 242, 0.36)";
          ctx.lineWidth = isHighlighted ? 2.2 : 1.05;
          ctx.lineCap = "round";

          for (const [aId, bId] of c.lines) {
            const a = starCoords[aId];
            const b = starCoords[bId];
            if (!a || !b || !a.visible || !b.visible) continue;
            if (Math.hypot(a.x - b.x, a.y - b.y) > (viewMode === "dome" ? geom.R * 0.95 : geom.plotW * 0.65)) continue;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
          ctx.restore();
        }

        const cHoriz = ASTRO.equatorialToHorizontal(c.center.ra, c.center.dec, lat, lon, date);
        if (cHoriz.alt >= 4) {
          const cp = this._project(cHoriz.alt, cHoriz.az, geom);
          if (cp.visible) {
            if (this.state.showConstNames || isHighlighted) {
              constLabelQueue.push({ c, cp, cHoriz, isHighlighted });
            }
            this.hitTargets.push({
              uid: `const:${c.id}`,
              type: "constellation",
              constId: c.id,
              x: cp.x,
              y: cp.y,
              hitR: 22,
              priority: 3,
              nameJa: c.nameJa,
              nameEn: c.nameEn,
              alt: cHoriz.alt,
              az: cHoriz.az,
              ra: c.center.ra,
              dec: c.center.dec,
              data: c
            });
          }
        }
      }

      // Unified collision-free label registry (higher priority objects placed first)
      const placedBoxes = [];

      // 10) Draw Deep Sky Object markers (labels deferred after stars/constellations)
      const dsoLabelQueue = [];
      if (this.state.showDSO) {
        this._drawDeepSkyObjects(ctx, geom, lat, lon, date, dsoLabelQueue);
      }

      // 11) Draw Constellation Stars (points first, then prioritized labels)
      const uniqueStars = Object.values(starCoords).sort((a, b) => a.raw[3] - b.raw[3]);
      const starLabelQueue = [];
      for (const st of uniqueStars) {
        const mag = st.raw[3];
        const isHighlighted = st.constId === this.state.highlightConstId;
        if (mag > magLimit && !isHighlighted) continue;
        if (!st.visible) continue;

        const col = DATA.specColor(st.raw[4]);
        const r = magToRadius(mag, viewMode === "horizon" ? 1.08 : 0.96);

        if (mag <= 1.85) {
          const glowR = r * (mag <= 0.5 ? 4.4 : 3.2);
          const grad = ctx.createRadialGradient(st.x, st.y, 0, st.x, st.y, glowR);
          grad.addColorStop(0, col);
          grad.addColorStop(0.35, col + "60");
          grad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(st.x, st.y, glowR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
        ctx.fill();

        if (mag <= 1.3) {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(st.x, st.y, r * 0.48, 0, Math.PI * 2);
          ctx.fill();
        }

        const cleanName = st.raw[5].replace(/（.*?）/g, "");
        const showThisLabel = this.state.showStarNames && (
          mag <= 1.65 ||
          st.raw[0] === "polaris" ||
          (isHighlighted && mag <= 2.8)
        );
        if (showThisLabel && cleanName && !st.raw[5].includes("共有")) {
          starLabelQueue.push({ st, r, mag, cleanName, isHighlighted });
        }

        if (mag <= 3.5 || isHighlighted) {
          this.hitTargets.push({
            uid: `star:${st.raw[0]}`,
            type: "star",
            constId: st.constId,
            x: st.x,
            y: st.y,
            hitR: Math.max(11, r + 7),
            priority: mag <= 1.5 ? 1 : 2,
            nameJa: st.raw[5],
            bayer: st.raw[6],
            constNameJa: st.constNameJa,
            mag: st.raw[3],
            spec: st.raw[4],
            distLy: st.raw[7],
            alt: st.alt,
            az: st.az,
            ra: st.raw[1],
            dec: st.raw[2]
          });
        }
      }

      // 12) Draw Planets, Moon, and Sun (priority 1 labels)
      if (this.state.showPlanets) {
        this._drawPlanetsAndMoon(ctx, geom, planets, moon, sun, placedBoxes);
      }

      // 13) Place Bright Star Labels (priority 2, boundary-safe & collision-free)
      for (const item of starLabelQueue) {
        const font = item.mag <= 1.3
          ? '600 11px "Zen Kaku Gothic New", sans-serif'
          : '500 10px "Zen Kaku Gothic New", sans-serif';
        const color = item.mag <= 1.3 ? "#fff3d1" : "rgba(232, 240, 250, 0.88)";
        this._placeLabel(ctx, item.cleanName, item.st.x, item.st.y, {
          font,
          color,
          offset: item.r + 5,
          mode: "point"
        }, geom, placedBoxes);
      }

      // 14) Place Constellation Name Labels (priority 3, highlighted first then higher alt)
      constLabelQueue.sort((a, b) => {
        if (a.isHighlighted !== b.isHighlighted) return a.isHighlighted ? -1 : 1;
        return b.cHoriz.alt - a.cHoriz.alt;
      });
      for (const item of constLabelQueue) {
        const shortName = item.c.nameJa.replace(/（.*?）/g, "");
        const font = item.isHighlighted
          ? '700 12px "Zen Kaku Gothic New", sans-serif'
          : '500 10.5px "Zen Kaku Gothic New", sans-serif';
        const color = item.isHighlighted ? "#f7de9f" : "rgba(164, 198, 232, 0.82)";
        this._placeLabel(ctx, shortName, item.cp.x, item.cp.y, {
          font,
          color,
          offset: 12,
          mode: "center"
        }, geom, placedBoxes);
      }

      // 15) Place DSO Labels (priority 4)
      for (const item of dsoLabelQueue) {
        this._placeLabel(ctx, item.code, item.x, item.y, {
          font: '500 9.5px "JetBrains Mono", monospace',
          color: "rgba(116, 224, 180, 0.9)",
          offset: 8,
          mode: "point"
        }, geom, placedBoxes);
      }

      // 16) Selection / Hover Reticle
      const activeTarget = this.state.selectedTarget || this.state.hoverTarget;
      if (activeTarget) {
        const liveMatch = this.hitTargets.find((t) => t.uid === activeTarget.uid);
        if (liveMatch) {
          ctx.save();
          ctx.strokeStyle = "#e2b86b";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(liveMatch.x, liveMatch.y, 13, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(liveMatch.x - 18, liveMatch.y);
          ctx.lineTo(liveMatch.x - 10, liveMatch.y);
          ctx.moveTo(liveMatch.x + 10, liveMatch.y);
          ctx.lineTo(liveMatch.x + 18, liveMatch.y);
          ctx.moveTo(liveMatch.x, liveMatch.y - 18);
          ctx.lineTo(liveMatch.x, liveMatch.y - 10);
          ctx.moveTo(liveMatch.x, liveMatch.y + 10);
          ctx.lineTo(liveMatch.x, liveMatch.y + 18);
          ctx.stroke();
          ctx.restore();
        }
      }

      ctx.restore(); // End sky clip

      // 17) Draw Outer Compass Bezel (Dome) or Horizon Ground & Degree Ruler (Horizon)
      if (viewMode === "dome") {
        this._drawDomeBezel(ctx, geom, facingAz);
      } else {
        this._drawHorizonFrame(ctx, geom, facingAz);
      }
    }

    _placeLabel(ctx, text, ax, ay, opts, geom, placedBoxes) {
      ctx.save();
      ctx.font = opts.font;
      ctx.textBaseline = "middle";
      const tw = ctx.measureText(text).width;
      const th = 13;
      const off = opts.offset || 6;

      let candidates;
      if (opts.mode === "center") {
        candidates = [
          { x: ax, y: ay + off, align: "center" },
          { x: ax, y: ay - off, align: "center" },
          { x: ax, y: ay, align: "center" },
          { x: ax, y: ay + off + 13, align: "center" },
          { x: ax, y: ay - off - 13, align: "center" }
        ];
      } else {
        candidates = [
          { x: ax + off, y: ay - 1, align: "left" },
          { x: ax - off, y: ay - 1, align: "right" },
          { x: ax, y: ay - off - 6, align: "center" },
          { x: ax, y: ay + off + 7, align: "center" }
        ];
      }

      const inBounds = (x1, y1, x2, y2) => {
        if (this.state.viewMode === "dome") {
          const maxR = geom.R - 6;
          const corners = [[x1, y1], [x2, y1], [x1, y2], [x2, y2]];
          return corners.every(([cx, cy]) => Math.hypot(cx - geom.cx, cy - geom.cy) <= maxR);
        }
        return (
          x1 >= geom.padL + 6 &&
          x2 <= geom.padL + geom.plotW - 6 &&
          y1 >= geom.padT + 20 &&
          y2 <= geom.horizonY - 14
        );
      };

      for (const c of candidates) {
        const x1 = c.align === "left" ? c.x : c.align === "right" ? c.x - tw : c.x - tw / 2;
        const x2 = x1 + tw;
        const y1 = c.y - th / 2;
        const y2 = c.y + th / 2;
        if (!inBounds(x1, y1, x2, y2)) continue;
        const collides = placedBoxes.some(
          (b) => !(x2 + 4 < b.x1 || x1 - 4 > b.x2 || y2 + 2 < b.y1 || y1 - 2 > b.y2)
        );
        if (collides) continue;

        placedBoxes.push({ x1, y1, x2, y2 });
        ctx.textAlign = c.align;
        ctx.strokeStyle = "rgba(6, 11, 20, 0.88)";
        ctx.lineWidth = 3;
        ctx.lineJoin = "round";
        ctx.strokeText(text, c.x, c.y);
        ctx.fillStyle = opts.color;
        ctx.fillText(text, c.x, c.y);
        ctx.restore();
        return true;
      }
      ctx.restore();
      return false;
    }

    _drawGuideLines(ctx, geom, viewMode, facingAz) {
      ctx.save();
      ctx.strokeStyle = "rgba(214, 226, 245, 0.08)";
      ctx.lineWidth = 1;

      if (viewMode === "dome") {
        // 30° and 60° altitude circles
        for (const altDeg of [30, 60]) {
          const r = geom.R * ((90 - altDeg) / 90);
          ctx.beginPath();
          ctx.arc(geom.cx, geom.cy, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Cardinal spokes
        for (let a = 0; a < 360; a += 90) {
          const theta = (a - facingAz) * DEG;
          ctx.beginPath();
          ctx.moveTo(geom.cx, geom.cy);
          ctx.lineTo(geom.cx + geom.R * Math.sin(theta), geom.cy + geom.R * Math.cos(theta));
          ctx.stroke();
        }
        // Zenith marker
        ctx.strokeStyle = "rgba(226, 184, 107, 0.32)";
        ctx.beginPath();
        ctx.moveTo(geom.cx - 5, geom.cy);
        ctx.lineTo(geom.cx + 5, geom.cy);
        ctx.moveTo(geom.cx, geom.cy - 5);
        ctx.lineTo(geom.cx, geom.cy + 5);
        ctx.stroke();
      } else {
        // Horizontal altitude lines (15°, 30°, 45°, 60°, 75°)
        for (const altDeg of [15, 30, 45, 60, 75]) {
          const y = geom.horizonY - (altDeg / 86) * geom.plotH;
          ctx.beginPath();
          ctx.moveTo(geom.padL, y);
          ctx.lineTo(geom.padL + geom.plotW, y);
          ctx.stroke();
        }
        // Vertical azimuth lines every 30°
        for (let a = 0; a < 360; a += 30) {
          const dAz = wrapAngle180(a - facingAz);
          if (Math.abs(dAz) > 75) continue;
          const x = geom.padL + ((dAz + 75) / 150) * geom.plotW;
          ctx.beginPath();
          ctx.moveTo(x, geom.padT);
          ctx.lineTo(x, geom.horizonY);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawMilkyWay(ctx, geom, lat, lon, date) {
      ctx.save();
      for (const seg of ASTRO.GALACTIC_POINTS) {
        const h = ASTRO.equatorialToHorizontal(seg.center.ra, seg.center.dec, lat, lon, date);
        if (h.alt < -4) continue;
        const p = this._project(h.alt, h.az, geom);
        if (!p.visible) continue;
        const blobR = this.state.viewMode === "dome" ? geom.R * 0.13 : 42;
        const alpha = (this.state.lightMode === "dark" ? 0.12 : 0.065) * seg.intensity;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, blobR);
        g.addColorStop(0, `rgba(165, 206, 250, ${alpha})`);
        g.addColorStop(0.55, `rgba(130, 174, 228, ${alpha * 0.45})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, blobR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawCurve(ctx, points, geom, lat, lon, date, strokeStyle, dash) {
      ctx.save();
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = 1;
      ctx.setLineDash(dash || []);
      let prev = null;
      ctx.beginPath();
      for (let i = 0; i <= points.length; i++) {
        const pt = points[i % points.length];
        const h = ASTRO.equatorialToHorizontal(pt.ra, pt.dec, lat, lon, date);
        const p = this._project(h.alt, h.az, geom);
        if (p.visible) {
          if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) < 120) {
            ctx.lineTo(p.x, p.y);
          } else {
            ctx.moveTo(p.x, p.y);
          }
          prev = p;
        } else {
          prev = null;
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    _drawAsterisms(ctx, starCoords) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.25;
      for (const ast of DATA.ASTERISMS) {
        ctx.strokeStyle = ast.color + "70";
        for (const [aId, bId] of ast.edges) {
          const a = starCoords[aId];
          const b = starCoords[bId];
          if (!a || !b || !a.visible || !b.visible) continue;
          if (Math.hypot(a.x - b.x, a.y - b.y) > 420) continue;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawDeepSkyObjects(ctx, geom, lat, lon, date, dsoLabelQueue) {
      ctx.save();
      for (const dso of DATA.DEEP_SKY_OBJECTS) {
        const h = ASTRO.equatorialToHorizontal(dso.ra, dso.dec, lat, lon, date);
        if (h.alt < 2) continue;
        const p = this._project(h.alt, h.az, geom);
        if (!p.visible) continue;

        ctx.strokeStyle = "rgba(87, 209, 159, 0.78)";
        ctx.lineWidth = 1.1;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        if (dsoLabelQueue) {
          dsoLabelQueue.push({ code: dso.code, x: p.x, y: p.y });
        }

        this.hitTargets.push({
          uid: `dso:${dso.id}`,
          type: "dso",
          constId: dso.constId,
          x: p.x,
          y: p.y,
          hitR: 12,
          priority: 2,
          nameJa: `${dso.nameJa} (${dso.code})`,
          dsoType: dso.type,
          desc: dso.desc,
          mag: dso.mag,
          alt: h.alt,
          az: h.az,
          ra: dso.ra,
          dec: dso.dec
        });
      }
      ctx.restore();
    }

    _drawPlanetsAndMoon(ctx, geom, planets, moon, sun, placedBoxes) {
      // Sun (if above horizon)
      if (sun.alt >= -1) {
        const sp = this._project(Math.max(0, sun.alt), sun.az, geom);
        if (sp.visible) {
          const g = ctx.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, 22);
          g.addColorStop(0, "#fff8d6");
          g.addColorStop(0.35, "rgba(255, 212, 110, 0.72)");
          g.addColorStop(1, "rgba(255, 180, 70, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fff7d1";
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 6.5, 0, Math.PI * 2);
          ctx.fill();
          this._placeLabel(ctx, "太陽", sp.x, sp.y, {
            font: '600 11px "Zen Kaku Gothic New", sans-serif',
            color: "#ffe596",
            offset: 10,
            mode: "point"
          }, geom, placedBoxes);
        }
      }

      // Moon with phase rendering
      if (moon.alt >= 0) {
        const mp = this._project(moon.alt, moon.az, geom);
        if (mp.visible) {
          const r = 7.5;
          const g = ctx.createRadialGradient(mp.x, mp.y, r * 0.5, mp.x, mp.y, r * 2.8);
          g.addColorStop(0, "rgba(246, 236, 198, 0.38)");
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(mp.x, mp.y, r * 2.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#222e44";
          ctx.beginPath();
          ctx.arc(mp.x, mp.y, r, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.beginPath();
          ctx.arc(mp.x, mp.y, r, 0, Math.PI * 2);
          ctx.clip();
          const waxing = moon.elongation < 180;
          ctx.fillStyle = "#f7ecc4";
          ctx.beginPath();
          ctx.arc(mp.x, mp.y, r, waxing ? -Math.PI / 2 : Math.PI / 2, waxing ? Math.PI / 2 : -Math.PI / 2);
          const k = Math.cos(moon.elongation * DEG);
          ctx.ellipse(mp.x, mp.y, Math.abs(k) * r, r, 0, waxing ? Math.PI / 2 : -Math.PI / 2, waxing ? -Math.PI / 2 : Math.PI / 2, k > 0);
          ctx.fill();
          ctx.restore();

          ctx.strokeStyle = "rgba(247, 236, 196, 0.7)";
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.arc(mp.x, mp.y, r, 0, Math.PI * 2);
          ctx.stroke();

          const shortPhase = moon.phaseName.replace(/（.*?）/g, "");
          this._placeLabel(ctx, `月 (${shortPhase})`, mp.x, mp.y, {
            font: '600 11px "Zen Kaku Gothic New", sans-serif',
            color: "#f7ecc4",
            offset: r + 5,
            mode: "point"
          }, geom, placedBoxes);

          this.hitTargets.push({
            uid: "moon",
            type: "moon",
            x: mp.x,
            y: mp.y,
            hitR: 15,
            priority: 0,
            nameJa: `月（${moon.phaseName}）`,
            mag: moon.mag,
            illumination: moon.illumination,
            ageDays: moon.ageDays,
            alt: moon.alt,
            az: moon.az,
            ra: moon.ra,
            dec: moon.dec
          });
        }
      }

      // 5 Major Planets
      for (const pl of planets) {
        if (pl.alt < 0) continue;
        const pp = this._project(pl.alt, pl.az, geom);
        if (!pp.visible) continue;

        const r = Math.max(3.6, magToRadius(pl.mag, 0.95));
        ctx.save();
        ctx.strokeStyle = pl.color;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, r + 3.2, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = pl.color;
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        this._placeLabel(ctx, pl.nameJa, pp.x, pp.y, {
          font: '700 11px "Zen Kaku Gothic New", sans-serif',
          color: pl.color,
          offset: r + 7,
          mode: "point"
        }, geom, placedBoxes);

        this.hitTargets.push({
          uid: `planet:${pl.id}`,
          type: "planet",
          x: pp.x,
          y: pp.y,
          hitR: 14,
          priority: 0,
          nameJa: pl.nameJa,
          nameEn: pl.nameEn,
          symbol: pl.symbol,
          mag: pl.mag,
          distAU: pl.distAU,
          tip: pl.tip,
          alt: pl.alt,
          az: pl.az,
          ra: pl.ra,
          dec: pl.dec
        });
      }
    }

    _drawDomeBezel(ctx, geom, facingAz) {
      ctx.save();
      // Outer brass horizon ring
      ctx.strokeStyle = "rgba(226, 184, 107, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(geom.cx, geom.cy, geom.R, 0, Math.PI * 2);
      ctx.stroke();

      // Outer subtle graduation ring
      ctx.strokeStyle = "rgba(226, 184, 107, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(geom.cx, geom.cy, geom.R + 7, 0, Math.PI * 2);
      ctx.stroke();

      // Tick marks every 15°
      for (let a = 0; a < 360; a += 15) {
        const theta = (a - facingAz) * DEG;
        const isMajor = a % 45 === 0;
        const r1 = geom.R;
        const r2 = geom.R + (isMajor ? 7 : 3.5);
        ctx.strokeStyle = isMajor ? "rgba(226, 184, 107, 0.68)" : "rgba(214, 226, 245, 0.22)";
        ctx.lineWidth = isMajor ? 1.4 : 0.8;
        ctx.beginPath();
        ctx.moveTo(geom.cx + r1 * Math.sin(theta), geom.cy + r1 * Math.cos(theta));
        ctx.lineTo(geom.cx + r2 * Math.sin(theta), geom.cy + r2 * Math.cos(theta));
        ctx.stroke();
      }

      // 8-point Japanese Compass Labels around bezel
      const dirs = [
        { az: 0,   label: "北 N",  major: true,  north: true },
        { az: 45,  label: "北東",  major: false },
        { az: 90,  label: "東 E",  major: true },
        { az: 135, label: "南東",  major: false },
        { az: 180, label: "南 S",  major: true },
        { az: 225, label: "南西",  major: false },
        { az: 270, label: "西 W",  major: true },
        { az: 315, label: "北西",  major: false }
      ];

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const d of dirs) {
        const theta = (d.az - facingAz) * DEG;
        const lr = geom.R + 22;
        const lx = geom.cx + lr * Math.sin(theta);
        const ly = geom.cy + lr * Math.cos(theta);
        ctx.font = d.major
          ? '700 12px "Zen Kaku Gothic New", sans-serif'
          : '500 10px "Zen Kaku Gothic New", sans-serif';
        ctx.fillStyle = d.north ? "#e8825b" : (d.major ? "#e2b86b" : "rgba(165, 184, 210, 0.72)");
        ctx.fillText(d.label, lx, ly);
      }

      // Bottom "Facing" indicator chevron
      const by = geom.cy + geom.R + 36;
      if (by < geom.cssH - 2) {
        ctx.font = '500 10.5px "Zen Kaku Gothic New", sans-serif';
        ctx.fillStyle = "rgba(180, 198, 222, 0.85)";
        ctx.fillText(`▲ 正面：${ASTRO.azimuthToCompass16(facingAz)} (${facingAz}°) — ドラッグで回転`, geom.cx, Math.min(geom.cssH - 9, by));
      }
      ctx.restore();
    }

    _drawHorizonFrame(ctx, geom, facingAz) {
      ctx.save();
      // Subtle Japanese mountain silhouette below horizon
      ctx.fillStyle = "#0a111f";
      ctx.fillRect(geom.padL, geom.horizonY, geom.plotW, geom.padB);

      ctx.fillStyle = "#0e1729";
      ctx.beginPath();
      ctx.moveTo(geom.padL, geom.horizonY);
      const steps = 40;
      for (let i = 0; i <= steps; i++) {
        const frac = i / steps;
        const azHere = (facingAz - 75 + frac * 150) * DEG;
        const h = 4 + 6 * Math.abs(Math.sin(azHere * 3.1)) + 3 * Math.cos(azHere * 7.3);
        ctx.lineTo(geom.padL + frac * geom.plotW, geom.horizonY - h);
      }
      ctx.lineTo(geom.padL + geom.plotW, geom.horizonY);
      ctx.closePath();
      ctx.fill();

      // Horizon Brass Line
      ctx.strokeStyle = "rgba(226, 184, 107, 0.6)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(geom.padL, geom.horizonY);
      ctx.lineTo(geom.padL + geom.plotW, geom.horizonY);
      ctx.stroke();

      // Left Altitude Axis (degrees + こぶし guide)
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.fillStyle = "rgba(164, 182, 206, 0.8)";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (const altDeg of [0, 15, 30, 45, 60, 75]) {
        const y = geom.horizonY - (altDeg / 86) * geom.plotH;
        ctx.fillText(`${altDeg}°`, geom.padL - 8, y);
      }
      ctx.font = '500 9.5px "Zen Kaku Gothic New", sans-serif';
      ctx.fillStyle = "rgba(226, 184, 107, 0.72)";
      ctx.textAlign = "left";
      ctx.fillText("高度（こぶし1個 ≒ 10°）", geom.padL + 8, geom.padT + 14);

      // Compass labels along horizon ruler
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const rulerDirs = [
        [0, "北 N"], [45, "北東"], [90, "東 E"], [135, "南東"],
        [180, "南 S"], [225, "南西"], [270, "西 W"], [315, "北西"]
      ];
      for (const [azVal, lbl] of rulerDirs) {
        const dAz = wrapAngle180(azVal - facingAz);
        if (Math.abs(dAz) > 74) continue;
        const x = geom.padL + ((dAz + 75) / 150) * geom.plotW;
        const isMain = azVal % 90 === 0;
        ctx.strokeStyle = isMain ? "#e2b86b" : "rgba(165, 184, 210, 0.45)";
        ctx.beginPath();
        ctx.moveTo(x, geom.horizonY);
        ctx.lineTo(x, geom.horizonY + (isMain ? 7 : 4));
        ctx.stroke();

        ctx.font = isMain
          ? '700 12px "Zen Kaku Gothic New", sans-serif'
          : '500 10.5px "Zen Kaku Gothic New", sans-serif';
        ctx.fillStyle = azVal === 0 ? "#e8825b" : (isMain ? "#e2b86b" : "rgba(176, 194, 218, 0.82)");
        ctx.fillText(lbl, x, geom.horizonY + 10);
      }

      // Bottom drag hint
      ctx.font = '500 10.5px "Zen Kaku Gothic New", sans-serif';
      ctx.fillStyle = "rgba(154, 168, 190, 0.8)";
      ctx.fillText(`正面：${ASTRO.azimuthToCompass16(facingAz)} (${facingAz}°) — 左右ドラッグで360°見渡せます`, geom.padL + geom.plotW / 2, geom.cssH - 16);
      ctx.restore();
    }
  }

  global.SKY_MAP = {
    LiveSkyMap,
    renderConstellationChart
  };
})(window);
