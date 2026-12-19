// Interactive figures for course 4 (course-data.html).
// The 20 invented answers are read from the table in step 6 (#sim-tidy), so
// the text, the table, the figures and the spreadsheets hold the same rows.
// The team's cleaning decisions below are the same as in
// starter_courses/course-data-build/practice_data.py. Uses window.course from
// course.js. Without this script the page shows the plain content.
// Strings shown to the reader are plain string literals (for the text audit).
(function () {
  const C = window.course || { reducedMotion: false, onVisible: (el, start) => start() };
  const NS = "http://www.w3.org/2000/svg";
  const BLUE = "#224D83", INK = "#0E1F34", MUTED = "#4E719C", SOFT = "#7A94B5";
  const SKY = "#A7B8CD", LINE = "#D3DBE6", PALE = "#EEF2F7", ORANGE = "#EE781C";
  const NBSP = " ";
  const MISSING = "немає";
  const NEVER = "такого не було";

  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function html(name, text, cls) {
    const e = document.createElement(name);
    if (text !== undefined) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }
  // 15 -> "15", 34.5 -> "34,5", 12.25 -> "12,3"
  function num(x) {
    if (x === null || Number.isNaN(x)) return "–";
    const r = Math.round(x * 10) / 10;
    return (Number.isInteger(r) ? String(r) : r.toFixed(1)).replace(".", ",").replace("-", "−");
  }
  function num2(x) { return Number.isNaN(x) ? "–" : x.toFixed(2).replace(".", ",").replace("-", "−"); }
  function pct(x) { return Number.isNaN(x) ? "–" : Math.round(x * 100) + NBSP + "%"; }
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  const mean = (a) => (a.length ? sum(a) / a.length : NaN);
  function median(a) {
    if (!a.length) return NaN;
    const s = a.slice().sort((x, y) => x - y), m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  function corr(a, b) {                  // Pearson, as CORREL
    const ma = mean(a), mb = mean(b);
    let ab = 0, aa = 0, bb = 0;
    for (let i = 0; i < a.length; i++) {
      ab += (a[i] - ma) * (b[i] - mb); aa += (a[i] - ma) ** 2; bb += (b[i] - mb) ** 2;
    }
    return aa > 0 && bb > 0 ? ab / Math.sqrt(aa * bb) : NaN;
  }
  function people(n) {
    if (!Number.isInteger(n)) return "людини";
    const d = n % 10, h = n % 100;
    if (d === 1 && h !== 11) return "людина";
    if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return "людини";
    return "людей";
  }
  function rowsWord(n) {
    const d = n % 10, h = n % 100;
    if (d === 1 && h !== 11) return "рядок";
    if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return "рядки";
    return "рядків";
  }
  // "10" -> 10, "7,5" -> 7.5; anything else stays text
  function cellValue(s) {
    const t = s.trim();
    if (t === "") return "";
    return /^\d+(,\d+)?$/.test(t) ? Number(t.replace(",", ".")) : t;
  }
  const isNum = (v) => typeof v === "number";

  // ------------------------------------------------------------------
  // The practice data: 20 raw rows from the table in step 6
  // ------------------------------------------------------------------
  const RAW = (function read() {
    const table = document.querySelector("#sim-tidy table.raw");
    if (!table) return [];
    return Array.from(table.tBodies[0].rows).map((tr) => {
      const cell = (k) => tr.querySelector('[data-k="' + k + '"]');
      const abc = cell("abc").textContent.trim().split(/\s+/).map(Number);
      return {
        n: Number(tr.dataset.n), age: cellValue(cell("age").textContent), min: cellValue(cell("min").textContent),
        did: cell("did").dataset.v, a: abc[0], b: abc[1], c: abc[2], why: cell("why").textContent.trim(),
      };
    });
  })();
  const NEVER_DID = "Такого не було";
  // the team's decisions, as in practice_data.py
  const TIDY = {
    1: "drop", 11: "drop",
    2: { min: 10 }, 4: { age: 22 }, 5: { min: 30 }, 8: { min: MISSING }, 9: { min: 6 },
    12: { min: 12.5 }, 19: { age: MISSING }, 20: { min: NEVER },
  };
  const DOUBT = { 14: "num", 7: "mark", 17: "drop", 15: "keep" };
  function applyTidy(rows, fixes) {
    return rows.filter((r) => fixes[r.n] !== "drop").map((r) => Object.assign({}, r, typeof fixes[r.n] === "object" ? fixes[r.n] : {}));
  }
  // decisions on doubtful rows: keep | mark | num | thirty | drop
  // (thirty: the reader's guess 300 -> 30 for № 14, a wrong choice in step 7)
  function applyDoubt(rows, choice) {
    return rows.filter((r) => choice[r.n] !== "drop").map((r) => {
      const o = Object.assign({}, r);
      if (choice[r.n] === "num") o.min = MISSING;
      if (choice[r.n] === "thirty") o.min = 30;
      if (choice[r.n] === "mark" && r.n === 7) o.did = MISSING;
      if (choice[r.n] === "mark" && r.n !== 7) o.noScale = true;
      return o;
    });
  }
  function results(rows) {
    const minutes = rows.filter((r) => isNum(r.min)).map((r) => r.min);
    const never = rows.filter((r) => r.min === NEVER).length;
    const scaled = rows.filter((r) => !r.noScale);
    const col = (k) => scaled.map((r) => r[k]);
    return {
      rows: rows.length, minutes, never, answered: minutes.length + never,
      share: never / (minutes.length + never), median: median(minutes), mean: mean(minutes),
      rab: corr(col("a"), col("b")), rac: corr(col("a"), col("c")), rbc: corr(col("b"), col("c")),
      index: mean(scaled.map((r) => (r.a + r.b + r.c) / 3)),
    };
  }
  const TIDY_ROWS = applyTidy(RAW, TIDY);
  const CLEAN = applyDoubt(TIDY_ROWS, DOUBT);
  window.courseData = { RAW, TIDY_ROWS, CLEAN, results };   // for checking from the console

  // ------------------------------------------------------------------
  // Steps 1 and 4. One item at a time: the reader picks one of the options
  // (the same set for every item), then sees the explanation.
  // ------------------------------------------------------------------
  function pickOneByOne(fig, options, words) {
    const items = Array.from(fig.querySelectorAll("ol > li"));
    const counter = fig.querySelector(".sim-controls output");
    const nextBtn = fig.querySelector(".sim-controls button");
    const out = fig.querySelector(".sim-out");
    let k = 0, score = 0;

    items.forEach((li) => {
      const box = html("div", undefined, "opts");
      box.setAttribute("role", "group");
      box.setAttribute("aria-label", words.ask);
      options.forEach(([key, text]) => {
        const b = html("button", text);
        b.type = "button";
        b.dataset.k = key;
        b.addEventListener("click", () => choose(li, b));
        box.append(b);
      });
      li.insertBefore(box, li.querySelector(".fans"));
    });
    function choose(li, chosen) {
      const right = chosen.dataset.k === li.dataset.a;
      if (right) score++;
      li.querySelectorAll(".opts button").forEach((b) => {
        b.disabled = true;
        if (b.dataset.k === li.dataset.a) b.classList.add("right");
      });
      if (!right) chosen.classList.add("wrong");
      li.querySelector(".fans").hidden = false;
      out.textContent = (right ? words.right : words.wrong) +
        (k === items.length - 1 ? " " + words.total + " " + score + " з " + items.length + "." : "");
      nextBtn.disabled = false;
      nextBtn.focus({ preventScroll: true });
    }
    function show(i) {
      k = i;
      if (i === 0) score = 0;
      items.forEach((li, j) => { li.hidden = j !== i; });
      const li = items[i];
      li.querySelectorAll(".opts button").forEach((b) => { b.disabled = false; b.classList.remove("right", "wrong"); });
      li.querySelector(".fans").hidden = true;
      counter.textContent = words.counter + " " + (i + 1) + " з " + items.length;
      nextBtn.textContent = i < items.length - 1 ? words.next : words.last;
      nextBtn.disabled = true;
      out.textContent = "";
    }
    nextBtn.addEventListener("click", () => {
      show(k + 1 < items.length ? k + 1 : 0);
      items[k].querySelector(".opts button").focus({ preventScroll: true });
    });
    fig.classList.add("js");
    show(0);
  }

  (function sources() {
    const fig = document.getElementById("sim-sources");
    if (!fig) return;
    pickOneByOne(fig, [
      ["open", "Відкриті дані"],
      ["count", "Підрахунок на зупинці"],
      ["survey", "Анкета"],
      ["interview", "Інтерв'ю"],
      ["calib", "Підбір (калібрування)"],
    ], {
      ask: "Звідки команда візьме це число?",
      right: "Так, це джерело цього числа. Пояснення нижче.",
      wrong: "Ні, це число беруть з іншого джерела: його підсвічено. Прочитайте пояснення.",
      total: "Правильних відповідей:",
      next: "Наступне число",
      last: "Почати спочатку",
      counter: "Число",
    });
  })();

  (function flaws() {
    const fig = document.getElementById("sim-flaws");
    if (!fig) return;
    pickOneByOne(fig, [
      ["words", "Розмиті слова"],
      ["options", "Варіанти неповні, перетинаються або перекошені"],
      ["double", "Два запитання в одному"],
      ["negation", "Заперечення в запитанні"],
      ["judge", "Оцінне слово: людина прикрашає відповідь"],
      ["memory", "Людина не пам'ятає"],
      ["intent", "Людина не знає, що зробить"],
    ], {
      ask: "Яка вада в цьому запитанні?",
      right: "Так, це вада цього запитання.",
      wrong: "Не зовсім: вада тут інша. Прочитайте пояснення.",
      total: "Правильних відповідей:",
      next: "Наступне запитання",
      last: "Почати спочатку",
      counter: "Запитання",
    });
  })();

  // ------------------------------------------------------------------
  // Step 2. A card of a data set and six claims: does the card allow each?
  // ------------------------------------------------------------------
  (function card() {
    const fig = document.getElementById("sim-card");
    if (!fig) return;
    const items = Array.from(fig.querySelectorAll(".claims > li"));
    const out = fig.querySelector(".sim-out");
    let done = 0, right = 0;
    items.forEach((li) => {
      const fans = li.querySelector(".fans");
      fans.hidden = true;
      const box = html("div", undefined, "opts");
      box.setAttribute("role", "group");
      box.setAttribute("aria-label", "Чи дозволяє картка написати це речення?");
      [["yes", "Картка це дозволяє"], ["no", "Не дозволяє"]].forEach(([key, text]) => {
        const b = html("button", text);
        b.type = "button";
        b.addEventListener("click", () => {
          const ok = key === li.dataset.a;
          done++; if (ok) right++;
          box.querySelectorAll("button").forEach((o) => { o.disabled = true; });
          b.classList.add(ok ? "right" : "wrong");
          if (!ok) box.querySelectorAll("button").forEach((o) => { if (o !== b) o.classList.add("right"); });
          fans.hidden = false;
          out.textContent = (ok ? "Так. " : "Ні, правильну відповідь підсвічено. ") + (done < items.length
            ? "Перевірено " + done + " з " + items.length + "."
            : "Перевірено всі речення; правильно " + right + " з " + items.length + ". Сторінка годиться, щоб обрати людну зупинку, але не скаже, скільки людей приходить туди сьогодні: це доведеться порахувати (крок 3).");
        });
        box.append(b);
      });
      li.insertBefore(box, fans);
    });
    fig.classList.add("js");
  })();

  // ------------------------------------------------------------------
  // Step 3. Ten minutes at the stop, 8:10-8:20, played at 6 seconds a
  // minute. Six people are already waiting at 8:10 (counted in the block
  // before). Arrivals 11, passers-by 3, two walk away, the trolleybus comes
  // at 8:14 and takes everyone waiting (ten people); 5 wait at 8:20.
  // ------------------------------------------------------------------
  (function counting() {
    const fig = document.getElementById("sim-count");
    if (!fig) return;
    const svg = fig.querySelector("svg");
    const out = fig.querySelector(".sim-out");
    const clock = fig.querySelector("output.clock");
    const go = fig.querySelector("button.go");
    const again = fig.querySelector("button.again");
    const tallyBtns = Array.from(fig.querySelectorAll(".tally button"));
    const tallyOut = { came: fig.querySelector('output[data-o="came"]'), left: fig.querySelector('output[data-o="left"]') };
    const SEC_PER_MIN = 6, END = 10, BUS = 4.0;
    const ARRIVE = [0.4, 1.1, 1.7, 2.6, 3.3, 4.8, 5.5, 6.9, 7.6, 8.4, 9.2];
    const PASS = [1.4, 5.0, 7.9];
    const WALK = { 0: 2.0, 11: 9.0 };          // actor index -> minute: actor 0 waited from before; actor 11 is the one who came at 4.8
    const TRUE = { came: 11, left: 2, passed: 3, rode: 10, end: 5 };
    // actors: 6 waiting at the start, then the arrivals
    const actors = [];
    for (let i = 0; i < 6; i++) actors.push({ t0: -1 });
    ARRIVE.forEach((t) => actors.push({ t0: t }));
    actors.forEach((a, i) => {
      a.walk = WALK[i] !== undefined ? WALK[i] : null;
      a.bus = a.t0 < BUS && (a.walk === null || a.walk > BUS) ? BUS : null;
    });
    // places under the shelter, the first free one at arrival
    const SLOTS = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) SLOTS.push({ x: 176 + c * 19 + (r ? 9 : 0), y: 98 + r * 14 });
    (function assign() {
      const busy = [];
      const events = [];
      actors.forEach((a, i) => {
        events.push({ t: a.t0, i, kind: "in" });
        const out = a.walk !== null && (a.bus === null || a.walk < a.bus) ? a.walk : a.bus;
        if (out !== null) events.push({ t: out, i, kind: "out" });
      });
      events.sort((p, q) => p.t - q.t || (p.kind === "out" ? -1 : 1));
      events.forEach((e) => {
        if (e.kind === "in") { const s = SLOTS.findIndex((_, k) => !busy[k]); busy[s] = true; actors[e.i].slot = s; }
        else busy[actors[e.i].slot] = false;
      });
    })();

    // the scene
    el("rect", { x: 0, y: 132, width: 400, height: 58, fill: PALE }, svg);                         // road
    el("line", { x1: 0, y1: 132, x2: 400, y2: 132, stroke: SKY, "stroke-width": 1.5 }, svg);         // kerb
    el("line", { x1: 0, y1: 161, x2: 400, y2: 161, stroke: "#fff", "stroke-width": 2, "stroke-dasharray": "14 12" }, svg);
    el("rect", { x: 166, y: 52, width: 124, height: 6, fill: BLUE }, svg);                          // roof
    el("line", { x1: 170, y1: 58, x2: 170, y2: 122, stroke: SKY, "stroke-width": 2 }, svg);
    el("line", { x1: 286, y1: 58, x2: 286, y2: 122, stroke: SKY, "stroke-width": 2 }, svg);
    el("line", { x1: 150, y1: 30, x2: 150, y2: 126, stroke: MUTED, "stroke-width": 2 }, svg);       // pole
    el("rect", { x: 138, y: 20, width: 24, height: 22, rx: 3, fill: "#fff", stroke: BLUE, "stroke-width": 2 }, svg);
    el("text", { x: 150, y: 37, "text-anchor": "middle", "font-size": 15, "font-weight": 700, fill: BLUE }, svg).textContent = "Т";
    const bus = el("g", {}, svg);
    el("rect", { x: 0, y: 137, width: 150, height: 34, rx: 6, fill: "#fff", stroke: BLUE, "stroke-width": 2 }, bus);
    for (let w = 0; w < 5; w++) el("rect", { x: 10 + w * 27, y: 143, width: 20, height: 12, rx: 2, fill: "#E6EDF5" }, bus);
    el("line", { x1: 30, y1: 137, x2: 50, y2: 118, stroke: MUTED, "stroke-width": 1.5 }, bus);  // poles to the wires
    el("line", { x1: 40, y1: 137, x2: 60, y2: 118, stroke: MUTED, "stroke-width": 1.5 }, bus);
    const layer = el("g", {}, svg);
    const dots = actors.map(() => el("circle", { r: 6.5, fill: BLUE }, layer));
    const passers = PASS.map(() => el("circle", { r: 6.5, fill: BLUE }, layer));
    const arrows = el("g", {}, svg);
    const ROAD_Y = 108, PASS_Y = 124;

    const lerp = (a, b, f) => a + (b - a) * Math.max(0, Math.min(1, f));
    function arrow(x, y, dir) {
      el("path", { d: "M" + x + " " + y + " h" + 16 * dir + " m" + (-5 * dir) + " -4 l" + 5 * dir + " 4 l" + (-5 * dir) + " 4", fill: "none", stroke: ORANGE, "stroke-width": 1.8 }, arrows);
    }
    // positions at minute t; when still, moving people are drawn half way with an arrow
    function draw(t, still) {
      arrows.replaceChildren();
      actors.forEach((a, i) => {
        const d = dots[i], s = SLOTS[a.slot];
        let x = -20, y = ROAD_Y, show = true;
        const goneAt = a.walk !== null && (a.bus === null || a.walk < a.bus) ? a.walk : a.bus;
        if (t < a.t0) show = false;
        else if (goneAt !== null && t >= goneAt) {
          if (goneAt === a.bus) show = false;
          else { const f = (t - a.walk) / 0.45; x = lerp(s.x, 420, f); y = lerp(s.y, ROAD_Y, f * 3); show = f < 1; if (still && show) arrow(x + 10, y, 1); }
        } else {
          const f = a.t0 < 0 ? 1 : (t - a.t0) / 0.3;
          x = lerp(-10, s.x, f); y = f < 0.7 ? ROAD_Y : lerp(ROAD_Y, s.y, (f - 0.7) / 0.3);
          if (still && f < 1) arrow(x + 10, y, 1);
        }
        d.setAttribute("cx", x); d.setAttribute("cy", y);
        d.setAttribute("visibility", show ? "visible" : "hidden");
      });
      PASS.forEach((p, i) => {
        const f = (t - p) / 0.8;
        const on = f >= 0 && f < 1;
        passers[i].setAttribute("cx", lerp(-10, 410, f));
        passers[i].setAttribute("cy", PASS_Y);
        passers[i].setAttribute("visibility", on ? "visible" : "hidden");
        if (still && on) arrow(lerp(-10, 410, f) + 10, PASS_Y, 1);
      });
      // the trolleybus: in from the right, stands, out to the left
      let bx = 420;
      if (t >= BUS - 0.3 && t < BUS) bx = lerp(420, 160, (t - (BUS - 0.3)) / 0.3);
      else if (t >= BUS && t < BUS + 0.4) bx = 160;
      else if (t >= BUS + 0.4 && t < BUS + 0.7) bx = lerp(160, -170, (t - BUS - 0.4) / 0.3);
      bus.setAttribute("transform", "translate(" + bx + " 0)");
      const m = Math.min(END, Math.floor(t + 1e-9));
      clock.textContent = "8:" + (10 + m);
    }

    // timing
    let t = 0, playing = false, last = 0, raf = 0, finished = false;
    const tally = { came: 0, left: 0 };
    const STEPS = [0].concat(ARRIVE.map((x) => x + 0.15), PASS.map((x) => x + 0.4), [2.15, 9.15, BUS + 0.1, BUS + 0.45, END])
      .sort((p, q) => p - q);
    function finish() {
      finished = true; playing = false;
      cancelAnimationFrame(raf);
      tallyBtns.forEach((b) => { b.disabled = true; });
      go.disabled = true;
      let hint = "";
      if (tally.came === 0 && tally.left === 0) hint = " Натисніть «Спочатку» і спробуйте порахувати самі.";
      else {
        hint = " Прийшли: " + (tally.came === TRUE.came ? "збігається."
          : tally.came > TRUE.came ? "у вас більше; можливо, ви порахували перехожих або тих, хто вже стояв о 8:10."
          : "у вас менше; хтось прийшов, поки ви дивилися на тролейбус. Так буває, і саме тому рахують удвох.");
        hint += " Пішли пішки: " + (tally.left === TRUE.left ? "збігається."
          : tally.left > TRUE.left ? "у вас більше; можливо, ви порахували тих, хто сів у тролейбус, або перехожих."
          : "у вас менше; когось ви пропустили. Пішки йдуть і ті, хто стояв на зупинці ще до 8:10.");
      }
      out.textContent = "Ви нарахували: прийшли " + tally.came + ", пішли пішки " + tally.left + ". Насправді прийшли " + TRUE.came +
        ", пішли пішки " + TRUE.left + "; троє пройшли повз, тролейбус о 8:14 забрав " + TRUE.rode + " людей, а о 8:20 на зупинці стоять " + TRUE.end + " людей." + hint;
    }
    function frame(now) {
      if (!playing) return;
      t += (now - last) / 1000 / SEC_PER_MIN;
      last = now;
      if (t >= END) { t = END; draw(t, false); finish(); return; }
      draw(t, false);
      raf = requestAnimationFrame(frame);
    }
    function play() {
      if (finished) return;
      if (C.reducedMotion) {                       // a still picture for each event
        const next = STEPS.find((s) => s > t + 1e-6);
        t = next === undefined ? END : next;
        draw(t, true);
        if (t >= END) finish();
        return;
      }
      playing = !playing;
      go.textContent = playing ? "Пауза" : "Далі";
      if (playing) { last = performance.now(); raf = requestAnimationFrame(frame); }
      else cancelAnimationFrame(raf);
    }
    function reset() {
      playing = false; finished = false; t = 0;
      cancelAnimationFrame(raf);
      tally.came = 0; tally.left = 0;
      tallyOut.came.textContent = "0"; tallyOut.left.textContent = "0";
      tallyBtns.forEach((b) => { b.disabled = false; });
      go.disabled = false;
      go.textContent = C.reducedMotion ? "Наступна подія" : "Почати";
      out.textContent = C.reducedMotion ? "Рух вимкнено: кожне натискання «Наступна подія» показує, що сталося далі; стрілка – куди людина рухається." : "";
      draw(0, C.reducedMotion);
    }
    go.addEventListener("click", play);
    again.addEventListener("click", reset);
    tallyBtns.forEach((b) => b.addEventListener("click", () => {
      tally[b.dataset.t]++;
      tallyOut[b.dataset.t].textContent = String(tally[b.dataset.t]);
    }));
    C.onVisible(fig, () => {}, () => { if (playing) play(); });   // pause when scrolled away
    fig.classList.add("js");
    reset();
  })();

  // ------------------------------------------------------------------
  // Step 5. Three steps of one interview: pick the next question.
  // ------------------------------------------------------------------
  (function talk() {
    const fig = document.getElementById("sim-talk");
    if (!fig) return;
    const steps = Array.from(fig.querySelectorAll(".step"));
    const counter = fig.querySelector(".sim-controls output");
    const nextBtn = fig.querySelector(".sim-controls button");
    const out = fig.querySelector(".sim-out");
    let k = 0;
    steps.forEach((st) => {
      const list = st.querySelector("ul.choices");
      const fans = st.querySelector(".fans");
      const box = html("div", undefined, "opts");
      box.setAttribute("role", "group");
      box.setAttribute("aria-label", st.querySelector(".ask").textContent);
      Array.from(list.children).forEach((li) => {
        const b = html("button", li.textContent);
        b.type = "button";
        b.dataset.k = li.dataset.k;
        b.addEventListener("click", () => {
          const best = st.dataset.best;
          box.querySelectorAll("button").forEach((o) => {
            o.disabled = true;
            if (o.dataset.k === best) o.classList.add("right");
          });
          if (b.dataset.k !== best) b.classList.add("wrong");
          fans.hidden = false;
          fans.querySelectorAll("p").forEach((p) => { p.hidden = p.dataset.for !== b.dataset.k && p.dataset.for !== best; });
          out.textContent = b.dataset.k === best ? "Так, це найкращий хід. Пояснення нижче." : "Ні, є кращий хід: його позначено синім. Прочитайте пояснення до обох.";
          nextBtn.disabled = false;
          nextBtn.focus({ preventScroll: true });
        });
        box.append(b);
      });
      list.replaceWith(box);
    });
    function show(i) {
      k = i;
      steps.forEach((st, j) => { st.hidden = j !== i; });
      const st = steps[i];
      st.querySelectorAll(".opts button").forEach((b) => { b.disabled = false; b.classList.remove("right", "wrong"); });
      st.querySelector(".fans").hidden = true;
      counter.textContent = "Крок розмови " + (i + 1) + " з " + steps.length;
      nextBtn.textContent = i < steps.length - 1 ? "Далі" : "Почати спочатку";
      nextBtn.disabled = true;
      out.textContent = "";
    }
    nextBtn.addEventListener("click", () => {
      show(k + 1 < steps.length ? k + 1 : 0);
      steps[k].querySelector(".opts button").focus({ preventScroll: true });
    });
    fig.classList.add("js");
    show(0);
  })();

  // ------------------------------------------------------------------
  // Step 6. The raw table: nothing is marked. Every cell of minutes and age
  // and every row number is a button; the reader looks for the ten records
  // to tidy. Each fix: answer number, column (row = the whole row), options
  // in the order shown, the right one, and a word on each option.
  // ------------------------------------------------------------------
  const FIXES = [
    { n: 1, col: "row", ask: "Відповідь № 1 надіслано 13 грудня о 21:47, увечері перед опитуванням; у «Чому» – «перевірка форми». Що з нею зробити?",
      opts: [["keep", "Залишити рядок"], ["drop", "Вилучити рядок"]], ok: "drop",
      why: { keep: "Ні. Це пробний рядок команди: такої людини на зупинці не було, а її відповіді змістять усі числа.", drop: "Так. Це пробний рядок команди; запишіть у журнал, чому його вилучено." } },
    { n: 2, col: "min", ask: "Відповідь № 2, хвилини: «10 хв». Що записати?",
      opts: [["10", "10"], ["keep", "Залишити «10 хв»"], ["miss", "немає"]], ok: "10",
      why: { 10: "Так. Слово «хв» зайве: стовпець і так про хвилини.", keep: "Ні. З літерами клітинка – текст, і формула її пропустить.", miss: "Ні. Відповідь є, і вона зрозуміла: прибирати її немає причини." } },
    { n: 4, col: "age", ask: "Відповідь № 4, вік: 2004. Що записати?",
      opts: [["keep", "Залишити 2004"], ["miss", "немає"], ["22", "22"]], ok: "22",
      why: { keep: "Ні. Людині не 2004 роки: це рік народження, і середній вік з ним вийде безглуздим.", miss: "Ні. Рік народження дає вік, хай і приблизний; «немає» загубило б те, що людина сказала.", 22: "Так. 2026 − 2004 = 22; у журналі напишіть, що вік приблизний: людині може бути й 21." } },
    { n: 5, col: "min", ask: "Відповідь № 5, хвилини: «пів години». Що записати?",
      opts: [["0.5", "0,5"], ["30", "30"], ["miss", "немає"]], ok: "30",
      why: { "0.5": "Ні. Стовпець у хвилинах, тож 0,5 – це пів хвилини.", 30: "Так. Пів години – 30 хвилин.", miss: "Ні. Відповідь зрозуміла, її треба лише записати числом." } },
    { n: 8, col: "min", ask: "Відповідь № 8, хвилини: «довго». Що записати?",
      opts: [["30", "30"], ["miss", "немає"], ["60", "60"]], ok: "miss",
      why: { 30: "Ні. «Довго» для кожного різне; 30 – ваша вигадка.", miss: "Так. Числа тут немає, і вигадувати його не можна; решта відповідей людини лишається.", 60: "Ні. «Довго» для кожного різне; 60 – ваша вигадка." } },
    { n: 9, col: "min", ask: "Відповідь № 9, хвилини: «5-7». Що записати?",
      opts: [["6", "6"], ["5", "5"], ["keep", "Залишити «5-7»"]], ok: "6",
      why: { 6: "Так. Беруть середину проміжку і пишуть про це в журнал.", 5: "Ні. Якщо брати нижню межу, хвилини щоразу виходять меншими, ніж були.", keep: "Ні. «5-7» – текст, формула його пропустить." } },
    { n: 11, col: "row", ask: "Відповідь № 11 збігається з № 10 в усьому і надіслана через 6 секунд. Що з нею зробити?",
      opts: [["drop", "Вилучити рядок"], ["keep", "Залишити рядок"]], ok: "drop",
      why: { drop: "Так. Людина двічі надіслала форму; лишаємо першу відповідь.", keep: "Ні. Тоді одна людина порахується двічі, і частка тих, хто не йде, виросте." } },
    { n: 12, col: "min", ask: "Відповідь № 12, хвилини: «12.5». Що записати?",
      opts: [["125", "125"], ["miss", "немає"], ["12.5", "12,5"]], ok: "12.5",
      why: { 125: "Ні. Крапка тут відділяє дробову частину, а не тисячі.", miss: "Ні. Відповідь зрозуміла, її треба лише записати з комою.", "12.5": "Так. В українських налаштуваннях дробову частину відділяють комою." } },
    { n: 19, col: "age", ask: "Відповідь № 19, вік: порожня клітинка. Що записати?",
      opts: [["miss", "немає"], ["0", "0"], ["30", "30, середній вік інших"]], ok: "miss",
      why: { miss: "Так. «Немає» каже, що віку ми не знаємо, а не що його забули переписати.", 0: "Ні. Нуль – це вік немовляти, а не «невідомо».", 30: "Ні. Середній вік інших – вигадка про цю людину." } },
    { n: 20, col: "min", ask: "Відповідь № 20, хвилини: «не було жодного разу». Що записати?",
      opts: [["0", "0"], ["never", "такого не було"], ["miss", "немає"]], ok: "never",
      why: { 0: "Ні. Нуль означав би, що людина пішла одразу, а вона не йшла ніколи.", never: "Так. Однакові слова для всіх, хто не йшов, щоб їх можна було порахувати.", miss: "Ні. Відповідь є: людина ніколи не йшла. «Немає» її загубить." } },
  ];
  const SHOW = { 10: "10", 22: "22", 30: "30", 6: "6", 5: "5", 60: "60", 0: "0", 125: "125", "0.5": "0,5", "12.5": "12,5", miss: MISSING, never: NEVER };
  // tidy but doubtful records: the cell or row that is the doubt waits for step 7
  const DOUBTFUL = { 14: "min", 7: "row", 15: "row", 17: "row" };

  (function tidy() {
    const fig = document.getElementById("sim-tidy");
    if (!fig || !RAW.length) return;
    const table = fig.querySelector("table.raw");
    const box = fig.querySelector(".fixbox");
    const out = fig.querySelector(".sim-out");
    const counter = fig.querySelector(".sim-controls output");
    const tip = fig.querySelector("button.tip");
    const again = fig.querySelector("button.again");
    const COL = { min: "хвилини", age: "вік" };
    const state = {};                       // n -> chosen key
    const cells = [];                       // every button: { b, tr, n, col, raw, fix }
    const byFix = {};                       // n of a fix -> its cell
    let framed = null;

    function label(c, text) {
      return c.col === "row" ? "Відповідь № " + c.n + ", увесь рядок"
        : "Відповідь № " + c.n + ", " + COL[c.col] + ": " + (text || "порожня клітинка");
    }
    Array.from(table.tBodies[0].rows).forEach((tr) => {
      const n = Number(tr.dataset.n);
      [["row", tr.cells[0]], ["min", tr.querySelector('[data-k="min"]')], ["age", tr.querySelector('[data-k="age"]')]].forEach(([col, td]) => {
        const raw = td.textContent.trim();
        const b = html("button", raw, "cell");
        b.type = "button";
        const c = { b, tr, n, col, raw, fix: FIXES.find((f) => f.n === n && f.col === col) || null };
        b.setAttribute("aria-label", label(c, raw));
        b.addEventListener("click", () => press(c));
        td.replaceChildren(b);
        cells.push(c);
        if (c.fix) byFix[n] = c;
      });
    });
    // the answer opens in a row right under the pressed one, so the reader need not scroll
    const fixRow = document.createElement("tr");
    fixRow.className = "fixrow";
    const fixCell = fixRow.insertCell();
    fixCell.colSpan = 6;
    fixCell.append(box);

    function place(c) {
      cells.forEach((x) => x.tr.classList.remove("on"));
      c.tr.classList.add("on");
      c.tr.after(fixRow);
      box.hidden = false;
      if (framed === c) { c.b.classList.remove("framed"); framed = null; }
    }
    function press(c) {
      if (c.fix) { open(c.fix); return; }
      place(c);
      box.replaceChildren(html("p", DOUBTFUL[c.n] === c.col
        ? "Запис охайний, але відповідь сумнівна: це робота кроку 7."
        : c.col === "row"
          ? "Цей рядок лишається: це не дубль і не пробна відповідь команди. Перевірте ще його клітинки."
          : "Тут усе гаразд: запис охайний."));
    }
    function open(f) {
      place(byFix[f.n]);
      box.replaceChildren(html("p", f.ask));
      const opts = html("div", undefined, "opts");
      f.opts.forEach(([key, text]) => {
        const b = html("button", text);
        b.type = "button";
        if (state[f.n] === key) b.classList.add(key === f.ok ? "right" : "wrong");
        b.addEventListener("click", () => choose(f, key));
        opts.append(b);
      });
      box.append(opts);
      if (state[f.n] !== undefined) box.append(html("p", f.why[state[f.n]]));
      opts.querySelector(state[f.n] !== undefined ? "button.right, button.wrong" : "button").focus({ preventScroll: true });
    }
    function choose(f, key) {
      state[f.n] = key;
      const c = byFix[f.n];
      const right = key === f.ok;
      c.b.classList.toggle("done", right);
      c.b.classList.toggle("miss", !right);
      if (f.col === "row") c.tr.classList.toggle("gone", key === "drop");
      else {
        c.b.textContent = key === "keep" ? c.raw : SHOW[key];
        c.b.setAttribute("aria-label", label(c, c.b.textContent));
      }
      open(f);
      report();
    }
    function report() {
      const chosen = FIXES.filter((f) => state[f.n] !== undefined);
      const good = chosen.filter((f) => state[f.n] === f.ok).length;
      counter.textContent = "Знайдено й виправлено " + good + " з " + FIXES.length;
      if (good < FIXES.length) {
        out.textContent = chosen.length > good ? "Помаранчевим позначено записи, де варто обрати інакше: натисніть на них ще раз." : "";
        return;
      }
      const r = results(TIDY_ROWS);
      const missing = TIDY_ROWS.filter((x) => x.min === MISSING).length;
      out.textContent = "Готово. Лишилося " + r.rows + " відповідей: у " + r.minutes.length + " хвилини записано числом, у " + r.never +
        " – «такого не було», у " + missing + " – «немає». Тепер таблицю перевіряють на сумнівні відповіді (крок 7).";
    }
    tip.addEventListener("click", () => {
      if (framed) framed.b.classList.remove("framed");
      framed = null;
      const left = FIXES.filter((f) => state[f.n] !== f.ok);
      const f = left.find((x) => state[x.n] === undefined) || left[0];
      if (!f) { out.textContent = "Усі десять записів уже знайдено й виправлено."; return; }
      framed = byFix[f.n];
      framed.b.classList.add("framed");
      framed.b.scrollIntoView({ block: "nearest", inline: "nearest" });
      out.textContent = f.col === "row"
        ? "Підказка: придивіться до рядка № " + f.n + ". Його номер обведено синьою рамкою."
        : "Підказка: придивіться до рядка № " + f.n + ", стовпця «" + (f.col === "min" ? "Хвилини" : "Вік") + "». Клітинку обведено синьою рамкою.";
    });
    again.addEventListener("click", () => {
      Object.keys(state).forEach((n) => { delete state[n]; });
      cells.forEach((c) => {
        c.b.textContent = c.raw;
        c.b.setAttribute("aria-label", label(c, c.raw));
        c.b.classList.remove("done", "miss", "framed");
        c.tr.classList.remove("gone", "on");
      });
      framed = null;
      box.hidden = true;
      fixRow.remove();
      out.textContent = "";
      report();
    });
    fig.classList.add("js");
    report();
  })();

  // ------------------------------------------------------------------
  // Step 7. Four doubtful answers. Two lines of results: the table after
  // step 6 as it is (fixed) and with the reader's decisions (live). Orange
  // and the correlations only after the fourth decision.
  // ------------------------------------------------------------------
  (function decide() {
    const fig = document.getElementById("sim-decide");
    if (!fig || !RAW.length) return;
    const items = Array.from(fig.querySelectorAll(".decide > li"));
    const out = fig.querySelector(".sim-out");
    const live = {}, fixed = {};
    fig.querySelectorAll("[data-r]").forEach((b) => { live[b.dataset.r] = b; });
    fig.querySelectorAll("[data-r0]").forEach((b) => { fixed[b.dataset.r0] = b; });
    const choice = {};
    const shown = (r) => ({ rows: String(r.rows), never: pct(r.share), median: num(r.median), mean: num(r.mean) });
    const team = results(CLEAN), teamVals = shown(team);
    const asIs = shown(results(TIDY_ROWS));
    for (const k in fixed) fixed[k].textContent = asIs[k];
    const corrs = (r) => num2(r.rab) + ", " + num2(r.rac) + " і " + num2(r.rbc);
    function show() {
      const r = results(applyDoubt(TIDY_ROWS, choice));
      const vals = shown(r);
      const decided = Object.keys(choice).length, all = decided === items.length;
      let moved = 0;
      for (const k in live) {
        live[k].textContent = vals[k];
        const differs = vals[k] !== teamVals[k];
        if (differs) moved++;
        live[k].classList.toggle("moved", all && differs);
      }
      if (!all) { out.textContent = "Вирішено " + decided + " з " + items.length + "."; return; }
      const same = Object.keys(choice).filter((n) => choice[n] === DOUBT[n]).length;
      out.textContent = "Ваші рішення збігаються з рішеннями команди в " + same + " з " + items.length + " випадків. Команда отримала " + team.rows + " " + rowsWord(team.rows) +
        ", " + pct(team.share) + " тих, хто не йде ніколи, медіану " + num(team.median) + " і середнє " + num(team.mean) + " хвилин; " +
        (moved ? "помаранчевим позначено числа, які у вас інші." : "ці чотири числа у вас такі самі.") +
        " Кореляції трьох тверджень у вашій таблиці: " + corrs(r) + "; у команди: " + corrs(team) + ".";
    }
    items.forEach((li) => {
      const list = li.querySelector("ul.choices");
      const fans = li.querySelector(".fans");
      fans.hidden = true;
      const box = html("div", undefined, "opts");
      box.setAttribute("role", "group");
      box.setAttribute("aria-label", "Рішення щодо відповіді № " + li.dataset.n);
      Array.from(list.children).forEach((c) => {
        const b = html("button", c.textContent);
        b.type = "button";
        b.dataset.k = c.dataset.k;
        b.setAttribute("aria-pressed", "false");
        b.addEventListener("click", () => {
          choice[li.dataset.n] = b.dataset.k;
          box.querySelectorAll("button").forEach((o) => {
            o.setAttribute("aria-pressed", String(o === b));
            o.classList.toggle("chosen", o === b);
          });
          fans.hidden = false;
          fans.querySelectorAll("p").forEach((p) => { p.hidden = p.dataset.for !== b.dataset.k; });
          show();
        });
        box.append(b);
      });
      list.replaceWith(box);
    });
    fig.classList.add("js");
    show();
  })();

  // ------------------------------------------------------------------
  // Step 8. The small model of the stop (twin: course-data-build/stop_model.py).
  // Within a minute: 1) new people arrive (Poisson, 1.2 a minute) until 100
  // have come; each copies one of the 15 cleaned answers at random (with
  // replacement): patience = the minutes that person named, no limit for
  // «такого не було»; 2) if the minute is a multiple of the interval, the
  // trolleybus takes everyone waiting; 3) everyone still waiting has waited a
  // minute more, and who has waited at least their patience walks away;
  // 4) following others: if at least FOLLOW_K people walked away in 3) this
  // minute, every other waiting person who is not a «never» copy also walks
  // away with probability `influence` (slider 0–40 %, step 10). Followers
  // count among those who left; they do not set off more followers.
  // People at the stop are counted at the end of each minute while people
  // are still coming. Calibration day 14.12 (interval 12: 25 of 100) is met
  // at influence 10 %; 16.12 (interval 15) is set aside for the check.
  // ------------------------------------------------------------------
  const ARRIVALS = 1.2, PEOPLE = 100, FOLLOW_K = 1;
  // counted days (invented): trolleybus every `interval` min; of `came` people in the hour `left` did not wait
  const DAYS = [
    { interval: 12, came: 72, left: 18, label: "підрахунок 14.12", date: "14 грудня" },
    { interval: 15, came: 69, left: 22, label: "підрахунок 16.12", date: "16 грудня" },
  ];
  function poisson(lam) {
    const L = Math.exp(-lam);
    let k = 0, p = 1;
    for (;;) { p *= Math.random(); if (p <= L) return k; k++; }
  }
  function patiencePool() {
    return CLEAN.filter((r) => isNum(r.min) || r.min === NEVER).map((r) => (isNum(r.min) ? r.min : Infinity));
  }
  const pick = (pool) => pool[Math.floor(Math.random() * pool.length)];
  const sd = (a) => { const m = mean(a); return a.length > 1 ? Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)) : NaN; };
  function newRun(interval, influence, pool) {
    return { interval, influence, pool, t: 0, came: 0, walked: 0, rode: 0, waiting: [], counts: [],
      series: [0], buses: [], busNow: false, walkedNow: 0 };
  }
  function tick(s) {
    s.t++;
    s.busNow = false; s.walkedNow = 0;
    if (s.came < PEOPLE) {
      const k = Math.min(poisson(ARRIVALS), PEOPLE - s.came);
      for (let i = 0; i < k; i++) s.waiting.push({ waited: 0, patience: pick(s.pool) });
      s.came += k;
    }
    if (s.t % s.interval === 0) { s.rode += s.waiting.length; s.waiting = []; s.busNow = true; s.buses.push(s.t); }
    let stay = [];
    s.waiting.forEach((w) => {
      w.waited++;
      if (w.waited >= w.patience) { s.walked++; s.walkedNow++; } else stay.push(w);
    });
    s.waiting = stay;
    if (s.walkedNow >= FOLLOW_K && s.influence > 0) {
      stay = [];
      s.waiting.forEach((w) => {
        if (w.patience !== Infinity && Math.random() < s.influence) { s.walked++; s.walkedNow++; } else stay.push(w);
      });
      s.waiting = stay;
    }
    if (s.came < PEOPLE) s.counts.push(s.waiting.length);
    s.series.push(s.waiting.length);
    return s.came < PEOPLE || s.waiting.length > 0;
  }
  function runAll(interval, influence, pool) {
    const s = newRun(interval, influence, pool);
    while (tick(s)) { /* run */ }
    return { walked: s.walked, rode: s.rode, atStop: mean(s.counts), minutes: s.t };
  }
  // for checking from the console: n runs; influence as a share (0.1) or in percent (10)
  window.courseData.runAll = (interval, n, influence) => {
    let p = influence || 0;
    if (p > 1) p /= 100;
    const pool = patiencePool(), res = [];
    for (let i = 0; i < n; i++) res.push(runAll(interval, p, pool));
    const w = res.map((r) => r.walked), a = res.map((r) => r.atStop);
    return { walked: mean(w), walkedSD: sd(w), atStop: mean(a), atStopSD: sd(a), minWalked: Math.min(...w), maxWalked: Math.max(...w) };
  };

  (function stop() {
    const fig = document.getElementById("sim-stop");
    if (!fig || !RAW.length) return;
    const svg = fig.querySelector("svg.stage");
    const plot = fig.querySelector("svg.plot");
    const histBox = fig.querySelector(".hist");
    const hist = histBox && histBox.querySelector("svg");
    const out = fig.querySelector(".sim-out");
    const slider = fig.querySelector("input.lever");
    const shown = fig.querySelector("output.lever");
    const inflSlider = fig.querySelector("input.influence");
    const inflShown = fig.querySelector("output.influence");
    const pauseBtn = fig.querySelector("button.pause");
    const stepBtn = fig.querySelector("button.step");
    const againBtn = fig.querySelector("button.again");
    const manyBtn = fig.querySelector("button.many");
    const runsBox = fig.querySelector(".runs");          // «Ваші запуски»: one line per press of «200 запусків»
    const runsBody = runsBox && runsBox.querySelector("tbody");
    const RUNS_KEPT = 10;
    const pool = patiencePool();
    const MS = 300;
    const influence = () => Number(inflSlider.value) / 100;

    el("text", { x: 8, y: 16, "font-size": 13, "font-weight": 700, fill: BLUE }, svg).textContent = "Чекають";
    el("text", { x: 292, y: 16, "text-anchor": "end", "font-size": 13, "font-weight": 700, fill: BLUE }, svg).textContent = "Пішли із зупинки";
    el("line", { x1: 0, y1: 150, x2: 300, y2: 150, stroke: LINE }, svg);
    const busG = el("g", { visibility: "hidden" }, svg);
    el("rect", { x: 100, y: 118, width: 100, height: 28, rx: 6, fill: "#fff", stroke: BLUE, "stroke-width": 2 }, busG);
    el("text", { x: 150, y: 137, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: BLUE }, busG).textContent = "тролейбус";
    const waitG = el("g", {}, svg), walkG = el("g", {}, svg);
    const clockT = el("text", { x: 150, y: 166, "text-anchor": "middle", "font-size": 12.5, fill: MUTED }, svg);

    // the plot of the current run: people at the stop by minute, trolleybus as ticks
    const PL = { x: 30, y: 24, w: 278, h: 82 };
    function drawPlot() {
      plot.replaceChildren();
      const xMax = Math.max(100, Math.ceil(s.t / 20) * 20);
      const yMax = Math.max(10, Math.ceil(Math.max(...s.series) / 5) * 5);
      const X = (t) => PL.x + (t / xMax) * PL.w, Y = (v) => PL.y + PL.h - (v / yMax) * PL.h;
      el("text", { x: 0, y: 11, "font-size": 11.5, fill: INK }, plot).textContent = "Людей на зупинці щохвилини";
      [0, yMax / 2, yMax].forEach((v) => {
        el("line", { x1: PL.x, y1: Y(v), x2: PL.x + PL.w, y2: Y(v), stroke: v ? PALE : LINE }, plot);
        el("text", { x: PL.x - 5, y: Y(v) + 4, "text-anchor": "end", "font-size": 11.5, fill: MUTED }, plot).textContent = num(v);
      });
      for (let t = 0; t <= xMax; t += 20) {
        el("text", { x: X(t), y: PL.y + PL.h + 14, "text-anchor": "middle", "font-size": 11.5, fill: MUTED }, plot).textContent = String(t);
      }
      el("text", { x: PL.x + PL.w, y: PL.y + PL.h + 28, "text-anchor": "end", "font-size": 11.5, fill: MUTED }, plot).textContent = "хвилина; риски знизу – тролейбус";
      s.buses.forEach((t) => el("line", { x1: X(t), y1: PL.y + PL.h, x2: X(t), y2: PL.y + PL.h - 6, stroke: SOFT, "stroke-width": 1.5 }, plot));
      el("polyline", { points: s.series.map((v, t) => X(t).toFixed(1) + "," + Y(v).toFixed(1)).join(" "),
        fill: "none", stroke: BLUE, "stroke-width": 1.6, "stroke-linejoin": "round" }, plot);
    }

    let s = null, timer = null, paused = false;
    function draw() {
      waitG.replaceChildren();
      s.waiting.forEach((w, i) => {
        if (i >= 48) return;
        const x = 14 + (i % 8) * 13, y = 32 + Math.floor(i / 8) * 13;
        el("circle", { cx: x, cy: y, r: 5, fill: w.patience === Infinity ? INK : BLUE }, waitG);
      });
      if (s.waiting.length > 48) el("text", { x: 8, y: 112, "font-size": 12, fill: MUTED }, waitG).textContent = "і ще " + (s.waiting.length - 48);
      walkG.replaceChildren();
      for (let i = 0; i < s.walked; i++) {
        const x = 286 - (i % 10) * 11, y = 32 + Math.floor(i / 10) * 11;
        el("circle", { cx: x, cy: y, r: 4, fill: "#fff", stroke: ORANGE, "stroke-width": 1.5 }, walkG);
      }
      busG.setAttribute("visibility", s.busNow ? "visible" : "hidden");
      clockT.textContent = "хвилина " + s.t;
      drawPlot();
      const done = !(s.came < PEOPLE || s.waiting.length > 0);
      if (done) {
        out.textContent = "Запуск закінчено за " + s.t + " хв. Зі 100 людей тролейбусом поїхали " + s.rode + ", із зупинки пішли " + s.walked +
          "; поки люди приходили, на зупинці стояло в середньому " + num(mean(s.counts)) + " " + people(Math.round(mean(s.counts) * 10) / 10) + ".";
      } else {
        out.textContent = "Хвилина " + s.t + ". Прийшли " + s.came + " зі 100, зараз на зупинці " + s.waiting.length + ", поїхали тролейбусом " + s.rode +
          ", пішли, не дочекавшись, " + s.walked + ".";
      }
      svg.setAttribute("aria-label", "Модель зупинки, хвилина " + s.t + ": на зупинці " + s.waiting.length + " " + people(s.waiting.length) +
        ", пішли, не дочекавшись, " + s.walked + (s.busNow ? ", щойно приходив тролейбус" : "") + ".");
      return done;
    }

    // histogram of a batch: "left without waiting, of 100" in each run
    function drawHist(w, T) {
      hist.replaceChildren();
      const day = DAYS.find((d) => d.interval === T);
      const dayVal = day ? Math.round((day.left / day.came) * 100) : null;
      const P = { x: 30, y: 54, w: 278, h: 70 }, BIN = 2;
      const xMax = Math.max(40, Math.ceil((Math.max(...w, dayVal || 0) + 1) / 10) * 10);
      const bins = new Array(xMax / BIN).fill(0);
      w.forEach((v) => bins[Math.min(Math.floor(v / BIN), bins.length - 1)]++);
      const yMax = Math.max(10, Math.ceil(Math.max(...bins) / 10) * 10);
      const X = (v) => P.x + (Math.min(Math.max(v, 0), xMax) / xMax) * P.w;
      el("line", { x1: P.x, y1: P.y + P.h, x2: P.x + P.w, y2: P.y + P.h, stroke: LINE }, hist);
      const bw = P.w / bins.length;
      bins.forEach((n, b) => {
        if (n) el("rect", { x: P.x + b * bw + 0.5, y: P.y + P.h - (n / yMax) * P.h, width: Math.max(bw - 1, 1), height: (n / yMax) * P.h, fill: BLUE }, hist);
      });
      el("text", { x: P.x - 5, y: P.y + 4, "text-anchor": "end", "font-size": 11.5, fill: MUTED }, hist).textContent = String(yMax);
      el("text", { x: P.x - 5, y: P.y + P.h + 4, "text-anchor": "end", "font-size": 11.5, fill: MUTED }, hist).textContent = "0";
      for (let v = 0; v <= xMax; v += 10) {
        el("text", { x: X(v), y: P.y + P.h + 14, "text-anchor": "middle", "font-size": 11.5, fill: MUTED }, hist).textContent = String(v);
      }
      el("text", { x: P.x + P.w / 2, y: P.y + P.h + 28, "text-anchor": "middle", "font-size": 11.5, fill: MUTED }, hist).textContent = "пішли, не дочекавшись, зі 100";
      if (day) {
        const x = X(dayVal), right = x + (day.label.length + 4) * 6.2 > P.x + P.w;   // label to the left when it would not fit
        el("line", { x1: x, y1: P.y - 10, x2: x, y2: P.y + P.h, stroke: ORANGE, "stroke-width": 2 }, hist);
        el("text", { x: right ? x - 4 : x + 4, y: P.y - 3, "text-anchor": right ? "end" : "start", "font-size": 11.5, fill: ORANGE }, hist).textContent = day.label + ": " + dayVal;
      }
      // above the bars: mean ± one standard deviation, as in course 2
      const m = mean(w), d = sd(w), y = 24, cap = 4;
      el("path", { d: "M" + X(m - d) + "," + y + "H" + X(m + d) + "M" + X(m - d) + "," + (y - cap) + "V" + (y + cap) + "M" + X(m + d) + "," + (y - cap) + "V" + (y + cap),
        stroke: INK, "stroke-width": 1.6, fill: "none" }, hist);
      el("circle", { cx: X(m), cy: y, r: 3.5, fill: INK }, hist);
      const label = "середнє " + Math.round(m) + " ± " + Math.round(d) + " (стандартне відхилення)";
      const half = label.length * 3.1;                      // about half the width at font 11.5
      el("text", { x: Math.min(Math.max(X(m), P.x + half), P.x + P.w - half), y: 11, "text-anchor": "middle", "font-size": 11.5, fill: INK }, hist).textContent = label;
      hist.setAttribute("aria-label", "Гістограма 200 запусків: скільки людей зі 100 пішли, не дочекавшись. Середнє " + Math.round(m) +
        ", стандартне відхилення " + Math.round(d) + ", від " + Math.min(...w) + " до " + Math.max(...w) +
        (day ? "; " + day.label + " – " + dayVal + " зі 100" : "") + ".");
    }

    function stopTimer() { clearInterval(timer); timer = null; }
    function step() {
      const more = tick(s);
      const done = draw();
      if (!more || done) { stopTimer(); stepBtn.disabled = true; pauseBtn.disabled = true; }
    }
    let visible = false;
    function start() {
      stopTimer();
      s = newRun(Number(slider.value), influence(), pool);
      shown.textContent = slider.value;
      inflShown.textContent = inflSlider.value;
      stepBtn.disabled = false; pauseBtn.disabled = false;
      draw();
      if (C.reducedMotion) out.textContent = "Рух вимкнено: модель іде на хвилину вперед із кожним натисканням «Наступна хвилина».";
      else if (!paused && visible) timer = setInterval(step, MS);
    }
    pauseBtn.addEventListener("click", () => {
      paused = !paused;
      pauseBtn.setAttribute("aria-pressed", String(paused));
      pauseBtn.textContent = paused ? "Далі" : "Пауза";
      if (paused) stopTimer(); else if (!timer) timer = setInterval(step, MS);
    });
    stepBtn.addEventListener("click", step);
    againBtn.addEventListener("click", start);
    slider.addEventListener("input", () => { shown.textContent = slider.value; });
    slider.addEventListener("change", start);
    inflSlider.addEventListener("input", () => { inflShown.textContent = inflSlider.value; });
    inflSlider.addEventListener("change", start);
    manyBtn.addEventListener("click", () => {
      if (!paused && !C.reducedMotion) pauseBtn.click();   // otherwise the next minute overwrites the result
      const T = Number(slider.value), p = influence(), res = [];
      for (let i = 0; i < 200; i++) res.push(runAll(T, p, pool));
      const w = res.map((r) => r.walked), a = res.map((r) => r.atStop);
      const atStop = mean(a), mw = Math.round(mean(w));
      let text = "200 запусків із тролейбусом раз на " + T + " хв і впливом " + inflSlider.value + NBSP + "%: на зупинці в середньому " + num(atStop) +
        " " + people(Math.round(atStop * 10) / 10) + "; не дочекавшись, ідуть у середньому " + mw + " зі 100, стандартне відхилення " + Math.round(sd(w)) +
        ", а в окремих запусках від " + Math.min(...w) + " до " + Math.max(...w) + ".";
      const day = DAYS.find((d) => d.interval === T);
      if (day) {
        const dv = Math.round((day.left / day.came) * 100), diff = mw - dv;
        text += " " + day.date + " тролейбус теж ходив у середньому раз на " + T + " хв, і не дочекавшись пішли " + day.left + " із " + day.came +
          " людей, тобто " + dv + " зі 100; у моделі " + mw + (diff === 0 ? ", так само." : ", на " + Math.abs(diff) + " " + (diff > 0 ? "більше." : "менше."));
      }
      out.textContent = text;
      if (hist) { drawHist(w, T); histBox.hidden = false; }
      if (runsBody) {
        const tr = document.createElement("tr");
        [String(T), inflSlider.value + NBSP + "%", num(atStop) + " ± " + num(sd(a)), mw + " ± " + Math.round(sd(w))].forEach((v) => tr.append(html("td", v, "val")));
        runsBody.append(tr);
        while (runsBody.rows.length > RUNS_KEPT) runsBody.deleteRow(0);
        runsBox.hidden = false;
        if (clearBox) clearBox.hidden = false;
      }
    });
    // «Очистити таблицю»: empty «Ваші запуски» and hide it with the histogram of the last series
    const clearBox = fig.querySelector(".runs-clear");
    if (clearBox && runsBody) clearBox.querySelector("button").addEventListener("click", () => {
      runsBody.replaceChildren();
      runsBox.hidden = true;
      clearBox.hidden = true;
      if (histBox) histBox.hidden = true;
      out.textContent = "";
    });
    if (C.reducedMotion) { stepBtn.hidden = false; pauseBtn.hidden = true; }
    fig.classList.add("js");
    start();
    C.onVisible(fig, () => {
      visible = true;
      if (!paused && !timer && !C.reducedMotion && (s.came < PEOPLE || s.waiting.length)) timer = setInterval(step, MS);
    }, () => { visible = false; stopTimer(); });
  })();

  // ------------------------------------------------------------------
  // Step 8. From 15 answers to 100 agents: the draw with replacement that
  // the model makes for every new person. Top: the 15 answers as dots, one
  // column per answer; bottom: 100 agents drawn from them, as bars with
  // counts. Heights match by share: one dot (1 of 15) = 100 / 15 agents.
  // ------------------------------------------------------------------
  (function drawFigure() {
    const fig = document.getElementById("sim-draw");
    if (!fig || !RAW.length) return;
    const svg = fig.querySelector("svg");
    const out = fig.querySelector(".sim-out");
    const btn = fig.querySelector("button");
    const pool = patiencePool();
    const values = Array.from(new Set(pool)).sort((x, y) => x - y);    // Infinity last
    const COLS = values.length, X0 = 8, CW = (320 - X0 - 18 - 10) / COLS;  // 10: the gap before «такого не було»; 18: room for its label
    const cx = (i) => X0 + i * CW + CW / 2 + (values[i] === Infinity ? 10 : 0);
    const DOT = 12;                         // px per answer, 1 of 15
    const PER = (DOT * 15) / 100;           // px per agent, 1 of 100
    const TOP = 64, BOT = 216, MAXH = BOT - (TOP + 64) - 18;
    const label = (v) => (v === Infinity ? "" : num(v));

    function axis(base) {
      el("line", { x1: X0, y1: base, x2: 316, y2: base, stroke: LINE }, svg);
      values.forEach((v, i) => {
        if (v === Infinity) {
          el("text", { x: cx(i), y: base + 12, "text-anchor": "middle", "font-size": 10.5, fill: MUTED }, svg).textContent = "такого";
          el("text", { x: cx(i), y: base + 22, "text-anchor": "middle", "font-size": 10.5, fill: MUTED }, svg).textContent = "не було";
        } else {
          el("text", { x: cx(i), y: base + 13, "text-anchor": "middle", "font-size": 11.5, fill: MUTED }, svg).textContent = label(v);
        }
      });
    }
    function drawAll() {
      svg.replaceChildren();
      el("text", { x: 0, y: 12, "font-size": 12, "font-weight": 700, fill: INK }, svg).textContent = "15 відповідей анкети";
      values.forEach((v, i) => {
        const n = pool.filter((p) => p === v).length;
        for (let k = 0; k < n; k++) el("circle", { cx: cx(i), cy: TOP - DOT / 2 - k * DOT, r: 4.6, fill: v === Infinity ? INK : BLUE }, svg);
      });
      axis(TOP);
      el("text", { x: 0, y: TOP + 36, "font-size": 11.5, fill: MUTED }, svg).textContent = "хвилини, які людина чекала, перш ніж піти";
      const agents = [];
      for (let i = 0; i < PEOPLE; i++) agents.push(pick(pool));
      el("text", { x: 0, y: TOP + 64, "font-size": 12, "font-weight": 700, fill: INK }, svg).textContent = "100 агентів, набраних навмання";
      const counts = values.map((v) => agents.filter((a) => a === v).length);
      counts.forEach((n, i) => {
        const h = Math.min(n * PER, MAXH);
        el("rect", { x: cx(i) - CW / 2 + 3, y: BOT - h, width: CW - 6, height: h, fill: values[i] === Infinity ? INK : BLUE }, svg);
        el("text", { x: cx(i), y: BOT - h - 3, "text-anchor": "middle", "font-size": 11.5, fill: INK }, svg).textContent = String(n);
      });
      axis(BOT);
      const never = counts[values.indexOf(Infinity)], fifty = counts[values.indexOf(50)];
      out.textContent = "У цьому наборі до тролейбуса чекатимуть " + never + " зі 100 агентів (в анкеті так відповіли 3 з 15, тобто 20" + NBSP +
        "%), а 50 хвилин – " + fifty + " (в анкеті 1 з 15, тобто близько 7 зі 100).";
      svg.setAttribute("aria-label", "Угорі 15 відповідей анкети, унизу 100 агентів, набраних із них навмання; частка агентів у кожному стовпчику приблизно така сама, як частка відповідей серед 15. " + out.textContent);
    }
    btn.addEventListener("click", drawAll);
    fig.classList.add("js");
    drawAll();
  })();
})();
