// Interactive figures for course 3 (course-social.html).
// Each figure follows the rules stated in the text next to it, and every run
// uses Math.random, so two runs differ. Uses window.course from course.js.
(function () {
  const C = window.course || { reducedMotion: false, onVisible: (el, start) => start() };
  const NS = "http://www.w3.org/2000/svg";
  const BLUE = "#224D83", INK = "#0E1F34", MUTED = "#4E719C", SOFT = "#7A94B5";
  const SKY = "#A7B8CD", LINE = "#D3DBE6", PALE = "#EEF2F7", ORANGE = "#EE781C";

  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ------------------------------------------------------------------
  // Topic 3. Coleman's two-level scheme, one arrow at a time.
  // The SVG is in the page; parts marked data-step="1..3" appear in turn.
  // ------------------------------------------------------------------
  (function coleman() {
    const fig = document.getElementById("sim-coleman");
    if (!fig) return;
    const parts = Array.from(fig.querySelectorAll("[data-step]"));
    const out = fig.querySelector(".sim-out");
    const [stepBtn, againBtn] = fig.querySelectorAll(".sim-controls button");
    const TEXT = [
      "Згори видно лише зв'язок: на факультеті, де кожну пропущену пару треба відпрацювати, за семестр хворіє більше студентів. Чому – поки незрозуміло.",
      "Стрілка 1. Правило факультету змінює ситуацію студента: відпрацювання таке складне, що змушує ходити на пари незалежно від стану.",
      "Стрілка 2. Студент у цій ситуації вирішує: іде на пари з температурою і сидить в аудиторії поруч з одногрупниками.",
      "Стрілка 3. Рішення багатьох складаються в результат: з тисяч таких зустрічей за семестр набирається 60 хворих.",
    ];
    let k = 3, timer = null, started = false;

    function show(n) {
      k = n;
      parts.forEach((p) => p.classList.toggle("off", Number(p.dataset.step) > k));
      out.textContent = TEXT[k];
      stepBtn.disabled = k === 3;
    }
    function stop() { clearInterval(timer); timer = null; }
    function play() {
      stop();
      if (C.reducedMotion || k === 3) return;
      timer = setInterval(() => { if (k < 3) show(k + 1); if (k === 3) stop(); }, 2800);
    }
    stepBtn.addEventListener("click", () => { stop(); if (k < 3) show(k + 1); });
    againBtn.addEventListener("click", () => { show(0); play(); });

    show(3);   // a still, complete picture until the figure is seen
    C.onVisible(fig, () => {
      if (!started) { started = true; if (!C.reducedMotion) { show(0); play(); } }
      else play();
    }, stop);
  })();

  // ------------------------------------------------------------------
  // Topic 4. A new habit on a dormitory floor, spread by thresholds.
  // 30 students stand in a circle; each has four friends, the two nearest
  // on each side. One student takes up the habit alone (threshold 0, the
  // poster is enough). LOW students (the slider) need one friend in four,
  // that is a share of 1/4; everyone else needs two in four, a share of 1/2.
  // Each day every student who does not have the habit yet takes it up if
  // the share of friends who have it is not less than their threshold
  // (all students look at yesterday's floor at once).
  // ------------------------------------------------------------------
  (function norm() {
    const fig = document.getElementById("sim-norm");
    if (!fig) return;
    const N = 30, FRIENDS_EACH_SIDE = 2, MS_PER_DAY = 800;
    const svg = fig.querySelector("svg");
    const out = fig.querySelector(".sim-out");
    const [runBtn, stepBtn] = fig.querySelectorAll(".sim-controls button");
    const slider = fig.querySelector("input[type=range]");
    const shown = fig.querySelector(".sim-controls output");
    const friends = Array.from({ length: N }, (_, i) => {
      const f = [];
      for (let d = 1; d <= FRIENDS_EACH_SIDE; d++) f.push((i + d) % N, (i - d + N) % N);
      return f;
    });
    // geometry
    const CX = 200, CY = 200, R = 160, RN = 13;
    const pos = Array.from({ length: N }, (_, i) => {
      const a = -Math.PI / 2 + (2 * Math.PI * i) / N;
      return [CX + R * Math.cos(a), CY + R * Math.sin(a)];
    });
    const linkEls = [], nodeEls = [], textEls = [];
    for (let i = 0; i < N; i++)
      for (const j of friends[i]) if (i < j) {
        linkEls.push([i, j, el("line", { x1: pos[i][0], y1: pos[i][1], x2: pos[j][0], y2: pos[j][1], "stroke-width": 1.5 }, svg)]);
      }
    for (let i = 0; i < N; i++) {
      nodeEls.push(el("circle", { cx: pos[i][0], cy: pos[i][1], r: RN, "stroke-width": 2 }, svg));
      textEls.push(el("text", { x: pos[i][0], y: pos[i][1] + 4.5, "text-anchor": "middle", "font-size": 13, "font-weight": 700 }, svg));
    }
    const dayText = el("text", { x: CX, y: CY - 6, "text-anchor": "middle", "font-size": 26, "font-weight": 700, fill: INK }, svg);
    const countText = el("text", { x: CX, y: CY + 22, "text-anchor": "middle", "font-size": 15, fill: MUTED }, svg);

    let need, has, day, done, timer = null, visible = false;

    function newRun() {
      const low = Number(slider.value);
      const order = shuffle([...Array(N).keys()]);
      need = new Array(N).fill(2);             // friends in four the student needs
      need[order[0]] = 0;                       // the one who follows the poster
      for (let k = 1; k <= low; k++) need[order[k]] = 1;
      has = need.map((n) => n === 0);
      day = 0; done = false;
      draw();
    }
    function step() {
      if (done) return;
      const next = has.slice();
      let changed = false;
      for (let i = 0; i < N; i++) {
        if (has[i]) continue;
        const share = friends[i].filter((j) => has[j]).length / friends[i].length;
        if (share >= need[i] / 4) { next[i] = true; changed = true; }
      }
      if (changed) { has = next; day++; } else done = true;
      if (has.every(Boolean)) done = true;
      draw();
    }
    function draw() {
      linkEls.forEach(([i, j, line]) => line.setAttribute("stroke", has[i] && has[j] ? BLUE : LINE));
      for (let i = 0; i < N; i++) {
        const pioneer = need[i] === 0;
        nodeEls[i].setAttribute("fill", pioneer ? ORANGE : has[i] ? BLUE : "#fff");
        nodeEls[i].setAttribute("stroke", pioneer ? ORANGE : has[i] ? BLUE : SOFT);
        textEls[i].setAttribute("fill", pioneer || has[i] ? "#fff" : MUTED);
        textEls[i].textContent = String(need[i]);
      }
      const n = has.filter(Boolean).length;
      dayText.textContent = "День " + day;
      countText.textContent = "зі звичкою: " + n + " із " + N;
      if (!done) out.textContent = "День " + day + ": нова звичка вже в " + n + " із " + N + " студентів.";
      else if (n === N) out.textContent = "Звичка охопила весь поверх за " + day + " " + days(day) + ".";
      else if (n === 1) out.textContent = "Звичка не пішла далі першої студентки: жодному з її друзів не досить одного друга.";
      else out.textContent = "Звичка зупинилася на день " + day + ": вона в " + n + " із " + N + " студентів, і далі ніхто не приєднується.";
      stepBtn.disabled = done;
    }
    function days(n) {
      const t = n % 10, h = n % 100;
      if (t === 1 && h !== 11) return "день";
      if (t >= 2 && t <= 4 && (h < 12 || h > 14)) return "дні";
      return "днів";
    }
    function stop() { clearInterval(timer); timer = null; }
    function play() {
      stop();
      if (C.reducedMotion) return;
      timer = setInterval(() => { step(); if (done) stop(); }, MS_PER_DAY);
    }
    runBtn.addEventListener("click", () => { newRun(); if (visible) play(); });
    stepBtn.addEventListener("click", () => { stop(); step(); });
    slider.addEventListener("input", () => {
      shown.textContent = slider.value;
      newRun(); if (visible) play();
    });
    shown.textContent = slider.value;
    newRun();
    C.onVisible(fig, () => { visible = true; if (!done) play(); }, () => { visible = false; stop(); });
  })();

  // ------------------------------------------------------------------
  // Topic 9. The measure as a parameter in a small flu model.
  // 84 students; friendships grown once per page load (each newcomer
  // befriends two students, popular ones more likely), as on the front page.
  // A run starts with one random sick student. Each day a sick student who
  // is not in their room infects each healthy friend with chance 1/6;
  // after 5 days of illness they recover and do not fall ill again.
  // Without the measure nobody stays in. With the measure each student
  // follows the rule with chance COMPLIANCE; a follower stays in the room
  // from day DAY of illness and infects nobody from then on.
  // The result of a run: how many of 84 fell ill. One dot per run.
  // ------------------------------------------------------------------
  (function measure() {
    const fig = document.getElementById("sim-measure");
    if (!fig) return;
    const N = 84, CHANCE = 1 / 6, SICK_DAYS = 5;
    const svg = fig.querySelector("svg");
    const out = fig.querySelector(".sim-out");
    const [oneBtn, manyBtn] = fig.querySelectorAll(".sim-controls button");
    const [daySlider, followSlider] = fig.querySelectorAll("input[type=range]");
    const [dayOut, followOut] = fig.querySelectorAll(".sim-controls output");

    // friendship network, fixed until the page reloads
    const friends = [[1, 2], [0, 2], [0, 1]];
    const ends = [0, 1, 1, 2, 2, 0];
    for (let v = 3; v < N; v++) {
      const chosen = new Set();
      while (chosen.size < 2) chosen.add(ends[Math.floor(Math.random() * ends.length)]);
      friends.push([]);
      for (const u of chosen) { friends[v].push(u); friends[u].push(v); ends.push(u, v); }
    }

    function run(withMeasure, stayFrom, compliance) {
      const state = new Array(N).fill(0);         // 0 healthy, 1 sick, 2 recovered
      const daysSick = new Array(N).fill(0);
      const follows = Array.from({ length: N }, () => withMeasure && Math.random() < compliance);
      state[Math.floor(Math.random() * N)] = 1;
      while (state.includes(1)) {
        const fresh = new Set();
        for (let i = 0; i < N; i++) {
          if (state[i] !== 1) continue;
          if (follows[i] && daysSick[i] + 1 >= stayFrom) continue;   // today is day daysSick + 1 of illness
          for (const j of friends[i]) if (state[j] === 0 && Math.random() < CHANCE) fresh.add(j);
        }
        for (let i = 0; i < N; i++)
          if (state[i] === 1 && ++daysSick[i] >= SICK_DAYS) state[i] = 2;
        fresh.forEach((j) => { state[j] = 1; });
      }
      return state.filter((s) => s === 2).length;
    }

    // drawing: two rows of dots on one axis, 0 to 84 students
    const X0 = 30, X1 = 590, ROWS = { base: 62, measure: 142 };
    const x = (n) => X0 + ((X1 - X0) * n) / N;
    el("text", { x: X0, y: 24, "font-size": 14, "font-weight": 700, fill: MUTED }, svg).textContent = "БЕЗ ЗАХОДУ";
    const measureLabel = el("text", { x: X0, y: 104, "font-size": 14, "font-weight": 700, fill: BLUE }, svg);
    for (const y of [ROWS.base, ROWS.measure]) el("line", { x1: X0, y1: y, x2: X1, y2: y, stroke: LINE, "stroke-width": 1 }, svg);
    el("line", { x1: X0, y1: 182, x2: X1, y2: 182, stroke: SKY, "stroke-width": 1 }, svg);
    for (const n of [0, 20, 40, 60, 84]) {
      el("line", { x1: x(n), y1: 182, x2: x(n), y2: 188, stroke: SKY }, svg);
      el("text", { x: x(n), y: 204, "text-anchor": "middle", "font-size": 13, fill: MUTED }, svg).textContent = String(n);
    }
    el("text", { x: X1, y: 226, "text-anchor": "end", "font-size": 13, fill: MUTED }, svg).textContent = "скільки студентів перехворіло, з 84";
    const layers = { base: el("g", {}, svg), measure: el("g", {}, svg) };
    const means = {
      base: el("line", { stroke: INK, "stroke-width": 3, visibility: "hidden" }, svg),
      measure: el("line", { stroke: INK, "stroke-width": 3, visibility: "hidden" }, svg),
    };
    const results = { base: [], measure: [] };
    let queue = [], timer = null;

    function settings() {
      const stayFrom = Number(daySlider.value), compliance = Number(followSlider.value) / 100;
      return { stayFrom, compliance };
    }
    function label() {
      const { stayFrom, compliance } = settings();
      dayOut.textContent = stayFrom;
      followOut.textContent = Math.round(compliance * 100) + " %";
      measureLabel.textContent = "ІЗ ЗАХОДОМ: З " + stayFrom + "-ГО ДНЯ, ДОТРИМУЮТЬСЯ " + Math.round(compliance * 100) + " %";
    }
    function addDot(row, n) {
      results[row].push(n);
      el("circle", {
        cx: x(n), cy: ROWS[row] + (Math.random() - 0.5) * 22, r: 6,
        fill: row === "base" ? SOFT : BLUE, "fill-opacity": 0.5,
      }, layers[row]);
      const r = results[row], m = r.reduce((a, b) => a + b, 0) / r.length;
      const line = means[row];
      line.setAttribute("x1", x(m)); line.setAttribute("x2", x(m));
      line.setAttribute("y1", ROWS[row] - 20); line.setAttribute("y2", ROWS[row] + 20);
      line.setAttribute("visibility", "visible");
      report();
    }
    function summary(r) {
      if (!r.length) return "ще немає прогонів";
      const m = Math.round(r.reduce((a, b) => a + b, 0) / r.length);
      return r.length + " " + runs(r.length) + ", у середньому " + m + " з 84 (від " + Math.min(...r) + " до " + Math.max(...r) + ")";
    }
    function runs(n) {
      const t = n % 10, h = n % 100;
      if (t === 1 && h !== 11) return "прогін";
      if (t >= 2 && t <= 4 && (h < 12 || h > 14)) return "прогони";
      return "прогонів";
    }
    function report() {
      out.textContent = "Без заходу: " + summary(results.base) + ". Із заходом: " + summary(results.measure) + ".";
    }
    function add(count) {
      const { stayFrom, compliance } = settings();
      for (let k = 0; k < count; k++) {
        queue.push(["base", run(false, stayFrom, compliance)]);
        queue.push(["measure", run(true, stayFrom, compliance)]);
      }
      drain();
    }
    function drain() {
      if (C.reducedMotion) { flush(); return; }
      if (timer) return;
      timer = setInterval(() => {
        const next = queue.shift();
        if (next) addDot(next[0], next[1]);
        if (!queue.length) { clearInterval(timer); timer = null; }
      }, 70);
    }
    function flush() {
      clearInterval(timer); timer = null;
      while (queue.length) { const [row, n] = queue.shift(); addDot(row, n); }
    }
    function clearMeasure() {
      flush();
      results.measure = [];
      layers.measure.replaceChildren();
      means.measure.setAttribute("visibility", "hidden");
      label(); report();
    }
    oneBtn.addEventListener("click", () => add(1));
    manyBtn.addEventListener("click", () => add(20));
    daySlider.addEventListener("input", clearMeasure);
    followSlider.addEventListener("input", clearMeasure);
    label(); report();
    C.onVisible(fig, () => {}, flush);
  })();
  // ------------------------------------------------------------------
  // Topic 1. The chain from a complaint to what the model counts,
  // shown for one of the two stories at a time.
  // ------------------------------------------------------------------
  (function flow() {
    const fig = document.getElementById("flow");
    if (!fig) return;
    const [a, b] = fig.querySelectorAll(".sim-controls button");
    fig.classList.add("js");
    function show(second) {
      fig.classList.toggle("show-b", second);
      a.setAttribute("aria-pressed", String(!second));
      b.setAttribute("aria-pressed", String(second));
    }
    a.addEventListener("click", () => show(false));
    b.addEventListener("click", () => show(true));
    show(false);
  })();

  // ------------------------------------------------------------------
  // Topic 2. Sort eight formulations into four kinds. Nothing is sent
  // anywhere: the answers live in data attributes of the page.
  // ------------------------------------------------------------------
  (function sorter() {
    const fig = document.getElementById("sorter");
    if (!fig) return;
    const list = fig.querySelector("ol");
    const out = fig.querySelector(".sim-out");
    const again = fig.querySelector(".sim-controls button");
    const KINDS = [["topic", "Тематика"], ["problem", "Проблема"], ["goal", "Практична мета"], ["question", "Питання"]];
    const items = Array.from(list.children);
    let done = 0, right = 0;
    function report() {
      out.textContent = done < items.length
        ? `Розібрано ${done} із ${items.length}.`
        : `Готово: з першої спроби правильно ${right} із ${items.length}.`;
    }
    function reset() {
      done = 0; right = 0;
      shuffle(items).forEach((li) => {
        list.appendChild(li);
        li.querySelector(".opts")?.remove();
        li.querySelector(".verdict")?.remove();
        li.dataset.tries = "0";
        const opts = document.createElement("div");
        opts.className = "opts";
        KINDS.forEach(([k, name]) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.textContent = name;
          btn.addEventListener("click", () => choose(li, btn, k));
          opts.appendChild(btn);
        });
        li.appendChild(opts);
      });
      report();
    }
    function choose(li, btn, k) {
      const tries = Number(li.dataset.tries) + 1;
      li.dataset.tries = String(tries);
      if (k === li.dataset.a) {
        btn.classList.add("right");
        li.querySelectorAll(".opts button").forEach((x) => { x.disabled = true; });
        const v = document.createElement("p");
        v.className = "verdict";
        v.textContent = li.dataset.why;
        li.appendChild(v);
        done += 1;
        if (tries === 1) right += 1;
        report();
      } else {
        btn.classList.add("wrong");
        btn.disabled = true;
      }
    }
    again.addEventListener("click", reset);
    reset();
  })();

  // ------------------------------------------------------------------
  // Topic 8. A theory of change you can break: choose the step that
  // does not happen, and everything after it fades.
  // ------------------------------------------------------------------
  (function tchain() {
    const fig = document.getElementById("sim-tchain");
    if (!fig) return;
    const lis = Array.from(fig.querySelectorAll(".tchain li"));
    const out = fig.querySelector(".sim-out");
    const again = fig.querySelector(".sim-controls button");
    function reset() {
      lis.forEach((li) => li.classList.remove("broken", "after", "cut"));
      out.textContent = "Поки всі кроки відбуваються, захід дає результат.";
    }
    lis.forEach((li, i) => {
      const btn = li.querySelector("button");
      if (!btn) return;
      btn.addEventListener("click", () => {
        reset();
        lis[i - 1].classList.add("cut");
        li.classList.add("broken");
        lis.slice(i + 1).forEach((x) => x.classList.add("after"));
        out.textContent = `Розрив перед кроком «${btn.textContent}». ${btn.dataset.fail} Модель покаже цей розрив, лише якщо в ній є цей крок.`;
      });
    });
    again.addEventListener("click", reset);
    reset();
  })();

})();
