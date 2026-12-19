// Interactive figures for course 2, "Моделювання в NetLogo" (course-netlogo.html).
// Needs assets/course.js first (window.course.onVisible, window.course.reducedMotion).
//
// 1. #sim-flu    – the flu model of step 5 running in the page (topic 2).
// 2. #sim-series – a series of 50 runs of the same model, as BehaviorSpace does (topic 9).
// 3. #sim-walk   – setup and go of a small Simple Economy, line by line (topic 4).
//
// The flu rules are those of assets/models/flu-dormitory.nlogox:
//   setup: 84 students join one by one; the first three are friends; every newcomer
//          makes two friends, picking a random end of a random friendship (so popular
//          students are picked more often). One random student is sick. Then
//          round(83 * vaccinated% / 100) of the healthy students are vaccinated.
//   go:    stop if nobody is sick; then every student who is sick at the start of the
//          day lives one day of illness (live-a-day): he infects each healthy friend with
//          a chance of 1 in 6 (random 6 = 0), unless the room switch is on and it is day 4
//          of illness or later (days-sick >= 3); then days-sick goes up by one, and at 5
//          he recovers. So he infects on days 1–5; someone infected today starts
//          tomorrow. Agents act in random order.
// Only the layout of the network and the colours differ from NetLogo.
(function () {
  "use strict";

  // ---------- the flu model (no drawing) ----------
  const N = 84, HEALTHY = 0, SICK = 1, RECOVERED = 2, VACCINATED = 3;
  const rand = (n) => Math.floor(Math.random() * n);           // NetLogo: random n
  function shuffled(list) {                                    // NetLogo: ask = random order
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function makeStudents() {
    const friends = Array.from({ length: N }, () => new Set());
    const links = [];
    const link = (a, b) => { friends[a].add(b); friends[b].add(a); links.push([a, b]); };
    link(0, 1); link(0, 2); link(1, 2);
    for (let v = 3; v < N; v++) {
      while (friends[v].size < 2) {
        const friend = links[rand(links.length)][rand(2)];    // one-of [both-ends] of one-of links
        if (friend !== v && !friends[v].has(friend)) link(v, friend);
      }
    }
    return { friends: friends.map((s) => Array.from(s)), links };
  }

  function setup(vaccinatedPercent) {
    const net = makeStudents();
    const state = new Array(N).fill(HEALTHY), daysSick = new Array(N).fill(0);
    state[rand(N)] = SICK;
    const healthy = shuffled([...Array(N).keys()].filter((i) => state[i] === HEALTHY));
    const k = Math.round(healthy.length * vaccinatedPercent / 100);
    for (let i = 0; i < k; i++) state[healthy[i]] = VACCINATED;
    return { net, state, daysSick, day: 0, peak: 1, done: false, history: [counts(state)] };
  }

  function counts(state) {
    const c = [0, 0, 0, 0];
    state.forEach((s) => c[s]++);
    return c;
  }

  function sickNow(m) { return [...Array(N).keys()].filter((i) => m.state[i] === SICK); }

  // one tick = one day; returns false when the model has stopped
  function go(m, stayInRoom) {
    if (sickNow(m).length === 0) { m.done = true; return false; }
    for (const i of shuffled(sickNow(m))) {                    // live-a-day (the list is fixed first)
      if (!(stayInRoom && m.daysSick[i] >= 3)) {               // infect-friends
        for (const j of shuffled(m.net.friends[i])) {
          if (m.state[j] === HEALTHY && rand(6) === 0) { m.state[j] = SICK; m.daysSick[j] = 0; }
        }
      }
      m.daysSick[i] += 1;
      if (m.daysSick[i] === 5) m.state[i] = RECOVERED;
    }
    const c = counts(m.state);
    m.peak = Math.max(m.peak, c[SICK]);
    m.day += 1;
    m.history.push(c);
    return true;
  }

  // a whole run, as BehaviorSpace does it (time limit 365 days)
  function wholeRun(vaccinatedPercent, stayInRoom) {
    const m = setup(vaccinatedPercent);
    while (m.day < 365 && go(m, stayInRoom)) { /* next day */ }
    if (sickNow(m).length === 0) m.done = true;
    return { days: m.day, peak: m.peak, recovered: counts(m.state)[RECOVERED] };
  }

  // for checking the page against NetLogo from the browser console
  window.fluModel = { setup, go, wholeRun };

  // ---------- shared drawing helpers ----------
  const C = { blue: "#224D83", deep: "#1B3E69", ink: "#0E1F34", muted: "#4E719C", soft: "#7A94B5",
              sky: "#A7B8CD", line: "#D3DBE6", pale: "#EEF2F7", orange: "#EE781C" };
  const FONT = "Montserrat, 'Segoe UI', sans-serif";
  const STATE_COLOR = [C.soft, C.orange, "#C3CFDE", C.deep];

  function sharpCanvas(canvas) {
    const w = canvas.width, h = canvas.height, dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    return { ctx, w, h };
  }

  // force-directed layout of the friendship network, only for the picture
  function layout(net, w, h) {
    const k = Math.sqrt((w * h) / N) * 0.9;
    const p = Array.from({ length: N }, () => [Math.random() * w, Math.random() * h]);
    let temp = w / 8;
    for (let it = 0; it < 300; it++) {
      const d = Array.from({ length: N }, () => [0, 0]);
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
        let dx = p[i][0] - p[j][0], dy = p[i][1] - p[j][1];
        const dist = Math.max(Math.hypot(dx, dy), 0.01), f = (k * k) / dist;
        dx /= dist; dy /= dist;
        d[i][0] += dx * f; d[i][1] += dy * f; d[j][0] -= dx * f; d[j][1] -= dy * f;
      }
      for (const [a, b] of net.links) {
        let dx = p[a][0] - p[b][0], dy = p[a][1] - p[b][1];
        const dist = Math.max(Math.hypot(dx, dy), 0.01), f = (dist * dist) / k;
        dx /= dist; dy /= dist;
        d[a][0] -= dx * f; d[a][1] -= dy * f; d[b][0] += dx * f; d[b][1] += dy * f;
      }
      for (let i = 0; i < N; i++) {
        const len = Math.max(Math.hypot(d[i][0], d[i][1]), 0.01), s = Math.min(len, temp) / len;
        p[i][0] = Math.min(w, Math.max(0, p[i][0] + d[i][0] * s));
        p[i][1] = Math.min(h, Math.max(0, p[i][1] + d[i][1] * s));
      }
      temp = Math.max(1, temp * 0.985);
    }
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return p.map(([x, y]) => [(x - x0) / (x1 - x0 || 1) * w, (y - y0) / (y1 - y0 || 1) * h]);
  }

  // labels keep about 13 px on screen however narrow the canvas is shown
  function labelSize(canvas, w) {
    return Math.round(Math.min(30, Math.max(14, 13 * w / (canvas.clientWidth || w))));
  }

  function percentLabel(input, out) {
    const show = () => { out.textContent = input.value + " %"; };
    input.addEventListener("input", show);
    show();
  }

  // ---------- 1. the flu model in the page ----------
  (function fluFigure() {
    const fig = document.getElementById("sim-flu");
    if (!fig) return;
    const [setupBtn, goBtn, stepBtn] = fig.querySelectorAll(".sim-controls button");
    const vacc = fig.querySelector("input[type=range]");
    const room = fig.querySelector("input[type=checkbox]");
    const out = fig.querySelector(".sim-out");
    percentLabel(vacc, fig.querySelector(".val"));
    const canvas = fig.querySelector("canvas");
    const { ctx, w, h } = sharpCanvas(canvas);
    const NET = { x: 20, y: 16, w: w - 40, h: 400 }, CH = { x: 70, y: 440, w: w - 90, h: 110 };
    const MS_PER_DAY = 450;
    let m = null, pos = null, playing = false, visible = false, timer = null, started = false;

    function newRun() {
      m = setup(Number(vacc.value));
      pos = layout(m.net, NET.w, NET.h).map(([x, y]) => [NET.x + x, NET.y + y]);
      draw(); report();
    }

    function draw() {
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#E3E9F0"; ctx.lineWidth = 1;
      for (const [a, b] of m.net.links) {
        ctx.beginPath(); ctx.moveTo(pos[a][0], pos[a][1]); ctx.lineTo(pos[b][0], pos[b][1]); ctx.stroke();
      }
      for (let i = 0; i < N; i++) {
        ctx.fillStyle = STATE_COLOR[m.state[i]];
        ctx.beginPath(); ctx.arc(pos[i][0], pos[i][1], m.net.friends[i].length >= 10 ? 8 : 5, 0, 2 * Math.PI); ctx.fill();
      }
      // the plot, as in the model: healthy, sick, recovered
      const xMax = Math.max(30, m.day);
      ctx.strokeStyle = C.line; ctx.lineWidth = 1;
      ctx.strokeRect(CH.x, CH.y, CH.w, CH.h);
      const fs = labelSize(canvas, w);
      ctx.fillStyle = C.muted; ctx.font = `${fs}px ${FONT}`; ctx.textAlign = "right"; ctx.textBaseline = "middle";
      ctx.fillText("84", CH.x - 8, CH.y); ctx.fillText("0", CH.x - 8, CH.y + CH.h);
      ctx.textAlign = "left"; ctx.textBaseline = "top";
      ctx.fillText(`день ${m.day}`, CH.x, CH.y + CH.h + 6);
      [[HEALTHY, C.soft], [RECOVERED, C.sky], [SICK, C.orange]].forEach(([s, col]) => {
        ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath();
        m.history.forEach((c, d) => {
          const x = CH.x + d / xMax * CH.w, y = CH.y + CH.h - c[s] / N * CH.h;
          if (d === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
      });
    }

    function report() {
      const c = counts(m.state);
      if (m.done) {
        out.textContent = `Хворих не лишилося на ${m.day}-й день. Найбільше хворих одночасно: ${m.peak}. Перехворіли: ${c[RECOVERED]} із 84.`;
      } else {
        out.textContent = `День ${m.day} · здорові ${c[HEALTHY]} · хворіють ${c[SICK]} · одужали ${c[RECOVERED]}` +
          (c[VACCINATED] ? ` · щеплені ${c[VACCINATED]}` : "");
      }
    }

    function oneDay() {
      if (!m.done) go(m, room.checked);
      if (m.done) setPlaying(false);
      draw(); report();
    }

    function loop() {
      clearTimeout(timer);
      if (!(playing && visible)) return;
      oneDay();
      if (playing) timer = setTimeout(loop, MS_PER_DAY);
    }

    function setPlaying(on) {
      playing = on && !m.done;
      goBtn.setAttribute("aria-pressed", String(playing));
      if (playing) loop(); else clearTimeout(timer);
    }

    setupBtn.addEventListener("click", () => { setPlaying(false); newRun(); });
    goBtn.addEventListener("click", () => { if (m.done) newRun(); setPlaying(!playing); });
    stepBtn.addEventListener("click", () => { setPlaying(false); oneDay(); });
    if (course.reducedMotion) goBtn.hidden = true;

    newRun();
    course.onVisible(fig, () => {
      visible = true;
      if (!started && !course.reducedMotion) { started = true; setPlaying(true); } else loop();
    }, () => { visible = false; clearTimeout(timer); });
  })();

  // ---------- 2. a series of runs, as in BehaviorSpace ----------
  (function seriesFigure() {
    const fig = document.getElementById("sim-series");
    if (!fig) return;
    const runBtn = fig.querySelector(".sim-controls button");
    const vacc = fig.querySelector("input[type=range]");
    const room = fig.querySelector("input[type=checkbox]");
    const out = fig.querySelector(".sim-out");
    const tbody = fig.querySelector("tbody");
    percentLabel(vacc, fig.querySelector(".val"));
    const canvas = fig.querySelector("canvas");
    const { ctx, w, h } = sharpCanvas(canvas);
    const RUNS = 50, BIN = 4, BINS = Math.ceil((N + 1) / BIN);
    let results = [], timer = null, busy = false, visible = false, started = false, pending = 0;

    // mean and standard deviation (n - 1, as StdDev in Excel) of one measure over the series
    const mean = (key) => results.reduce((s, r) => s + r[key], 0) / results.length;
    function sd(key) {
      const m = mean(key);
      return Math.sqrt(results.reduce((s, r) => s + (r[key] - m) ** 2, 0) / (results.length - 1));
    }

    function draw() {
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);
      const fs = labelSize(canvas, w);
      const P = { x: 2.4 * fs, y: 2.9 * fs, w: w - 2.4 * fs - 20, h: h - 2.9 * fs - 2.8 * fs - 10 };
      const bins = new Array(BINS).fill(0);
      results.forEach((r) => bins[Math.floor(r.recovered / BIN)]++);
      const yMax = Math.max(10, ...bins);
      ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(P.x, P.y + P.h); ctx.lineTo(P.x + P.w, P.y + P.h); ctx.stroke();
      const bw = P.w / BINS;
      bins.forEach((n, b) => {
        ctx.fillStyle = C.blue;
        ctx.fillRect(P.x + b * bw + 1, P.y + P.h - n / yMax * P.h, bw - 2, n / yMax * P.h);
      });
      ctx.fillStyle = C.muted; ctx.font = `${fs}px ${FONT}`; ctx.textBaseline = "top"; ctx.textAlign = "center";
      [0, 20, 40, 60, 84].forEach((v) => ctx.fillText(String(v), P.x + v / (BINS * BIN) * P.w, P.y + P.h + 6));
      ctx.fillText("перехворіли за прогін, студентів", P.x + P.w / 2, P.y + P.h + 1.4 * fs + 8);
      ctx.textAlign = "right"; ctx.textBaseline = "middle";
      ctx.fillText(String(yMax), P.x - 8, P.y); ctx.fillText("0", P.x - 8, P.y + P.h);

      // above the bars: mean ± standard deviation of "хворіли за прогін"
      if (results.length < 2) return;
      const m = mean("recovered"), s = sd("recovered");
      const X = (v) => P.x + Math.min(Math.max(v, 0), N) / (BINS * BIN) * P.w;   // the bar stays within 0–84
      const y = 2 * fs, cap = 0.35 * fs;
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(X(m - s), y); ctx.lineTo(X(m + s), y);
      ctx.moveTo(X(m - s), y - cap); ctx.lineTo(X(m - s), y + cap);
      ctx.moveTo(X(m + s), y - cap); ctx.lineTo(X(m + s), y + cap);
      ctx.stroke(); ctx.lineWidth = 1;
      ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(X(m), y, 0.3 * fs, 0, 2 * Math.PI); ctx.fill();
      const label = `середнє ${Math.round(m)} ± ${Math.round(s)} (стандартне відхилення)`;
      ctx.font = `${fs}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "top";
      const half = ctx.measureText(label).width / 2;
      ctx.fillText(label, Math.min(Math.max(X(m), P.x + half), P.x + P.w - half), 0.15 * fs);
    }

    function addRow() {
      const r0 = (key) => `${Math.round(mean(key))} ± ${Math.round(sd(key))}`;
      const rec = results.map((r) => r.recovered);
      const tr = document.createElement("tr");
      [`${vacc.value} %`, room.checked ? "так" : "ні", r0("peak"),
       `${r0("recovered")} (${Math.min(...rec)}–${Math.max(...rec)})`].forEach((text, i) => {
        const td = document.createElement("td");
        td.textContent = text;
        if (i > 1) td.className = "n";
        tr.appendChild(td);
      });
      tbody.prepend(tr);
      while (tbody.rows.length > 6) tbody.deleteRow(-1);
    }

    function step() {
      clearTimeout(timer);
      if (!visible && !course.reducedMotion) return;
      const batch = course.reducedMotion ? pending : 1;
      for (let i = 0; i < batch; i++) { results.push(wholeRun(Number(vacc.value), room.checked)); pending--; }
      draw();
      out.textContent = `Прогонів: ${results.length} з ${RUNS}`;
      if (pending > 0) { timer = setTimeout(step, 60); return; }
      busy = false; runBtn.disabled = false; vacc.disabled = false; room.disabled = false;
      addRow();
      out.textContent = `Готово: ${RUNS} прогонів. Рядок додано в таблицю. Змініть заходи й запустіть ще серію.`;
    }

    function series() {
      if (busy) return;
      busy = true; runBtn.disabled = true; vacc.disabled = true; room.disabled = true;
      results = []; pending = RUNS;
      step();
    }

    runBtn.addEventListener("click", series);
    draw();
    course.onVisible(fig, () => {
      visible = true;
      if (busy) step(); else if (!started) series();
      started = true;
    }, () => { visible = false; clearTimeout(timer); });
  })();

  // ---------- 3. setup and go, line by line ----------
  (function walkFigure() {
    const fig = document.getElementById("sim-walk");
    if (!fig) return;
    const [playBtn, stepBtn] = fig.querySelectorAll(".sim-controls button");
    const out = fig.querySelector(".sim-out");
    const code = fig.querySelector("pre code");
    const canvas = fig.querySelector("canvas");
    const { ctx, w, h } = sharpCanvas(canvas);
    const PEOPLE = 20, START = 10, MS_PER_STEP = 1100;

    // wrap every code line in a span so it can be highlighted
    const lines = code.textContent.split("\n");
    code.textContent = "";
    const spans = lines.map((text) => {
      const s = document.createElement("span");
      s.className = "ln"; s.textContent = text || " ";
      code.appendChild(s);
      return s;
    });
    const lineOf = (start) => lines.findIndex((l) => l.trim().startsWith(start));

    // what each step does: the line to highlight, the change in the world, the words under it
    let world = null, arrows = [], ticks = null, timer = null, playing = false, visible = false, started = false;
    const actions = [
      ["clear-all", () => { world = []; arrows = []; ticks = null; }, "clear-all: світ порожній."],
      [`create-turtles ${PEOPLE} [`, () => { world = Array.from({ length: PEOPLE }, () => ({ wealth: 0, x: 0, y: 0.1 + Math.random() * 0.8, shown: true })); }, `create-turtles ${PEOPLE}: з'явилися ${PEOPLE} людей.`],
      [`set wealth ${START}`, () => { world.forEach((p) => { p.wealth = START; }); }, `Кожен отримав ${START} доларів.`],
      ["setxy wealth random-ycor", () => { world.forEach((p) => { p.x = p.wealth; }); }, "setxy: кожен став на поле там, де його статок."],
      ["reset-ticks", () => { ticks = 0; }, "reset-ticks: лічильник кроків = 0. Підготовку закінчено, далі – go."],
      ["ask turtles with [ wealth > 0 ] [ transact ]", () => {
        const givers = world.filter((p) => p.wealth > 0);
        arrows = [];
        for (const p of givers.sort(() => Math.random() - 0.5)) {
          const others = world.filter((q) => q !== p);
          const q = others[Math.floor(Math.random() * others.length)];
          p.wealth -= 1; q.wealth += 1;
          arrows.push([p, q]);
        }
      }, "Кожен, у кого є гроші, виконує transact: віддає долар випадковій людині (лінії)."],
      ["ask turtles [ if wealth <= max-pxcor [ set xcor wealth ] ]", () => { arrows = []; world.forEach((p) => { p.x = p.wealth; }); }, "Кожен пересувається туди, де тепер його статок."],
      ["tick", () => { ticks += 1; }, "tick: крок закінчено. Кнопка go знову викликає go."],
    ];
    let next = 0;

    function draw() {
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);
      const fs = labelSize(canvas, w), axis = h - 1.4 * fs - 10;
      const X = (v) => 30 + v / 25 * (w - 60), Y = (v) => 1.6 * fs + 10 + v * (axis - 1.6 * fs - 20);
      ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(30, axis); ctx.lineTo(w - 30, axis); ctx.stroke();
      ctx.fillStyle = C.muted; ctx.font = `${fs}px ${FONT}`; ctx.textBaseline = "top"; ctx.textAlign = "center";
      [0, 5, 10, 15, 20, 25].forEach((v) => ctx.fillText(String(v), X(v), axis + 6));
      ctx.textAlign = "left";
      ctx.fillText(ticks === null ? "ticks: –" : `ticks: ${ticks}`, 30, 0);
      ctx.textAlign = "right"; ctx.fillText("статок, доларів →", w - 30, 0);
      if (!world) return;
      ctx.strokeStyle = C.sky; ctx.lineWidth = 1.5;
      for (const [p, q] of arrows) { ctx.beginPath(); ctx.moveTo(X(p.x), Y(p.y)); ctx.lineTo(X(q.x), Y(q.y)); ctx.stroke(); }
      ctx.fillStyle = C.blue;
      for (const p of world) { ctx.beginPath(); ctx.arc(X(Math.min(p.x, 25)), Y(p.y), 7, 0, 2 * Math.PI); ctx.fill(); }
    }

    function doStep() {
      const [start, act, words] = actions[next];
      act();
      spans.forEach((s) => s.classList.remove("hl"));
      const i = lineOf(start);
      if (i >= 0) spans[i].classList.add("hl");
      out.textContent = words;
      draw();
      next = next + 1 < actions.length ? next + 1 : 5;          // after tick, go starts again
    }

    function loop() {
      clearTimeout(timer);
      if (!(playing && visible)) return;
      doStep();
      timer = setTimeout(loop, MS_PER_STEP);
    }
    function setPlaying(on) {
      playing = on;
      playBtn.setAttribute("aria-pressed", String(on));
      playBtn.textContent = on ? "Пауза" : "Запустити";
      if (on) loop(); else clearTimeout(timer);
    }

    playBtn.addEventListener("click", () => setPlaying(!playing));
    stepBtn.addEventListener("click", () => { setPlaying(false); doStep(); });
    if (course.reducedMotion) playBtn.hidden = true;
    draw();
    out.textContent = "Натисніть «Крок», щоб виконати наступний рядок.";
    course.onVisible(fig, () => {
      visible = true;
      if (!started && !course.reducedMotion) { started = true; setPlaying(true); } else loop();
    }, () => { visible = false; clearTimeout(timer); });
  })();
})();
