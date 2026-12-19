// Interactive figures for starter course 1 (course-abm.html). No libraries.
// Load after assets/course.js (it provides window.course) and before site.js.
//
// 1. #sim-schelling  (topic 2) Seating in a lecture hall, after Schelling (1971).
//    160 seats, 70 + 70 students of two specialities. A student is content if
//    among the occupied seats around them (up to 8) the share of their own is
//    at least the wanted share. At each lecture every student who was not
//    content at its start, in random order, moves to a random free seat where
//    they would be content, or to any free seat if there is none.
// 2. #sim-threshold  (topic 3) Threshold chain, after Granovetter (1978).
//    20 residents of one entrance come out for a yard clean-up; each threshold is
//    a random whole number from 0 to 12. At each step every resident still at
//    home comes out if the number already outside is at least their threshold.
//    Clicking a resident raises their threshold by one.
// 3. #sim-runs  (topic 5) The flu model of the front page (assets/abm.js),
//    the same rules: 84 students, a friendship network grown by preferential
//    attachment (each newcomer befriends two, popular ones more likely), one
//    first case with about four friends, chance 1 in 6 per friend per day,
//    recovery after 5 days, "room": from day 4 of illness the student infects
//    nobody. One dormitory is built when the page opens; every run is random.
// 4. #sim-nets  (topic 4) The same infection, day by day, on three fixed networks
//    of 24 students: neighbours only, neighbours plus three long links, and a
//    network grown by preferential attachment. Every sick student infects all
//    friends the next day, so only the shape of the network matters.
(function () {
  "use strict";
  const BLUE = "#224D83", SOFT = "#7A94B5", SKY = "#A7B8CD", LINE = "#D3DBE6";
  const ORANGE = "#EE781C", MUTED = "#4E719C";
  const FONT = "Montserrat, 'Segoe UI', sans-serif";
  const C = window.course || { reducedMotion: false, onVisible: (el, start) => start() };
  const reduced = C.reducedMotion;
  const rnd = (n) => Math.floor(Math.random() * n);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pct = (x) => Math.round(100 * x) + " %";
  const num = (x) => x.toFixed(1).replace(".", ",");

  function setupCanvas(canvas) {
    const W = +canvas.getAttribute("width"), H = +canvas.getAttribute("height");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    return { ctx, W, H };
  }
  function press(button, on) { button.setAttribute("aria-pressed", String(on)); }

  // ---------------------------------------------------------------- 1. Schelling
  (function schelling() {
    const fig = document.getElementById("sim-schelling");
    if (!fig) return;
    const ROWS = 10, COLS = 16, PER_GROUP = 70;
    const { ctx, W, H } = setupCanvas(fig.querySelector("canvas"));
    const out = fig.querySelector(".sim-out");
    const bRun = fig.querySelector("[data-act=run]");
    const bStep = fig.querySelector("[data-act=step]");
    const bNew = fig.querySelector("[data-act=new]");
    const slider = fig.querySelector("input[type=range]");
    const shown = fig.querySelector(".val");
    let seats, lecture, timer = null, wantRun = !reduced;
    if (reduced) bRun.hidden = true;

    const wanted = () => +slider.value / 100;
    function fresh() {
      seats = new Array(ROWS * COLS).fill(0);
      for (let i = 0; i < PER_GROUP; i++) { seats[i] = 1; seats[PER_GROUP + i] = 2; }
      shuffle(seats);
      lecture = 1;
    }
    function ownShare(i, me) {
      const r = Math.floor(i / COLS), c = i % COLS;
      let own = 0, occupied = 0;
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          const rr = r + dr, cc = c + dc;
          if ((dr || dc) && rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) {
            const s = seats[rr * COLS + cc];
            if (s) { occupied++; if (s === me) own++; }
          }
        }
      return occupied ? own / occupied : 1;
    }
    function discontent() {
      const list = [];
      seats.forEach((s, i) => { if (s && ownShare(i, s) < wanted()) list.push(i); });
      return list;
    }
    function nextLecture() {
      const movers = shuffle(discontent());
      if (!movers.length) return false;
      for (const i of movers) {
        const me = seats[i];
        seats[i] = 0;
        const free = [];
        seats.forEach((s, k) => { if (!s && k !== i) free.push(k); });
        const good = free.filter((k) => ownShare(k, me) >= wanted());
        const pool = good.length ? good : free;
        seats[pool[rnd(pool.length)]] = me;
      }
      lecture++;
      return true;
    }
    function draw() {
      const cw = W / COLS, ch = H / ROWS, movers = new Set(discontent());
      ctx.clearRect(0, 0, W, H);
      let sum = 0, n = 0;
      seats.forEach((s, i) => {
        const x = (i % COLS) * cw, y = Math.floor(i / COLS) * ch;
        if (!s) {
          ctx.fillStyle = LINE;
          ctx.fillRect(x + cw / 2 - 3, y + ch / 2 - 3, 6, 6);
          return;
        }
        sum += ownShare(i, s); n++;
        if (s === 1) { ctx.fillStyle = BLUE; ctx.fillRect(x + 5, y + 5, cw - 10, ch - 10); }
        else { ctx.strokeStyle = BLUE; ctx.lineWidth = 4; ctx.strokeRect(x + 7, y + 7, cw - 14, ch - 14); }
        if (movers.has(i)) {
          ctx.fillStyle = ORANGE;
          ctx.beginPath(); ctx.arc(x + cw / 2, y + ch / 2, 7, 0, 2 * Math.PI); ctx.fill();
        }
      });
      out.textContent = "Лекція " + lecture + ". Свої серед сусідів – у середньому " + pct(sum / n) + ". " +
        (movers.size ? "Пересядуть: " + movers.size + " (з помаранчевою крапкою)." : "Усі задоволені, ніхто не пересідає.");
    }
    function play() {
      if (timer || !discontent().length) return;
      timer = setInterval(() => { if (!nextLecture()) pause(); draw(); }, 800);
      press(bRun, true); bRun.textContent = "Зупинити";
    }
    function pause() {
      clearInterval(timer); timer = null;
      press(bRun, false); bRun.textContent = "Запустити";
    }
    bRun.addEventListener("click", () => { if (timer) { wantRun = false; pause(); } else { wantRun = true; play(); } });
    bStep.addEventListener("click", () => { pause(); wantRun = false; nextLecture(); draw(); });
    bNew.addEventListener("click", () => { pause(); fresh(); draw(); if (wantRun) play(); });
    slider.addEventListener("input", () => { shown.textContent = slider.value + " %"; draw(); });
    fresh(); draw();
    C.onVisible(fig, () => { if (wantRun) play(); }, pause);
  })();

  // ---------------------------------------------------------------- 2. thresholds
  (function thresholds() {
    const fig = document.getElementById("sim-threshold");
    if (!fig) return;
    const N = 20, MAX = 12, PER_ROW = 10;
    const svg = fig.querySelector("svg");
    const out = fig.querySelector(".sim-out");
    const bGo = fig.querySelector("[data-act=go]");
    const bNew = fig.querySelector("[data-act=new]");
    const NS = "http://www.w3.org/2000/svg";
    const SPRITE = ["..XXX..", "..XXX..", "..XXX..", ".......", ".XXXXX.", "X.XXX.X", "X.XXX.X", "..X.X..", "..X.X.."];
    const B = 4;   // one block of the pixel figure
    let d = "";
    SPRITE.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === "X") d += "M" + c * B + " " + r * B + "h" + B + "v" + B + "h-" + B + "z"; }));
    let th, gone, fresh, timer = null, done = false;
    if (reduced) bGo.textContent = "Крок";

    // one slot per resident, sorted by threshold
    const slots = [];
    for (let i = 0; i < N; i++) {
      const g = document.createElementNS(NS, "g");
      const x = 16 + (i % PER_ROW) * 58, y = 14 + Math.floor(i / PER_ROW) * 112;
      g.setAttribute("transform", "translate(" + x + " " + y + ")");
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      const fig7 = document.createElementNS(NS, "path");
      fig7.setAttribute("d", d);
      fig7.setAttribute("transform", "translate(4 0)");
      const label = document.createElementNS(NS, "text");
      label.setAttribute("x", "18"); label.setAttribute("y", "64"); label.setAttribute("text-anchor", "middle");
      g.append(fig7, label);
      svg.append(g);
      const raise = () => { th[i] = (th[i] + 1) % (MAX + 1); th.sort((a, b) => a - b); restart(); };
      g.addEventListener("click", raise);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); raise(); } });
      slots.push({ fig7, label, g });
    }
    const avg = () => th.reduce((a, b) => a + b, 0) / N;
    const leftCount = () => gone.filter(Boolean).length;

    function render() {
      slots.forEach((s, i) => {
        s.fig7.setAttribute("fill", fresh.has(i) ? ORANGE : gone[i] ? BLUE : SKY);
        s.label.textContent = th[i];
        s.label.setAttribute("fill", BLUE);
        s.g.setAttribute("aria-label", "Мешканець з порогом " + th[i] + (gone[i] ? ", вже надворі" : ", ще вдома") + ". Натисніть, щоб підняти поріг на одиницю.");
      });
      const n = leftCount();
      if (!n && !done) out.textContent = "Середній поріг – " + num(avg()) + ". Натисніть «" + bGo.textContent + "».";
      else if (!done) out.textContent = "Надворі " + n + " з " + N + ".";
      else {
        const stay = th.filter((t, i) => !gone[i]);
        out.textContent = "Вийшло " + n + " з " + N + ". Середній поріг – " + num(avg()) + "." +
          (stay.length ? " Найменший поріг серед тих, хто лишився вдома, – " + stay[0] + ", а надворі лише " + n + "." : "");
      }
    }
    function step() {
      const n = leftCount();
      const now = [];
      th.forEach((t, i) => { if (!gone[i] && n >= t) now.push(i); });
      fresh = new Set(now);
      now.forEach((i) => { gone[i] = true; });
      if (!now.length) { done = true; stop(); }
      render();
    }
    function stop() { clearInterval(timer); timer = null; }
    function restart() { stop(); gone = new Array(N).fill(false); fresh = new Set(); done = false; render(); }
    function newGroup() { th = Array.from({ length: N }, () => rnd(MAX + 1)).sort((a, b) => a - b); restart(); }
    bGo.addEventListener("click", () => {
      if (done) restart();
      if (reduced) { step(); return; }
      if (timer) return;
      timer = setInterval(step, 700);
      step();
    });
    bNew.addEventListener("click", newGroup);
    newGroup();
    C.onVisible(fig, () => {}, stop);
  })();

  // ---------------------------------------------------------------- 3. runs
  (function runs() {
    const fig = document.getElementById("sim-runs");
    if (!fig) return;
    const N = 84, CHANCE = 1 / 6, SICK_DAYS = 5, ROOM_AFTER = 3;
    const canvas = fig.querySelector("canvas");
    const { ctx, W, H } = setupCanvas(canvas);
    const out = fig.querySelector(".sim-out");
    const bOne = fig.querySelector("[data-act=one]");
    const bMany = fig.querySelector("[data-act=many]");
    const bClear = fig.querySelector("[data-act=clear]");

    // the dormitory: preferential attachment, as on the front page
    const nbrs = [[1, 2], [0, 2], [0, 1]], ends = [0, 1, 1, 2, 2, 0];
    for (let v = 3; v < N; v++) {
      const chosen = new Set();
      while (chosen.size < 2) chosen.add(ends[rnd(ends.length)]);
      nbrs.push([]);
      for (const u of chosen) { nbrs[v].push(u); nbrs[u].push(v); ends.push(u, v); }
    }
    const degree = nbrs.map((ns) => ns.length);
    const FIRST = [...Array(N).keys()].sort((a, b) => Math.abs(degree[a] - 4) - Math.abs(degree[b] - 4) || b - a)[0];

    // one outbreak; returns how many students were ever sick
    function outbreak(room) {
      const sick = new Array(N).fill(false), done = new Array(N).fill(false), days = new Array(N).fill(0);
      sick[FIRST] = true;
      let any = true;
      while (any) {
        const fresh = new Set();
        for (let i = 0; i < N; i++) {
          if (!sick[i] || (room && days[i] >= ROOM_AFTER)) continue;
          for (const j of nbrs[i]) if (!sick[j] && !done[j] && Math.random() < CHANCE) fresh.add(j);
        }
        for (let i = 0; i < N; i++) if (sick[i] && ++days[i] >= SICK_DAYS) { sick[i] = false; done[i] = true; }
        fresh.forEach((j) => { sick[j] = true; });
        any = sick.some(Boolean);
      }
      return done.filter(Boolean).length;
    }

    const BINS = 17, WIDTH = 5;   // 0–4, 5–9, …, 80–84
    let res, last, queue = 0, timer = null;
    function clear() { res = [[], []]; last = null; queue = 0; stop(); draw(); }
    function addRun() {
      last = [outbreak(false), outbreak(true)];
      res[0].push(last[0]); res[1].push(last[1]);
    }
    function draw() {
      const k = canvas.clientWidth ? Math.max(1, Math.min(2, W / canvas.clientWidth)) : 1;
      const fs = 13 * k, ft = 15 * k;
      const left = 40, right = W - 10, bw = (right - left) / BINS;
      const counts = res.map((r) => { const b = new Array(BINS).fill(0); r.forEach((v) => b[Math.min(BINS - 1, Math.floor(v / WIDTH))]++); return b; });
      const top = Math.max(5, ...counts[0], ...counts[1]);
      ctx.clearRect(0, 0, W, H);
      ctx.textBaseline = "alphabetic";
      ["Нічого не робимо", "Хворі сидять у кімнаті"].forEach((title, p) => {
        const base = p ? 330 : 150, ph = 96;
        ctx.fillStyle = BLUE; ctx.font = "700 " + ft + "px " + FONT; ctx.textAlign = "left";
        ctx.fillText(title, left, base - ph - 14);
        counts[p].forEach((c, b) => {
          if (!c) return;
          const h = Math.max(1.5, ph * c / top);
          const mine = last && Math.min(BINS - 1, Math.floor(last[p] / WIDTH)) === b;
          ctx.fillStyle = mine ? ORANGE : BLUE;
          ctx.fillRect(left + b * bw + 1, base - h, bw - 2, h);
        });
        ctx.fillStyle = SKY; ctx.fillRect(left, base, right - left, 1);
        ctx.fillStyle = MUTED; ctx.font = fs + "px " + FONT;
        [0, 20, 40, 60, 80].forEach((v) => { ctx.textAlign = v ? "center" : "left"; ctx.fillText(v, left + (v / WIDTH) * bw, base + 6 + fs); });
      });
      ctx.textAlign = "right";
      ctx.fillText("скільки студентів захворіло за спалах", right, H - 4);
      const n = res[0].length;
      if (!n) { out.textContent = "Ще жодного прогону. Натисніть «Один прогін»."; return; }
      const mean = (r) => r.reduce((a, b) => a + b, 0) / r.length;
      const small = (r) => pct(r.filter((v) => v < 10).length / r.length);
      const sd = (r) => { const m = mean(r); return Math.sqrt(r.reduce((a, v) => a + (v - m) ** 2, 0) / (r.length - 1)); };
      out.textContent = "Прогонів: " + n + ". Останній прогін: нічого не робимо – " + last[0] + ", хворі в кімнаті – " + last[1] +
        " (помаранчеві стовпчики). Середнє: " + Math.round(mean(res[0])) + " і " + Math.round(mean(res[1])) +
        (n > 1 ? ". Стандартне відхилення: " + Math.round(sd(res[0])) + " і " + Math.round(sd(res[1])) : "") +
        ". Спалах згас, не дійшовши до 10 хворих: " + small(res[0]) + " і " + small(res[1]) + " прогонів.";
    }
    function stop() { clearInterval(timer); timer = null; }
    function pump() {
      if (timer || !queue) return;
      timer = setInterval(() => {
        const k = Math.min(queue, 4);
        for (let i = 0; i < k; i++) addRun();
        queue -= k;
        if (!queue) stop();
        draw();
      }, 40);
    }
    bOne.addEventListener("click", () => { addRun(); draw(); });
    bMany.addEventListener("click", () => {
      if (reduced) { for (let i = 0; i < 100; i++) addRun(); draw(); return; }
      queue += 100; pump();
    });
    bClear.addEventListener("click", clear);
    clear();
    C.onVisible(fig, () => { draw(); pump(); }, stop);
  })();

  // ---------------------------------------------------------------- 4. networks
  // Topic 4: the same infection, day by day, on three networks of 24 students.
  // Here every sick student infects all friends the next day, so that only the
  // shape of the network decides how fast it spreads. Fixed networks, no chance.
  (function nets() {
    const fig = document.getElementById("sim-nets");
    if (!fig) return;
    const n = 24, NS = "http://www.w3.org/2000/svg";
    const out = fig.querySelector(".sim-out");
    const ring = [];
    for (let i = 0; i < n; i++) ring.push([i, (i + 1) % n], [i, (i + 2) % n]);
    const shortcuts = [[4, 15], [9, 20], [13, 1]];
    const circle = [...Array(n).keys()].map((i) => {
      const a = 2 * Math.PI * i / n - Math.PI / 2;
      return [100 + 82 * Math.cos(a), 100 + 82 * Math.sin(a)];
    });
    // grown by preferential attachment (Barabási & Albert), 2 links per newcomer
    const baEdges = [[0,1],[0,2],[0,3],[0,4],[0,5],[0,8],[0,9],[0,13],[0,21],[0,23],[2,3],[3,4],[3,5],[3,7],[3,9],[3,10],[3,11],[3,12],[3,15],[3,17],[3,18],[3,20],[4,6],[4,8],[4,10],[4,20],[4,22],[4,23],[5,6],[6,7],[6,12],[6,14],[7,16],[8,16],[8,18],[8,19],[9,14],[10,11],[10,15],[11,17],[12,13],[14,22],[18,19],[19,21]];
    const baPos = [[122,81],[186,52],[167,104],[111,124],[85,116],[79,97],[46,111],[40,87],[70,56],[72,131],[131,152],[142,176],[99,85],[143,53],[22,151],[167,155],[16,47],[120,186],[98,55],[88,14],[84,160],[126,19],[14,134],[139,106]];
    const nets = [
      { edges: ring, bold: [], pos: circle, start: 0 },
      { edges: ring.concat(shortcuts), bold: shortcuts, pos: circle, start: 0 },
      { edges: baEdges, bold: [], pos: baPos, start: 2 },
    ];
    nets.forEach((net, k) => {
      const svg = fig.querySelectorAll("svg")[k];
      net.nbrs = [...Array(n)].map(() => []);
      net.edges.forEach(([a, b]) => { net.nbrs[a].push(b); net.nbrs[b].push(a); });
      const isBold = (a, b) => net.bold.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
      net.edges.forEach(([a, b]) => {
        const l = document.createElementNS(NS, "line");
        const [x1, y1] = net.pos[a], [x2, y2] = net.pos[b];
        l.setAttribute("x1", x1); l.setAttribute("y1", y1); l.setAttribute("x2", x2); l.setAttribute("y2", y2);
        l.setAttribute("stroke", isBold(a, b) ? BLUE : SKY);
        l.setAttribute("stroke-width", isBold(a, b) ? 3 : 1.5);
        svg.append(l);
      });
      net.dots = net.pos.map(([x, y], i) => {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("cx", x); c.setAttribute("cy", y);
        c.setAttribute("r", Math.min(12, 5 + 0.6 * net.nbrs[i].length));
        c.setAttribute("stroke", BLUE); c.setAttribute("stroke-width", 1.5);
        svg.append(c);
        return c;
      });
    });
    let day, sick;
    function render(today) {
      nets.forEach((net, k) => net.dots.forEach((c, i) => {
        c.setAttribute("fill", today[k].has(i) ? ORANGE : sick[k].has(i) ? BLUE : "#fff");
      }));
      const counts = sick.map((s) => s.size);
      const full = counts.map((c, k) => c === n ? ["першій", "другій", "третій"][k] : null).filter(Boolean);
      out.textContent = "День " + day + ". Захворіли: " + counts.join(", ") + " з " + n + "." +
        (full.length === 3 ? " Хворіють усі в усіх трьох мережах." :
          full.length ? " Уже хворіють усі в " + full.join(" і ") + (full.length > 1 ? " мережах." : " мережі.") : "");
    }
    function reset() {
      day = 0;
      sick = nets.map((net) => new Set([net.start]));
      render(sick.map((s) => new Set(s)));
    }
    function next() {
      const today = nets.map((net, k) => {
        const fresh = new Set();
        sick[k].forEach((i) => net.nbrs[i].forEach((j) => { if (!sick[k].has(j)) fresh.add(j); }));
        fresh.forEach((j) => sick[k].add(j));
        return fresh;
      });
      day++;
      render(today);
    }
    fig.querySelector("[data-act=next]").addEventListener("click", next);
    fig.querySelector("[data-act=reset]").addEventListener("click", reset);
    reset();
  })();
})();
