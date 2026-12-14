// 예시 작품용 도트 썸네일·스크린샷 생성기 (node tools/make-art.mjs)
// 80×50 픽셀 버퍼에 그린 뒤 같은 색이 이어지는 가로 구간을 rect 하나로 묶어 SVG로 저장한다.
// 실제 게임을 올릴 땐 진짜 스크린샷(PNG/WebP)을 쓰면 돼.
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const C = {
  cream: "#F2E8D5", paper: "#F8F1E4", charcoal: "#302B2A", mustard: "#E9B44C", coral: "#D65A45",
  teal: "#477B83", sage: "#B8C2AF", night: "#1E2A2C", night2: "#26393B", night3: "#2F4A4C",
  dark: "#262120", tile: "#3B3432", gold2: "#F7DFA0", moss1: "#5E8F6E", moss2: "#7FA07A", moss3: "#3E6B5A",
};
const W = 80, H = 50;

function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
function canvas(bg) {
  const px = Array.from({ length: H }, () => Array(W).fill(bg));
  const set = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H) px[y][x] = c; };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
  const sprite = (rows, x, y, map) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (map[ch]) set(x + i, y + j, map[ch]); }));
  const circle = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) set(cx + x, cy + y, c); };
  const ring = (cx, cy, rx, ry, c) => { for (let a = 0; a < 360; a += 1.5) { const t = (a * Math.PI) / 180; set(Math.round(cx + Math.cos(t) * rx), Math.round(cy + Math.sin(t) * ry), c); } };
  const toSVG = () => {
    let r = "";
    px.forEach((row, y) => {
      let x = 0;
      while (x < W) { let e = x; while (e + 1 < W && row[e + 1] === row[x]) e++; r += `<rect x="${x}" y="${y}" width="${e - x + 1}" height="1" fill="${row[x]}"/>`; x = e + 1; }
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="800" height="500" shape-rendering="crispEdges">${r}</svg>\n`;
  };
  return { set, rect, sprite, circle, ring, toSVG };
}
const out = (p, s) => { const f = join(root, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s); console.log("wrote", p, (s.length / 1024).toFixed(1) + "KB"); };

const STAR = ["..w..", ".www.", "wwwww", ".www.", ".w.w."];
const BIG_STAR = ["...m...", "...m...", "..mmm..", "mmmmmmm", ".mmmmm.", "..mmm..", ".mm.mm.", "m.....m"];
const BOMB = ["....c", "...k.", ".kkk.", "kkwkk", "kkkkk", ".kkk."];
const BASKET = ["mmmmmmmmmmmm", "cccccccccccc", ".cckcckcckc.", "..cccccccc.."];

// ---- 별 줍기 ----
function starCatcher(seed, basketX) {
  const r = rng(seed), g = canvas(C.night);
  const bands = [C.night, C.night, C.night2, C.night2, C.night3, C.teal];
  bands.forEach((c, i) => g.rect(0, i * 7, W, 7, c));
  g.rect(0, 42, W, 2, C.teal);
  for (let i = 0; i < 40; i++) g.set(r() * W, r() * 36, r() < 0.3 ? C.cream : "#8FA5A3");
  for (let i = 0; i < 6; i++) g.sprite(STAR, 4 + r() * 70, 3 + r() * 28, { w: C.cream });
  g.sprite(BIG_STAR, 10 + r() * 55, 6 + r() * 18, { m: C.mustard });
  for (let i = 0; i < 2; i++) g.sprite(BOMB, 8 + r() * 64, 8 + r() * 22, { k: C.charcoal, w: C.cream, c: C.coral });
  g.rect(0, 44, W, 6, C.charcoal); g.rect(0, 44, W, 1, C.sage);
  g.sprite(BASKET, basketX, 40, { m: C.mustard, c: C.coral, k: "#A9432F" });
  // HUD 점수
  g.rect(2, 2, 13, 3, C.charcoal); for (let i = 0; i < 4; i++) g.rect(3 + i * 3, 3, 2, 1, C.cream);
  for (let i = 0; i < 3; i++) g.rect(W - 4 - i * 3, 2, 2, 2, C.coral);
  return g.toSVG();
}

// ---- 타일 뒤집기 ----
function tileFlip(seed, on) {
  const r = rng(seed), g = canvas(C.charcoal);
  for (let y = 0; y < H; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < W; x += 4) g.set(x, y, "#3A3433");
  const n = 5, s = 6, gap = 1, total = n * s + (n - 1) * gap, ox = 24, oy = (H - total) / 2 | 0;
  g.rect(ox - 2, oy - 2, total + 4, total + 4, C.dark);
  for (let i = 0; i < n * n; i++) {
    const lit = on ? on.includes(i) : r() < 0.42;
    const x = ox + (i % n) * (s + gap), y = oy + Math.floor(i / n) * (s + gap);
    g.rect(x, y, s, s, lit ? C.mustard : C.tile);
    g.rect(x, y + s - 1, s, 1, lit ? "#C9963A" : "#2E2826");
    if (lit) g.set(x + 1, y + 1, C.gold2);
  }
  g.circle(10, 10, 5, C.coral);
  g.rect(64, 34, 8, 8, C.teal); g.rect(65, 35, 6, 6, "#5B9199");
  g.sprite(["k...", "kk..", "kwk.", "kwwk", "kwkk", "kk.."], 50, 22, { k: C.cream, w: C.charcoal });
  return g.toSVG();
}

// ---- 이끼 정원 ----
function mossGarden() {
  const r = rng(7), g = canvas(C.paper);
  [C.cream, C.paper, C.paper].forEach((c, i) => g.rect(0, i * 8, W, 8, c));
  g.circle(62, 11, 6, C.mustard); g.circle(62, 11, 4, C.gold2);
  for (let x = 0; x < W; x++) { const h = 30 + Math.round(3 * Math.sin(x * 0.12) + 2 * Math.sin(x * 0.31)); g.rect(x, h, 1, H - h, C.sage); }
  for (let i = 0; i < 90; i++) { const x = r() * W, y = 32 + r() * 18; g.set(x, y, [C.moss1, C.moss2, C.moss3, C.teal][i % 4]); g.set(x + 1, y, [C.moss1, C.moss2, C.moss3][i % 3]); }
  for (let i = 0; i < 9; i++) g.circle(6 + i * 9 + r() * 3, 38 + r() * 6, 2 + (r() * 2 | 0), [C.moss1, C.moss3, C.moss2][i % 3]);
  // 물뿌리개
  g.sprite(["..kkkk...", ".k....k..", "kttttttkkk", "kttttttk..", "kttttttk..", ".kkkkkk..."], 14, 16, { k: C.charcoal, t: C.teal });
  for (let i = 0; i < 4; i++) g.set(25 + i, 19 + i * 2, "#8FB8C2");
  g.rect(0, 47, W, 3, C.charcoal);
  return g.toSVG();
}

// ---- 궤도 실험실 ----
function orbitLab() {
  const r = rng(3), g = canvas(C.charcoal);
  for (let i = 0; i < 50; i++) g.set(r() * W, r() * H, r() < 0.4 ? C.cream : "#5A5250");
  [[11, 6], [19, 10], [28, 15], [37, 20]].forEach(([rx, ry]) => g.ring(40, 25, rx, ry, "#4A4341"));
  g.circle(40, 25, 5, C.mustard); g.circle(39, 24, 2, C.gold2);
  g.circle(51, 21, 1, C.coral); g.circle(22, 31, 2, C.teal); g.circle(66, 32, 1, C.sage); g.circle(8, 22, 2, C.cream);
  g.set(23, 28, C.cream); g.set(24, 27, C.cream); g.set(25, 26, C.cream);
  return g.toSVG();
}

out("games/star-catcher/thumb.svg", starCatcher(11, 34));
out("games/star-catcher/shot-1.svg", starCatcher(29, 12));
out("games/star-catcher/shot-2.svg", starCatcher(53, 58));
out("games/tile-flip/thumb.svg", tileFlip(5));
out("games/tile-flip/shot-1.svg", tileFlip(0, [6, 7, 8, 12, 16, 17, 18]));
out("games/moss-garden/thumb.svg", mossGarden());
out("games/orbit-lab/thumb.svg", orbitLab());
