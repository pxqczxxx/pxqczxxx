#!/usr/bin/env node
/**
 * Custom vibrant, genuinely growing contribution snake SVG generator.
 * - Fetches real 53x7 GitHub contribution calendar via GraphQL when GITHUB_TOKEN is set.
 * - Zero outer card frame, zero UI chrome — melts seamlessly into #0d1117 / #ffffff.
 * - Starts visibly short (6 segments at t=0) and GROWS over 5x longer into a lush
 *   32-segment iridescent rainbow ribbon serpent as it devours glowing commit gems
 *   and stardust orbs, triggering expanding shockwave bursts on every bite.
 */

import fs from "node:fs";
import path from "node:path";

const COLS = 53;
const ROWS = 7;
const CELL = 16;
const GAP = 5;
const STEP = CELL + GAP;
const PAD_X = 24;
const PAD_Y = 30;
const WIDTH = PAD_X * 2 + COLS * CELL + (COLS - 1) * GAP;
const HEIGHT = PAD_Y * 2 + ROWS * CELL + (ROWS - 1) * GAP;
const DURATION_S = 22;

const START_LEN = 6;
const MAX_LEN = 32;
const FOOD_COUNT = MAX_LEN - START_LEN; // 26 bites -> grows visibly from 6 to 32 segments!

const RAINBOW_DARK = [
  "#ff3d81", "#ff6b6b", "#ff9e44", "#ffd166", "#80ed99",
  "#00f5d4", "#00bbf9", "#4ea8de", "#7b61ff", "#c77dff",
  "#f72585", "#ff5d8f", "#ff8fab", "#ffbe0b", "#57cc99",
  "#48cae4", "#5e60ce", "#9b5de5", "#ff4d8d", "#ff7b00",
  "#b5e48c", "#00e5ff", "#72efdd", "#e0aaff", "#ff4d6d",
  "#ffb703", "#06d6a0", "#4cc9f0", "#7209b7", "#f15bb5",
  "#fee440", "#00f5d4",
];

const RAINBOW_LIGHT = [
  "#e11d48", "#ef4444", "#f97316", "#eab308", "#16a34a",
  "#0d9488", "#0284c7", "#2563eb", "#6366f1", "#9333ea",
  "#db2777", "#f43f5e", "#ec4899", "#d97706", "#059669",
  "#0891b2", "#4f46e5", "#7c3aed", "#c026d3", "#ea580c",
  "#65a30d", "#0284c7", "#0d9488", "#7e22ce", "#e11d48",
  "#d97706", "#059669", "#2563eb", "#9333ea", "#db2777",
  "#ca8a04", "#0d9488",
];

const CELL_COLORS_DARK = [
  "#161b26", // level 0 subtle dot
  "#0f766e", // level 1 vivid teal
  "#0284c7", // level 2 bright sky-cyan
  "#a855f7", // level 3 electric violet
  "#ff4d8d", // level 4 glowing sakura neon
];

const CELL_COLORS_LIGHT = [
  "#eef1f5",
  "#6ee7b7",
  "#7dd3fc",
  "#c4b5fd",
  "#fb7185",
];

const ORB_COLORS_DARK = ["#ffd166", "#00f5d4", "#ff4d8d", "#9b5de5", "#00bbf9", "#ff9e44"];
const ORB_COLORS_LIGHT = ["#f59e0b", "#0d9488", "#e11d48", "#7c3aed", "#0284c7", "#f97316"];

async function fetchContributions(username, token) {
  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            weeks {
              contributionDays {
                contributionCount
                contributionLevel
              }
            }
          }
        }
      }
    }
  `;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "pxqczxxx-snake-generator",
    },
    body: JSON.stringify({ query, variables: { login: username } }),
  });
  if (!res.ok) {
    throw new Error(`GitHub GraphQL HTTP ${res.status}`);
  }
  const json = await res.json();
  const weeks = json?.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!Array.isArray(weeks) || weeks.length === 0) {
    throw new Error("Empty contributionCalendar returned");
  }
  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };
  const grid = Array.from({ length: COLS }, () => Array(ROWS).fill(0));
  const slice = weeks.slice(-COLS);
  const offset = COLS - slice.length;
  slice.forEach((week, i) => {
    const col = offset + i;
    (week.contributionDays || []).forEach((day, row) => {
      if (row < ROWS) {
        grid[col][row] = levelMap[day.contributionLevel] ?? (day.contributionCount > 0 ? 1 : 0);
      }
    });
  });
  return grid;
}

function buildSampleGrid() {
  const grid = Array.from({ length: COLS }, () => Array(ROWS).fill(0));
  const active = [
    [14, 2, 1], [15, 3, 2], [24, 1, 1], [32, 4, 2], [44, 2, 1],
    [50, 0, 3], [50, 1, 2], [51, 1, 4], [51, 2, 3], [52, 0, 4], [52, 1, 4], [52, 2, 3],
  ];
  for (const [c, r, l] of active) grid[c][r] = l;
  return grid;
}

function cellCenter(col, row) {
  return {
    x: PAD_X + col * STEP + CELL / 2,
    y: PAD_Y + row * STEP + CELL / 2,
  };
}

function buildSnakePath(grid) {
  const path = [];
  const rowSeq = [3, 1, 0, 2, 5, 6, 4, 2, 0, 1, 3, 5, 6, 4, 1, 0, 2, 4, 6, 5, 3, 1, 0, 2, 5, 6, 4, 2];
  let idx = 0;
  for (let c = 0; c < COLS; c++) {
    const commitRows = [];
    for (let r = 0; r < ROWS; r++) {
      if (grid[c][r] > 0) commitRows.push(r);
    }
    if (commitRows.length > 0) {
      const lastRow = path.length ? path[path.length - 1].r : 3;
      commitRows.sort((a, b) => Math.abs(a - lastRow) - Math.abs(b - lastRow));
      for (const r of commitRows) {
        if (!path.length || path[path.length - 1].c !== c || path[path.length - 1].r !== r) {
          path.push({ c, r, isCommit: true, level: grid[c][r] });
        }
      }
    } else if (c % 2 === 0 || c === COLS - 1) {
      const r = rowSeq[idx++ % rowSeq.length];
      path.push({ c, r, isCommit: false, level: 0 });
    }
  }
  return path;
}

function smoothChaikin(pts, iterations = 1) {
  let cur = pts;
  for (let it = 0; it < iterations; it++) {
    if (cur.length < 3) break;
    const next = [cur[0]];
    for (let i = 0; i < cur.length - 1; i++) {
      const a = cur[i];
      const b = cur[i + 1];
      next.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
      next.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
    }
    next.push(cur[cur.length - 1]);
    cur = next;
  }
  return cur;
}

function sampleSmoothPoints(waypoints, totalSamples = 148) {
  const rawPts = waypoints.map((w) => ({ ...cellCenter(w.c, w.r) }));
  // Smooth corners into organic sinuous curves while mapping waypoint times via nearest arc length
  const pts = smoothChaikin(rawPts, 2);
  const segLens = [];
  let totalLen = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    segLens.push(d);
    totalLen += d;
  }

  const samples = [];
  for (let s = 0; s < totalSamples; s++) {
    const target = (s / (totalSamples - 1)) * totalLen;
    let acc = 0;
    let segIdx = 0;
    while (segIdx < segLens.length - 1 && acc + segLens[segIdx] < target) {
      acc += segLens[segIdx];
      segIdx++;
    }
    const localT = segLens[segIdx] > 0 ? (target - acc) / segLens[segIdx] : 0;
    const a = pts[segIdx];
    const b = pts[segIdx + 1];
    samples.push({
      x: +(a.x + (b.x - a.x) * localT).toFixed(1),
      y: +(a.y + (b.y - a.y) * localT).toFixed(1),
    });
  }

  // Match each original waypoint to its closest smoothed sample index for accurate bite timing
  const wpTimes = rawPts.map((wp) => {
    let bestIdx = 0;
    let bestD = Infinity;
    for (let s = 0; s < samples.length; s++) {
      const d = Math.hypot(samples[s].x - wp.x, samples[s].y - wp.y);
      if (d < bestD) {
        bestD = d;
        bestIdx = s;
      }
    }
    return +(bestIdx / (samples.length - 1)).toFixed(4);
  });

  return { samples, wpTimes };
}

function renderSvg(grid, theme) {
  const isDark = theme === "dark";
  const bg = isDark ? "#0d1117" : "#ffffff";
  const cellColors = isDark ? CELL_COLORS_DARK : CELL_COLORS_LIGHT;
  const rainbow = isDark ? RAINBOW_DARK : RAINBOW_LIGHT;
  const orbColors = isDark ? ORB_COLORS_DARK : ORB_COLORS_LIGHT;
  const headColor = isDark ? "#ffffff" : "#e11d48";
  const eyeColor = isDark ? "#0d1117" : "#ffffff";

  const waypoints = buildSnakePath(grid);
  const { samples, wpTimes } = sampleSmoothPoints(waypoints, 148);
  const numSamples = samples.length;

  // Prefer real commits as glowing food, then space ambient orbs evenly across the calendar
  const commitIndices = waypoints
    .map((w, i) => ({ w, i }))
    .filter((x) => x.w.isCommit && x.i > 0 && x.i < waypoints.length - 1)
    .map((x) => x.i);
  const foodSet = new Set(commitIndices.slice(0, FOOD_COUNT));
  if (foodSet.size < FOOD_COUNT) {
    const stride = Math.max(1, Math.floor((waypoints.length - 2) / (FOOD_COUNT - foodSet.size + 1)));
    for (let i = 1; i < waypoints.length - 1 && foodSet.size < FOOD_COUNT; i += stride) {
      foodSet.add(i);
    }
    for (let i = 1; i < waypoints.length - 1 && foodSet.size < FOOD_COUNT; i++) {
      foodSet.add(i);
    }
  }
  const foods = [...foodSet]
    .sort((a, b) => a - b)
    .map((wpIdx, biteIdx) => ({
      ...waypoints[wpIdx],
      ...cellCenter(waypoints[wpIdx].c, waypoints[wpIdx].r),
      t: Math.max(0.05, Math.min(0.88, wpTimes[wpIdx])),
      color: orbColors[biteIdx % orbColors.length],
    }));

  // 1. Contribution cells (soft rounded dots; real commits shine like jewels!)
  const cellsSvg = [];
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      const level = grid[c][r];
      const { x, y } = cellCenter(c, r);
      if (level === 0) {
        cellsSvg.push(
          `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" rx="4" fill="${cellColors[0]}" fill-opacity="${isDark ? "0.78" : "0.88"}"/>`
        );
      } else {
        const cx = +(x - 7).toFixed(1);
        const cy = +(y - 7).toFixed(1);
        cellsSvg.push(
          `<rect x="${cx}" y="${cy}" width="14" height="14" rx="4.5" fill="${cellColors[level]}"${isDark ? ` filter="url(#gemGlow)"` : ""}/>`
        );
      }
    }
  }

  // 2. Edible glowing energy orbs + expanding bite shockwaves
  const orbsSvg = [];
  const ripplesSvg = [];
  foods.forEach((f) => {
    const tHide = f.t;
    const tPulse = +(tHide - 0.032).toFixed(4);
    const tPre = +(tHide - 0.004).toFixed(4);
    const tPopEnd = Math.min(0.96, +(tHide + 0.055).toFixed(4));
    const rBase = f.isCommit ? 7.4 : 5.4;
    orbsSvg.push(
      `<circle cx="${f.x}" cy="${f.y}" r="${rBase}" fill="${f.color}">` +
        `<animate attributeName="opacity" values="0.95;0.95;0;0;0.95" keyTimes="0;${tPre};${tHide.toFixed(4)};0.97;1" dur="${DURATION_S}s" repeatCount="indefinite"/>` +
        `<animate attributeName="r" values="${rBase};${(rBase * 1.32).toFixed(1)};${rBase};0;0;${rBase}" keyTimes="0;${tPulse};${tPre};${tHide.toFixed(4)};0.97;1" dur="${DURATION_S}s" repeatCount="indefinite"/>` +
      `</circle>`
    );
    ripplesSvg.push(
      `<circle cx="${f.x}" cy="${f.y}" r="2" fill="none" stroke="${f.color}" stroke-width="2.5" opacity="0">` +
        `<animate attributeName="r" values="2;2;20;20" keyTimes="0;${tHide.toFixed(4)};${tPopEnd.toFixed(4)};1" dur="${DURATION_S}s" repeatCount="indefinite"/>` +
        `<animate attributeName="opacity" values="0;0.95;0;0" keyTimes="0;${tHide.toFixed(4)};${tPopEnd.toFixed(4)};1" dur="${DURATION_S}s" repeatCount="indefinite"/>` +
      `</circle>`
    );
  });

  // 3. Continuous iridescent rainbow serpent (grows from START_LEN=6 to MAX_LEN=32!)
  const bodySegs = [];
  let headSvg = "";
  for (let i = MAX_LEN - 1; i >= 0; i--) {
    const isHead = i === 0;
    const baseRadius = isHead ? 10.8 : +(Math.max(4.8, 9.7 - i * 0.155)).toFixed(2);
    const delaySteps = i * 0.88;
    const cxVals = [];
    const cyVals = [];
    for (let s = 0; s < numSamples; s++) {
      // Shift slightly forward at t=0 so the starting 6 segments are cleanly laid out on frame 0
      const fIdx = Math.max(0, Math.min(numSamples - 1, s + START_LEN * 0.88 - delaySteps));
      const lo = Math.floor(fIdx);
      const hi = Math.min(numSamples - 1, Math.ceil(fIdx));
      const frac = fIdx - lo;
      const sx = samples[lo].x + (samples[hi].x - samples[lo].x) * frac;
      const sy = samples[lo].y + (samples[hi].y - samples[lo].y) * frac;
      cxVals.push(sx.toFixed(1));
      cyVals.push(sy.toFixed(1));
    }

    const c1 = rainbow[i % rainbow.length];
    const c2 = rainbow[(i + 6) % rainbow.length];
    const c3 = rainbow[(i + 12) % rainbow.length];
    const c4 = rainbow[(i + 18) % rainbow.length];

    let opAnim;
    let rAnim = "";
    let initOp = "1";
    let initR = baseRadius;
    if (i < START_LEN) {
      opAnim = `<animate attributeName="opacity" values="1;1;0;1" keyTimes="0;0.96;0.99;1" dur="${DURATION_S}s" repeatCount="indefinite"/>`;
    } else {
      initOp = "0";
      initR = 0;
      const birthFood = foods[i - START_LEN];
      const tBirth = birthFood ? birthFood.t : 0.88;
      const tPre = Math.max(0.002, +(tBirth - 0.004).toFixed(4));
      const tPop = Math.min(0.95, +(tBirth + 0.025).toFixed(4));
      opAnim = `<animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;${tPre};${tBirth.toFixed(4)};0.96;0.99;1" dur="${DURATION_S}s" repeatCount="indefinite"/>`;
      rAnim = `<animate attributeName="r" values="0;0;${(baseRadius * 1.48).toFixed(2)};${baseRadius};${baseRadius};0;0" keyTimes="0;${tPre};${tBirth.toFixed(4)};${tPop};0.96;0.99;1" dur="${DURATION_S}s" repeatCount="indefinite"/>`;
    }

    if (isHead) {
      headSvg =
        `<g>` +
          `<circle cx="${cxVals[0]}" cy="${cyVals[0]}" r="15" fill="${c1}" opacity="0.52" filter="url(#softGlow)">` +
            `<animate attributeName="cx" values="${cxVals.join(";")}" dur="${DURATION_S}s" repeatCount="indefinite"/>` +
            `<animate attributeName="cy" values="${cyVals.join(";")}" dur="${DURATION_S}s" repeatCount="indefinite"/>` +
            `<animate attributeName="fill" values="${c1};${c2};${c3};${c4};${c1}" dur="5.5s" repeatCount="indefinite"/>` +
            opAnim +
          `</circle>` +
          `<circle cx="${cxVals[0]}" cy="${cyVals[0]}" r="${baseRadius}" fill="${headColor}" stroke="${c1}" stroke-width="2.6">` +
            `<animate attributeName="cx" values="${cxVals.join(";")}" dur="${DURATION_S}s" repeatCount="indefinite"/>` +
            `<animate attributeName="cy" values="${cyVals.join(";")}" dur="${DURATION_S}s" repeatCount="indefinite"/>` +
            `<animate attributeName="stroke" values="${c1};${c2};${c3};${c4};${c1}" dur="5.5s" repeatCount="indefinite"/>` +
            opAnim +
          `</circle>` +
          `<circle cx="${(+cxVals[0] - 2.8).toFixed(1)}" cy="${(+cyVals[0] - 2.3).toFixed(1)}" r="2.0" fill="${eyeColor}">` +
            `<animate attributeName="cx" values="${cxVals.map((v) => (+v - 2.8).toFixed(1)).join(";")}" dur="${DURATION_S}s" repeatCount="indefinite"/>` +
            `<animate attributeName="cy" values="${cyVals.map((v) => (+v - 2.3).toFixed(1)).join(";")}" dur="${DURATION_S}s" repeatCount="indefinite"/>` +
            opAnim +
          `</circle>` +
          `<circle cx="${(+cxVals[0] + 2.8).toFixed(1)}" cy="${(+cyVals[0] - 2.3).toFixed(1)}" r="2.0" fill="${eyeColor}">` +
            `<animate attributeName="cx" values="${cxVals.map((v) => (+v + 2.8).toFixed(1)).join(";")}" dur="${DURATION_S}s" repeatCount="indefinite"/>` +
            `<animate attributeName="cy" values="${cyVals.map((v) => (+v - 2.3).toFixed(1)).join(";")}" dur="${DURATION_S}s" repeatCount="indefinite"/>` +
            opAnim +
          `</circle>` +
        `</g>`;
    } else {
      bodySegs.push(
        `<circle cx="${cxVals[0]}" cy="${cyVals[0]}" r="${initR}" opacity="${initOp}" fill="${c1}">` +
          `<animate attributeName="cx" values="${cxVals.join(";")}" dur="${DURATION_S}s" repeatCount="indefinite"/>` +
          `<animate attributeName="cy" values="${cyVals.join(";")}" dur="${DURATION_S}s" repeatCount="indefinite"/>` +
          `<animate attributeName="fill" values="${c1};${c2};${c3};${c4};${c1}" dur="6s" repeatCount="indefinite"/>` +
          opAnim +
          rAnim +
        `</circle>`
      );
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" fill="none">
  <defs>
    <filter id="softGlow" x="-80%" y="-80%" width="260%" height="260%">
      <feGaussianBlur stdDeviation="${isDark ? "4.8" : "2.4"}" result="b"/>
      <feMerge>
        <feMergeNode in="b"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <filter id="ribbonGlow" x="-10%" y="-30%" width="120%" height="160%">
      <feGaussianBlur stdDeviation="${isDark ? "3.2" : "1.1"}" result="b"/>
      <feMerge>
        <feMergeNode in="b"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <filter id="gemGlow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="2.2" result="b"/>
      <feMerge>
        <feMergeNode in="b"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="${bg}"/>
  <g>${cellsSvg.join("")}</g>
  <g filter="url(#softGlow)">${orbsSvg.join("")}</g>
  <g>${ripplesSvg.join("")}</g>
  <g filter="url(#ribbonGlow)">${bodySegs.join("")}</g>
  ${headSvg}
</svg>
`;
}

async function main() {
  const outDir = process.argv.includes("--out")
    ? process.argv[process.argv.indexOf("--out") + 1]
    : "dist";
  const username = process.env.GITHUB_REPOSITORY_OWNER || process.env.GH_USER || "pxqczxxx";
  const token = process.env.GITHUB_TOKEN || "";

  let grid;
  if (token && !process.argv.includes("--sample")) {
    try {
      grid = await fetchContributions(username, token);
      console.log(`Fetched live contributions for ${username}`);
    } catch (err) {
      console.warn(`Live fetch failed (${err.message}); falling back to sample grid`);
      grid = buildSampleGrid();
    }
  } else {
    grid = buildSampleGrid();
    console.log("Using sample grid for local preview");
  }

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "github-snake-dark.svg"), renderSvg(grid, "dark"), "utf8");
  fs.writeFileSync(path.join(outDir, "github-snake.svg"), renderSvg(grid, "light"), "utf8");
  console.log(`Generated ${outDir}/github-snake-dark.svg & ${outDir}/github-snake.svg`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
