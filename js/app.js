/* 플레이그라운드 — games.json 하나로 돌아가는 도트 인디게임 제작소 사이트 */
(() => {
  "use strict";

  const UI = {
    ko: {
      navWorks: "게임", navBench: "작업대", navLog: "개발일지", navAbout: "소개", navContact: "연락",
      themeLabel: "테마 전환",
      menuWorks: "게임 고르기", menuBench: "작업대 구경", menuLog: "개발일지", menuAbout: "제작소 소개", menuContact: "연락하기",
      hudWorks: "WORKS", hudShipped: "SHIPPED", hudDev: "IN DEV", hudBuild: "LAST BUILD",
      todayPick: "★ 추천작", play: "▶ 플레이", details: "자세히",
      worksEyebrow: "01 · SELECT GAME", worksTitle: "게임 고르기",
      benchEyebrow: "02 · ON THE BENCH", benchTitle: "작업대 위에 있는 것들",
      logEyebrow: "03 · DEVLOG", logTitle: "개발일지",
      aboutEyebrow: "04 · ABOUT", contactEyebrow: "05 · CONTACT",
      all: "전체", searchPh: "게임 검색", sortNew: "최신순", sortOld: "오래된순", sortName: "이름순", sortProg: "진행률순",
      sortLabel: "정렬", searchLabel: "검색",
      empty: "조건에 맞는 게임이 없어요.",
      st: { released: "출시", beta: "베타", dev: "개발 중", planned: "기획 중" },
      nextUp: "다음 할 일",
      benchEmpty: "지금은 작업대가 비어 있어요.",
      logMore: (n) => `이전 기록 ${n}개 더 보기`, logLess: "접기",
      lt: { release: "RELEASE", update: "UPDATE", fix: "FIX", note: "NOTE" },
      inventory: "INVENTORY · 쓰는 도구",
      mail: "✉ 메일 보내기",
      back: "◀ 게임 고르기",
      playNow: "PRESS START", openTab: "새 탭에서 열기 ↗", fullscreen: "▣ 전체화면",
      openExternal: "열기 ↗", soonNote: "아직 작업대 위에 있어요",
      playHint: "게임 화면을 한 번 클릭하면 키보드 조작이 시작돼요.",
      aboutGame: "이 게임에 대해", status: "상태", version: "버전", genre: "장르", engine: "엔진", released: "첫 공개",
      controls: "조작법", trailer: "영상", gallery: "스크린샷", patch: "패치노트", more: "다른 게임",
      notFound: "게임을 찾을 수 없어요.",
      loadError: "games.json을 불러오지 못했어요. 로컬에서는 간이 서버로 열어야 해요 (README 참고).",
      coin: "INSERT COIN ▶",
    },
    en: {
      navWorks: "Games", navBench: "Bench", navLog: "Devlog", navAbout: "About", navContact: "Contact",
      themeLabel: "Toggle theme",
      menuWorks: "Select game", menuBench: "Visit the bench", menuLog: "Devlog", menuAbout: "About", menuContact: "Contact",
      hudWorks: "WORKS", hudShipped: "SHIPPED", hudDev: "IN DEV", hudBuild: "LAST BUILD",
      todayPick: "★ Featured", play: "▶ Play", details: "Details",
      worksEyebrow: "01 · SELECT GAME", worksTitle: "Select a game",
      benchEyebrow: "02 · ON THE BENCH", benchTitle: "What's on the bench",
      logEyebrow: "03 · DEVLOG", logTitle: "Devlog",
      aboutEyebrow: "04 · ABOUT", contactEyebrow: "05 · CONTACT",
      all: "All", searchPh: "Search games", sortNew: "Newest", sortOld: "Oldest", sortName: "A–Z", sortProg: "Progress",
      sortLabel: "Sort", searchLabel: "Search",
      empty: "No games match that.",
      st: { released: "SHIPPED", beta: "BETA", dev: "IN DEV", planned: "PLANNED" },
      nextUp: "Next up",
      benchEmpty: "The bench is empty right now.",
      logMore: (n) => `Show ${n} older entries`, logLess: "Collapse",
      lt: { release: "RELEASE", update: "UPDATE", fix: "FIX", note: "NOTE" },
      inventory: "INVENTORY · TOOLS",
      mail: "✉ Send an email",
      back: "◀ Select game",
      playNow: "PRESS START", openTab: "Open in new tab ↗", fullscreen: "▣ Fullscreen",
      openExternal: "Open ↗", soonNote: "Still on the workbench",
      playHint: "Click the game once to give it keyboard focus.",
      aboutGame: "About this game", status: "Status", version: "Version", genre: "Genre", engine: "Engine", released: "First out",
      controls: "Controls", trailer: "Video", gallery: "Screenshots", patch: "Patch notes", more: "More games",
      notFound: "That game doesn't exist.",
      loadError: "Couldn't load games.json. Open the site through a local server (see README).",
      coin: "INSERT COIN ▶",
    },
  };

  const state = {
    data: null,
    lang: document.documentElement.lang === "en" ? "en" : "ko",
    cat: "all", sort: "new", query: "",
    spot: 0, spotTimer: null,
    logAll: false,
    pendingScroll: null,
    lbList: [], lbIndex: 0,
    scene: null,
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = $("#app");
  const t = (k) => UI[state.lang][k] ?? k;
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const L = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v[state.lang] ?? v.ko ?? v.en ?? "" : v ?? "");
  const paras = (txt) => L(txt).split(/\n{2,}/).map((p) => `<p>${esc(p)}</p>`).join("");
  const fmtDate = (d, short) => {
    if (!d) return "";
    const dt = new Date(d + "T00:00:00");
    if (isNaN(dt)) return d;
    if (short) return d.replace(/-/g, ".");
    return dt.toLocaleDateString(state.lang === "ko" ? "ko-KR" : "en-US", { year: "numeric", month: "short", day: "numeric" });
  };
  const gameById = (id) => state.data.games.find((g) => g.id === id);
  const catOf = (g) => state.data.categories.find((c) => c.id === g.category) || { id: g.category, name: g.category, color: "teal" };
  const colorVar = (c) => (/^#|^rgb|^hsl/.test(c || "") ? c : `var(--${c || "teal"})`);
  const isPlayable = (g) => !!g.play && (g.play.type === "embed" || g.play.type === "link");
  const prog = (g) => Math.max(0, Math.min(100, g.progress ?? (g.status === "released" ? 100 : 0)));
  const href = (g, play) => `#/game/${encodeURIComponent(g.id)}${play ? "?play=1" : ""}`;
  const withLang = (url) => (!url || /^https?:/i.test(url) ? url : url + (url.includes("?") ? "&" : "?") + "lang=" + state.lang);

  // 상태 → 배지. 개발 중이어도 플레이 빌드가 있으면 BETA
  function statusOf(g) {
    const s = g.status === "soon" ? "dev" : g.status || "released";
    const key = s === "dev" && isPlayable(g) ? "beta" : s;
    const cls = key === "beta" ? "dev" : s;
    return { key, cls, label: t("st")[key] || key };
  }
  const badge = (g) => { const s = statusOf(g); return `<span class="badge badge--${s.cls}">${esc(s.label)}</span>`; };
  const barHTML = (p, small) => `<div class="progress-row"><div class="bar ${p >= 100 ? "bar--done" : ""} ${small ? "bar--small" : ""}" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="--p:${p}"></i></div><b>${p}%</b></div>`;

  /* ---------- 도트 아이콘 ---------- */
  const PX = { k: "currentColor", w: "#F2E8D5", c: "#D65A45", m: "#E9B44C", t: "#477B83", s: "#B8C2AF", d: "#302B2A" };
  const ICONS = {
    canvas: ["kkkkkkkkkk", "kwwwwwwwwk", "kwwwwwmmwk", "kwwwwwmmwk", "kwwtwwwwwk", "kwtttwwcwk", "ktttttccck", "kttttttttk", "kkkkkkkkkk", "...k..k..."],
    godot: ["..k....k..", ".kkkkkkkk.", "kttttttttk", "ktwwttwwtk", "ktwkttwktk", "kttttttttk", "ktwwwwwwtk", "kttttttttk", ".kkkkkkkk.", ".........."],
    cube: ["....kk....", "..kkmmkk..", "kkmmmmmmkk", "kcckkkkttk", "kccccttttk", "kccccttttk", "kccccttttk", ".kkccttkk.", "...kkkk...", ".........."],
    brush: ["........kk", ".......kmk", "......kmk.", ".....kmk..", "....kkk...", "...kck....", "..kcck....", ".kccck....", "kccck.....", "kkkk......"],
    note: ["....kkkkkk", "....kkkkkk", "....k....k", "....k....k", "....k....k", "..cck..cck", ".ccck.ccck", ".ccc..ccc.", "..........", ".........."],
    branch: ["..m.......", ".mmm......", "..k....t..", "..k...ttt.", "..k....k..", "..k...k...", "..k.kk....", "..kk......", ".ccc......", "..c......."],
  };
  const AVATAR = ["....dddd....", "...dddddd...", "..dddddddd..", "..ddwwwwdd..", "..wdkwwkdw..", "..wwwwwwww..", "...wwccww...", "....wwww....", "..cccccccc..", ".cccmmmmccc.", ".ccc.mm.ccc.", "..dd....dd.."];
  function bitmapSVG(rows, cls = "") {
    const h = rows.length, w = rows[0].length;
    let r = "";
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (PX[ch]) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${PX[ch]}"/>`; }));
    return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${r}</svg>`;
  }

  /* ---------- 타이틀 화면 도트 풍경 ---------- */
  function startScene(cv) {
    const W = 192, H = 108;
    cv.width = W; cv.height = H;
    const x = cv.getContext("2d");
    const rnd = (s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646)(42);
    const starsArr = Array.from({ length: 46 }, () => ({ x: (rnd() * W) | 0, y: (rnd() * 58) | 0, p: rnd() * 6 }));
    const smoke = [];
    const flies = Array.from({ length: 7 }, () => ({ x: rnd() * W, y: 80 + rnd() * 10, p: rnd() * 6 }));
    const clouds = [{ x: 20, y: 14, w: 22 }, { x: 110, y: 22, w: 16 }, { x: 160, y: 9, w: 26 }];
    const walker = { x: 50, dir: 1 };
    let raf = 0, last = 0, tick = 0, visible = true;

    const far = (i) => 64 + Math.round(7 * Math.sin(i * 0.045) + 4 * Math.sin(i * 0.13 + 1));
    const near = (i) => 82 + Math.round(3 * Math.sin(i * 0.07 + 2) + 2 * Math.sin(i * 0.21));
    const R = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a | 0, b | 0, w, h); };

    function pine(px, base, h, c) {
      for (let i = 0; i < h; i++) { const w = 1 + Math.floor(i / 2) * 2; R(c, px - Math.floor(w / 2), base - h + i, w, 1); }
      R("#302B2A", px, base, 1, 2);
    }

    function draw(time) {
      const dark = document.documentElement.dataset.theme === "dark";
      const sky = dark ? ["#16201F", "#1B2827", "#20302F", "#263938", "#2E4544", "#37524F"] : ["#9DC0BC", "#B8CFC2", "#D9DCC4", "#F2E3BF", "#F3CF8F", "#EDB070"];
      const band = 64 / sky.length;
      sky.forEach((c, i) => R(c, 0, Math.round(i * band), W, Math.ceil(band) + 1));
      R(sky[sky.length - 1], 0, 64, W, 30);

      if (dark) {
        for (const s of starsArr) { const on = Math.sin(time / 600 + s.p) > -0.2; if (on) R(s.y < 20 ? "#F2E8D5" : "#C9C2B0", s.x, s.y, 1, 1); }
        // 달
        R("#F2E8D5", 152, 12, 8, 10); R("#F2E8D5", 151, 13, 10, 8); R("#DCD2BD", 154, 15, 2, 2); R("#DCD2BD", 157, 18, 2, 1);
      } else {
        // 해
        const sunY = 56;
        R("#F7DFA0", 38, sunY - 9, 20, 18); R("#F7DFA0", 36, sunY - 7, 24, 14);
        R("#E9B44C", 40, sunY - 7, 16, 14); R("#E9B44C", 38, sunY - 5, 20, 10);
        for (const c of clouds) {
          c.x += 0.04; if (c.x > W + 10) c.x = -c.w - 10;
          R("#FBF5E8", c.x, c.y, c.w, 3); R("#FBF5E8", c.x + 3, c.y - 2, c.w - 8, 2); R("#EADFC8", c.x + 2, c.y + 3, c.w - 4, 1);
        }
      }
      // 먼 산, 가까운 언덕
      const farC = dark ? "#2A3F3D" : "#8FAE9E", nearC = dark ? "#22312D" : "#477B83";
      for (let i = 0; i < W; i++) { const h = far(i); R(farC, i, h, 1, H - h); }
      if (!dark) for (let i = 0; i < W; i += 1) { const h = far(i); if (h < 61) R("#F2E8D5", i, h, 1, 1); }
      for (let i = 0; i < W; i++) { const h = near(i); R(nearC, i, h, 1, H - h); }
      const treeC = dark ? "#1D2B27" : "#3B6A5E";
      [[10, 86, 12], [130, 87, 10], [140, 88, 7], [176, 86, 13], [186, 88, 8]].forEach(([a, b, h]) => pine(a, b, h, treeC));

      // 땅
      const gy = 92;
      R(dark ? "#2A2523" : "#302B2A", 0, gy, W, H - gy);
      R(dark ? "#4A5A4E" : "#B8C2AF", 0, gy, W, 1);
      for (let i = 3; i < W; i += 11) R(dark ? "#3A3331" : "#433C3A", i, gy + 5 + (i % 3) * 3, 3, 1);

      // 제작소 건물
      const bx = 82, by = gy;
      R(dark ? "#BFB29B" : "#F2E8D5", bx, by - 18, 34, 18);                 // 벽
      for (let i = 0; i < 10; i++) R("#D65A45", bx - 3 + i, by - 19 - i, 40 - i * 2, 1); // 지붕(계단식)
      R("#A9432F", bx - 3, by - 19, 40, 1);
      R("#302B2A", bx + 16, by - 31, 4, 9);                          // 굴뚝
      R("#302B2A", bx + 4, by - 11, 7, 11);                                   // 문
      R("#E9B44C", bx + 9, by - 6, 1, 1);
      const flick = Math.sin(time / 180) > -0.7;
      R("#302B2A", bx + 15, by - 14, 15, 8);                                  // 창틀
      R(flick ? "#E9B44C" : "#D9A443", bx + 16, by - 13, 6, 6); R(flick ? "#E9B44C" : "#D9A443", bx + 23, by - 13, 6, 6);
      R("#302B2A", bx + 18, by - 11, 2, 4); R("#302B2A", bx + 25, by - 12, 1, 5); // 창 안 실루엣(모니터 앞 사람)
      R("#302B2A", bx + 9, by - 26, 18, 6); R("#E9B44C", bx + 10, by - 25, 16, 4);  // 간판
      for (let i = 0; i < 4; i++) R("#302B2A", bx + 12 + i * 4, by - 24, 2, 2);
      if (dark) { R("rgba(233,180,76,.18)", bx + 12, by - 4, 22, 4); }

      // 굴뚝 연기
      if (tick % 6 === 0) smoke.push({ x: bx + 17, y: by - 32, life: 0 });
      for (const s of smoke) { s.life++; s.y -= 0.25; s.x += Math.sin((s.life + s.x) / 8) * 0.15 + 0.08; }
      while (smoke.length && smoke[0].life > 120) smoke.shift();
      for (const s of smoke) { const a = 1 - s.life / 120; const sz = s.life > 50 ? 3 : 2; R(dark ? `rgba(200,192,176,${a * .5})` : `rgba(255,250,240,${a * .8})`, s.x, s.y, sz, sz); }

      // 걸어다니는 제작자
      walker.x += 0.18 * walker.dir;
      if (walker.x > 74) walker.dir = -1; if (walker.x < 22) walker.dir = 1;
      const wx = walker.x | 0, step = (Math.floor(time / 160) % 2);
      R("#302B2A", wx, gy - 9, 4, 2);                       // 머리카락
      R("#F2E8D5", wx, gy - 7, 4, 2);                       // 얼굴
      R("#302B2A", wx + (walker.dir > 0 ? 2 : 1), gy - 7, 1, 1);
      R("#D65A45", wx, gy - 5, 4, 3);                       // 옷
      R("#E9B44C", wx + (walker.dir > 0 ? 3 : 0), gy - 5, 1, 2); // 손에 든 것
      R("#302B2A", wx + (step ? 0 : 1), gy - 2, 1, 2); R("#302B2A", wx + (step ? 3 : 2), gy - 2, 1, 2);

      if (dark) for (const f of flies) {
        const fx = f.x + Math.sin(time / 900 + f.p) * 6, fy = f.y + Math.cos(time / 700 + f.p) * 3;
        if (Math.sin(time / 300 + f.p * 3) > 0) R("#E9B44C", fx, fy, 1, 1);
      }
    }

    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (!visible || now - last < 50) return;   // 20fps 로 충분
      last = now; tick++;
      draw(now);
    }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 });
    io.observe(cv);
    draw(performance.now());
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) raf = requestAnimationFrame(loop);
    return { stop() { cancelAnimationFrame(raf); io.disconnect(); }, redraw() { draw(performance.now()); } };
  }

  /* ---------- 헤더·i18n ---------- */
  function applyChrome() {
    const site = state.data?.site;
    document.documentElement.lang = state.lang;
    $$("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    $$("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === state.lang)));
    $("#themeBtn").setAttribute("aria-label", t("themeLabel"));
    if (site) {
      $$("[data-site-name]").forEach((el) => (el.textContent = L(site.name)));
      $$("[data-site-sub]").forEach((el) => (el.textContent = L(site.subtitle)));
    }
  }

  const footer = () => {
    const s = state.data.site;
    return `<footer class="footer"><div class="wrap">
      <span>© ${new Date().getFullYear()} ${esc(L(s.name))} · ${esc(L(s.footer))}</span>
      <span class="coin blink">${t("coin")}</span>
    </div></footer>`;
  };

  /* ---------- 홈 ---------- */
  function sortedGames() {
    const q = state.query.trim().toLowerCase();
    let list = state.data.games.filter((g) => state.cat === "all" || g.category === state.cat);
    if (q) list = list.filter((g) => [g.title?.ko, g.title?.en, g.summary?.ko, g.summary?.en, g.engine, g.version, ...(g.tags || []), L(catOf(g).name), statusOf(g).label]
      .join(" ").toLowerCase().includes(q));
    const by = {
      new: (a, b) => (b.date || "").localeCompare(a.date || ""),
      old: (a, b) => (a.date || "").localeCompare(b.date || ""),
      name: (a, b) => L(a.title).localeCompare(L(b.title), state.lang),
      prog: (a, b) => prog(b) - prog(a),
    }[state.sort];
    return list.sort(by);
  }

  function cardHTML(g) {
    const c = catOf(g), p = prog(g);
    return `<a class="card px" href="${href(g)}">
      <div class="card__media">
        <img class="pixelated" src="${esc(g.thumbnail)}" alt="" loading="lazy" />
        ${badge(g)}
        <span class="card__play" aria-hidden="true">${isPlayable(g) ? "▶ PLAY" : "◆ VIEW"}</span>
      </div>
      <div class="card__body">
        <div class="card__meta"><span class="cat-dot" style="--c:${colorVar(c.color)}"></span>${esc(L(c.name))}<span class="ver">${esc(g.version || "")}</span></div>
        <h3>${esc(L(g.title))}</h3>
        <p>${esc(L(g.summary))}</p>
        ${p < 100 ? barHTML(p, true) : ""}
      </div>
    </a>`;
  }

  function renderGrid() {
    const grid = $("#grid");
    if (!grid) return;
    const list = sortedGames();
    grid.innerHTML = list.length ? list.map(cardHTML).join("") : `<div class="empty px">${t("empty")}</div>`;
    $$("#chips .chip").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === state.cat)));
  }

  const featuredList = () => { const f = state.data.games.filter((g) => g.featured); return f.length ? f : state.data.games.slice(0, 3); };

  function spotHTML() {
    const list = featuredList();
    if (!list.length) return "";
    const i = ((state.spot % list.length) + list.length) % list.length;
    const g = list[i], c = catOf(g), n = (v) => String(v).padStart(2, "0");
    return `<div class="spot__frame px">
        <a class="spot__media" href="${href(g)}" tabindex="-1"><img class="pixelated" src="${esc(g.thumbnail)}" alt="${esc(L(g.title))}" /></a>
        <div class="spot__body">
          <div class="spot__top"><span class="pick">${t("todayPick")}</span><span>${n(i + 1)} / ${n(list.length)}</span></div>
          <div class="card__meta">${badge(g)}<span class="cat-dot" style="--c:${colorVar(c.color)}"></span>${esc(L(c.name))}<span class="ver">${esc(g.version || "")}</span></div>
          <h2>${esc(L(g.title))}</h2>
          <p>${esc(L(g.summary))}</p>
          <div>${isPlayable(g) ? `<a class="btn btn--primary" href="${href(g, true)}">${t("play")}</a>` : ""}<a class="btn" href="${href(g)}">${t("details")}</a></div>
          ${list.length > 1 ? `<div class="spot__ctrl">
            <div class="spot__dots">${list.map((_, k) => `<button type="button" data-spot="${k}" aria-label="${k + 1}" ${k === i ? 'aria-current="true"' : ""}></button>`).join("")}</div>
            <button type="button" class="btn btn--sm" data-spot-step="-1" aria-label="previous">◀</button>
            <button type="button" class="btn btn--sm" data-spot-step="1" aria-label="next">▶</button>
          </div>` : ""}
        </div>
      </div>`;
  }
  function renderSpot(animate) {
    const el = $("#spot");
    if (!el) return;
    el.innerHTML = spotHTML();
    if (animate) { el.classList.remove("spot--fade"); void el.offsetWidth; el.classList.add("spot--fade"); }
  }
  function startSpotTimer() {
    clearInterval(state.spotTimer);
    if (featuredList().length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    state.spotTimer = setInterval(() => {
      const el = $("#spot");
      if (!el || el.matches(":hover") || el.contains(document.activeElement)) return;
      state.spot++; renderSpot(true);
    }, 7000);
  }

  function benchHTML() {
    const list = state.data.games.filter((g) => prog(g) < 100).sort((a, b) => prog(b) - prog(a));
    if (!list.length) return `<div class="empty px">${t("benchEmpty")}</div>`;
    return `<div class="bench">${list.map((g) => `
      <a class="bench__row px" href="${href(g)}">
        <img class="pixelated" src="${esc(g.thumbnail)}" alt="" loading="lazy" />
        <div>
          <h3>${esc(L(g.title))}</h3>
          <div class="bench__meta">${badge(g)}<span class="ver">${esc(g.version || "")}</span><span>· ${esc(g.engine || "")}</span></div>
        </div>
        <div>
          ${barHTML(prog(g))}
          ${g.nextUp ? `<div class="bench__next"><b>▶ ${t("nextUp")}</b>${esc(L(g.nextUp))}</div>` : ""}
        </div>
      </a>`).join("")}</div>`;
  }

  function logBody(txt) {
    const lines = L(txt).split("\n");
    let out = "", inList = false;
    for (const ln of lines) {
      const m = ln.match(/^\s*-\s+(.*)$/);
      if (m) { if (!inList) { out += "<ul>"; inList = true; } out += `<li>${esc(m[1])}</li>`; }
      else { if (inList) { out += "</ul>"; inList = false; } if (ln.trim()) out += `<p>${esc(ln)}</p>`; }
    }
    return out + (inList ? "</ul>" : "");
  }

  function logHTML(entries, showGame = true) {
    return `<ol class="log">${entries.map((e) => {
      const g = e.game && gameById(e.game);
      const type = e.type || "note";
      return `<li class="t-${esc(type)}">
        <time datetime="${esc(e.date)}">${fmtDate(e.date, true)}</time>
        <div class="log__card px">
          <div class="log__head"><span class="badge badge--${esc(type)}">${esc(t("lt")[type] || type)}</span>
            ${showGame && g ? `<a href="${href(g)}">${esc(L(g.title))}</a>` : ""}
            ${e.version ? `<span class="ver">${esc(e.version)}</span>` : ""}</div>
          <h3>${esc(L(e.title))}</h3>
          <div class="log__body">${logBody(e.body)}</div>
        </div>
      </li>`;
    }).join("")}</ol>`;
  }
  const sortedLog = () => [...(state.data.devlog || [])].sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  function renderLog() {
    const el = $("#logList");
    if (!el) return;
    const all = sortedLog(), LIMIT = 4;
    const shown = state.logAll ? all : all.slice(0, LIMIT);
    el.innerHTML = logHTML(shown) + (all.length > LIMIT
      ? `<div class="log-more"><button type="button" class="btn btn--sm" id="logToggle">${state.logAll ? t("logLess") : t("logMore")(all.length - LIMIT)}</button></div>` : "");
  }

  function renderHome() {
    const s = state.data.site, games = state.data.games;
    const shipped = games.filter((g) => statusOf(g).key === "released").length;
    const inDev = games.length - shipped;
    const lastLog = sortedLog()[0];
    const cats = state.data.categories;
    const count = (id) => games.filter((g) => g.category === id).length;
    const menu = [["works", "menuWorks", "SELECT"], ["bench", "menuBench", "BENCH"], ["devlog", "menuLog", "LOG"], ["about", "menuAbout", "ABOUT"], ["contact", "menuContact", "MAIL"]];

    app.innerHTML = `
      <section class="hero wrap">
        <div class="title-screen px">
          <canvas id="scene" aria-hidden="true"></canvas>
          <div class="title-screen__logo">
            <h1 class="logo-text">${esc(L(s.name))}</h1>
            <span class="logo-sub">${esc(L(s.subtitle))} · EST. ${esc(s.since || "")}</span>
          </div>
          <nav class="title-menu px" aria-label="title menu"><ul>
            ${menu.map(([id, k, en]) => `<li><button type="button" data-goto="${id}">${t(k)}<small>${en}</small></button></li>`).join("")}
          </ul></nav>
        </div>
        <div class="hud px">
          <div><span>${t("hudWorks")}</span><b class="c2">${String(games.length).padStart(2, "0")}</b></div>
          <div><span>${t("hudShipped")}</span><b>${String(shipped).padStart(2, "0")}</b></div>
          <div><span>${t("hudDev")}</span><b>${String(inDev).padStart(2, "0")}</b></div>
          ${lastLog ? `<div><span>${t("hudBuild")}</span><b class="c2">${esc(lastLog.version || "")}</b><span>${fmtDate(lastLog.date, true)}</span></div>` : ""}
        </div>
        <p class="hero-tag" style="font-family:var(--body);color:var(--muted);max-width:640px;margin:22px 0 0;font-size:16px">${esc(L(s.tagline))}</p>
        <div class="spot" id="spot"></div>
      </section>

      <section class="section wrap" id="works">
        <div class="section__head"><div><p class="eyebrow">${t("worksEyebrow")}</p><h2 class="section__title">${t("worksTitle")}</h2></div></div>
        <div class="toolbar">
          <div class="chips" id="chips">
            <button type="button" class="chip" data-cat="all">${t("all")} <small>${games.length}</small></button>
            ${cats.map((c) => `<button type="button" class="chip" data-cat="${esc(c.id)}"><span class="cat-dot" style="--c:${colorVar(c.color)}"></span>${esc(L(c.name))} <small>${count(c.id)}</small></button>`).join("")}
          </div>
          <div class="controls">
            <label class="search"><span class="sr-only">${t("searchLabel")}</span>
              <input class="field" id="q" type="search" placeholder="${t("searchPh")}" value="${esc(state.query)}" autocomplete="off" />
            </label>
            <label class="select"><span class="sr-only">${t("sortLabel")}</span>
              <select class="field" id="sort">
                <option value="new">${t("sortNew")}</option><option value="old">${t("sortOld")}</option>
                <option value="name">${t("sortName")}</option><option value="prog">${t("sortProg")}</option>
              </select>
            </label>
          </div>
        </div>
        <div class="grid" id="grid"></div>
      </section>

      <section class="section wrap" id="bench">
        <div class="section__head"><div><p class="eyebrow">${t("benchEyebrow")}</p><h2 class="section__title">${t("benchTitle")}</h2></div></div>
        ${benchHTML()}
      </section>

      <section class="section wrap" id="devlog">
        <div class="section__head"><div><p class="eyebrow">${t("logEyebrow")}</p><h2 class="section__title">${t("logTitle")}</h2></div></div>
        <div id="logList"></div>
      </section>

      <section class="section wrap" id="about">
        <div class="about">
          <div>
            <p class="eyebrow">${t("aboutEyebrow")}</p>
            <h2 class="section__title" style="margin-bottom:22px">${esc(L(s.aboutTitle))}</h2>
            ${s.maker ? `<div class="maker px">${bitmapSVG(AVATAR)}<div><span class="lv">LV.${new Date().getFullYear() - (+s.since || new Date().getFullYear()) + 1} · SOLO DEV</span><b>${esc(L(s.maker.name))}</b><span>${esc(L(s.maker.role))}</span></div></div>` : ""}
            <div class="about__text">${paras(s.about)}</div>
          </div>
          <div>
            ${s.tools?.length ? `<p class="inv-title">${t("inventory")}</p><div class="inventory">${s.tools.map((x) => `<div class="slot px" title="${esc(L(x.note))}">${bitmapSVG(ICONS[x.icon] || ICONS.canvas)}<b>${esc(x.name)}</b><span>${esc(L(x.note))}</span></div>`).join("")}</div>` : ""}
          </div>
        </div>
      </section>

      <section class="wrap contact" id="contact">
        <p class="eyebrow">${t("contactEyebrow")}</p>
        <div class="dialog px" style="margin-top:28px">
          <span class="dialog__name">${esc(L(s.maker?.name || s.name))}</span>
          <h2>${esc(L(s.contactTitle))}</h2>
          <p>${esc(L(s.contactText))}</p>
          <div class="dialog__actions">
            ${s.email ? `<a class="btn btn--gold" href="mailto:${esc(s.email)}">${t("mail")}</a>` : ""}
            ${(s.links || []).map((l) => `<a class="btn" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join("")}
          </div>
          <span class="dialog__arrow blink" aria-hidden="true">▼</span>
        </div>
      </section>
      ${footer()}`;

    $("#sort").value = state.sort;
    state.scene = startScene($("#scene"));
    renderSpot(false);
    renderGrid();
    renderLog();
    startSpotTimer();
    document.title = `${L(s.name)} — ${L(s.subtitle)}`;
  }

  /* ---------- 상세 ---------- */
  function playerHTML(g) {
    const p = g.play || {};
    const ar = p.aspect || "16 / 9";
    const cover = `<img class="pixelated" src="${esc(g.thumbnail)}" alt="" />`;
    if (!isPlayable(g)) {
      return `<div class="player px" style="--ar:${esc(ar)}"><div class="player__cover">${cover}<span class="note">${t("soonNote")} · ${prog(g)}%</span></div></div>`;
    }
    if (p.type === "link") {
      return `<div class="player px" style="--ar:${esc(ar)}"><div class="player__cover">${cover}
        <a class="btn btn--primary" href="${esc(p.url)}" target="_blank" rel="noopener">${esc(L(p.label) || t("openExternal"))}</a></div></div>`;
    }
    return `<div class="player px" id="player" style="--ar:${esc(ar)}">
        <div class="player__cover">${cover}<button type="button" class="btn btn--primary" id="playBtn"><span class="blink">▶</span> ${t("playNow")}</button></div>
      </div>
      <div class="player__bar">
        <span class="hint">${t("playHint")}</span>
        <button type="button" class="btn btn--sm" id="fsBtn">${t("fullscreen")}</button>
        <a class="btn btn--sm" href="${esc(withLang(p.url))}" target="_blank" rel="noopener">${t("openTab")}</a>
      </div>`;
  }

  function startEmbed(g) {
    const box = $("#player");
    if (!box || box.querySelector("iframe")) return;
    const f = document.createElement("iframe");
    f.src = withLang(g.play.url);
    f.title = L(g.title);
    f.allow = "fullscreen; autoplay; gamepad; accelerometer; gyroscope";
    f.setAttribute("allowfullscreen", "");
    box.innerHTML = "";
    box.appendChild(f);
    f.addEventListener("load", () => { try { f.focus(); f.contentWindow.focus(); } catch (e) {} });
  }

  const ytId = (v) => { if (!v) return ""; const m = String(v).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : String(v); };

  function renderDetail(id, autoPlay) {
    const g = gameById(id);
    if (!g) {
      app.innerHTML = `<div class="wrap detail"><a class="back" href="#/">${t("back")}</a><h1 class="section__title">${t("notFound")}</h1></div>${footer()}`;
      return;
    }
    const c = catOf(g), st = statusOf(g), p = prog(g);
    const shots = g.screenshots || [];
    state.lbList = shots;
    const others = state.data.games.filter((x) => x.id !== g.id).sort((a, b) => (b.category === g.category) - (a.category === g.category)).slice(0, 3);
    const notes = sortedLog().filter((e) => e.game === g.id);
    const yt = ytId(g.trailer);
    const row = (k, v) => (v ? `<div class="row"><dt>${t(k)}</dt><dd>${esc(v)}</dd></div>` : "");

    app.innerHTML = `
      <article class="detail wrap">
        <a class="back" href="#/" data-back>${t("back")}</a>
        <header class="detail__head">
          <div class="detail__badges">${badge(g)}<span class="ver">${esc(g.version || "")}</span><span class="cat-dot" style="--c:${colorVar(c.color)}"></span>${esc(L(c.name))} · ${esc(g.engine || "")}</div>
          <h1>${esc(L(g.title))}</h1>
          <p class="lead">${esc(L(g.summary))}</p>
          ${g.tags?.length ? `<ul class="tags">${g.tags.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
        </header>

        ${playerHTML(g)}

        <div class="detail__body">
          <section class="prose"><h2 class="block-title">${t("aboutGame")}</h2>${paras(g.description || g.summary)}</section>
          <aside class="stat-panel px">
            ${barHTML(p)}
            <dl>
              ${row("status", st.label)}
              ${row("version", g.version)}
              ${p < 100 ? row("nextUp", L(g.nextUp)) : ""}
              ${row("genre", L(c.name))}
              ${row("engine", g.engine)}
              ${row("released", fmtDate(g.date))}
              ${row("controls", L(g.controls))}
            </dl>
          </aside>
        </div>

        ${yt ? `<section class="block"><h2 class="block-title">${t("trailer")}</h2><div class="video px">
          <iframe src="https://www.youtube-nocookie.com/embed/${esc(yt)}" title="${esc(L(g.title))}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div></section>` : ""}

        ${shots.length ? `<section class="block"><h2 class="block-title">${t("gallery")}</h2><div class="gallery">
          ${shots.map((s, k) => `<button type="button" class="px" data-shot="${k}" aria-label="${t("gallery")} ${k + 1}"><img class="pixelated" src="${esc(s)}" alt="" loading="lazy" /></button>`).join("")}
        </div></section>` : ""}

        ${notes.length ? `<section class="block"><h2 class="block-title">${t("patch")}</h2>${logHTML(notes, false)}</section>` : ""}

        ${others.length ? `<section class="block"><h2 class="block-title">${t("more")}</h2>
          <div class="grid">${others.map(cardHTML).join("")}</div></section>` : ""}
      </article>
      ${footer()}`;

    document.title = `${L(g.title)} — ${L(state.data.site.name)}`;
    if (autoPlay && isPlayable(g) && g.play.type === "embed") startEmbed(g);
    $("#playBtn")?.addEventListener("click", () => startEmbed(g));
    $("#fsBtn")?.addEventListener("click", () => {
      startEmbed(g);
      const box = $("#player");
      (box.requestFullscreen || box.webkitRequestFullscreen)?.call(box);
    });
  }

  /* ---------- 라이트박스 ---------- */
  const lb = $("#lightbox");
  function openLb(i) {
    state.lbIndex = i;
    $("img", lb).src = state.lbList[i];
    $$(".lightbox__nav", lb).forEach((b) => (b.hidden = state.lbList.length < 2));
    if (!lb.open) lb.showModal();
  }
  lb.addEventListener("click", (e) => {
    const a = e.target.closest("[data-lb]")?.dataset.lb, n = state.lbList.length;
    if (a === "close" || e.target === lb) lb.close();
    else if (a === "prev") openLb((state.lbIndex - 1 + n) % n);
    else if (a === "next") openLb((state.lbIndex + 1) % n);
  });
  lb.addEventListener("keydown", (e) => {
    const n = state.lbList.length;
    if (e.key === "ArrowLeft") openLb((state.lbIndex - 1 + n) % n);
    if (e.key === "ArrowRight") openLb((state.lbIndex + 1) % n);
  });

  /* ---------- 라우터 ---------- */
  function route() {
    clearInterval(state.spotTimer);
    state.scene?.stop(); state.scene = null;
    const h = location.hash || "#/";
    const m = h.match(/^#\/game\/([^?]+)(\?.*)?$/);
    if (m) {
      renderDetail(decodeURIComponent(m[1]), /[?&]play=1/.test(m[2] || ""));
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    renderHome();
    const target = state.pendingScroll || (h.startsWith("#/") ? null : h.slice(1));
    state.pendingScroll = null;
    if (target && document.getElementById(target)) requestAnimationFrame(() => document.getElementById(target).scrollIntoView({ behavior: "smooth" }));
    else window.scrollTo({ top: 0, behavior: "instant" });
  }

  function goto(section) {
    if (!/^#\/game\//.test(location.hash) && document.getElementById(section)) {
      document.getElementById(section).scrollIntoView({ behavior: "smooth" });
    } else {
      state.pendingScroll = section;
      if (location.hash === "#/" ) route(); else location.hash = "#/";
    }
  }

  /* ---------- 이벤트 ---------- */
  document.addEventListener("click", (e) => {
    const go = e.target.closest("[data-goto]");
    if (go) { goto(go.dataset.goto); return; }
    const lang = e.target.closest("[data-lang]");
    if (lang) {
      state.lang = lang.dataset.lang;
      try { localStorage.setItem("pg-lang", state.lang); } catch (_) {}
      applyChrome();
      const y = window.scrollY;
      route();
      window.scrollTo({ top: y, behavior: "instant" });
      return;
    }
    if (e.target.closest("#themeBtn")) {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("pg-theme", next); } catch (_) {}
      state.scene?.redraw();
      return;
    }
    if (e.target.closest("[data-back]")) {
      // 목록에서 왔으면 원래 스크롤 위치(게임 고르기)로
      e.preventDefault(); state.pendingScroll = "works"; location.hash = "#/"; return;
    }
    const chip = e.target.closest("#chips .chip");
    if (chip) { state.cat = chip.dataset.cat; renderGrid(); return; }
    if (e.target.closest("#logToggle")) {
      state.logAll = !state.logAll; renderLog();
      if (!state.logAll) $("#devlog").scrollIntoView({ behavior: "smooth" });
      return;
    }
    const dot = e.target.closest("[data-spot]");
    if (dot) { state.spot = +dot.dataset.spot; renderSpot(true); startSpotTimer(); return; }
    const step = e.target.closest("[data-spot-step]");
    if (step) { state.spot += +step.dataset.spotStep; renderSpot(true); startSpotTimer(); return; }
    const shot = e.target.closest("[data-shot]");
    if (shot) openLb(+shot.dataset.shot);
  });
  // 타이틀 메뉴: 방향키로 커서 이동
  document.addEventListener("keydown", (e) => {
    const btn = e.target.closest?.(".title-menu button");
    if (!btn || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const items = $$(".title-menu button"), i = items.indexOf(btn);
    items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
  });
  document.addEventListener("input", (e) => { if (e.target.id === "q") { state.query = e.target.value; renderGrid(); } });
  document.addEventListener("change", (e) => { if (e.target.id === "sort") { state.sort = e.target.value; renderGrid(); } });
  window.addEventListener("hashchange", route);

  /* ---------- 시작 ---------- */
  fetch("games.json", { cache: "no-cache" })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => {
      data.categories ||= []; data.games ||= []; data.devlog ||= [];
      state.data = data;
      applyChrome();
      route();
    })
    .catch((err) => {
      console.error(err);
      applyChrome();
      app.innerHTML = `<div class="wrap loading">${t("loadError")}</div>`;
    });
})();
