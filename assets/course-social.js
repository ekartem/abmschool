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
  // on each side. A threshold is a number of friends, as in the text.
  // One student takes up the habit alone (threshold 0, the poster is
  // enough). LOW students (the slider) have threshold 1; everyone else 2.
  // Each day every student who does not have the habit yet takes it up if
  // the number of friends who have it is not less than their threshold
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
      need = new Array(N).fill(2);             // how many friends the student needs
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
        const count = friends[i].filter((j) => has[j]).length;
        if (count >= need[i]) { next[i] = true; changed = true; }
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
      else out.textContent = "День " + day + ": звичка зупинилася. Вона в " + n + " із " + N + " студентів, і далі ніхто не приєднується.";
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
  // Topic 7. The measure as a parameter in a small flu model.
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
    const N = 84, CHANCE = 1 / 6, SICK_DAYS = 5, RUNS = 200;
    const svg = fig.querySelector("svg");
    const out = fig.querySelector(".sim-out");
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

    // A small seeded generator. Run k of both rows starts from the same seed,
    // so the two rows differ only because of the measure, not because of luck.
    function generator(seed) {
      let a = seed >>> 0;
      return function () {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    // One run to the end of the outbreak. stayFrom: the day of illness from which
    // a student who follows the rule stays in the room; 0 means no measure.
    function run(seed, stayFrom, compliance) {
      const random = generator(seed), decide = generator(seed ^ 0x9E3779B9);
      const state = new Array(N).fill(0);         // 0 healthy, 1 sick, 2 recovered
      const daysSick = new Array(N).fill(0);
      const follows = Array.from({ length: N }, () => decide() < compliance);
      state[Math.floor(random() * N)] = 1;
      while (state.includes(1)) {
        const fresh = new Set();
        for (let i = 0; i < N; i++) {
          if (state[i] !== 1) continue;
          if (stayFrom && follows[i] && daysSick[i] + 1 >= stayFrom) continue;   // today is day daysSick + 1 of illness
          for (const j of friends[i]) if (state[j] === 0 && random() < CHANCE) fresh.add(j);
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
    const labels = {
      base: el("text", { x: X0, y: 24, "font-size": 14, "font-weight": 700, fill: MUTED }, svg),
      measure: el("text", { x: X0, y: 104, "font-size": 14, "font-weight": 700, fill: BLUE }, svg),
    };
    for (const y of [ROWS.base, ROWS.measure]) el("line", { x1: X0, y1: y, x2: X1, y2: y, stroke: LINE, "stroke-width": 1 }, svg);
    el("line", { x1: X0, y1: 182, x2: X1, y2: 182, stroke: SKY, "stroke-width": 1 }, svg);
    for (const n of [0, 20, 40, 60, 84]) {
      el("line", { x1: x(n), y1: 182, x2: x(n), y2: 188, stroke: SKY }, svg);
      el("text", { x: x(n), y: 204, "text-anchor": "middle", "font-size": 13, fill: MUTED }, svg).textContent = String(n);
    }
    el("text", { x: X1, y: 226, "text-anchor": "end", "font-size": 13, fill: MUTED }, svg).textContent = "скільки студентів із 84 перехворіло";
    const layers = { base: el("g", {}, svg), measure: el("g", {}, svg) };
    const means = {
      base: el("line", { stroke: INK, "stroke-width": 3 }, svg),
      measure: el("line", { stroke: INK, "stroke-width": 3 }, svg),
    };
    let seeds = [];
    const mean = { base: 0, measure: 0 };

    function drawRow(row, results) {
      const dots = results.map((n) => {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("cx", x(n)); c.setAttribute("cy", ROWS[row] + (Math.random() - 0.5) * 24);
        c.setAttribute("r", 5); c.setAttribute("fill", row === "base" ? SOFT : BLUE); c.setAttribute("fill-opacity", 0.22);
        return c;
      });
      layers[row].replaceChildren(...dots);
      mean[row] = results.reduce((a, b) => a + b, 0) / results.length;
      const line = means[row];
      line.setAttribute("x1", x(mean[row])); line.setAttribute("x2", x(mean[row]));
      line.setAttribute("y1", ROWS[row] - 22); line.setAttribute("y2", ROWS[row] + 22);
    }
    function report() {
      const stayFrom = Number(daySlider.value), percent = Number(followSlider.value);
      const base = Math.round(mean.base), measure = Math.round(mean.measure);
      dayOut.textContent = stayFrom;
      followOut.textContent = percent + " %";
      labels.base.textContent = "Без заходу: у середньому " + base + " з 84";
      labels.measure.textContent = "Із заходом (з " + stayFrom + "-го дня, дотримуються " + percent + " %): у середньому " + measure + " з 84";
      out.textContent = "Без заходу в середньому перехворіло " + base + " з 84 студентів, із заходом – " + measure +
        ". Різниця: " + (base - measure) + ". Кожен ряд – " + RUNS + " прогонів.";
    }
    function measureRow() {
      const stayFrom = Number(daySlider.value), compliance = Number(followSlider.value) / 100;
      drawRow("measure", seeds.map((seed) => run(seed, stayFrom, compliance)));
      report();
    }
    function both() {
      seeds = Array.from({ length: RUNS }, () => Math.floor(Math.random() * 4294967296));
      drawRow("base", seeds.map((seed) => run(seed, 0, 0)));
      measureRow();
    }
    daySlider.addEventListener("input", measureRow);
    followSlider.addEventListener("input", measureRow);
    both();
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
    const RANK = { topic: 0, problem: 1, goal: 2, question: 3 };
    let done = 0, right = 0;
    function report() {
      out.textContent = done < items.length
        ? `Розібрано ${done} із ${items.length}.`
        : `Готово: з першої спроби правильно ${right} із ${items.length}.`;
    }
    // A shuffle is rejected if three items in a row follow the order of the
    // buttons (topic, problem, goal, question) or two of one kind stand together:
    // either would give the reader a pattern to lean on.
    function patterned(order) {
      const r = order.map((li) => RANK[li.dataset.a]);
      for (let i = 0; i + 1 < r.length; i++) {
        if (r[i] === r[i + 1]) return true;
        if (i + 2 < r.length && r[i + 1] === r[i] + 1 && r[i + 2] === r[i] + 2) return true;
      }
      return false;
    }
    function reset(reshuffle) {
      done = 0; right = 0;
      if (reshuffle) {
        let tries = 0;
        do { shuffle(items); } while (patterned(items) && ++tries < 200);
      }
      items.forEach((li) => {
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
    again.addEventListener("click", () => reset(true));
    reset(false);   // the first time, the irregular order written in the page
  })();

  // ------------------------------------------------------------------
  // Topic 6. A theory of change you can break: choose the step that
  // does not happen, and everything after it fades. The second button
  // shows the side branches, where the chain turns aside without breaking.
  // The line under the figure tells about the last thing the reader did.
  // ------------------------------------------------------------------
  (function tchain() {
    const fig = document.getElementById("sim-tchain");
    if (!fig) return;
    const list = fig.querySelector(".tchain");
    const lis = Array.from(list.children);
    const out = fig.querySelector(".sim-out");
    const [again, sideBtn] = fig.querySelectorAll(".sim-controls button");
    const WHOLE = "Поки всі кроки відбуваються, захід дає результат.";
    const ASIDE = "Ланцюжок не розірвався, а звернув убік: правило діє, а хворих може не поменшати.";
    let breakText = "";
    function mend() {
      lis.forEach((li) => li.classList.remove("broken", "after", "cut"));
      breakText = "";
    }
    function showSide(on) {
      list.classList.toggle("tc-open", on);
      sideBtn.setAttribute("aria-pressed", String(on));
      out.textContent = on ? ASIDE : (breakText || WHOLE);
    }
    function reset() { mend(); showSide(false); }
    lis.forEach((li, i) => {
      const btn = li.querySelector(":scope > button");
      if (!btn) return;
      btn.addEventListener("click", () => {
        mend();
        lis[i - 1].classList.add("cut");
        li.classList.add("broken");
        lis.slice(i + 1).forEach((x) => x.classList.add("after"));
        breakText = `Розрив перед кроком «${btn.textContent}». ${btn.dataset.fail} Модель покаже цей розрив, лише якщо в ній є цей крок.`;
        out.textContent = breakText;
      });
    });
    again.addEventListener("click", reset);
    sideBtn.addEventListener("click", () => showSide(sideBtn.getAttribute("aria-pressed") !== "true"));
    reset();
  })();

})();
