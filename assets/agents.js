// Pixel "agents" illustration: a crowd of small pixel people, some of them
// switched on (yellow), as in a threshold / cascade model. Deterministic:
// the same seed always gives the same picture.
//
// usage: <svg class="agents" data-cols="9" data-rows="5" data-px="9" ...></svg>
// data-* options:
//   cols, rows     grid of agents
//   px             size of one sprite pixel (sprite is 7 x 9 pixels)
//   gx, gy         extra gap between agents, in px
//   ox, oy         cascade origin in grid units (fraction 0..1 of the grid)
//   reach          how far the cascade spreads (0..1.5)
//   seed           random seed
//   color          colour of inactive agents     (default light blue)
//   on             colour of active agents       (default yellow)
//   alpha          opacity of inactive agents
//   links          0/1: draw thin links between active neighbours
//   jitter         random offset of each agent, in px
(function () {
  const SPRITE = [
    "..XXX..",
    "..XXX..",
    "..XXX..",
    ".......",
    ".XXXXX.",
    "X.XXX.X",
    "X.XXX.X",
    "..X.X..",
    "..X.X..",
  ];
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }
  function person(x, y, p, fill, op) {
    let r = "";
    SPRITE.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] === "X")
        r += `<rect x="${x + i * p}" y="${y + j * p}" width="${p}" height="${p}"/>`;
    });
    return `<g fill="${fill}" opacity="${op}" shape-rendering="crispEdges">${r}</g>`;
  }
  document.querySelectorAll("svg.agents").forEach((svg) => {
    const d = svg.dataset;
    const cols = +d.cols || 8, rows = +d.rows || 5, p = +d.px || 8;
    const gx = d.gx !== undefined ? +d.gx : p * 4, gy = d.gy !== undefined ? +d.gy : p * 4;
    const ox = d.ox !== undefined ? +d.ox : 0.8, oy = d.oy !== undefined ? +d.oy : 0.8;
    const reach = d.reach !== undefined ? +d.reach : 0.55;
    const color = d.color || "#A9C8F2", on = d.on || "#FDC605";
    const alpha = d.alpha !== undefined ? +d.alpha : 0.55;
    const onAlpha = d.onalpha !== undefined ? +d.onalpha : 0.9;
    const jit = d.jitter !== undefined ? +d.jitter : p * 1.5;
    const R = rng(+d.seed || 7);
    const cw = 7 * p + gx, ch = 9 * p + gy;
    const W = cols * cw - gx + 2 * jit, H = rows * ch - gy + 2 * jit;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("width", W); svg.setAttribute("height", H);
    const pts = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const dx = (c + 0.5) / cols - ox, dy = (r + 0.5) / rows - oy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const prob = Math.max(0, 1 - dist / Math.max(reach, 0.01));
      const active = R() < prob * 1.15;
      pts.push({
        x: jit + c * cw + (R() - 0.5) * 2 * jit, y: jit + r * ch + (R() - 0.5) * 2 * jit, active, r, c,
      });
    }
    let out = "";
    if (d.links === "1") {
      let l = "";
      pts.forEach((a) => pts.forEach((b) => {
        if (a === b || !(a.r < b.r || (a.r === b.r && a.c < b.c))) return;
        if (Math.abs(a.r - b.r) + Math.abs(a.c - b.c) !== 1) return;
        if (!(a.active || b.active)) return;
        const both = a.active && b.active;
        l += `<line x1="${a.x + 3.5 * p}" y1="${a.y + 4.5 * p}" x2="${b.x + 3.5 * p}" y2="${b.y + 4.5 * p}" stroke="${both ? on : color}" stroke-width="${Math.max(2, p / 3)}" opacity="${both ? 0.55 : 0.3}"/>`;
      }));
      out += l;
    }
    pts.forEach((a) => (out += person(a.x, a.y, p, a.active ? on : color, a.active ? onAlpha : alpha)));
    svg.innerHTML = out;
  });
})();
