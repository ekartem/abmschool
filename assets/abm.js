// Interactive agent-based model for the front page: flu in a student dormitory.
//
// Agents  : 84 students, each healthy, sick, recovered or vaccinated.
// Network : who is friends with whom, grown by preferential attachment
//           (each newcomer befriends two students, popular ones more
//           likely), so a few students have many friends and most have few.
//           Built anew on every page load, then kept until reload, so the
//           three policies run on the same dormitory. Laid out once with a force-directed layout.
// Rules   : each day a sick student passes the flu to each healthy friend
//           with chance CHANCE; after SICK_DAYS days they recover and cannot
//           catch it again this season.
// Policies: none - nothing changes;
//           room - from day ROOM_AFTER + 1 of illness the student stays in
//                  their room and infects nobody;
//           vacc - VACC random students are vaccinated before the season.
// Every button press is a new random run; the result is written on the
// canvas when the outbreak ends.
(function () {
  const root = document.getElementById("abm-demo");
  if (!root) return;

  // ---------- model parameters ----------
  const N = 84;
  const FRIENDS_PER_NEWCOMER = 2;
  const CHANCE = 1 / 6;
  const SICK_DAYS = 5;
  const ROOM_AFTER = 3;
  const VACC = 28;
  const NETWORK_SEED = (Math.random() * 2 ** 32) >>> 0;   // new dormitory on every page load

  // ---------- drawing parameters ----------
  const W = 960, H = 900;
  const MS_PER_DAY = 380;
  const BLUE = "#013E8F", YELLOW = "#FDC605", SKY = "#A9C8F2", DIM = "#4268A8", MINT = "#6FE0A8";
  const COLOR = [SKY, YELLOW, DIM, MINT];
  const LABEL = ["здорові", "хворіють", "перехворіли", "щеплені"];
  const HEALTHY = 0, SICK = 1, RECOVERED = 2, VACCINATED = 3;
  const SPRITE = ["..XXX..", "..XXX..", "..XXX..", ".......", ".XXXXX.", "X.XXX.X", "X.XXX.X", "..X.X..", "..X.X.."];
  const NET = { left: 50, right: W - 50, top: 130, bottom: 590 };
  const CHART = { left: 100, right: W - 40, top: 660, bottom: 836 };
  const BLACK_FONT = "'Segoe UI Black', 'Arial Black', sans-serif";
  const BOLD_FONT = "'Segoe UI', system-ui, sans-serif";

  const canvas = root.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.scale(dpr, dpr);

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- network: preferential attachment (fixed) ----------
  const netRng = mulberry32(NETWORK_SEED);
  const nbrs = [[1, 2], [0, 2], [0, 1]];
  const ends = [0, 1, 1, 2, 2, 0];         // a student appears once per friendship
  for (let v = 3; v < N; v++) {
    const chosen = new Set();
    while (chosen.size < FRIENDS_PER_NEWCOMER) chosen.add(ends[(netRng() * ends.length) | 0]);
    nbrs.push([]);
    for (const u of chosen) { nbrs[v].push(u); nbrs[u].push(v); ends.push(u, v); }
  }
  const links = [];
  nbrs.forEach((ns, a) => ns.forEach(b => { if (a < b) links.push([a, b]); }));
  const degree = nbrs.map(ns => ns.length);
  const px = degree.map(d => (d >= 10 ? 5 : d >= 5 ? 4 : 3));   // popular students drawn bigger

  // first case: an ordinary student with four friends (or the closest to four)
  const FIRST = [...Array(N).keys()].sort((a, b) => Math.abs(degree[a] - 4) - Math.abs(degree[b] - 4) || b - a)[0];

  // ---------- force-directed layout (Fruchterman-Reingold), computed once ----------
  const pos = (function layout() {
    const w = NET.right - NET.left, h = NET.bottom - NET.top;
    const k = Math.sqrt((w * h) / N) * 0.9;
    const p = Array.from({ length: N }, () => [NET.left + netRng() * w, NET.top + netRng() * h]);
    let temp = w / 8;
    for (let it = 0; it < 500; it++) {
      const disp = Array.from({ length: N }, () => [0, 0]);
      for (let i = 0; i < N; i++)
        for (let j = i + 1; j < N; j++) {
          let dx = p[i][0] - p[j][0], dy = p[i][1] - p[j][1];
          const d = Math.max(Math.hypot(dx, dy), 0.01), f = (k * k) / d;
          dx /= d; dy /= d;
          disp[i][0] += dx * f; disp[i][1] += dy * f;
          disp[j][0] -= dx * f; disp[j][1] -= dy * f;
        }
      for (const [a, b] of links) {
        let dx = p[a][0] - p[b][0], dy = p[a][1] - p[b][1];
        const d = Math.max(Math.hypot(dx, dy), 0.01), f = (d * d) / k;
        dx /= d; dy /= d;
        disp[a][0] -= dx * f; disp[a][1] -= dy * f;
        disp[b][0] += dx * f; disp[b][1] += dy * f;
      }
      for (let i = 0; i < N; i++) {
        const d = Math.max(Math.hypot(disp[i][0], disp[i][1]), 0.01), s = Math.min(d, temp) / d;
        p[i][0] = Math.min(NET.right, Math.max(NET.left, p[i][0] + disp[i][0] * s));
        p[i][1] = Math.min(NET.bottom, Math.max(NET.top, p[i][1] + disp[i][1] * s));
      }
      temp = Math.max(1, temp * 0.985);
    }
    // stretch the result to fill the drawing area
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return p.map(([x, y]) => [NET.left + (x - x0) / (x1 - x0 || 1) * w,
                              NET.top + (y - y0) / (y1 - y0 || 1) * h]);
  })();

  // ---------- one run ----------
  let run = null;

  function counts(st) {
    const c = [0, 0, 0, 0];
    st.forEach(s => c[s]++);
    return c;
  }

  function newRun(policy) {
    const st = new Array(N).fill(HEALTHY), ds = new Array(N).fill(0);
    if (policy === "vacc") {
      const pool = [...Array(N).keys()].filter(i => i !== FIRST);
      for (let k = 0; k < VACC; k++) {
        const j = k + Math.floor(Math.random() * (pool.length - k));
        [pool[k], pool[j]] = [pool[j], pool[k]];
        st[pool[k]] = VACCINATED;
      }
    }
    st[FIRST] = SICK;
    return { policy, st, ds, day: 0, hist: [counts(st)], fresh: [], via: [], peak: 1, done: false, t0: 0 };
  }

  const isolated = (r, i) => r.policy === "room" && r.st[i] === SICK && r.ds[i] >= ROOM_AFTER;

  function step(r) {
    // everyone acts on yesterday's states (synchronous update)
    const fresh = [], via = [];
    for (let i = 0; i < N; i++) {
      if (r.st[i] !== SICK || isolated(r, i)) continue;
      for (const j of nbrs[i])
        if (r.st[j] === HEALTHY && !fresh.includes(j) && Math.random() < CHANCE) { fresh.push(j); via.push([i, j]); }
    }
    for (let i = 0; i < N; i++)
      if (r.st[i] === SICK && ++r.ds[i] >= SICK_DAYS) r.st[i] = RECOVERED;
    fresh.forEach(j => { r.st[j] = SICK; });
    r.fresh = fresh; r.via = via; r.day++;
    const c = counts(r.st);
    r.hist.push(c);
    r.peak = Math.max(r.peak, c[SICK]);
    if (c[SICK] === 0) r.done = true;
  }

  // ---------- drawing ----------
  function sprite(x, y, color, size) {
    ctx.fillStyle = color;
    const sx = x - 3.5 * size, sy = y - 4.5 * size;
    for (let rr = 0; rr < 9; rr++)
      for (let cc = 0; cc < 7; cc++)
        if (SPRITE[rr][cc] === "X") ctx.fillRect(sx + cc * size, sy + rr * size, size, size);
  }

  function header(r) {
    const c = r.hist[r.day];
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
    ctx.fillStyle = "#fff"; ctx.font = `900 48px ${BLACK_FONT}`;
    ctx.fillText(`День ${r.day}`, 32, 66);
    const shown = r.policy === "vacc" ? [0, 1, 2, 3] : [0, 1, 2];
    let x = 290;
    for (const k of shown) {
      sprite(x, 46, COLOR[k], 4);
      ctx.fillStyle = "#fff"; ctx.font = `600 22px ${BOLD_FONT}`;
      ctx.fillText(LABEL[k], x + 22, 38);
      ctx.fillStyle = k === RECOVERED ? SKY : COLOR[k]; ctx.font = `900 30px ${BLACK_FONT}`;
      ctx.fillText(String(c[k]), x + 22, 72);
      x += 168;
    }
  }

  function draw(r, frac) {
    ctx.fillStyle = BLUE;
    ctx.fillRect(0, 0, W, H);
    header(r);
    const glow = r.day > 0 && !r.done ? Math.max(0, 1 - frac * 1.4) : 0;

    // links; friendships of students who stay in their rooms fade out
    ctx.lineWidth = 2;
    for (const [a, b] of links) {
      const cut = isolated(r, a) || isolated(r, b);
      ctx.strokeStyle = cut ? "rgba(120,150,200,0.12)" : "rgba(120,150,200,0.42)";
      ctx.beginPath(); ctx.moveTo(pos[a][0], pos[a][1]); ctx.lineTo(pos[b][0], pos[b][1]); ctx.stroke();
    }
    if (glow > 0) {
      ctx.strokeStyle = `rgba(253,198,5,${glow})`; ctx.lineWidth = 5;
      for (const [a, b] of r.via) {
        ctx.beginPath(); ctx.moveTo(pos[a][0], pos[a][1]); ctx.lineTo(pos[b][0], pos[b][1]); ctx.stroke();
      }
    }

    // agents
    for (let i = 0; i < N; i++) {
      const [x, y] = pos[i], s = px[i];
      if (glow > 0 && r.fresh.includes(i)) {
        ctx.strokeStyle = `rgba(253,198,5,${glow})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, 7 * s + 10 * (1 - glow), 0, 2 * Math.PI); ctx.stroke();
      }
      if (isolated(r, i)) {
        ctx.strokeStyle = YELLOW; ctx.lineWidth = 2;
        ctx.strokeRect(x - 5.5 * s, y - 7 * s, 11 * s, 14 * s);
      }
      sprite(x, y, COLOR[r.st[i]], s);
    }

    // chart: students in each state by day
    const { left, right, top, bottom } = CHART;
    const span = Math.max(30, Math.ceil(r.day / 5) * 5);
    const X = t => left + (right - left) * t / span;
    const Y = v => bottom - (bottom - top) * v / N;
    ctx.strokeStyle = "rgba(169,200,242,0.6)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(left, top); ctx.lineTo(left, bottom); ctx.lineTo(right, bottom); ctx.stroke();
    ctx.font = `600 24px ${BOLD_FONT}`;
    ctx.fillStyle = SKY;
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (const v of [0, N / 2, N]) {
      ctx.fillText(String(v), left - 12, Y(v));
      if (v) { ctx.strokeStyle = "rgba(169,200,242,0.15)"; ctx.lineWidth = 1;
               ctx.beginPath(); ctx.moveTo(left, Y(v)); ctx.lineTo(right, Y(v)); ctx.stroke(); }
    }
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    for (let t = 0; t <= span; t += 5) ctx.fillText(String(t), X(t), bottom + 10);
    ctx.textAlign = "left"; ctx.textBaseline = "bottom";
    ctx.fillText("студентів", left - 12, top - 12);
    ctx.textAlign = "right"; ctx.textBaseline = "top";
    ctx.fillText("день", right, bottom + 38);

    // the line grows from yesterday to today while the day plays
    const upto = r.day === 0 ? 0 : r.done ? r.day : Math.min(r.day, r.day - 1 + frac);
    const order = r.policy === "vacc" ? [VACCINATED, RECOVERED, HEALTHY, SICK] : [RECOVERED, HEALTHY, SICK];
    for (const k of order) {
      const pts = [];
      for (let t = 0; t <= Math.floor(upto); t++) pts.push([t, r.hist[t][k]]);
      const t0 = Math.floor(upto), f = upto - t0;
      if (f > 0 && t0 + 1 < r.hist.length)
        pts.push([upto, r.hist[t0][k] + f * (r.hist[t0 + 1][k] - r.hist[t0][k])]);
      ctx.strokeStyle = COLOR[k]; ctx.lineWidth = k === SICK ? 6 : 4; ctx.lineJoin = "round";
      ctx.beginPath();
      pts.forEach(([t, v], n) => (n ? ctx.lineTo(X(t), Y(v)) : ctx.moveTo(X(t), Y(v))));
      ctx.stroke();
      const [lt, lv] = pts[pts.length - 1];
      ctx.fillStyle = COLOR[k];
      ctx.beginPath(); ctx.arc(X(lt), Y(lv), 5, 0, 2 * Math.PI); ctx.fill();
    }

    if (r.done) result(r);
  }

  // 1 день, 2 дні, 5 днів, 21 день, 22 дні, 11 днів
  function days(n) {
    const t = n % 10, h = n % 100;
    if (t === 1 && h !== 11) return "день";
    if (t >= 2 && t <= 4 && (h < 12 || h > 14)) return "дні";
    return "днів";
  }

  // final numbers, written over the network once the outbreak is over
  function result(r) {
    const ill = r.hist[r.day][RECOVERED];
    const bx = 150, by = 225, bw = W - 300, bh = 250;
    ctx.fillStyle = "rgba(1,40,95,0.92)";
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 18); ctx.fill();
    ctx.strokeStyle = YELLOW; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = YELLOW; ctx.font = `900 50px ${BLACK_FONT}`;
    ctx.fillText(`Захворіли ${ill} з ${N}`, W / 2, by + 74);
    ctx.fillStyle = "#fff"; ctx.font = `600 26px ${BOLD_FONT}`;
    ctx.fillText(`Найбільше хворих одночасно: ${r.peak}`, W / 2, by + 122);
    ctx.fillText(`Спалах тривав ${r.day} ${days(r.day)}`, W / 2, by + 162);
    ctx.fillStyle = SKY; ctx.font = `600 22px ${BOLD_FONT}`;
    ctx.fillText("Натисніть ще раз: кожен прогін трохи інший", W / 2, by + 212);
  }

  // ---------- page wiring ----------
  const buttons = [...root.querySelectorAll("[data-policy]")];

  function start(policy) {
    buttons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.policy === policy)));
    const r = newRun(policy);
    run = r;
    r.t0 = performance.now();
    requestAnimationFrame(function tick(now) {
      if (run !== r) return;             // another button was pressed
      let frac = (now - r.t0) / MS_PER_DAY;
      if (frac >= 1) {
        if (r.done) { draw(r, 1); run = null; return; }
        step(r);
        r.t0 = now; frac = 0;
      }
      draw(r, frac);
      requestAnimationFrame(tick);
    });
  }

  buttons.forEach(b => b.addEventListener("click", () => start(b.dataset.policy)));

  // first frame; the baseline run starts once the model scrolls into view
  // (not at all for visitors who asked for less motion)
  draw(newRun("none"), 0);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { io.disconnect(); if (!run) start("none"); }
    }, { threshold: 0.4 });
    io.observe(canvas);
  }
})();
