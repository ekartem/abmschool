// Hero illustration: agents as dots in a network, some of them already
// switched on (orange), as in a threshold / cascade model spreading from one
// corner. Deterministic: the same seed always gives the same picture.
//
// usage: <svg class="agents" data-n="70" data-w="520" data-h="440" ...></svg>
// data-* options:
//   n              number of agents
//   w, h           drawing size (viewBox)
//   ox, oy         cascade origin (fraction 0..1 of the width and height)
//   reach          how far the cascade spreads (0..1, share of the diagonal)
//   seed           random seed
//   k              links per agent to its nearest neighbours
//   color          colour of inactive agents and links (default brand blue)
//   on             colour of active agents (default brand orange)
(function () {
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  document.querySelectorAll("svg.agents").forEach((svg) => {
    const d = svg.dataset;
    const n = +d.n || 70, W = +d.w || 520, H = +d.h || 440, k = +d.k || 3;
    const ox = d.ox !== undefined ? +d.ox : 0.8, oy = d.oy !== undefined ? +d.oy : 0.8;
    const reach = d.reach !== undefined ? +d.reach : 0.5;
    const color = d.color || "#224D83", on = d.on || "#EE781C", line = "#A7B8CD";
    const R = rng(+d.seed || 7);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

    // spread the agents out: keep a minimum distance between them
    const minD = Math.sqrt((W * H) / n) * 0.62, pts = [];
    for (let tries = 0; pts.length < n && tries < 20000; tries++) {
      const p = [14 + R() * (W - 28), 14 + R() * (H - 28)];
      if (pts.every((q) => dist(p, q) >= minD)) pts.push(p);
    }

    // links to the nearest neighbours
    const links = new Set();
    pts.forEach((p, i) => {
      pts.map((q, j) => [dist(p, q), j]).sort((a, b) => a[0] - b[0]).slice(1, k + 1)
        .forEach(([, j]) => links.add(i < j ? i + "," + j : j + "," + i));
    });

    // the cascade: the closer to the origin, the likelier an agent is already on
    const origin = [W * ox, H * oy], diag = Math.hypot(W, H);
    const active = pts.map((p) => R() < Math.max(0, 1 - dist(p, origin) / diag / reach) * 1.1);

    let out = "";
    links.forEach((key) => {
      const [i, j] = key.split(",").map(Number), a = pts[i], b = pts[j];
      const both = active[i] && active[j];
      out += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${both ? on : line}" stroke-width="${both ? 1.6 : 1}" opacity="${both ? 0.9 : 0.7}"/>`;
    });
    pts.forEach((p, i) => {
      out += active[i]
        ? `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="6" fill="${on}"/>`
        : `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="5" fill="#fff" stroke="${color}" stroke-width="1.4"/>`;
    });
    svg.innerHTML = out;
  });
})();
