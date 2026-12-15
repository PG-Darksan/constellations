/* ==========================================================================
   星空・星座アトラス — Main Application Controller & Live Visitor Counter
   ========================================================================== */

(function () {
  "use strict";

  const ASTRO = window.ASTRO;
  const DATA = window.SKY_DATA;
  const VIDEOS = window.SKY_VIDEOS || { CATEGORIES: [], VIDEOS: [], VIDEO_BY_ID: {}, VIDEO_BY_TARGET: {} };
  const SKY_MAP = window.SKY_MAP;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function getVideoById(id) {
    return (VIDEOS.VIDEO_BY_ID && VIDEOS.VIDEO_BY_ID[id]) || null;
  }

  function getVideoByTarget(targetType, targetId) {
    return (VIDEOS.VIDEO_BY_TARGET && VIDEOS.VIDEO_BY_TARGET[`${targetType}:${targetId}`]) || null;
  }

  function formatVideoDur(sec) {
    const s = Math.round(Number(sec) || 0);
    const mm = Math.floor(s / 60);
    const ss = s % 60;
    return mm > 0 ? `${mm}:${String(ss).padStart(2, "0")}` : `0:${String(ss).padStart(2, "0")}`;
  }

  function pauseOtherVideos(exceptEl) {
    $$("video").forEach((v) => {
      if (v !== exceptEl && !v.paused) {
        try {
          v.pause();
        } catch (_) {}
      }
    });
  }

  // Storage & Visitor Counter Config (Abacus API)
  const VISITOR_API_BASE = "https://abacus.jasoncameron.dev";
  const VISITOR_NAMESPACE = "constellations-atlas-pg-darksan";
  const VISITOR_KEY = "visitors";
  const VISITOR_DAY_STORAGE = "const-atlas.visitor-day.v1";
  const VISITOR_LAST_COUNT_STORAGE = "const-atlas.visitor-last.v1";
  const PERSONAL_VISIT_STORAGE = "const-atlas.personal-visits.v1";
  const SESSION_VISIT_FLAG = "const-atlas.session-counted.v1";
  const THEME_STORAGE = "const-atlas.theme.v1";

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ------------------------------------------------------------------------
     Shared Application State
     ------------------------------------------------------------------------ */
  const appState = {
    lat: 35.6762,
    lon: 139.6503,
    locationId: "tokyo",
    locationLabel: "東京",
    date: new Date(),
    isRealtime: true,
    liveTab: "stars",      // "stars" | "consts" | "planets"
    constFilter: "all",
    constQuery: "",
    selectedMonth: ASTRO.getJSTParts(new Date()).month,
    activeDetailConstId: null,
    videoCategory: "all",
    videoQuery: "",
    videoVisibleCount: 16,
    activeTheaterVideoId: (VIDEOS.VIDEOS && VIDEOS.VIDEOS[0] && VIDEOS.VIDEOS[0].id) || "overview-japan-sky",
    theaterAutoplay: true,
    theaterSpeed: 1.0,
    activeModalVideoId: null
  };

  let skyMap = null;
  let realtimeTimer = null;

  /* ------------------------------------------------------------------------
     Theme Toggle (Night Observatory Default / Daylight Atlas Optional)
     ------------------------------------------------------------------------ */
  function initTheme() {
    const btn = $("#theme-toggle-btn");
    const sunIcon = $("#icon-sun");
    const moonIcon = $("#icon-moon");

    function applyTheme(theme) {
      const isLight = theme === "light";
      document.documentElement.setAttribute("data-theme", isLight ? "light" : "dark");
      if (sunIcon) sunIcon.hidden = isLight;
      if (moonIcon) moonIcon.hidden = !isLight;
      try {
        window.localStorage.setItem(THEME_STORAGE, isLight ? "light" : "dark");
      } catch (_) {}
    }

    let saved = "dark";
    try {
      saved = window.localStorage.getItem(THEME_STORAGE) || "dark";
    } catch (_) {}
    applyTheme(saved);

    if (btn) {
      btn.addEventListener("click", () => {
        const cur = document.documentElement.getAttribute("data-theme");
        applyTheme(cur === "light" ? "dark" : "light");
      });
    }
  }

  /* ------------------------------------------------------------------------
     Live Sky Map Controller & Real-Time Astronomy Updates
     ------------------------------------------------------------------------ */
  function syncControlsFromState() {
    const p = ASTRO.getJSTParts(appState.date);
    const dateInput = $("#date-input");
    const slider = $("#time-slider");
    const timeReadout = $("#time-readout");
    const playBtn = $("#live-play-btn");
    const coordsEl = $("#coords-readout");
    const locTag = $("#inspector-location-tag");

    if (dateInput) dateInput.value = ASTRO.formatJSTDateISO(appState.date);
    if (slider) slider.value = String(p.hour * 60 + p.minute);
    if (timeReadout) timeReadout.textContent = ASTRO.formatJSTFull(appState.date);
    if (playBtn) {
      playBtn.textContent = appState.isRealtime ? "リアルタイム追従中" : "現在時刻に戻す";
      playBtn.classList.toggle("btn-primary", !appState.isRealtime);
      playBtn.classList.toggle("btn-secondary", appState.isRealtime);
    }
    if (coordsEl) {
      coordsEl.textContent = `${appState.lat.toFixed(2)}°N, ${appState.lon.toFixed(2)}°E`;
    }
    if (locTag) {
      locTag.textContent = appState.locationLabel;
    }
  }

  function updateSkyConditionAndSummary() {
    const { lat, lon, date } = appState;
    const sun = ASTRO.getSunPosition(date, lat, lon);
    const moon = ASTRO.getMoonPosition(date, lat, lon);
    const cond = ASTRO.getSkyCondition(sun.alt);

    const bar = $("#sky-condition-bar");
    const pill = $("#sky-cond-pill");
    const text = $("#sky-cond-text");
    const tonightBtn = $("#cond-tonight-btn");

    if (bar) bar.classList.toggle("is-day", cond.code === "day");
    if (pill) {
      pill.textContent = cond.label;
      pill.className = "status-pill";
      if (cond.code === "day") pill.classList.add("is-day");
      else if (cond.code !== "night") pill.classList.add("is-twilight");
    }
    if (text) {
      text.textContent = `${appState.locationLabel}（${ASTRO.formatJSTTime(date)} JST）：${cond.note}`;
    }
    if (tonightBtn) {
      tonightBtn.hidden = cond.code !== "day";
    }

    // Compute visible constellations & meridian constellation
    let visibleCount = 0;
    let bestMeridian = null;
    let bestMeridianScore = Infinity;

    for (const c of DATA.CONSTELLATIONS) {
      const h = ASTRO.equatorialToHorizontal(c.center.ra, c.center.dec, lat, lon, date);
      if (h.alt >= 5) {
        visibleCount++;
        // Closest to South meridian (az=180) and reasonably high
        const dSouth = Math.abs(((h.az - 180 + 540) % 360) - 180);
        if (h.alt >= 15 && dSouth < bestMeridianScore) {
          bestMeridianScore = dSouth;
          bestMeridian = c;
        }
      }
    }

    const visEl = $("#summary-visible-const");
    const moonEl = $("#summary-moon-phase");
    const merEl = $("#summary-meridian-const");
    if (visEl) visEl.textContent = `${visibleCount} / ${DATA.CONSTELLATIONS.length}`;
    if (moonEl) {
      const shortPhase = moon.phaseName.replace(/（.*?）/g, "");
      const moonAltTxt = moon.alt >= 0 ? `高度${Math.round(moon.alt)}°` : "地平線下";
      moonEl.innerHTML = `${escapeHtml(shortPhase)} <span class="mono" style="font-size:0.74rem;font-weight:500;color:var(--text-muted);display:block;">月齢 ${moon.ageDays.toFixed(1)}</span>`;
      moonEl.title = `${moon.phaseName}・月齢 ${moon.ageDays.toFixed(1)}・輝面比 ${Math.round(moon.illumination * 100)}%・${moonAltTxt}`;
    }
    if (merEl) {
      merEl.textContent = bestMeridian ? bestMeridian.nameJa.replace(/（.*?）/g, "") : "—";
    }
  }

  function renderInspector(target) {
    const box = $("#sky-inspector");
    if (!box) return;
    if (!target) {
      box.innerHTML = `<p class="inspector-empty">星空マップの星・惑星・月・星座名をクリックするか下の一覧から選ぶと、見る方角と高さ（こぶしの目安）を表示</p>`;
      return;
    }

    const dir16 = ASTRO.azimuthToCompass16(target.az);
    const altRounded = Math.round(target.alt);
    const fistText = ASTRO.altitudeToFistText(target.alt);
    const rts = ASTRO.getRiseTransitSet(target.ra, target.dec, appState.lat, appState.lon, appState.date);

    let subtitle = "";
    let extraNote = "";
    let actionBtn = "";
    let videoObj = null;

    if (target.type === "star") {
      subtitle = `${target.constNameJa} · ${target.bayer || ""} · ${target.mag.toFixed(2)}等星`;
      extraNote = `距離：約${target.distLy.toLocaleString("ja-JP")}光年 ／ 見る高さの目安：${fistText}`;
      const rawStarId = target.uid && target.uid.startsWith("star:") ? target.uid.slice(5) : target.id;
      videoObj = getVideoByTarget("star", rawStarId) || (target.constId ? getVideoByTarget("constellation", target.constId) : null);
      if (target.constId) {
        actionBtn = `<button type="button" class="btn btn-secondary btn-xs" id="inspector-open-const-btn" data-const-id="${escapeHtml(target.constId)}">${escapeHtml(target.constNameJa.replace(/（.*?）/g, ""))}の詳しい見つけ方</button>`;
      }
    } else if (target.type === "constellation") {
      const c = target.data;
      subtitle = `${c.nameEn} · ${c.seasonLabel} · 見頃：${c.bestMonthsText}`;
      extraNote = `${c.highlight}（${fistText}）`;
      videoObj = getVideoByTarget("constellation", c.id);
      actionBtn = `<button type="button" class="btn btn-primary btn-xs" id="inspector-open-const-btn" data-const-id="${escapeHtml(c.id)}">詳しい星図・見つけ方を開く</button>`;
    } else if (target.type === "planet") {
      subtitle = `太陽系の惑星 (${target.nameEn}) · 約${target.mag}等 · 地球から${target.distAU} AU`;
      extraNote = `${target.tip}（${fistText}）`;
      videoObj = getVideoByTarget("solar", target.id);
    } else if (target.type === "moon") {
      subtitle = `月齢 ${target.ageDays.toFixed(1)} · 輝面比 ${Math.round(target.illumination * 100)}%`;
      extraNote = `現在の高さの目安：${fistText}`;
      videoObj = getVideoByTarget("solar", "moon");
    } else if (target.type === "dso") {
      subtitle = `${target.dsoType} · ${target.mag}等`;
      extraNote = `${target.desc}（${fistText}）`;
      const rawDsoId = target.uid && target.uid.startsWith("dso:") ? target.uid.slice(4) : target.id;
      videoObj = getVideoByTarget("dso", rawDsoId) || (target.constId ? getVideoByTarget("constellation", target.constId) : null);
      if (target.constId) {
        actionBtn = `<button type="button" class="btn btn-secondary btn-xs" id="inspector-open-const-btn" data-const-id="${escapeHtml(target.constId)}">所属星座の解説を見る</button>`;
      }
    }

    const videoBtn = videoObj
      ? `<button type="button" class="btn btn-secondary btn-xs" data-play-video="${escapeHtml(videoObj.id)}">▶ 解説動画を見る</button>`
      : "";
    const actionsRow = actionBtn || videoBtn
      ? `<div class="inspector-actions-row">${actionBtn}${videoBtn}</div>`
      : "";

    box.innerHTML = `
      <div class="inspector-head">
        <h3 class="inspector-name">${escapeHtml(target.nameJa)}</h3>
        <span class="live-dir-badge">${escapeHtml(dir16)} · 高度 ${altRounded}°</span>
      </div>
      <div style="font-size:0.79rem;color:var(--text-muted);">${escapeHtml(subtitle)}</div>
      <div class="inspector-meta">
        <div class="inspector-stat">
          <span class="inspector-stat-label">方位角 / 方角</span>
          <span class="inspector-stat-val mono">${Math.round(target.az)}° (${escapeHtml(dir16)})</span>
        </div>
        <div class="inspector-stat">
          <span class="inspector-stat-label">高度（地平線から）</span>
          <span class="inspector-stat-val mono">${altRounded >= 0 ? `+${altRounded}°` : `${altRounded}° (沈下中)`}</span>
        </div>
        <div class="inspector-stat">
          <span class="inspector-stat-label">本日の出 / 入り</span>
          <span class="inspector-stat-val mono">${escapeHtml(rts.riseStr)} / ${escapeHtml(rts.setStr)}</span>
        </div>
        <div class="inspector-stat">
          <span class="inspector-stat-label">南中時刻 (最高高度)</span>
          <span class="inspector-stat-val mono">${escapeHtml(rts.transitStr)} (${rts.maxAlt}°)</span>
        </div>
      </div>
      <div style="font-size:0.81rem;color:var(--text-secondary);">${escapeHtml(extraNote)}</div>
      ${actionsRow}
    `;

    const openBtn = $("#inspector-open-const-btn", box);
    if (openBtn) {
      openBtn.addEventListener("click", () => {
        openConstellationDetail(openBtn.getAttribute("data-const-id"));
      });
    }
  }

  function renderLiveSidebarList() {
    const listEl = $("#live-list");
    const countEl = $("#live-list-count");
    if (!listEl) return;

    const { lat, lon, date, liveTab } = appState;

    if (liveTab === "stars") {
      const visibleStars = [];
      for (const s of DATA.ALL_NAMED_STARS) {
        if (s.mag > 2.65) continue;
        const h = ASTRO.equatorialToHorizontal(s.ra, s.dec, lat, lon, date);
        if (h.alt >= 1) {
          visibleStars.push({ ...s, alt: h.alt, az: h.az });
        }
      }
      visibleStars.sort((a, b) => a.mag - b.mag);
      if (countEl) countEl.textContent = `${visibleStars.length}個の明るい星`;

      if (!visibleStars.length) {
        listEl.innerHTML = `<li class="inspector-empty" style="padding:12px;">地平線上に明るい星が無い</li>`;
        return;
      }

      listEl.innerHTML = visibleStars
        .slice(0, 26)
        .map((st) => {
          const dir = ASTRO.azimuthToCompass16(st.az);
          const shortConst = st.constNameJa.replace(/（.*?）/g, "");
          const hasVid = Boolean(getVideoByTarget("star", st.id));
          return `
            <li class="live-item" data-pick-type="star" data-pick-id="${escapeHtml(st.id)}">
              <div class="live-item-main">
                <div class="live-item-title">
                  <span class="star-dot" style="background:${escapeHtml(st.color)};"></span>
                  <span>${escapeHtml(st.nameJa)}</span>
                  ${hasVid ? `<span class="live-video-badge">▶ 動画</span>` : ""}
                </div>
                <div class="live-item-sub">${escapeHtml(shortConst)} · ${st.mag.toFixed(2)}等 · ${st.distLy}光年</div>
              </div>
              <div class="live-item-pos">
                <span class="live-dir-badge">${escapeHtml(dir)}</span>
                <span class="live-alt-text">高度 ${Math.round(st.alt)}°</span>
              </div>
            </li>
          `;
        })
        .join("");

      $$(".live-item", listEl).forEach((el) => {
        el.addEventListener("click", () => {
          const sid = el.getAttribute("data-pick-id");
          const st = DATA.STAR_BY_ID[sid];
          if (!st) return;
          const h = ASTRO.equatorialToHorizontal(st.ra, st.dec, lat, lon, date);
          const target = {
            uid: `star:${st.id}`,
            type: "star",
            constId: st.constId,
            nameJa: st.nameJa,
            bayer: st.bayer,
            constNameJa: st.constNameJa,
            mag: st.mag,
            spec: st.spec,
            distLy: st.distLy,
            alt: h.alt,
            az: h.az,
            ra: st.ra,
            dec: st.dec
          };
          skyMap.setState({ selectedTarget: target, highlightConstId: st.constId, facingAz: Math.round(h.az) });
          updateFacingButtons(Math.round(h.az));
          renderInspector(target);
        });
      });
    } else if (liveTab === "consts") {
      const visibleConsts = [];
      for (const c of DATA.CONSTELLATIONS) {
        const h = ASTRO.equatorialToHorizontal(c.center.ra, c.center.dec, lat, lon, date);
        if (h.alt >= 3) {
          visibleConsts.push({ c, alt: h.alt, az: h.az });
        }
      }
      visibleConsts.sort((a, b) => b.alt - a.alt);
      if (countEl) countEl.textContent = `${visibleConsts.length}星座が上昇中`;

      listEl.innerHTML = visibleConsts
        .map(({ c, alt, az }) => {
          const dir = ASTRO.azimuthToCompass16(az);
          const hasVid = Boolean(getVideoByTarget("constellation", c.id));
          return `
            <li class="live-item" data-pick-const="${escapeHtml(c.id)}">
              <div class="live-item-main">
                <div class="live-item-title">
                  <span>${escapeHtml(c.nameJa)}</span>
                  ${hasVid ? `<span class="live-video-badge">▶ 動画</span>` : ""}
                </div>
                <div class="live-item-sub">${escapeHtml(c.seasonLabel)} · ${escapeHtml(c.bestMonthsText)}</div>
              </div>
              <div class="live-item-pos">
                <span class="live-dir-badge">${escapeHtml(dir)}</span>
                <span class="live-alt-text">高度 ${Math.round(alt)}°</span>
              </div>
            </li>
          `;
        })
        .join("");

      $$(".live-item", listEl).forEach((el) => {
        el.addEventListener("click", () => {
          const cid = el.getAttribute("data-pick-const");
          const c = DATA.CONSTELLATIONS.find((x) => x.id === cid);
          if (!c) return;
          const h = ASTRO.equatorialToHorizontal(c.center.ra, c.center.dec, lat, lon, date);
          const target = {
            uid: `const:${c.id}`,
            type: "constellation",
            constId: c.id,
            nameJa: c.nameJa,
            nameEn: c.nameEn,
            alt: h.alt,
            az: h.az,
            ra: c.center.ra,
            dec: c.center.dec,
            data: c
          };
          skyMap.setState({ selectedTarget: target });
          skyMap.pulseConstellation(c.id);
          updateFacingButtons(Math.round(h.az));
          renderInspector(target);
        });
      });
    } else if (liveTab === "planets") {
      const moon = ASTRO.getMoonPosition(date, lat, lon);
      const planets = ASTRO.getPlanets(date, lat, lon);
      const items = [moon, ...planets];
      const upCount = items.filter((x) => x.alt >= 0).length;
      if (countEl) countEl.textContent = `${upCount}天体が地平線上`;

      listEl.innerHTML = items
        .map((obj) => {
          const isUp = obj.alt >= 0;
          const dir = ASTRO.azimuthToCompass16(obj.az);
          const rts = ASTRO.getRiseTransitSet(obj.ra, obj.dec, lat, lon, date);
          const sub =
            obj.type === "moon"
              ? `${obj.phaseName}・月齢 ${obj.ageDays.toFixed(1)}（出 ${rts.riseStr} / 入 ${rts.setStr}）`
              : `${obj.mag}等・地球から${obj.distAU}AU（出 ${rts.riseStr} / 南中 ${rts.transitStr}）`;
          const dotColor = obj.type === "moon" ? "#f7ecc4" : obj.color;
          const hasVid = Boolean(getVideoByTarget("solar", obj.id));
          return `
            <li class="live-item" data-pick-solar="${escapeHtml(obj.id)}">
              <div class="live-item-main">
                <div class="live-item-title">
                  <span class="star-dot" style="background:${dotColor};"></span>
                  <span>${escapeHtml(obj.nameJa)}</span>
                  ${hasVid ? `<span class="live-video-badge">▶ 動画</span>` : ""}
                </div>
                <div class="live-item-sub">${escapeHtml(sub)}</div>
              </div>
              <div class="live-item-pos">
                ${
                  isUp
                    ? `<span class="live-dir-badge">${escapeHtml(dir)}</span><span class="live-alt-text">高度 ${Math.round(obj.alt)}°</span>`
                    : `<span class="live-alt-text" style="color:var(--text-muted);">地平線下</span><span class="live-alt-text">出 ${escapeHtml(rts.riseStr)}</span>`
                }
              </div>
            </li>
          `;
        })
        .join("");

      $$(".live-item", listEl).forEach((el) => {
        el.addEventListener("click", () => {
          const id = el.getAttribute("data-pick-solar");
          const obj = items.find((x) => x.id === id);
          if (!obj) return;
          const target =
            obj.type === "moon"
              ? { uid: "moon", ...obj, nameJa: `月（${obj.phaseName}）` }
              : { uid: `planet:${obj.id}`, ...obj };
          if (obj.alt >= 0) {
            skyMap.setState({ selectedTarget: target, facingAz: Math.round(obj.az) });
            updateFacingButtons(Math.round(obj.az));
          }
          renderInspector(target);
        });
      });
    }
  }

  function updateFacingButtons(az) {
    const norm = ((az % 360) + 360) % 360;
    $$("[data-facing]").forEach((btn) => {
      const targetAz = Number(btn.getAttribute("data-facing"));
      const diff = Math.abs(((norm - targetAz + 540) % 360) - 180);
      btn.classList.toggle("is-active", diff <= 25);
    });
  }

  function refreshAllSkyViews() {
    syncControlsFromState();
    updateSkyConditionAndSummary();
    if (skyMap) {
      skyMap.setState({
        lat: appState.lat,
        lon: appState.lon,
        locationName: appState.locationLabel,
        date: appState.date
      });
    }
    renderLiveSidebarList();
    updateConstellationCardBadges();
  }

  function setManualDate(newDate) {
    appState.isRealtime = false;
    appState.date = newDate;
    refreshAllSkyViews();
  }

  function setPresetJSTHour(hour, minute) {
    const p = ASTRO.getJSTParts(appState.date);
    setManualDate(ASTRO.dateFromJST(p.year, p.month, p.day, hour, minute || 0));
  }

  function requestUserGeolocation() {
    const gpsBtn = $("#gps-btn");
    const heroBtn = $("#hero-gps-btn");
    if (!navigator.geolocation) {
      window.alert("このブラウザは位置情報（GPS）の取得に非対応。都市の一覧から日本の地点を選択");
      return;
    }
    if (gpsBtn) gpsBtn.textContent = "取得中...";
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const nearest = ASTRO.findNearestJapanLocation(lat, lon);
        appState.lat = lat;
        appState.lon = lon;
        appState.locationId = "gps";
        const inJapan = lat >= 20 && lat <= 46 && lon >= 122 && lon <= 154;
        appState.locationLabel = inJapan ? `現在地（${nearest.name}付近）` : `現在地 (${lat.toFixed(1)}°N)`;

        const select = $("#location-select");
        if (select) {
          let opt = select.querySelector('option[value="gps"]');
          if (!opt) {
            opt = document.createElement("option");
            opt.value = "gps";
            select.prepend(opt);
          }
          opt.textContent = appState.locationLabel;
          select.value = "gps";
        }
        if (gpsBtn) gpsBtn.textContent = "現在地 (GPS)";
        refreshAllSkyViews();
        const liveSec = $("#live-sky");
        if (liveSec && document.activeElement === heroBtn) {
          liveSec.scrollIntoView({ behavior: "smooth" });
        }
      },
      () => {
        if (gpsBtn) gpsBtn.textContent = "現在地 (GPS)";
        window.alert("現在地の取得が許可されなかった。「日本の地点」から最寄りの都市を選択");
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  function initLiveSkySection() {
    // Populate Japan locations select
    const select = $("#location-select");
    if (select) {
      select.innerHTML = ASTRO.JAPAN_LOCATIONS.map(
        (loc) =>
          `<option value="${loc.id}" ${loc.id === "tokyo" ? "selected" : ""}>${loc.name}（${loc.pref}）</option>`
      ).join("");

      select.addEventListener("change", () => {
        const chosen = ASTRO.JAPAN_LOCATIONS.find((l) => l.id === select.value);
        if (!chosen) return;
        appState.lat = chosen.lat;
        appState.lon = chosen.lon;
        appState.locationId = chosen.id;
        appState.locationLabel = chosen.name;
        refreshAllSkyViews();
      });
    }

    // Create interactive SkyMap canvas
    const canvas = $("#live-sky-canvas");
    skyMap = new SKY_MAP.LiveSkyMap(canvas, {
      onSelectTarget: (hit) => {
        renderInspector(hit);
      },
      onFacingChange: (az) => {
        updateFacingButtons(az);
      }
    });

    // GPS buttons
    $("#gps-btn")?.addEventListener("click", requestUserGeolocation);
    $("#hero-gps-btn")?.addEventListener("click", requestUserGeolocation);

    // Date picker
    $("#date-input")?.addEventListener("change", (e) => {
      const val = e.target.value;
      if (!val) return;
      const [y, m, d] = val.split("-").map(Number);
      const p = ASTRO.getJSTParts(appState.date);
      if (y && m && d) {
        setManualDate(ASTRO.dateFromJST(y, m, d, p.hour, p.minute));
      }
    });

    // Time presets
    $("#preset-now-btn")?.addEventListener("click", () => {
      appState.isRealtime = true;
      appState.date = new Date();
      refreshAllSkyViews();
    });
    $("#preset-tonight-btn")?.addEventListener("click", () => setPresetJSTHour(21, 0));
    $("#cond-tonight-btn")?.addEventListener("click", () => setPresetJSTHour(21, 0));
    $("#preset-midnight-btn")?.addEventListener("click", () => setPresetJSTHour(0, 0));
    $("#preset-dawn-btn")?.addEventListener("click", () => setPresetJSTHour(4, 0));

    // Time slider (0..1439 minutes in JST of currently selected date)
    $("#time-slider")?.addEventListener("input", (e) => {
      const mins = Number(e.target.value);
      const hh = Math.floor(mins / 60);
      const mm = mins % 60;
      const p = ASTRO.getJSTParts(appState.date);
      setManualDate(ASTRO.dateFromJST(p.year, p.month, p.day, hh, mm));
    });

    // Live realtime toggle
    $("#live-play-btn")?.addEventListener("click", () => {
      appState.isRealtime = true;
      appState.date = new Date();
      refreshAllSkyViews();
    });

    // View mode switch (Dome vs Horizon)
    const domeBtn = $("#mode-dome-btn");
    const horizonBtn = $("#mode-horizon-btn");
    const wrap = $("#sky-canvas-wrap");
    function setViewMode(mode) {
      domeBtn?.classList.toggle("is-active", mode === "dome");
      domeBtn?.setAttribute("aria-selected", String(mode === "dome"));
      horizonBtn?.classList.toggle("is-active", mode === "horizon");
      horizonBtn?.setAttribute("aria-selected", String(mode === "horizon"));
      wrap?.classList.toggle("is-horizon", mode === "horizon");
      skyMap.setState({ viewMode: mode });
    }
    domeBtn?.addEventListener("click", () => setViewMode("dome"));
    horizonBtn?.addEventListener("click", () => setViewMode("horizon"));

    // Compass facing quick buttons
    $$("[data-facing]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const az = Number(btn.getAttribute("data-facing"));
        updateFacingButtons(az);
        skyMap.setState({ facingAz: az });
      });
    });

    // Light pollution filter
    $("#light-mode-select")?.addEventListener("change", (e) => {
      skyMap.setState({ lightMode: e.target.value });
    });

    // Layer toggles
    const toggleBindings = [
      ["#toggle-lines", "showLines"],
      ["#toggle-const-names", "showConstNames"],
      ["#toggle-star-names", "showStarNames"],
      ["#toggle-asterisms", "showAsterisms"],
      ["#toggle-milkyway", "showMilkyWay"],
      ["#toggle-planets", "showPlanets"],
      ["#toggle-dso", "showDSO"],
      ["#toggle-grid", "showGrid"]
    ];
    for (const [sel, key] of toggleBindings) {
      const cb = $(sel);
      if (cb) {
        cb.addEventListener("change", () => {
          skyMap.setState({ [key]: cb.checked });
        });
      }
    }

    // Sidebar Tabs
    $$("[data-live-tab]").forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => {
        appState.liveTab = tabBtn.getAttribute("data-live-tab");
        $$("[data-live-tab]").forEach((b) => b.classList.toggle("is-active", b === tabBtn));
        renderLiveSidebarList();
      });
    });

    // Resize redraw
    let resizeTimer = 0;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (skyMap) skyMap.render();
      }, 120);
    });

    // Tick every 15s when realtime mode is active
    realtimeTimer = window.setInterval(() => {
      if (appState.isRealtime) {
        appState.date = new Date();
        refreshAllSkyViews();
      }
    }, 15000);

    refreshAllSkyViews();
  }

  /* ------------------------------------------------------------------------
     Jump to Live Sky Map focused on a specific constellation
     ------------------------------------------------------------------------ */
  function jumpToSkyMapForConstellation(constId) {
    const c = DATA.CONSTELLATIONS.find((x) => x.id === constId);
    if (!c) return;

    // Special latitude helper for Southern Cross (Crux) if user is in Honshu
    if (c.id === "cru" && appState.lat > 28) {
      const ishigaki = ASTRO.JAPAN_LOCATIONS.find((l) => l.id === "ishigaki");
      if (ishigaki) {
        appState.lat = ishigaki.lat;
        appState.lon = ishigaki.lon;
        appState.locationId = ishigaki.id;
        appState.locationLabel = ishigaki.name;
        const select = $("#location-select");
        if (select) select.value = "ishigaki";
      }
    }

    let h = ASTRO.equatorialToHorizontal(c.center.ra, c.center.dec, appState.lat, appState.lon, appState.date);
    const sun = ASTRO.getSunPosition(appState.date, appState.lat, appState.lon);

    // If constellation is below horizon or it's daytime, shift to its prime viewing month at 21:00 JST!
    if (h.alt < 4 || sun.alt > -4) {
      const p = ASTRO.getJSTParts(appState.date);
      const primeMonth = c.bestMonths[Math.floor(c.bestMonths.length / 2)] || p.month;
      appState.isRealtime = false;
      appState.date = ASTRO.dateFromJST(p.year, primeMonth, 15, 21, 0);
      h = ASTRO.equatorialToHorizontal(c.center.ra, c.center.dec, appState.lat, appState.lon, appState.date);
    }

    refreshAllSkyViews();
    const target = {
      uid: `const:${c.id}`,
      type: "constellation",
      constId: c.id,
      nameJa: c.nameJa,
      nameEn: c.nameEn,
      alt: h.alt,
      az: h.az,
      ra: c.center.ra,
      dec: c.center.dec,
      data: c
    };
    skyMap.setState({ selectedTarget: target });
    skyMap.pulseConstellation(c.id);
    updateFacingButtons(Math.round(h.az));
    renderInspector(target);

    $("#live-sky")?.scrollIntoView({ behavior: "smooth" });
  }

  /* ------------------------------------------------------------------------
     Section 2: Constellation Encyclopedia Cards & Detail Modal
     ------------------------------------------------------------------------ */
  function getLiveConstStatus(c) {
    const h = ASTRO.equatorialToHorizontal(c.center.ra, c.center.dec, appState.lat, appState.lon, appState.date);
    const rts = ASTRO.getRiseTransitSet(c.center.ra, c.center.dec, appState.lat, appState.lon, appState.date);
    if (rts.status === "never") {
      return { visible: false, text: `${appState.locationLabel}では見えない`, alt: h.alt, az: h.az };
    }
    if (h.alt >= 5) {
      const dir = ASTRO.azimuthToCompass8(h.az);
      return { visible: true, text: `いま見えている · ${dir} ${Math.round(h.alt)}°`, alt: h.alt, az: h.az };
    }
    return { visible: false, text: `地平線下（出 ${rts.riseStr}）`, alt: h.alt, az: h.az };
  }

  function matchesConstFilter(c) {
    const f = appState.constFilter;
    if (f === "visible-now") {
      if (!getLiveConstStatus(c).visible) return false;
    } else if (f === "zodiac") {
      if (!c.zodiac) return false;
    } else if (f === "easy") {
      if (c.difficulty > 1) return false;
    } else if (f !== "all") {
      if (c.season !== f) return false;
    }

    const q = appState.constQuery.trim().toLowerCase();
    if (q) {
      const starText = c.stars.map((s) => `${s[5]} ${s[6]}`).join(" ");
      const hay = `${c.nameJa} ${c.nameEn} ${c.abbr} ${c.seasonLabel} ${c.highlight} ${c.bestMonthsText} ${c.directionSummary} ${starText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function renderConstellationGrid() {
    const grid = $("#constellation-grid");
    const countEl = $("#const-count-readout");
    if (!grid) return;

    const filtered = DATA.CONSTELLATIONS.filter(matchesConstFilter);
    if (countEl) {
      countEl.textContent = `${filtered.length} / ${DATA.CONSTELLATIONS.length} 星座を表示中`;
    }

    if (!filtered.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;padding:32px;text-align:center;color:var(--text-muted);background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-md);">条件に合う星座が無い。キーワードかフィルターを変えて検索</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((c) => {
        const status = getLiveConstStatus(c);
        const starsLabel = c.stars
          .filter((s) => !s[5].includes("共有"))
          .sort((a, b) => a[3] - b[3])
          .slice(0, 2)
          .map((s) => s[5].replace(/（.*?）/g, ""))
          .join("・");
        const diffStars = "★".repeat(4 - c.difficulty);
        const vid = getVideoByTarget("constellation", c.id);

        return `
          <article class="const-card" data-const-card="${escapeHtml(c.id)}">
            <div class="const-chart-wrap" data-open-detail="${escapeHtml(c.id)}" title="クリックで詳細星図を開く">
              <canvas class="const-chart-canvas" id="mini-chart-${escapeHtml(c.id)}"></canvas>
              <span class="const-live-tag ${status.visible ? "is-visible" : ""}" data-live-badge="${escapeHtml(c.id)}">
                ${escapeHtml(status.text)}
              </span>
              <span class="const-season-tag">${escapeHtml(c.seasonLabel)}${c.zodiac ? " · 黄道" : ""}</span>
              ${
                vid
                  ? `<button type="button" class="const-video-pill" data-play-video="${escapeHtml(vid.id)}" title="解説動画を再生">▶ 動画 ${formatVideoDur(vid.durationSec)}</button>`
                  : ""
              }
            </div>
            <div class="const-body">
              <div class="const-head">
                <h3 class="const-name">${escapeHtml(c.nameJa)}</h3>
                <span class="const-en">${escapeHtml(c.nameEn)}</span>
              </div>
              <p class="const-highlight">${escapeHtml(c.highlight)}</p>
              <div class="const-facts">
                <div class="const-fact-row">
                  <span class="const-fact-key">いつ</span>
                  <span class="const-fact-val">${escapeHtml(c.bestMonthsText)}（南中：${escapeHtml(c.transitPeak)}）</span>
                </div>
                <div class="const-fact-row">
                  <span class="const-fact-key">どこ</span>
                  <span class="const-fact-val">${escapeHtml(c.directionSummary)}</span>
                </div>
                <div class="const-fact-row">
                  <span class="const-fact-key">主な星</span>
                  <span class="const-fact-val">${escapeHtml(starsLabel)} · 見つけやすさ ${diffStars}</span>
                </div>
              </div>
              <div class="const-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-open-detail="${escapeHtml(c.id)}">
                  見つけ方・星図
                </button>
                <button type="button" class="btn btn-ghost btn-sm" data-jump-sky="${escapeHtml(c.id)}">
                  空マップ
                </button>
                ${
                  vid
                    ? `<button type="button" class="btn btn-ghost btn-sm" data-play-video="${escapeHtml(vid.id)}" style="flex:0 0 auto;">▶ 動画</button>`
                    : ""
                }
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    // Render authentic tangent-plane mini charts for each card
    for (const c of filtered) {
      const cv = $(`#mini-chart-${c.id}`, grid);
      if (cv) {
        SKY_MAP.renderConstellationChart(cv, c, { width: 320, height: 162, showLabels: false });
      }
    }

    $$("[data-open-detail]", grid).forEach((el) => {
      el.addEventListener("click", (e) => {
        if (e.target.closest("[data-play-video]")) return;
        openConstellationDetail(el.getAttribute("data-open-detail"));
      });
    });

    $$("[data-jump-sky]", grid).forEach((el) => {
      el.addEventListener("click", () => {
        jumpToSkyMapForConstellation(el.getAttribute("data-jump-sky"));
      });
    });
  }

  function updateConstellationCardBadges() {
    if (appState.constFilter === "visible-now") {
      renderConstellationGrid();
      return;
    }
    for (const c of DATA.CONSTELLATIONS) {
      const badge = $(`[data-live-badge="${c.id}"]`);
      if (!badge) continue;
      const status = getLiveConstStatus(c);
      badge.textContent = status.text;
      badge.classList.toggle("is-visible", status.visible);
    }
  }

  function closeConstellationDetail() {
    const backdrop = $("#detail-modal-backdrop");
    const vidEl = $("#detail-const-video");
    if (vidEl && !vidEl.paused) {
      try {
        vidEl.pause();
      } catch (_) {}
    }
    if (backdrop) backdrop.hidden = true;
  }

  function openConstellationDetail(constId) {
    const c = DATA.CONSTELLATIONS.find((x) => x.id === constId);
    if (!c) return;
    appState.activeDetailConstId = c.id;

    const backdrop = $("#detail-modal-backdrop");
    const titleEl = $("#detail-modal-title");
    const subEl = $("#detail-modal-sub");
    const bodyEl = $("#detail-modal-body");

    const h = ASTRO.equatorialToHorizontal(c.center.ra, c.center.dec, appState.lat, appState.lon, appState.date);
    const rts = ASTRO.getRiseTransitSet(c.center.ra, c.center.dec, appState.lat, appState.lon, appState.date);
    const dir16 = ASTRO.azimuthToCompass16(h.az);
    const fistTxt = ASTRO.altitudeToFistText(h.alt);
    const constVid = getVideoByTarget("constellation", c.id);

    if (titleEl) titleEl.textContent = c.nameJa;
    if (subEl) subEl.textContent = `${c.nameEn} (${c.abbr}) · ${c.seasonLabel}${c.zodiac ? " · 黄道12星座" : ""}`;

    const starRows = [...c.stars]
      .filter((s) => !s[5].includes("共有"))
      .sort((a, b) => a[3] - b[3])
      .map((s) => {
        const starVid = getVideoByTarget("star", s[0]);
        const starVidBtn = starVid
          ? ` <button type="button" class="btn btn-ghost btn-xs" data-play-video="${escapeHtml(starVid.id)}" style="margin-left:6px;padding:1px 7px;height:22px;font-size:0.7rem;">▶ 動画</button>`
          : "";
        return `
          <tr>
            <td><span class="star-dot" style="background:${DATA.specColor(s[4])};margin-right:6px;vertical-align:middle;"></span><strong>${escapeHtml(s[5])}</strong>${starVidBtn}</td>
            <td class="mono">${escapeHtml(s[6])}</td>
            <td class="mono">${s[3].toFixed(2)}等</td>
            <td class="mono">${s[4]}型</td>
            <td class="mono">約${s[7].toLocaleString("ja-JP")}光年</td>
          </tr>
        `;
      })
      .join("");

    const videoBlockHtml = constVid
      ? `
        <div class="detail-video-block">
          <div class="detail-video-head">
            <span style="font-size:0.86rem;font-weight:700;color:var(--accent-gold);">▶ ${escapeHtml(c.nameJa)} 解説動画（${constVid.durationSec}秒 · BGM付き）</span>
            <span class="mono" style="font-size:0.74rem;color:var(--text-muted);">末尾にHisatorNotebook案内収録</span>
          </div>
          <div class="detail-video-wrap">
            <video id="detail-const-video" class="theater-video" controls playsinline preload="none" poster="${escapeHtml(constVid.poster)}"></video>
            <button type="button" class="video-poster-play-btn" id="detail-video-play-btn" aria-label="${escapeHtml(c.nameJa)}の解説動画を再生">
              <span class="video-play-circle" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"></polygon></svg>
              </span>
              <span class="video-play-caption">クリックで星図アニメーション動画を再生</span>
            </button>
          </div>
        </div>
      `
      : "";

    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="detail-top-grid">
          <div class="detail-chart-box">
            <canvas id="detail-const-canvas"></canvas>
          </div>
          <div class="detail-live-box">
            <div style="font-size:0.82rem;font-weight:700;color:var(--accent-gold);">
              ${escapeHtml(appState.locationLabel)} からの現在ステータス（${ASTRO.formatJSTTime(appState.date)} JST）
            </div>
            <div class="detail-kv-grid">
              <div class="detail-kv">
                <span class="detail-kv-label">現在の方角・高度</span>
                <span class="detail-kv-val mono">${h.alt >= 0 ? `${escapeHtml(dir16)} · +${Math.round(h.alt)}°` : `地平線下 (${Math.round(h.alt)}°)`}</span>
              </div>
              <div class="detail-kv">
                <span class="detail-kv-label">本日の出 / 南中 / 入り</span>
                <span class="detail-kv-val mono">${escapeHtml(rts.riseStr)} / ${escapeHtml(rts.transitStr)} / ${escapeHtml(rts.setStr)}</span>
              </div>
              <div class="detail-kv">
                <span class="detail-kv-label">見頃の季節・月</span>
                <span class="detail-kv-val">${escapeHtml(c.bestMonthsText)}</span>
              </div>
              <div class="detail-kv">
                <span class="detail-kv-label">南中ピーク（21時頃）</span>
                <span class="detail-kv-val">${escapeHtml(c.transitPeak)}</span>
              </div>
            </div>
            <p style="font-size:0.82rem;color:var(--text-secondary);margin:10px 0 0;">
              <strong>いまの高さ目安：</strong>${escapeHtml(fistTxt)}
            </p>
          </div>
        </div>

        ${videoBlockHtml}

        <div class="detail-section">
          <h4>どこを見ればいい？（方角・高さの目安）</h4>
          <p style="margin:0;color:var(--text-secondary);font-size:0.9rem;">
            <strong>方角：</strong>${escapeHtml(c.directionSummary)}<br />
            <strong>高さ・コツ：</strong>${escapeHtml(c.altitudeGuide)}
          </p>
        </div>

        <div class="detail-section">
          <h4>夜空での見つけ方ステップ</h4>
          <ol class="howto-steps">
            ${c.howToFind.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}
          </ol>
        </div>

        <div class="detail-section">
          <h4>構成する主な星</h4>
          <div style="overflow-x:auto;">
            <table class="star-table">
              <thead>
                <tr>
                  <th>星の名前</th>
                  <th>符号</th>
                  <th>明るさ</th>
                  <th>色型</th>
                  <th>距離</th>
                </tr>
              </thead>
              <tbody>${starRows}</tbody>
            </table>
          </div>
        </div>

        <div class="detail-section">
          <h4>ギリシャ神話・豆知識 ＆ 観望ハイライト</h4>
          <p style="margin:0 0 8px;color:var(--text-secondary);font-size:0.89rem;">${escapeHtml(c.myth)}</p>
          <p style="margin:0;color:var(--text-muted);font-size:0.85rem;"><strong>双眼鏡・望遠鏡の見どころ：</strong>${escapeHtml(c.dsoText)}</p>
        </div>
      `;

      if (constVid) {
        const dv = $("#detail-const-video", bodyEl);
        const dPlay = $("#detail-video-play-btn", bodyEl);
        if (dv && dPlay) {
          dPlay.addEventListener("click", () => {
            if (!dv.getAttribute("src")) {
              dv.src = constVid.src;
            }
            dPlay.hidden = true;
            pauseOtherVideos(dv);
            dv.play().catch(() => {});
          });
          dv.addEventListener("play", () => {
            dPlay.hidden = true;
            pauseOtherVideos(dv);
          });
        }
      }
    }

    backdrop.hidden = false;
    // Render high-res labeled star chart inside modal
    window.requestAnimationFrame(() => {
      const cv = $("#detail-const-canvas");
      if (cv) {
        SKY_MAP.renderConstellationChart(cv, c, { width: 380, height: 250, showLabels: true });
      }
    });
  }

  function initConstellationSection() {
    $$("#const-filter-tabs .filter-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        appState.constFilter = btn.getAttribute("data-filter");
        $$("#const-filter-tabs .filter-tab").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderConstellationGrid();
      });
    });

    $("#const-search-input")?.addEventListener("input", (e) => {
      appState.constQuery = e.target.value;
      renderConstellationGrid();
    });

    const backdrop = $("#detail-modal-backdrop");
    $("#close-detail-btn")?.addEventListener("click", closeConstellationDetail);
    backdrop?.addEventListener("click", (e) => {
      if (e.target === backdrop) closeConstellationDetail();
    });
    $("#detail-jump-sky-btn")?.addEventListener("click", () => {
      closeConstellationDetail();
      if (appState.activeDetailConstId) {
        jumpToSkyMapForConstellation(appState.activeDetailConstId);
      }
    });

    renderConstellationGrid();
  }

  /* ------------------------------------------------------------------------
     Section 3: Asterisms & 12-Month Calendar
     ------------------------------------------------------------------------ */
  function initSeasonsSection() {
    const astGrid = $("#asterism-grid");
    if (astGrid) {
      const seasonPrimeMonth = { winter: 2, spring: 5, summer: 8, autumn: 10, circumpolar: 5 };
      astGrid.innerHTML = DATA.ASTERISMS.map((a) => {
        const astVid = getVideoByTarget("asterism", a.id);
        return `
          <article class="asterism-card">
            <div class="asterism-meta">
              <span>${escapeHtml(a.seasonLabel)}</span>
              <span>方角：${escapeHtml(a.direction)}</span>
            </div>
            <h3 class="asterism-title">${escapeHtml(a.nameJa)}</h3>
            <p class="asterism-summary">${escapeHtml(a.summary)}</p>
            <p class="asterism-howto"><strong>見つけ方：</strong>${escapeHtml(a.howTo)}</p>
            <div class="asterism-actions">
              <button type="button" class="btn btn-secondary btn-xs" data-ast-show="${escapeHtml(a.id)}" data-ast-month="${seasonPrimeMonth[a.season] || 2}">
                星空マップで見る ↗
              </button>
              ${
                astVid
                  ? `<button type="button" class="btn btn-primary btn-xs" data-play-video="${escapeHtml(astVid.id)}">▶ 解説動画 (${formatVideoDur(astVid.durationSec)})</button>`
                  : ""
              }
            </div>
          </article>
        `;
      }).join("");

      $$("[data-ast-show]", astGrid).forEach((btn) => {
        btn.addEventListener("click", () => {
          const month = Number(btn.getAttribute("data-ast-month"));
          const p = ASTRO.getJSTParts(appState.date);
          appState.isRealtime = false;
          appState.date = ASTRO.dateFromJST(p.year, month, 15, 21, 0);
          const astCb = $("#toggle-asterisms");
          if (astCb && !astCb.checked) {
            astCb.checked = true;
            skyMap.setState({ showAsterisms: true });
          }
          refreshAllSkyViews();
          $("#live-sky")?.scrollIntoView({ behavior: "smooth" });
        });
      });
    }

    // 12-Month Calendar
    const selector = $("#month-selector");
    const panel = $("#month-detail-panel");

    function renderMonthDetail(monthNum) {
      appState.selectedMonth = monthNum;
      $$(".month-btn", selector).forEach((b) =>
        b.classList.toggle("is-active", Number(b.getAttribute("data-month")) === monthNum)
      );
      const m = DATA.MONTHLY_CALENDAR.find((x) => x.month === monthNum) || DATA.MONTHLY_CALENDAR[0];
      const monthVid = getVideoByTarget("month", String(m.month));
      const chips = m.primeConstellations
        .map((cid) => {
          const c = DATA.CONSTELLATIONS.find((x) => x.id === cid);
          return c
            ? `<button type="button" class="const-chip-btn" data-cal-const="${escapeHtml(c.id)}">${escapeHtml(c.nameJa.replace(/（.*?）/g, ""))}</button>`
            : "";
        })
        .join("");

      const monthVidHtml = monthVid
        ? `
          <button type="button" class="month-video-card" data-play-video="${escapeHtml(monthVid.id)}">
            <div class="month-video-thumb-wrap">
              <img src="${escapeHtml(monthVid.poster)}" alt="${escapeHtml(monthVid.title)}" loading="lazy" decoding="async" />
              <span class="video-card-dur">${formatVideoDur(monthVid.durationSec)}</span>
            </div>
            <div class="month-video-info">
              <div class="month-video-kicker">▶ MONTHLY TIMELAPSE VIDEO</div>
              <div class="month-video-title">${escapeHtml(monthVid.title)}</div>
              <div class="month-video-sub">東京 19:00→23:00 JST 日周運動＆見頃ハイライト動画</div>
            </div>
          </button>
        `
        : "";

      if (panel) {
        panel.innerHTML = `
          <div>
            <h3 class="month-title">${escapeHtml(m.title)}</h3>
            <ul class="month-info-list">
              <li><strong>見る方角・配置（21時頃）：</strong>${escapeHtml(m.directionNote)}</li>
              <li><strong>主な目印（アステリズム）：</strong>${escapeHtml(m.asterisms)}</li>
              <li><strong>この月の注目天文トピック：</strong>${escapeHtml(m.event)}</li>
            </ul>
            ${monthVidHtml}
          </div>
          <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:var(--radius-sm);padding:16px;">
            <div style="font-size:0.8rem;font-weight:700;color:var(--accent-gold);margin-bottom:6px;">${m.month}月の見頃星座（クリックで詳細）</div>
            <div class="month-const-chips">${chips}</div>
            <div style="margin-top:16px;display:flex;flex-direction:column;gap:8px;">
              <button type="button" class="btn btn-primary btn-sm" id="cal-simulate-month-btn" style="width:100%;">
                ${m.month}月15日 21時の星空をマップで再現
              </button>
              ${
                monthVid
                  ? `<button type="button" class="btn btn-secondary btn-sm" data-play-video="${escapeHtml(monthVid.id)}" style="width:100%;">▶ ${m.month}月の星空タイムラプス動画を見る</button>`
                  : ""
              }
            </div>
          </div>
        `;

        $$("[data-cal-const]", panel).forEach((b) => {
          b.addEventListener("click", () => openConstellationDetail(b.getAttribute("data-cal-const")));
        });

        $("#cal-simulate-month-btn", panel)?.addEventListener("click", () => {
          const p = ASTRO.getJSTParts(appState.date);
          appState.isRealtime = false;
          appState.date = ASTRO.dateFromJST(p.year, m.month, 15, 21, 0);
          refreshAllSkyViews();
          $("#live-sky")?.scrollIntoView({ behavior: "smooth" });
        });
      }
    }

    if (selector) {
      selector.innerHTML = DATA.MONTHLY_CALENDAR.map(
        (m) => `<button type="button" class="month-btn" data-month="${m.month}" role="tab">${m.month}月</button>`
      ).join("");
      $$(".month-btn", selector).forEach((btn) => {
        btn.addEventListener("click", () => renderMonthDetail(Number(btn.getAttribute("data-month"))));
      });
      renderMonthDetail(appState.selectedMonth);
    }
  }

  /* ------------------------------------------------------------------------
     Section 4: 12-Question Stargazing Quiz
     ------------------------------------------------------------------------ */
  function initQuiz() {
    const container = $("#quiz-container");
    if (!container) return;

    let idx = 0;
    let score = 0;
    let answered = false;

    function renderQuestion() {
      if (idx >= DATA.QUIZ_QUESTIONS.length) {
        let rank = "星空ビギナー";
        if (score >= 11) rank = "プラネタリウム解説員級（星空マスター）";
        else if (score >= 8) rank = "熟練スターゲイザー";
        else if (score >= 5) rank = "夜空ナビゲーター";

        container.innerHTML = `
          <div style="text-align:center;padding:14px 0;">
            <p class="section-eyebrow">QUIZ COMPLETED</p>
            <h3 class="quiz-question" style="font-size:1.4rem;">結果：${score} / ${DATA.QUIZ_QUESTIONS.length} 問正解！</h3>
            <p style="color:var(--accent-gold);font-weight:700;margin:0 0 10px;">認定ランク：${rank}</p>
            <p style="color:var(--text-secondary);font-size:0.9rem;margin:0 0 18px;">
              星空マップを手がかりに、今夜の空で本物の星を探せる
            </p>
            <button type="button" class="btn btn-primary" id="quiz-restart-btn">もう一度挑戦する</button>
          </div>
        `;
        $("#quiz-restart-btn", container)?.addEventListener("click", () => {
          idx = 0;
          score = 0;
          answered = false;
          renderQuestion();
        });
        return;
      }

      const q = DATA.QUIZ_QUESTIONS[idx];
      answered = false;

      container.innerHTML = `
        <div class="quiz-header">
          <span class="mono">QUESTION ${idx + 1} / ${DATA.QUIZ_QUESTIONS.length}</span>
          <span class="mono">現在の正解数：${score}</span>
        </div>
        <h3 class="quiz-question">${escapeHtml(q.q)}</h3>
        <div class="quiz-options">
          ${q.options
            .map(
              (opt, i) =>
                `<button type="button" class="quiz-opt" data-opt="${i}">${String.fromCharCode(65 + i)}. ${escapeHtml(opt)}</button>`
            )
            .join("")}
        </div>
        <div class="quiz-feedback" id="quiz-feedback" hidden></div>
        <div class="quiz-footer">
          <span style="font-size:0.8rem;color:var(--text-muted);">選択肢をクリックして回答</span>
          <button type="button" class="btn btn-primary btn-sm" id="quiz-next-btn" hidden>
            ${idx + 1 === DATA.QUIZ_QUESTIONS.length ? "結果を見る" : "次の問題へ →"}
          </button>
        </div>
      `;

      $$(".quiz-opt", container).forEach((btn) => {
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          const chosen = Number(btn.getAttribute("data-opt"));
          const isCorrect = chosen === q.answer;
          if (isCorrect) score++;

          $$(".quiz-opt", container).forEach((b) => {
            const bi = Number(b.getAttribute("data-opt"));
            b.disabled = true;
            if (bi === q.answer) b.classList.add("is-correct");
            else if (bi === chosen && !isCorrect) b.classList.add("is-wrong");
          });

          const fb = $("#quiz-feedback", container);
          if (fb) {
            fb.hidden = false;
            const qVid = getVideoByTarget("quiz", String(idx));
            const qVidBtn = qVid
              ? `<div class="quiz-video-row"><button type="button" class="btn btn-secondary btn-xs" data-play-video="${escapeHtml(qVid.id)}">▶ 第${idx + 1}問の図解解説動画を見る（${formatVideoDur(qVid.durationSec)}）</button></div>`
              : "";
            fb.innerHTML = `<strong>${isCorrect ? "正解！" : "おしい！"}</strong> ${escapeHtml(q.explain)}${qVidBtn}`;
          }
          const nextBtn = $("#quiz-next-btn", container);
          if (nextBtn) nextBtn.hidden = false;
        });
      });

      $("#quiz-next-btn", container)?.addEventListener("click", () => {
        idx++;
        renderQuestion();
      });
    }

    renderQuestion();
  }

  /* ------------------------------------------------------------------------
     Observatory Video Theater (All 114 HD Videos) & Global Video Modal
     ------------------------------------------------------------------------ */
  function getVideoJumpSpec(v) {
    if (!v) return null;
    if (v.targetType === "constellation") {
      return {
        label: "この星座の図鑑・星図を開く",
        run: () => openConstellationDetail(v.targetId)
      };
    }
    if (v.targetType === "star") {
      const st = DATA.STAR_BY_ID[v.targetId];
      if (st && st.constId) {
        return {
          label: "この星をライブマップで見る",
          run: () => jumpToSkyMapForConstellation(st.constId)
        };
      }
    }
    if (v.targetType === "month") {
      const mnum = Number(v.targetId);
      return {
        label: `${mnum}月の星空をマップで再現`,
        run: () => {
          const p = ASTRO.getJSTParts(appState.date);
          appState.isRealtime = false;
          appState.date = ASTRO.dateFromJST(p.year, mnum, 15, 21, 0);
          refreshAllSkyViews();
          $("#live-sky")?.scrollIntoView({ behavior: "smooth" });
        }
      };
    }
    if (v.targetType === "asterism") {
      const seasonMonth = { winter: 2, spring: 5, summer: 8, autumn: 10, circumpolar: 5 };
      const ast = DATA.ASTERISMS.find((a) => a.id === v.targetId);
      if (ast) {
        return {
          label: "この目印を星空マップで見る",
          run: () => {
            const p = ASTRO.getJSTParts(appState.date);
            appState.isRealtime = false;
            appState.date = ASTRO.dateFromJST(p.year, seasonMonth[ast.season] || 2, 15, 21, 0);
            const astCb = $("#toggle-asterisms");
            if (astCb && !astCb.checked) {
              astCb.checked = true;
              skyMap.setState({ showAsterisms: true });
            }
            refreshAllSkyViews();
            $("#live-sky")?.scrollIntoView({ behavior: "smooth" });
          }
        };
      }
    }
    if (v.targetType === "dso") {
      const dso = DATA.DEEP_SKY_OBJECTS.find((d) => d.id === v.targetId);
      if (dso && dso.constId) {
        return {
          label: "所属星座をマップで見る",
          run: () => {
            const dsoCb = $("#toggle-dso");
            if (dsoCb && !dsoCb.checked) {
              dsoCb.checked = true;
              skyMap.setState({ showDSO: true });
            }
            jumpToSkyMapForConstellation(dso.constId);
          }
        };
      }
    }
    if (v.targetType === "solar") {
      return {
        label: "ライブマップの「惑星・月」を見る",
        run: () => {
          appState.liveTab = "planets";
          $$("[data-live-tab]").forEach((b) =>
            b.classList.toggle("is-active", b.getAttribute("data-live-tab") === "planets")
          );
          renderLiveSidebarList();
          $("#live-sky")?.scrollIntoView({ behavior: "smooth" });
        }
      };
    }
    return null;
  }

  function closeVideoModal() {
    const backdrop = $("#video-modal-backdrop");
    const player = $("#video-modal-player");
    if (player) {
      try {
        player.pause();
      } catch (_) {}
      player.removeAttribute("src");
      player.load();
    }
    appState.activeModalVideoId = null;
    if (backdrop) backdrop.hidden = true;
  }

  function openVideoModal(videoId) {
    const v = getVideoById(videoId);
    if (!v) return;
    const backdrop = $("#video-modal-backdrop");
    const player = $("#video-modal-player");
    const catEl = $("#video-modal-cat");
    const durEl = $("#video-modal-dur");
    const titleEl = $("#video-modal-title");
    const subEl = $("#video-modal-sub");
    const jumpBtn = $("#video-modal-jump-btn");
    if (!backdrop || !player) return;

    appState.activeModalVideoId = v.id;
    pauseOtherVideos(player);

    if (catEl) catEl.textContent = v.categoryLabel;
    if (durEl) durEl.textContent = `${v.durationSec}秒`;
    if (titleEl) titleEl.textContent = v.title;
    if (subEl) subEl.textContent = v.subtitle;

    const jumpSpec = getVideoJumpSpec(v);
    if (jumpBtn) {
      if (jumpSpec) {
        jumpBtn.hidden = false;
        jumpBtn.textContent = jumpSpec.label;
        jumpBtn.onclick = () => {
          closeVideoModal();
          closeConstellationDetail();
          jumpSpec.run();
        };
      } else {
        jumpBtn.hidden = true;
        jumpBtn.onclick = null;
      }
    }

    player.poster = v.poster;
    player.src = v.src;
    player.playbackRate = appState.theaterSpeed;
    backdrop.hidden = false;
    player.play().catch(() => {});
  }

  function initVideoTheater() {
    if (!VIDEOS.VIDEOS || !VIDEOS.VIDEOS.length) return;

    const theaterVideo = $("#theater-video");
    const playOverlay = $("#theater-play-overlay");
    const catEl = $("#theater-current-cat");
    const durEl = $("#theater-current-dur");
    const idxEl = $("#theater-current-index");
    const titleEl = $("#theater-current-title");
    const subEl = $("#theater-current-sub");
    const jumpBtn = $("#theater-jump-btn");
    const prevBtn = $("#theater-prev-btn");
    const nextBtn = $("#theater-next-btn");
    const autoBtn = $("#theater-autoplay-btn");
    const speedBtn = $("#theater-speed-btn");
    const searchInput = $("#theater-search-input");
    const playlistEl = $("#theater-playlist-list");
    const playlistCountEl = $("#theater-playlist-count");
    const catTabsEl = $("#video-category-tabs");
    const gridEl = $("#video-catalog-grid");
    const countReadout = $("#video-count-readout");
    const moreWrap = $("#video-catalog-more");
    const loadMoreBtn = $("#video-load-more-btn");
    const showAllBtn = $("#video-show-all-btn");

    const SPEEDS = [1.0, 1.25, 1.5, 0.75];

    function getFilteredVideos() {
      const cat = appState.videoCategory;
      const q = appState.videoQuery.trim().toLowerCase();
      return VIDEOS.VIDEOS.filter((v) => {
        if (cat !== "all" && v.category !== cat) return false;
        if (q) {
          const hay = `${v.title} ${v.subtitle} ${v.categoryLabel} ${(v.tags || []).join(" ")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    function selectTheaterVideo(videoId, shouldPlay) {
      const v = getVideoById(videoId) || VIDEOS.VIDEOS[0];
      if (!v) return;
      appState.activeTheaterVideoId = v.id;

      const list = getFilteredVideos();
      const posInList = list.findIndex((x) => x.id === v.id);
      const totalPos = VIDEOS.VIDEOS.findIndex((x) => x.id === v.id);

      if (catEl) catEl.textContent = v.categoryLabel;
      if (durEl) durEl.textContent = `${v.durationSec}秒`;
      if (idxEl) {
        idxEl.textContent =
          posInList >= 0 ? `${posInList + 1} / ${list.length}` : `${totalPos + 1} / ${VIDEOS.VIDEOS.length}`;
      }
      if (titleEl) titleEl.textContent = v.title;
      if (subEl) subEl.textContent = v.subtitle;

      const jumpSpec = getVideoJumpSpec(v);
      if (jumpBtn) {
        if (jumpSpec) {
          jumpBtn.hidden = false;
          jumpBtn.textContent = jumpSpec.label;
          jumpBtn.onclick = () => jumpSpec.run();
        } else {
          jumpBtn.hidden = true;
          jumpBtn.onclick = null;
        }
      }

      if (theaterVideo) {
        theaterVideo.poster = v.poster;
        if (shouldPlay) {
          theaterVideo.src = v.src;
          theaterVideo.playbackRate = appState.theaterSpeed;
          if (playOverlay) playOverlay.hidden = true;
          pauseOtherVideos(theaterVideo);
          theaterVideo.play().catch(() => {});
        } else {
          theaterVideo.pause();
          theaterVideo.removeAttribute("src");
          theaterVideo.load();
          if (playOverlay) playOverlay.hidden = false;
        }
      }

      $$(".playlist-item", playlistEl).forEach((el) =>
        el.classList.toggle("is-active", el.getAttribute("data-theater-vid") === v.id)
      );
      $$(".video-card", gridEl).forEach((el) =>
        el.classList.toggle("is-playing", el.getAttribute("data-card-vid") === v.id)
      );
    }

    function stepTheater(delta) {
      const list = getFilteredVideos();
      const srcList = list.length ? list : VIDEOS.VIDEOS;
      const curIdx = srcList.findIndex((x) => x.id === appState.activeTheaterVideoId);
      const nextIdx = curIdx >= 0 ? (curIdx + delta + srcList.length) % srcList.length : 0;
      selectTheaterVideo(srcList[nextIdx].id, true);
    }

    function renderPlaylistAndGrid() {
      const filtered = getFilteredVideos();
      if (countReadout) countReadout.textContent = `${filtered.length} / ${VIDEOS.VIDEOS.length} 本を表示中`;
      if (playlistCountEl) playlistCountEl.textContent = `${filtered.length}本`;

      if (playlistEl) {
        if (!filtered.length) {
          playlistEl.innerHTML = `<li style="padding:18px;text-align:center;font-size:0.82rem;color:var(--text-muted);">条件に合う動画が無い</li>`;
        } else {
          playlistEl.innerHTML = filtered
            .map(
              (v) => `
                <li>
                  <button type="button" class="playlist-item ${v.id === appState.activeTheaterVideoId ? "is-active" : ""}" data-theater-vid="${escapeHtml(v.id)}">
                    <span class="playlist-thumb-wrap">
                      <img class="playlist-thumb" src="${escapeHtml(v.poster)}" alt="" loading="lazy" decoding="async" />
                      <span class="playlist-dur">${formatVideoDur(v.durationSec)}</span>
                    </span>
                    <span class="playlist-info">
                      <span class="playlist-item-title">${escapeHtml(v.title)}</span>
                      <span class="playlist-item-cat">${escapeHtml(v.categoryLabel)}</span>
                    </span>
                  </button>
                </li>
              `
            )
            .join("");

          $$("[data-theater-vid]", playlistEl).forEach((btn) => {
            btn.addEventListener("click", () => {
              selectTheaterVideo(btn.getAttribute("data-theater-vid"), true);
            });
          });
        }
      }

      if (gridEl) {
        if (!filtered.length) {
          gridEl.innerHTML = `<div style="grid-column:1/-1;padding:28px;text-align:center;color:var(--text-muted);background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-md);">条件に合う解説動画が無い。カテゴリか検索語を変えて絞り込み</div>`;
          if (moreWrap) moreWrap.hidden = true;
          return;
        }
        const shown = filtered.slice(0, appState.videoVisibleCount);
        gridEl.innerHTML = shown
          .map(
            (v) => `
              <button type="button" class="video-card ${v.id === appState.activeTheaterVideoId ? "is-playing" : ""}" data-card-vid="${escapeHtml(v.id)}">
                <div class="video-card-thumb-wrap">
                  <img class="video-card-thumb" src="${escapeHtml(v.poster)}" alt="${escapeHtml(v.title)}" loading="lazy" decoding="async" />
                  <span class="video-card-cat-tag">${escapeHtml(v.categoryLabel)}</span>
                  <span class="video-card-play-badge" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"></polygon></svg>
                  </span>
                  <span class="video-card-dur">${formatVideoDur(v.durationSec)}</span>
                </div>
                <div class="video-card-body">
                  <h3 class="video-card-title">${escapeHtml(v.title)}</h3>
                  <p class="video-card-sub">${escapeHtml(v.subtitle)}</p>
                </div>
              </button>
            `
          )
          .join("");

        $$("[data-card-vid]", gridEl).forEach((card) => {
          card.addEventListener("click", () => {
            const vid = card.getAttribute("data-card-vid");
            selectTheaterVideo(vid, true);
            $("#video-theater")?.scrollIntoView({ behavior: "smooth", block: "start" });
          });
        });

        const remaining = filtered.length - shown.length;
        if (moreWrap) {
          moreWrap.hidden = remaining <= 0;
          if (loadMoreBtn && remaining > 0) {
            loadMoreBtn.textContent = `さらに表示（残り${remaining}本）`;
          }
          if (showAllBtn && remaining > 0) {
            showAllBtn.textContent = `全${filtered.length}本をすべて表示`;
          }
        }
      }
    }

    // Category tabs
    if (catTabsEl) {
      catTabsEl.innerHTML = VIDEOS.CATEGORIES.map(
        (c) =>
          `<button type="button" class="filter-tab ${c.id === appState.videoCategory ? "is-active" : ""}" data-vcat="${escapeHtml(c.id)}">${escapeHtml(c.label)} (${c.count})</button>`
      ).join("");

      $$("[data-vcat]", catTabsEl).forEach((btn) => {
        btn.addEventListener("click", () => {
          appState.videoCategory = btn.getAttribute("data-vcat");
          appState.videoVisibleCount = 16;
          $$("[data-vcat]", catTabsEl).forEach((b) => b.classList.toggle("is-active", b === btn));
          renderPlaylistAndGrid();
        });
      });
    }

    playOverlay?.addEventListener("click", () => {
      selectTheaterVideo(appState.activeTheaterVideoId, true);
    });

    theaterVideo?.addEventListener("play", () => {
      if (playOverlay) playOverlay.hidden = true;
      pauseOtherVideos(theaterVideo);
    });

    theaterVideo?.addEventListener("ended", () => {
      if (appState.theaterAutoplay) {
        stepTheater(1);
      }
    });

    prevBtn?.addEventListener("click", () => stepTheater(-1));
    nextBtn?.addEventListener("click", () => stepTheater(1));

    autoBtn?.addEventListener("click", () => {
      appState.theaterAutoplay = !appState.theaterAutoplay;
      autoBtn.textContent = `連続再生: ${appState.theaterAutoplay ? "ON" : "OFF"}`;
      autoBtn.setAttribute("aria-pressed", String(appState.theaterAutoplay));
    });

    speedBtn?.addEventListener("click", () => {
      const i = SPEEDS.indexOf(appState.theaterSpeed);
      appState.theaterSpeed = SPEEDS[(i + 1) % SPEEDS.length];
      speedBtn.textContent = `${appState.theaterSpeed}x`;
      if (theaterVideo) theaterVideo.playbackRate = appState.theaterSpeed;
      const modalPlayer = $("#video-modal-player");
      if (modalPlayer) modalPlayer.playbackRate = appState.theaterSpeed;
    });

    searchInput?.addEventListener("input", (e) => {
      appState.videoQuery = e.target.value;
      appState.videoVisibleCount = 16;
      renderPlaylistAndGrid();
    });

    loadMoreBtn?.addEventListener("click", () => {
      appState.videoVisibleCount += 24;
      renderPlaylistAndGrid();
    });

    showAllBtn?.addEventListener("click", () => {
      appState.videoVisibleCount = VIDEOS.VIDEOS.length;
      renderPlaylistAndGrid();
    });

    // Global Video Modal controls
    const modalBackdrop = $("#video-modal-backdrop");
    $("#close-video-modal-btn")?.addEventListener("click", closeVideoModal);
    modalBackdrop?.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) closeVideoModal();
    });

    function stepModalVideo(delta) {
      if (!appState.activeModalVideoId) return;
      const cur = getVideoById(appState.activeModalVideoId);
      const sameCat = cur ? VIDEOS.VIDEOS.filter((x) => x.category === cur.category) : VIDEOS.VIDEOS;
      const pool = sameCat.length > 1 ? sameCat : VIDEOS.VIDEOS;
      const idx = pool.findIndex((x) => x.id === appState.activeModalVideoId);
      const next = pool[(idx + delta + pool.length) % pool.length];
      if (next) openVideoModal(next.id);
    }

    $("#video-modal-prev-btn")?.addEventListener("click", () => stepModalVideo(-1));
    $("#video-modal-next-btn")?.addEventListener("click", () => stepModalVideo(1));

    // Delegated click listener for any [data-play-video] trigger across the entire site
    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-play-video]");
      if (!trigger) return;
      e.preventDefault();
      e.stopPropagation();
      const vid = trigger.getAttribute("data-play-video");
      if (vid) openVideoModal(vid);
    });

    selectTheaterVideo(appState.activeTheaterVideoId, false);
    renderPlaylistAndGrid();
  }

  /* ------------------------------------------------------------------------
     Site-Wide Quick Search Modal (`/` or Ctrl+K)
     ------------------------------------------------------------------------ */
  function initSearchModal() {
    const backdrop = $("#search-modal-backdrop");
    const openBtn = $("#open-search-btn");
    const closeBtn = $("#close-search-btn");
    const input = $("#search-modal-input");
    const resultsEl = $("#search-modal-results");
    if (!backdrop || !input || !resultsEl) return;

    function openModal() {
      backdrop.hidden = false;
      input.value = "";
      renderResults("");
      window.setTimeout(() => input.focus(), 20);
    }

    function closeModal() {
      backdrop.hidden = true;
    }

    function renderResults(rawQuery) {
      const q = rawQuery.trim().toLowerCase();
      const hits = [];

      for (const c of DATA.CONSTELLATIONS) {
        const hay = `${c.nameJa} ${c.nameEn} ${c.seasonLabel} ${c.highlight}`.toLowerCase();
        if (!q || hay.includes(q)) {
          hits.push({
            type: "星座",
            title: c.nameJa,
            sub: `${c.seasonLabel} · 見頃：${c.bestMonthsText}`,
            action: () => {
              closeModal();
              openConstellationDetail(c.id);
            }
          });
        }
      }

      if (q) {
        for (const st of DATA.ALL_NAMED_STARS) {
          const hay = `${st.nameJa} ${st.bayer} ${st.constNameJa}`.toLowerCase();
          if (hay.includes(q)) {
            hits.push({
              type: "恒星",
              title: `${st.nameJa} (${st.mag.toFixed(1)}等)`,
              sub: `${st.constNameJa} · 距離 約${st.distLy}光年`,
              action: () => {
                closeModal();
                jumpToSkyMapForConstellation(st.constId);
              }
            });
          }
        }
        for (const dso of DATA.DEEP_SKY_OBJECTS) {
          const hay = `${dso.nameJa} ${dso.code} ${dso.type} ${dso.desc}`.toLowerCase();
          if (hay.includes(q)) {
            hits.push({
              type: dso.type,
              title: `${dso.nameJa} (${dso.code})`,
              sub: dso.desc,
              action: () => {
                closeModal();
                jumpToSkyMapForConstellation(dso.constId);
              }
            });
          }
        }
        for (const v of VIDEOS.VIDEOS || []) {
          const hay = `${v.title} ${v.subtitle} ${v.categoryLabel} ${(v.tags || []).join(" ")}`.toLowerCase();
          if (hay.includes(q)) {
            hits.push({
              type: "▶ 動画",
              title: v.title,
              sub: `${v.categoryLabel} · ${v.durationSec}秒`,
              action: () => {
                closeModal();
                openVideoModal(v.id);
              }
            });
          }
        }
      }

      const shown = hits.slice(0, 16);
      if (!shown.length) {
        resultsEl.innerHTML = `<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:0.86rem;">該当する星座・星・動画が無い</div>`;
        return;
      }

      resultsEl.innerHTML = shown
        .map(
          (item, idx) => `
            <button type="button" class="search-result-item" data-sr-idx="${idx}">
              <div>
                <div style="font-weight:600;color:var(--text-primary);font-size:0.9rem;">${escapeHtml(item.title)}</div>
                <div style="font-size:0.77rem;color:var(--text-muted);">${escapeHtml(item.sub)}</div>
              </div>
              <span class="search-result-type">${escapeHtml(item.type)}</span>
            </button>
          `
        )
        .join("");

      $$(".search-result-item", resultsEl).forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = shown[Number(btn.getAttribute("data-sr-idx"))];
          if (item && item.action) item.action();
        });
      });
    }

    openBtn?.addEventListener("click", openModal);
    closeBtn?.addEventListener("click", closeModal);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal();
    });
    input.addEventListener("input", () => renderResults(input.value));

    document.addEventListener("keydown", (e) => {
      const inField = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement && document.activeElement.tagName) || "");
      const detailBackdrop = $("#detail-modal-backdrop");
      const videoBackdrop = $("#video-modal-backdrop");
      if (((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !inField)) && backdrop.hidden) {
        e.preventDefault();
        openModal();
      } else if (e.key === "Escape") {
        // 重なっているモーダルは最前面の1枚だけを閉じる
        if (!backdrop.hidden) { closeModal(); return; }
        if (videoBackdrop && !videoBackdrop.hidden) { closeVideoModal(); return; }
        if (detailBackdrop && !detailBackdrop.hidden) closeConstellationDetail();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Live Visitor Counter (Abacus API + Daily Browser Deduplication + Personal Visits)
     ------------------------------------------------------------------------ */
  function initVisitorCounter() {
    const headerCountEl = $("#header-visitor-count");
    const footerCountEl = $("#footer-visitor-count");
    const personalEl = $("#personal-visit-count");
    const statusDot = $("#vc-status-dot");
    const statusNote = $("#vc-status-note");

    // 1) Personal visit counter (once per browser session)
    let personalVisits = 1;
    try {
      const prev = parseInt(window.localStorage.getItem(PERSONAL_VISIT_STORAGE) || "0", 10);
      const validPrev = Number.isFinite(prev) && prev >= 0 ? prev : 0;
      const alreadyInSession = window.sessionStorage.getItem(SESSION_VISIT_FLAG) === "1";
      personalVisits = alreadyInSession ? Math.max(1, validPrev) : validPrev + 1;
      if (!alreadyInSession) {
        window.localStorage.setItem(PERSONAL_VISIT_STORAGE, String(personalVisits));
        window.sessionStorage.setItem(SESSION_VISIT_FLAG, "1");
      }
    } catch (_) {
      personalVisits = 1;
    }
    if (personalEl) personalEl.textContent = personalVisits.toLocaleString("ja-JP");

    function renderGlobalCount(num, isLive, noteText) {
      const formatted = Math.max(1, Math.floor(num)).toLocaleString("ja-JP");
      if (headerCountEl) headerCountEl.textContent = formatted;
      if (footerCountEl) footerCountEl.textContent = formatted;
      if (statusDot) statusDot.classList.toggle("is-fallback", !isLive);
      if (statusNote) statusNote.textContent = noteText;
    }

    // 2) Global counter via Abacus API (once per browser per day on public domain)
    const now = new Date();
    const today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    let lastDay = null;
    let cachedCount = null;
    try {
      lastDay = window.localStorage.getItem(VISITOR_DAY_STORAGE);
      const rawCache = parseInt(window.localStorage.getItem(VISITOR_LAST_COUNT_STORAGE) || "", 10);
      if (Number.isFinite(rawCache) && rawCache > 0) cachedCount = rawCache;
    } catch (_) {
      lastDay = null;
    }

    const isLocalHost =
      !/^https?:$/.test(window.location.protocol) ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    const alreadyCountedToday = lastDay === today;

    function applyFallback() {
      const fallbackVal = cachedCount ? Math.max(cachedCount, personalVisits) : personalVisits;
      renderGlobalCount(
        fallbackVal,
        false,
        isLocalHost ? "ローカル環境（公開後に全体集計）" : "オフライン記録（ローカル表示）"
      );
    }

    if (typeof window.fetch !== "function" || !/^https?:$/.test(window.location.protocol)) {
      applyFallback();
      return;
    }

    function callAbacus(mode) {
      const url = `${VISITOR_API_BASE}/${mode}/${VISITOR_NAMESPACE}/${VISITOR_KEY}`;
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      const timer = controller ? window.setTimeout(() => controller.abort(), 7000) : 0;

      return window
        .fetch(url, {
          cache: "no-store",
          credentials: "omit",
          signal: controller ? controller.signal : undefined
        })
        .then((res) => {
          if (res.status === 404 && mode === "get" && !isLocalHost) {
            return callAbacus("hit");
          }
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((payload) => {
          if (!payload || typeof payload !== "object") return;
          const n = Number(payload.value);
          if (!Number.isFinite(n) || n < 0) {
            applyFallback();
            return;
          }
          const displayNum = Math.max(1, Math.floor(n));
          renderGlobalCount(
            displayNum,
            true,
            isLocalHost ? "全体集計（ローカル閲覧は非加算）" : "全訪問者リアルタイム集計"
          );
          try {
            window.localStorage.setItem(VISITOR_LAST_COUNT_STORAGE, String(displayNum));
            if (mode === "hit" && !alreadyCountedToday) {
              window.localStorage.setItem(VISITOR_DAY_STORAGE, today);
            }
          } catch (_) {}
        })
        .catch(() => {
          applyFallback();
        })
        .finally(() => {
          if (timer) window.clearTimeout(timer);
        });
    }

    const initialMode = isLocalHost || alreadyCountedToday ? "get" : "hit";
    callAbacus(initialMode);
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  function boot() {
    initTheme();
    initLiveSkySection();
    initVideoTheater();
    initConstellationSection();
    initSeasonsSection();
    initQuiz();
    initSearchModal();
    initVisitorCounter();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
