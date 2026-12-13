// 예시 작품용 썸네일·스크린샷 SVG 생성기 (node tools/make-art.mjs)
// 실제 게임을 올릴 땐 이 파일 대신 진짜 스크린샷(PNG/JPG/WebP)을 쓰면 돼.
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const C = { cream: "#F2E8D5", paper: "#F8F1E4", charcoal: "#302B2A", mustard: "#E9B44C", coral: "#D65A45", teal: "#477B83", sage: "#B8C2AF", night: "#1E2A2C" };
const W = 800, H = 500;

// 시드 고정 난수 — 다시 생성해도 같은 그림
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
const star = (x, y, r, rot = 0) => {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
    d += (i ? "L" : "M") + (x + Math.cos(a) * rr).toFixed(1) + " " + (y + Math.sin(a) * rr).toFixed(1);
  }
  return d + "Z";
};
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}</svg>\n`;
const out = (p, s) => { const f = join(root, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s); console.log("wrote", p); };

// ---- 별 줍기 ----
function starCatcher(seed, basketX, title) {
  const r = rng(seed);
  let b = `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.night}"/><stop offset="1" stop-color="${C.teal}"/></linearGradient></defs>`;
  b += `<rect width="${W}" height="${H}" fill="url(#g)"/>`;
  for (let i = 0; i < 60; i++) b += `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * H * 0.8).toFixed(0)}" r="${(r() * 1.6 + 0.4).toFixed(1)}" fill="${C.cream}" opacity="${(0.2 + r() * 0.5).toFixed(2)}"/>`;
  for (let i = 0; i < 9; i++) {
    const gold = i % 4 === 0;
    b += `<path d="${star(60 + r() * 680, 40 + r() * 320, gold ? 26 : 20, r() * 6)}" fill="${gold ? C.mustard : C.cream}"/>`;
  }
  for (let i = 0; i < 2; i++) {
    const x = 120 + r() * 560, y = 80 + r() * 260;
    b += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="16" fill="${C.charcoal}" stroke="${C.coral}" stroke-width="4"/><circle cx="${(x + 3).toFixed(0)}" cy="${(y - 20).toFixed(0)}" r="4" fill="${C.coral}"/>`;
  }
  b += `<rect y="${H - 40}" width="${W}" height="40" fill="${C.charcoal}"/><rect y="${H - 40}" width="${W}" height="4" fill="${C.sage}"/>`;
  const bx = basketX, by = H - 90;
  b += `<path d="M${bx - 70} ${by}h140l-14 40h-112z" fill="${C.coral}"/><rect x="${bx - 76}" y="${by - 6}" width="152" height="10" rx="2" fill="${C.mustard}"/>`;
  if (title) b += `<text x="40" y="70" font-family="Pretendard, system-ui, sans-serif" font-size="44" font-weight="800" fill="${C.cream}" letter-spacing="-1.5">${title}</text>`;
  return svg(b);
}

// ---- 타일 뒤집기 ----
function tileFlip(seed, on) {
  const r = rng(seed);
  let b = `<rect width="${W}" height="${H}" fill="${C.charcoal}"/>`;
  const n = 5, size = 66, gap = 10, total = n * size + (n - 1) * gap, ox = (W - total) / 2, oy = (H - total) / 2;
  b += `<rect x="${ox - 16}" y="${oy - 16}" width="${total + 32}" height="${total + 32}" rx="22" fill="#262120"/>`;
  for (let i = 0; i < n * n; i++) {
    const lit = on ? on.includes(i) : r() < 0.42;
    const x = ox + (i % n) * (size + gap), y = oy + Math.floor(i / n) * (size + gap);
    b += `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="12" fill="${lit ? C.mustard : "#3b3432"}"/>`;
    b += `<rect x="${x}" y="${y + size - 6}" width="${size}" height="6" rx="3" fill="#000" opacity=".18"/>`;
  }
  b += `<circle cx="110" cy="110" r="46" fill="${C.coral}" opacity=".9"/><rect x="640" y="340" width="90" height="90" rx="16" fill="${C.teal}" transform="rotate(14 685 385)"/>`;
  return svg(b);
}

// ---- 이끼 정원 (준비 중) ----
function mossGarden() {
  const r = rng(7);
  let b = `<rect width="${W}" height="${H}" fill="${C.paper}"/>`;
  b += `<ellipse cx="400" cy="420" rx="420" ry="140" fill="${C.sage}"/>`;
  for (let i = 0; i < 26; i++) {
    const x = 60 + r() * 680, y = 300 + r() * 160, s = 14 + r() * 34;
    b += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(0)}" fill="${[C.teal, "#5E8F6E", "#7FA07A"][i % 3]}" opacity=".9"/>`;
  }
  b += `<circle cx="620" cy="120" r="54" fill="${C.mustard}"/>`;
  b += `<path d="M180 330c0-70 20-120 40-160M220 170c-30 0-60 20-70 50M220 170c30-5 55 10 70 35" stroke="${C.charcoal}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  return svg(b);
}

// ---- 궤도 실험실 (준비 중) ----
function orbitLab() {
  let b = `<rect width="${W}" height="${H}" fill="${C.charcoal}"/>`;
  const cx = 400, cy = 250;
  [70, 125, 185, 250].forEach((rad, i) => {
    b += `<ellipse cx="${cx}" cy="${cy}" rx="${rad * 1.35}" ry="${rad * 0.62}" fill="none" stroke="${C.cream}" stroke-opacity=".22" stroke-width="2" transform="rotate(-12 ${cx} ${cy})"/>`;
  });
  b += `<circle cx="${cx}" cy="${cy}" r="42" fill="${C.mustard}"/>`;
  b += `<circle cx="${cx + 94}" cy="${cy - 22}" r="12" fill="${C.coral}"/>`;
  b += `<circle cx="${cx - 160}" cy="${cy + 64}" r="18" fill="${C.teal}"/>`;
  b += `<circle cx="${cx + 250}" cy="${cy + 40}" r="10" fill="${C.sage}"/>`;
  b += `<circle cx="${cx - 300}" cy="${cy - 40}" r="14" fill="${C.cream}"/>`;
  return svg(b);
}

out("games/star-catcher/thumb.svg", starCatcher(11, 470, ""));
out("games/star-catcher/shot-1.svg", starCatcher(29, 260, ""));
out("games/star-catcher/shot-2.svg", starCatcher(53, 600, ""));
out("games/tile-flip/thumb.svg", tileFlip(5));
out("games/tile-flip/shot-1.svg", tileFlip(0, [6, 7, 8, 12, 16, 17, 18]));
out("games/moss-garden/thumb.svg", mossGarden());
out("games/orbit-lab/thumb.svg", orbitLab());
