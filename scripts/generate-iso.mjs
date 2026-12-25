/**
 * Generate a grouped isometric blueprint building for the career scroll-story.
 * Floors are split so CSS can reveal A → B → C → D as solid volumes,
 * with unbuilt floors remaining as faint dashed ghosts.
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const TILE_W = 15.2;
const TILE_H = 8.7;
const Z = 10.4;
const OX = 248;
const OY = 318;

const W = 9.2;
const D = 7.2;

function iso(x, y, z) {
  return [OX + (x - y) * TILE_W, OY + (x + y) * TILE_H - z * Z];
}

function fmt(n) {
  return Number(n.toFixed(1));
}

function pts(list) {
  return list.map(([x, y]) => `${fmt(x)},${fmt(y)}`).join(" ");
}

function poly(points, attrs) {
  return `<polygon points="${pts(points)}" ${attrs}/>`;
}

function line(a, b, attrs) {
  return `<line x1="${fmt(a[0])}" y1="${fmt(a[1])}" x2="${fmt(b[0])}" y2="${fmt(b[1])}" ${attrs}/>`;
}

const SOLID = {
  top: `fill="#21477f" stroke="#cfe6ff" stroke-width="1.05" stroke-linejoin="round"`,
  left: `fill="#15305a" stroke="#cfe6ff" stroke-width="1.05" stroke-linejoin="round"`,
  right: `fill="#10274a" stroke="#cfe6ff" stroke-width="1.05" stroke-linejoin="round"`,
  colL: `fill="#17345f" stroke="#cfe6ff" stroke-width="0.7" stroke-linejoin="round"`,
  colR: `fill="#122a4e" stroke="#cfe6ff" stroke-width="0.7" stroke-linejoin="round"`,
  colT: `fill="#2a528c" stroke="#cfe6ff" stroke-width="0.7" stroke-linejoin="round"`,
  win: `fill="#0d2142" stroke="#7fa6dc" stroke-width="0.75"`,
  gold: `fill="none" stroke="#f2c96b" stroke-width="1.35" stroke-linejoin="round"`,
};

const GHOST = {
  top: `fill="none" stroke="#9ec0ea" stroke-width="1.05" stroke-dasharray="5 4" stroke-linejoin="round"`,
  left: `fill="none" stroke="#9ec0ea" stroke-width="1.05" stroke-dasharray="5 4" stroke-linejoin="round"`,
  right: `fill="none" stroke="#9ec0ea" stroke-width="1.05" stroke-dasharray="5 4" stroke-linejoin="round"`,
  col: `fill="none" stroke="#9ec0ea" stroke-width="0.8" stroke-dasharray="3.5 3" stroke-linejoin="round"`,
  win: `fill="none" stroke="#9ec0ea" stroke-width="0.7" stroke-dasharray="3 2.5"`,
};

function slab(z, thick, style) {
  const t = thick;
  const top = [iso(0, 0, z + t), iso(W, 0, z + t), iso(W, D, z + t), iso(0, D, z + t)];
  const left = [iso(0, D, z + t), iso(W, D, z + t), iso(W, D, z), iso(0, D, z)];
  const right = [iso(W, 0, z + t), iso(W, D, z + t), iso(W, D, z), iso(W, 0, z)];
  return [
    poly(left, style.left),
    poly(right, style.right),
    poly(top, style.top),
  ].join("");
}

function column(x, y, z0, z1, ghost) {
  const s = 0.28;
  const x0 = x - s;
  const x1 = x + s;
  const y0 = y - s;
  const y1 = y + s;
  const left = [iso(x0, y1, z1), iso(x1, y1, z1), iso(x1, y1, z0), iso(x0, y1, z0)];
  const right = [iso(x1, y0, z1), iso(x1, y1, z1), iso(x1, y1, z0), iso(x1, y0, z0)];
  const top = [iso(x0, y0, z1), iso(x1, y0, z1), iso(x1, y1, z1), iso(x0, y1, z1)];
  if (ghost) {
    return [poly(left, GHOST.col), poly(right, GHOST.col), poly(top, GHOST.col)].join("");
  }
  return [poly(left, SOLID.colL), poly(right, SOLID.colR), poly(top, SOLID.colT)].join("");
}

function columns(z0, z1, ghost) {
  const xs = [0.45, W / 2, W - 0.45];
  const ys = [0.45, D / 2, D - 0.45];
  const out = [];
  for (const y of ys) {
    for (const x of xs) out.push(column(x, y, z0, z1, ghost));
  }
  return out.join("");
}

function windowOnLeft(x, z0, z1, ghost) {
  const y = D;
  const a = iso(x, y, z1);
  const b = iso(x + 1.15, y, z1);
  const c = iso(x + 1.15, y, z0);
  const d = iso(x, y, z0);
  const body = poly([a, b, c, d], ghost ? GHOST.win : SOLID.win);
  if (ghost) return body;
  const midTop = iso(x + 0.57, y, z1);
  const midBot = iso(x + 0.57, y, z0);
  return body + line(midTop, midBot, `stroke="#7fa6dc" stroke-width="0.55"`);
}

function windowOnRight(y, z0, z1, ghost) {
  const x = W;
  const a = iso(x, y, z1);
  const b = iso(x, y + 1.15, z1);
  const c = iso(x, y + 1.15, z0);
  const d = iso(x, y, z0);
  return poly([a, b, c, d], ghost ? GHOST.win : SOLID.win);
}

function windows(zBase, ghost) {
  const z0 = zBase + 0.55;
  const z1 = zBase + 1.85;
  return [
    windowOnLeft(1.15, z0, z1, ghost),
    windowOnLeft(3.95, z0, z1, ghost),
    windowOnLeft(6.7, z0, z1, ghost),
    windowOnRight(1.2, z0, z1, ghost),
    windowOnRight(3.9, z0, z1, ghost),
  ].join("");
}

function facadeGrid(z0, z1, ghost) {
  const stroke = ghost
    ? `stroke="#9ec0ea" stroke-width="0.7" stroke-dasharray="3 2.5" opacity="0.95"`
    : `stroke="#f2c96b" stroke-width="0.7" opacity="0.85"`;
  const lines = [];
  for (let x = 0.7; x < W - 0.3; x += 1.15) {
    lines.push(line(iso(x, D, z0), iso(x, D, z1), stroke));
  }
  for (let z = z0 + 0.7; z < z1; z += 0.85) {
    lines.push(line(iso(0.2, D, z), iso(W - 0.2, D, z), stroke));
  }
  for (let y = 0.7; y < D - 0.3; y += 1.15) {
    lines.push(line(iso(W, y, z0), iso(W, y, z1), stroke));
  }
  return lines.join("");
}

function pin(letter, x, y, z, href, label) {
  const [cx, cy] = iso(x, y, z);
  return `<a class="iso-pin" href="${href}" data-pin="${href.slice(1)}" aria-label="${label}"><circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="12.5" fill="#0d2142" stroke="#f2c96b" stroke-width="1.6"/><circle class="pin-ring" cx="${fmt(cx)}" cy="${fmt(cy)}" r="16.5" fill="none" stroke="#f2c96b" stroke-width=".7" stroke-dasharray="2 3" opacity=".85"/><text x="${fmt(cx)}" y="${fmt(cy + 4.6)}" text-anchor="middle" font-size="13.5" font-weight="700" fill="#f2c96b" font-family="Rubik">${letter}</text></a>`;
}

function floorVolume(z0, height, { ghost, windowsOn, grid, goldTop }) {
  const style = ghost ? GHOST : SOLID;
  const z1 = z0 + height;
  const parts = [];
  parts.push(columns(z0, z1 - 0.18, ghost));
  const left = [iso(0, D, z1), iso(W, D, z1), iso(W, D, z0), iso(0, D, z0)];
  const right = [iso(W, 0, z1), iso(W, D, z1), iso(W, D, z0), iso(W, 0, z0)];
  parts.push(poly(left, style.left));
  parts.push(poly(right, style.right));
  if (windowsOn) parts.push(windows(z0, ghost));
  if (grid) parts.push(facadeGrid(z0 + 0.15, z1 - 0.1, ghost));
  parts.push(slab(z1 - 0.18, 0.18, style));
  if (goldTop && !ghost) {
    const top = [iso(0, 0, z1), iso(W, 0, z1), iso(W, D, z1), iso(0, D, z1)];
    parts.push(poly(top, SOLID.gold));
  }
  return parts.join("");
}

function crane(ghost) {
  const stroke = ghost
    ? `stroke="#d8c48a" stroke-width="1.05" stroke-dasharray="4 3"`
    : `stroke="#f2c96b" stroke-width="1.15"`;
  const fillA = ghost ? "none" : "#3a2f12";
  const fillB = ghost ? "none" : "#2a220c";
  const fillC = ghost ? "none" : "#221c0a";
  const baseZ = 0;
  const topZ = 16.6;
  const cx = W + 1.55;
  const cy = 1.15;
  const mast = [];
  const corners = [
    [cx - 0.28, cy - 0.28],
    [cx + 0.28, cy - 0.28],
    [cx + 0.28, cy + 0.28],
    [cx - 0.28, cy + 0.28],
  ];
  for (const [x, y] of corners) {
    mast.push(line(iso(x, y, baseZ), iso(x, y, topZ), stroke));
  }
  for (let z = 0.4; z < topZ; z += 0.85) {
    mast.push(line(iso(cx - 0.28, cy - 0.28, z), iso(cx + 0.28, cy + 0.28, z + 0.42), `${stroke} stroke-width="0.55"`));
    mast.push(line(iso(cx + 0.28, cy - 0.28, z), iso(cx - 0.28, cy + 0.28, z + 0.42), `${stroke} stroke-width="0.55"`));
  }
  const baseTop = [
    iso(cx - 0.7, cy - 0.7, 0.28),
    iso(cx + 0.7, cy - 0.7, 0.28),
    iso(cx + 0.7, cy + 0.7, 0.28),
    iso(cx - 0.7, cy + 0.7, 0.28),
  ];
  const jibEnd = iso(cx - 6.4, cy + 0.1, topZ);
  const jibStart = iso(cx, cy, topZ);
  const counter = iso(cx + 2.1, cy, topZ);
  const peak = iso(cx, cy, topZ + 1.15);
  const hook = iso(cx - 3.3, cy + 0.1, topZ - 2.4);
  const cabinA = iso(cx + 1.35, cy - 0.35, topZ - 0.15);
  const cabinB = iso(cx + 1.95, cy - 0.35, topZ - 0.15);
  const cabinC = iso(cx + 1.95, cy + 0.35, topZ - 0.15);
  const cabinD = iso(cx + 1.35, cy + 0.35, topZ - 0.15);
  return [
    poly(baseTop, ghost ? GHOST.top : `fill="${fillA}" stroke="#f2c96b" stroke-width="0.9"`),
    mast.join(""),
    line(jibStart, jibEnd, `${stroke} stroke-width="1.35"`),
    line(peak, jibEnd, `${stroke} stroke-width="0.7"`),
    line(jibStart, counter, `${stroke} stroke-width="1.25"`),
    line(peak, counter, `${stroke} stroke-width="0.7"`),
    line(peak, jibStart, `${stroke} stroke-width="1.1"`),
    line(iso(cx - 3.3, cy + 0.1, topZ), hook, `${stroke} stroke-width="0.7" stroke-dasharray="${ghost ? "3 2" : "3 2"}"`),
    poly(
      [
        iso(cx - 3.55, cy - 0.18, topZ - 2.4),
        iso(cx - 3.05, cy - 0.18, topZ - 2.4),
        iso(cx - 3.05, cy + 0.22, topZ - 2.4),
        iso(cx - 3.55, cy + 0.22, topZ - 2.4),
      ],
      ghost ? GHOST.win : `fill="none" stroke="#f2c96b" stroke-width="0.9"`
    ),
    poly([cabinA, cabinB, iso(cx + 1.95, cy - 0.35, topZ - 0.85), iso(cx + 1.35, cy - 0.35, topZ - 0.85)], ghost ? GHOST.left : `fill="${fillB}" stroke="#f2c96b" stroke-width="0.8"`),
    poly([cabinB, cabinC, iso(cx + 1.95, cy + 0.35, topZ - 0.85), iso(cx + 1.95, cy - 0.35, topZ - 0.85)], ghost ? GHOST.right : `fill="${fillC}" stroke="#f2c96b" stroke-width="0.8"`),
    poly([cabinA, cabinB, cabinC, cabinD], ghost ? GHOST.top : `fill="${fillA}" stroke="#f2c96b" stroke-width="0.8"`),
  ].join("");
}

function site() {
  const pad = [iso(-2.4, -2.2, 0), iso(W + 3.4, -2.2, 0), iso(W + 3.4, D + 2.6, 0), iso(-2.4, D + 2.6, 0)];
  const inner = [iso(-0.6, -0.5, 0.02), iso(W + 0.6, -0.5, 0.02), iso(W + 0.6, D + 0.5, 0.02), iso(-0.6, D + 0.5, 0.02)];
  const grid = [];
  for (let x = -2.4; x <= W + 3.4; x += 1.15) {
    grid.push(line(iso(x, -2.2, 0), iso(x, D + 2.6, 0), `stroke="#2a4d80" stroke-width="0.55" opacity="0.85"`));
  }
  for (let y = -2.2; y <= D + 2.6; y += 1.15) {
    grid.push(line(iso(-2.4, y, 0), iso(W + 3.4, y, 0), `stroke="#2a4d80" stroke-width="0.55" opacity="0.85"`));
  }
  return [
    `<ellipse cx="270" cy="250" rx="250" ry="190" fill="url(#iso-glow)"/>`,
    poly(pad, `fill="#102a52" stroke="#3d649c" stroke-width="1"`),
    grid.join(""),
    poly(inner, `fill="none" stroke="#f2c96b" stroke-width=".9" stroke-dasharray="6 4" opacity=".75"`),
  ].join("");
}

function foundation(ghost) {
  return slab(-0.42, 0.42, ghost ? GHOST : {
    top: `fill="#1a3a6b" stroke="#cfe6ff" stroke-width="1.1" stroke-linejoin="round"`,
    left: `fill="#0f2749" stroke="#cfe6ff" stroke-width="1.1" stroke-linejoin="round"`,
    right: `fill="#0c2040" stroke="#cfe6ff" stroke-width="1.1" stroke-linejoin="round"`,
  });
}

function penthouse(ghost) {
  const style = ghost ? GHOST : SOLID;
  const z0 = 11.15;
  const z1 = 13.05;
  const x0 = 2.3;
  const y0 = 1.5;
  const x1 = 6.7;
  const y1 = 5.5;
  const left = [iso(x0, y1, z1), iso(x1, y1, z1), iso(x1, y1, z0), iso(x0, y1, z0)];
  const right = [iso(x1, y0, z1), iso(x1, y1, z1), iso(x1, y1, z0), iso(x1, y0, z0)];
  const top = [iso(x0, y0, z1), iso(x1, y0, z1), iso(x1, y1, z1), iso(x0, y1, z1)];
  const rail = [];
  const railStroke = ghost
    ? `stroke="#9ec0ea" stroke-width="0.8" stroke-dasharray="3 2.5"`
    : `stroke="#cfe6ff" stroke-width="0.9"`;
  rail.push(line(iso(0.15, 0.15, 11.15), iso(W - 0.15, 0.15, 11.15), railStroke));
  rail.push(line(iso(W - 0.15, 0.15, 11.15), iso(W - 0.15, D - 0.15, 11.15), railStroke));
  rail.push(line(iso(W - 0.15, D - 0.15, 11.15), iso(0.15, D - 0.15, 11.15), railStroke));
  rail.push(line(iso(0.15, D - 0.15, 11.15), iso(0.15, 0.15, 11.15), railStroke));
  return [
    rail.join(""),
    poly(left, style.left),
    poly(right, style.right),
    poly(top, style.top),
    ghost ? "" : poly(top, SOLID.gold),
  ].join("");
}

function floorGroup(id, solidMarkup, ghostMarkup) {
  return `<g class="iso-floor" data-floor="${id}"><g class="iso-ghost">${ghostMarkup}</g><g class="iso-solid">${solidMarkup}</g></g>`;
}

const floorA_z = 0;
const floorB_z = 2.35;
const floorC_z = 6.75;
const floorD_z = 11.15;

const svg = `<!-- Generated isometric career-stage building. Floors A–D toggle via [data-stage]. -->
<svg class="iso-svg" role="img" aria-labelledby="iso-title" viewBox="0 0 540 500" width="540" height="500" xmlns="http://www.w3.org/2000/svg">
  <title id="iso-title">שרטוט איזומטרי של מבנה שנבנה קומה אחר קומה לפי שלבי המסלול A–D</title>
  <defs>
    <radialGradient id="iso-glow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#2b5aa0" stop-opacity=".55"/>
      <stop offset="1" stop-color="#0d2142" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g class="iso-site">${site()}</g>
  <g class="iso-foundation">${foundation(false)}</g>
  ${floorGroup(
    "a",
    floorVolume(floorA_z, 2.35, { ghost: false, windowsOn: true, grid: false, goldTop: true }),
    floorVolume(floorA_z, 2.35, { ghost: true, windowsOn: true, grid: false, goldTop: false })
  )}
  ${floorGroup(
    "b",
    floorVolume(floorB_z, 2.2, { ghost: false, windowsOn: false, grid: false, goldTop: false }) +
      floorVolume(floorB_z + 2.2, 2.2, { ghost: false, windowsOn: false, grid: false, goldTop: true }),
    floorVolume(floorB_z, 2.2, { ghost: true, windowsOn: false, grid: false, goldTop: false }) +
      floorVolume(floorB_z + 2.2, 2.2, { ghost: true, windowsOn: false, grid: false, goldTop: false })
  )}
  ${floorGroup(
    "c",
    floorVolume(floorC_z, 2.2, { ghost: false, windowsOn: true, grid: true, goldTop: false }) +
      floorVolume(floorC_z + 2.2, 2.2, { ghost: false, windowsOn: true, grid: true, goldTop: true }),
    floorVolume(floorC_z, 2.2, { ghost: true, windowsOn: true, grid: true, goldTop: false }) +
      floorVolume(floorC_z + 2.2, 2.2, { ghost: true, windowsOn: true, grid: true, goldTop: false })
  )}
  ${floorGroup(
    "d",
    penthouse(false) + crane(false),
    penthouse(true) + crane(true)
  )}
  <g class="iso-pins">
    ${pin("A", 2.1, 7.35, 1.25, "#ch1", "נקודה A · פרק 01 · הגדילה")}
    ${pin("B", 9.35, 2.4, 4.7, "#ch2", "נקודה B · פרק 02 · הלמידה בשטח")}
    ${pin("C", 1.35, 7.35, 8.55, "#ch3", "נקודה C · פרק 03 · שמאות מקרקעין ובית המשפט")}
    ${pin("D", 4.5, 3.5, 13.55, "#qc", "נקודה D · פיקוח, גמרים ובקרת איכות")}
  </g>
  <g class="iso-compass" aria-hidden="true">
    <circle cx="40" cy="52" r="16" fill="none" stroke="#7fa6dc" stroke-width=".8"/>
    <path d="M40 39 L45 61 L40 57 L35 61 Z" fill="#f2c96b"/>
    <text x="40" y="32" text-anchor="middle" font-size="10" fill="#7fa6dc" font-family="Rubik">N</text>
    <text x="16" y="486" font-size="11" fill="#8fb0dc">מבט איזומטרי · קנ"מ 1:100</text>
  </g>
</svg>`;

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "iso-building.svg");
writeFileSync(out, svg);
console.log("wrote", out, "chars", svg.length);
