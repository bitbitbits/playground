/* 플레이그라운드 — games.json 하나로 돌아가는 정적 게임 공방 사이트 */
(() => {
  "use strict";

  const UI = {
    ko: {
      navWorks: "작품", navAbout: "소개", navContact: "연락",
      themeLabel: "테마 전환",
      heroKicker: "개인 게임 공방",
      seeWorks: "작품 보기", playLatest: "최신작 플레이",
      statWorks: "작품", statPlayable: "바로 플레이", statSince: "시작",
      featured: "추천작", play: "플레이", details: "자세히",
      worksTitle: "작품 진열장", worksKicker: "모든 작품",
      all: "전체", searchPh: "작품 검색", sortNew: "최신순", sortOld: "오래된순", sortName: "이름순",
      sortLabel: "정렬", searchLabel: "검색",
      empty: "조건에 맞는 작품이 없어요.",
      soon: "준비 중", playable: "플레이 가능",
      aboutKicker: "공방 소개",
      contactKicker: "연락",
      mail: "메일 보내기",
      back: "모든 작품",
      playNow: "▶ 지금 플레이", openTab: "새 탭에서 열기", fullscreen: "전체화면",
      openExternal: "열기 ↗", soonNote: "아직 다듬는 중이에요",
      playHint: "게임 화면을 한 번 클릭하면 키보드 조작이 시작돼요.",
      aboutGame: "이 작품에 대해", genre: "장르", engine: "엔진", released: "공개일", updated: "업데이트",
      controls: "조작법", trailer: "영상", gallery: "스크린샷", more: "다른 작품",
      notFound: "작품을 찾을 수 없어요.",
      loadError: "games.json을 불러오지 못했어요. 로컬에서는 간이 서버로 열어야 해요 (README 참고).",
    },
    en: {
      navWorks: "Works", navAbout: "About", navContact: "Contact",
      themeLabel: "Toggle theme",
      heroKicker: "A one-person game workshop",
      seeWorks: "Browse works", playLatest: "Play the latest",
      statWorks: "Works", statPlayable: "Playable now", statSince: "Since",
      featured: "Featured", play: "Play", details: "Details",
      worksTitle: "The shelf", worksKicker: "All works",
      all: "All", searchPh: "Search works", sortNew: "Newest", sortOld: "Oldest", sortName: "A–Z",
      sortLabel: "Sort", searchLabel: "Search",
      empty: "No works match that.",
      soon: "Coming soon", playable: "Playable",
      aboutKicker: "About the workshop",
      contactKicker: "Contact",
      mail: "Send an email",
      back: "All works",
      playNow: "▶ Play now", openTab: "Open in new tab", fullscreen: "Fullscreen",
      openExternal: "Open ↗", soonNote: "Still being polished",
      playHint: "Click the game once to give it keyboard focus.",
      aboutGame: "About this work", genre: "Genre", engine: "Engine", released: "Released", updated: "Updated",
      controls: "Controls", trailer: "Video", gallery: "Screenshots", more: "More works",
      notFound: "That work doesn't exist.",
      loadError: "Couldn't load games.json. Open the site through a local server (see README).",
    },
  };

  const state = {
    data: null,
    lang: document.documentElement.lang === "en" ? "en" : "ko",
    cat: "all",
    sort: "new",
    query: "",
    spot: 0,
    spotTimer: null,
    pendingScroll: null,
    lbList: [],
    lbIndex: 0,
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = $("#app");
  const t = (k) => UI[state.lang][k] ?? k;
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // {ko, en} 객체 또는 문자열 → 현재 언어 문자열
  const L = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v[state.lang] ?? v.ko ?? v.en ?? "" : v ?? "");
  const paras = (txt) => L(txt).split(/\n{2,}/).map((p) => `<p>${esc(p)}</p>`).join("");
  const fmtDate = (d) => {
    if (!d) return "";
    const dt = new Date(d + "T00:00:00");
    return isNaN(dt) ? d : dt.toLocaleDateString(state.lang === "ko" ? "ko-KR" : "en-US", { year: "numeric", month: "short", day: "numeric" });
  };
  const catOf = (g) => state.data.categories.find((c) => c.id === g.category) || { id: g.category, name: g.category, color: "teal" };
  const colorVar = (c) => (/^#|^rgb|^hsl/.test(c || "") ? c : `var(--${c || "teal"})`);
  const isPlayable = (g) => g.play && (g.play.type === "embed" || g.play.type === "link") && g.status !== "soon";
  const withLang = (url) => {
    if (!url || /^https?:/i.test(url)) return url;
    return url + (url.includes("?") ? "&" : "?") + "lang=" + state.lang;
  };

  /* ---------- chrome (header/footer, i18n) ---------- */
  function applyChrome() {
    const site = state.data?.site;
    document.documentElement.lang = state.lang;
    $$("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    $$("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === state.lang)));
    $("#themeBtn").setAttribute("aria-label", t("themeLabel"));
    if (site) $$("[data-site-name]").forEach((el) => (el.textContent = L(site.name)));
  }

  function footer() {
    const s = state.data.site;
    return `<footer class="footer"><div class="wrap">
      <span>© ${new Date().getFullYear()} ${esc(L(s.name))}</span>
      <span>${esc(L(s.footer))}</span>
    </div></footer>`;
  }

  /* ---------- home ---------- */
  function sortedGames() {
    const q = state.query.trim().toLowerCase();
    let list = state.data.games.filter((g) => state.cat === "all" || g.category === state.cat);
    if (q) {
      list = list.filter((g) => {
        const hay = [g.title?.ko, g.title?.en, g.summary?.ko, g.summary?.en, g.engine, ...(g.tags || []), L(catOf(g).name)]
          .join(" ").toLowerCase();
        return hay.includes(q);
      });
    }
    const by = {
      new: (a, b) => (b.date || "").localeCompare(a.date || ""),
      old: (a, b) => (a.date || "").localeCompare(b.date || ""),
      name: (a, b) => L(a.title).localeCompare(L(b.title), state.lang),
    }[state.sort];
    return list.sort(by);
  }

  function cardHTML(g) {
    const c = catOf(g);
    const badge = g.status === "soon" ? `<span class="badge">${t("soon")}</span>` : "";
    return `<a class="card" href="#/game/${encodeURIComponent(g.id)}">
      <div class="card__media">
        <img src="${esc(g.thumbnail)}" alt="" loading="lazy" />
        ${badge}
        <span class="card__go" aria-hidden="true">→</span>
      </div>
      <div>
        <div class="card__meta"><span class="cat-dot" style="--c:${colorVar(c.color)}"></span>${esc(L(c.name))}<span class="sep">·</span>${esc(g.engine || "")}</div>
        <h3>${esc(L(g.title))}</h3>
        <p>${esc(L(g.summary))}</p>
      </div>
    </a>`;
  }

  function renderGrid() {
    const grid = $("#grid");
    if (!grid) return;
    const list = sortedGames();
    grid.innerHTML = list.length ? list.map(cardHTML).join("") : `<div class="empty">${t("empty")}</div>`;
    $$("#chips .chip").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === state.cat)));
  }

  function featuredList() {
    const f = state.data.games.filter((g) => g.featured);
    return f.length ? f : state.data.games.slice(0, 3);
  }

  function spotHTML() {
    const list = featuredList();
    if (!list.length) return "";
    const i = ((state.spot % list.length) + list.length) % list.length;
    const g = list[i];
    const c = catOf(g);
    const n = (x) => String(x).padStart(2, "0");
    const primary = isPlayable(g)
      ? `<a class="btn btn--primary" href="#/game/${encodeURIComponent(g.id)}?play=1">${t("play")} →</a>`
      : "";
    return `<div class="spot__frame">
        <a class="spot__media" href="#/game/${encodeURIComponent(g.id)}" tabindex="-1"><img src="${esc(g.thumbnail)}" alt="${esc(L(g.title))}" /></a>
        <div class="spot__body">
          <div class="spot__num"><span>${t("featured")}</span><span>${n(i + 1)} / ${n(list.length)}</span></div>
          <div class="card__meta"><span class="cat-dot" style="--c:${colorVar(c.color)}"></span>${esc(L(c.name))}<span class="sep">·</span>${esc(g.engine || "")}</div>
          <h2>${esc(L(g.title))}</h2>
          <p>${esc(L(g.summary))}</p>
          <div class="hero__actions">${primary}<a class="btn" href="#/game/${encodeURIComponent(g.id)}">${t("details")}</a></div>
          ${list.length > 1 ? `<div class="spot__ctrl">
            <div class="spot__dots">${list.map((_, k) => `<button type="button" data-spot="${k}" aria-label="${k + 1}" ${k === i ? 'aria-current="true"' : ""}></button>`).join("")}</div>
            <button type="button" class="spot__arrow" data-spot-step="-1" aria-label="previous">‹</button>
            <button type="button" class="spot__arrow" data-spot-step="1" aria-label="next">›</button>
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

  function renderHome() {
    const s = state.data.site;
    const games = state.data.games;
    const playable = games.filter(isPlayable).length;
    const latest = [...games].filter(isPlayable).sort((a, b) => (b.date || "").localeCompare(a.date || ""))[0];
    const cats = state.data.categories;
    const count = (id) => games.filter((g) => g.category === id).length;

    app.innerHTML = `
      <section class="hero wrap">
        <div class="hero__grid">
          <div>
            <p class="kicker">${t("heroKicker")}</p>
            <h1>${L(s.headline)}</h1>
          </div>
          <div class="hero__side">
            <p class="hero__lead">${esc(L(s.tagline))}</p>
            <div class="hero__actions">
              <button type="button" class="btn" data-goto="works">${t("seeWorks")}</button>
              ${latest ? `<a class="btn btn--primary" href="#/game/${encodeURIComponent(latest.id)}?play=1">${t("playLatest")} →</a>` : ""}
            </div>
            <div class="stats">
              <div><b>${games.length}</b><span>${t("statWorks")}</span></div>
              <div><b>${playable}</b><span>${t("statPlayable")}</span></div>
              ${s.since ? `<div><b>${esc(s.since)}</b><span>${t("statSince")}</span></div>` : ""}
            </div>
          </div>
        </div>
        <div class="spot" id="spot"></div>
      </section>

      <section class="section wrap" id="works">
        <div class="section__head">
          <div><p class="kicker">${t("worksKicker")}</p><h2 class="section__title">${t("worksTitle")}</h2></div>
        </div>
        <div class="toolbar">
          <div class="chips" id="chips">
            <button type="button" class="chip" data-cat="all">${t("all")} <small>${games.length}</small></button>
            ${cats.map((c) => `<button type="button" class="chip" data-cat="${esc(c.id)}"><span class="cat-dot" style="--c:${colorVar(c.color)}"></span>${esc(L(c.name))} <small>${count(c.id)}</small></button>`).join("")}
          </div>
          <div class="controls">
            <label class="search"><span class="sr-only">${t("searchLabel")}</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
              <input class="field" id="q" type="search" placeholder="${t("searchPh")}" value="${esc(state.query)}" autocomplete="off" />
            </label>
            <label><span class="sr-only">${t("sortLabel")}</span>
              <select class="field" id="sort">
                <option value="new">${t("sortNew")}</option>
                <option value="old">${t("sortOld")}</option>
                <option value="name">${t("sortName")}</option>
              </select>
            </label>
          </div>
        </div>
        <div class="grid" id="grid"></div>
      </section>

      <section class="section wrap" id="about">
        <div class="about">
          <div><p class="kicker">${t("aboutKicker")}</p><h2 class="section__title">${esc(L(s.aboutTitle))}</h2></div>
          <div>
            <div class="about__text">${paras(s.about)}</div>
            ${s.tools?.length ? `<div class="tools-list">${s.tools.map((x) => `<div><b>${esc(x.name)}</b><span>${esc(L(x.note))}</span></div>`).join("")}</div>` : ""}
          </div>
        </div>
      </section>

      <section class="wrap" id="contact">
        <div class="contact">
          <div>
            <p class="kicker">${t("contactKicker")}</p>
            <h2>${esc(L(s.contactTitle))}</h2>
            <p>${esc(L(s.contactText))}</p>
          </div>
          <div class="contact__actions">
            ${s.email ? `<a class="btn btn--primary" href="mailto:${esc(s.email)}">✉ ${t("mail")}</a>` : ""}
            ${(s.links || []).map((l) => `<a class="btn" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join("")}
          </div>
        </div>
      </section>
      ${footer()}`;

    $("#sort").value = state.sort;
    renderSpot(false);
    renderGrid();
    startSpotTimer();
    document.title = L(s.name);
  }

  /* ---------- detail ---------- */
  function playerHTML(g) {
    const p = g.play || {};
    const ar = p.aspect || "16 / 9";
    const cover = `<img src="${esc(g.thumbnail)}" alt="" />`;
    if (g.status === "soon" || !p.type || p.type === "none") {
      return `<div class="player" style="--ar:${esc(ar)}"><div class="player__cover">${cover}<span class="note">${t("soonNote")}</span></div></div>`;
    }
    if (p.type === "link") {
      return `<div class="player" style="--ar:${esc(ar)}"><div class="player__cover">${cover}
        <a class="btn btn--primary" href="${esc(p.url)}" target="_blank" rel="noopener">${esc(L(p.label) || t("openExternal"))}</a></div></div>`;
    }
    return `<div class="player" id="player" style="--ar:${esc(ar)}">
        <div class="player__cover">${cover}<button type="button" class="btn btn--primary" id="playBtn">${t("playNow")}</button></div>
      </div>
      <div class="player__bar">
        <span class="hint">${t("playHint")}</span>
        <button type="button" class="btn btn--sm" id="fsBtn">⛶ ${t("fullscreen")}</button>
        <a class="btn btn--sm" href="${esc(withLang(p.url))}" target="_blank" rel="noopener">${t("openTab")} ↗</a>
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

  function ytId(v) {
    if (!v) return "";
    const m = String(v).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
    return m ? m[1] : String(v);
  }

  function renderDetail(id, autoPlay) {
    const g = state.data.games.find((x) => x.id === id);
    if (!g) {
      app.innerHTML = `<div class="wrap detail"><a class="back" href="#/">← ${t("back")}</a><h1>${t("notFound")}</h1></div>${footer()}`;
      return;
    }
    const c = catOf(g);
    const shots = g.screenshots || [];
    state.lbList = shots;
    const others = state.data.games.filter((x) => x.id !== g.id)
      .sort((a, b) => (a.category === g.category ? -1 : 0) - (b.category === g.category ? -1 : 0)).slice(0, 3);
    const yt = ytId(g.trailer);
    const row = (k, v) => (v ? `<div class="row"><dt>${t(k)}</dt><dd>${esc(v)}</dd></div>` : "");

    app.innerHTML = `
      <article class="detail wrap">
        <a class="back" href="#/">← ${t("back")}</a>
        <header class="detail__head">
          <div>
            <div class="card__meta" style="margin-bottom:12px"><span class="cat-dot" style="--c:${colorVar(c.color)}"></span>${esc(L(c.name))}<span class="sep">·</span>${esc(g.engine || "")}${g.status === "soon" ? `<span class="sep">·</span>${t("soon")}` : ""}</div>
            <h1>${esc(L(g.title))}</h1>
            <p class="lead">${esc(L(g.summary))}</p>
            ${g.tags?.length ? `<ul class="tags">${g.tags.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
          </div>
        </header>

        ${playerHTML(g)}

        <div class="detail__body">
          <section class="prose"><h2>${t("aboutGame")}</h2>${paras(g.description || g.summary)}</section>
          <aside class="facts"><dl>
            ${row("genre", L(c.name))}
            ${row("engine", g.engine)}
            ${row("released", fmtDate(g.date))}
            ${row("updated", fmtDate(g.updated))}
            ${row("controls", L(g.controls))}
          </dl></aside>
        </div>

        ${yt ? `<section class="block"><h2>${t("trailer")}</h2><div class="video">
          <iframe src="https://www.youtube-nocookie.com/embed/${esc(yt)}" title="${esc(L(g.title))}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div></section>` : ""}

        ${shots.length ? `<section class="block"><h2>${t("gallery")}</h2><div class="gallery">
          ${shots.map((s, k) => `<button type="button" data-shot="${k}" aria-label="${t("gallery")} ${k + 1}"><img src="${esc(s)}" alt="" loading="lazy" /></button>`).join("")}
        </div></section>` : ""}

        ${others.length ? `<section class="block"><div class="section__head"><h2 class="section__title" style="font-size:26px">${t("more")}</h2></div>
          <div class="grid">${others.map(cardHTML).join("")}</div></section>` : ""}
      </article>
      ${footer()}`;

    document.title = `${L(g.title)} — ${L(state.data.site.name)}`;
    if (autoPlay && isPlayable(g) && g.play.type === "embed") startEmbed(g);

    const playBtn = $("#playBtn");
    playBtn?.addEventListener("click", () => startEmbed(g));
    $("#fsBtn")?.addEventListener("click", () => {
      startEmbed(g);
      const box = $("#player");
      (box.requestFullscreen || box.webkitRequestFullscreen)?.call(box);
    });
  }

  /* ---------- lightbox ---------- */
  const lb = $("#lightbox");
  function openLb(i) {
    state.lbIndex = i;
    $("img", lb).src = state.lbList[i];
    $$(".lightbox__nav", lb).forEach((b) => (b.hidden = state.lbList.length < 2));
    if (!lb.open) lb.showModal();
  }
  lb.addEventListener("click", (e) => {
    const a = e.target.closest("[data-lb]")?.dataset.lb;
    const n = state.lbList.length;
    if (a === "close" || e.target === lb) lb.close();
    else if (a === "prev") openLb((state.lbIndex - 1 + n) % n);
    else if (a === "next") openLb((state.lbIndex + 1) % n);
  });
  lb.addEventListener("keydown", (e) => {
    const n = state.lbList.length;
    if (e.key === "ArrowLeft") openLb((state.lbIndex - 1 + n) % n);
    if (e.key === "ArrowRight") openLb((state.lbIndex + 1) % n);
  });

  /* ---------- router ---------- */
  function route() {
    clearInterval(state.spotTimer);
    const h = location.hash || "#/";
    const m = h.match(/^#\/game\/([^?]+)(\?.*)?$/);
    if (m) {
      const autoPlay = /[?&]play=1/.test(m[2] || "");
      renderDetail(decodeURIComponent(m[1]), autoPlay);
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      renderHome();
      const target = state.pendingScroll || (h.startsWith("#/") ? null : h.slice(1));
      state.pendingScroll = null;
      if (target && document.getElementById(target)) {
        requestAnimationFrame(() => document.getElementById(target).scrollIntoView({ behavior: "smooth" }));
      } else {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    }
  }

  function goto(section) {
    const onHome = !/^#\/game\//.test(location.hash);
    if (onHome && document.getElementById(section)) {
      document.getElementById(section).scrollIntoView({ behavior: "smooth" });
    } else {
      state.pendingScroll = section;
      location.hash = "#/";
    }
  }

  /* ---------- global events ---------- */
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
      return;
    }
    const chip = e.target.closest("#chips .chip");
    if (chip) { state.cat = chip.dataset.cat; renderGrid(); return; }
    const dot = e.target.closest("[data-spot]");
    if (dot) { state.spot = +dot.dataset.spot; renderSpot(true); startSpotTimer(); return; }
    const step = e.target.closest("[data-spot-step]");
    if (step) { state.spot += +step.dataset.spotStep; renderSpot(true); startSpotTimer(); return; }
    const shot = e.target.closest("[data-shot]");
    if (shot) { openLb(+shot.dataset.shot); }
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "q") { state.query = e.target.value; renderGrid(); }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "sort") { state.sort = e.target.value; renderGrid(); }
  });
  window.addEventListener("hashchange", route);

  /* ---------- boot ---------- */
  fetch("games.json", { cache: "no-cache" })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => {
      data.categories ||= [];
      data.games ||= [];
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
