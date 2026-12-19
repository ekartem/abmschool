// Shared by the starter course pages (course-*.html). Markup is described
// next to the styles in site.css, section "starter courses".
(function () {
  const lessons = Array.from(document.querySelectorAll("details.lesson"));

  // 1. A link to a topic, or to anything inside a topic, opens that topic.
  function openTarget() {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id && document.getElementById(id);
    if (!el) return;
    let opened = false;
    for (let d = el.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) {
      if (!d.open) { d.open = true; opened = true; }
    }
    const panel = el.closest(".practice.rows > section");
    if (panel && panel.hidden) { showPanel(panel, true); opened = true; }
    if (opened) el.scrollIntoView();
  }

  // 1a. Practice at the end of a topic: a heading and one row per kind of practice.
  //     A row says what to do and what is inside; a click opens it under the row.
  //     Without this script the sections simply follow one another.
  function showPanel(panel, show) {
    panel.hidden = !show;
    const row = panel.previousElementSibling;
    if (row && row.classList.contains("practice-row")) row.setAttribute("aria-expanded", String(show));
  }
  // Ukrainian plural: forms for 1, 2–4 and 5+ (11–14 take the last one)
  function plural(n, one, few, many) {
    const d = n % 10, h = n % 100;
    return n + " " + (d === 1 && h !== 11 ? one : d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many);
  }
  function inside(panel) {
    const quiz = panel.querySelectorAll(".q").length;
    if (quiz) return plural(quiz, "запитання", "запитання", "запитань") + " з варіантами відповіді";
    const open = panel.querySelectorAll("details.check").length;
    if (open) return plural(open, "відкрите запитання", "відкриті запитання", "відкритих запитань") + " з відповідями";
    const talk = panel.querySelectorAll("ul.discuss > li").length;
    if (talk) return plural(talk, "тема", "теми", "тем") + (panel.querySelector(".prompt") ? " і готовий запит" : "");
    return "";
  }
  const actions = { "Тест": "Пройдіть тест" };
  document.querySelectorAll(".practice").forEach((practice, n) => {
    if (!practice.querySelector(":scope > h3")) {
      const heading = document.createElement("h3");
      heading.textContent = practice.dataset.title || "Практика";
      practice.prepend(heading);
    }
    practice.querySelectorAll(":scope > section[data-tab]").forEach((panel, i) => {
      if (!panel.id) panel.id = "practice-" + n + "-" + i;
      const row = document.createElement("button");
      row.type = "button";
      row.className = "practice-row";
      const action = document.createElement("b");
      action.textContent = actions[panel.dataset.tab] || panel.dataset.tab;
      const what = document.createElement("span");
      what.textContent = inside(panel);
      row.append(action, what);
      row.setAttribute("aria-controls", panel.id);
      row.addEventListener("click", () => showPanel(panel, panel.hidden));
      practice.insertBefore(row, panel);
      showPanel(panel, false);
    });
    practice.classList.add("rows");
  });

  window.addEventListener("hashchange", openTarget);
  openTarget();

  // 2. One button opens or closes all topics:
  //    <button type="button" class="toggle-all" data-open="Розгорнути всі теми" data-close="Згорнути всі теми"></button>
  document.querySelectorAll("button.toggle-all").forEach((button) => {
    const label = () => {
      const allOpen = lessons.length > 0 && lessons.every((d) => d.open);
      button.textContent = allOpen ? button.dataset.close : button.dataset.open;
      button.setAttribute("aria-expanded", String(allOpen));
    };
    button.addEventListener("click", () => {
      const open = !lessons.every((d) => d.open);
      lessons.forEach((d) => { d.open = open; });
      label();
    });
    lessons.forEach((d) => d.addEventListener("toggle", label));
    label();
  });

  // 3. Test questions. The right option carries data-ok; after a choice the
  //    chosen and the right options are marked and the explanation appears.
  document.querySelectorAll(".quiz .q").forEach((q) => {
    q.addEventListener("change", () => {
      q.querySelectorAll("label").forEach((label) => {
        const input = label.querySelector("input");
        label.classList.toggle("right", input.hasAttribute("data-ok") && q.querySelector("input:checked") !== null);
        label.classList.toggle("wrong", input.checked && !input.hasAttribute("data-ok"));
      });
      const why = q.querySelector(".why");
      if (why) why.hidden = false;
    });
  });

  // 4. Copy a ready request for an AI assistant:
  //    <div class="prompt"><p>…</p><button type="button" class="copy">Скопіювати запит</button></div>
  document.querySelectorAll(".prompt button.copy").forEach((button) => {
    const idle = button.textContent;
    button.addEventListener("click", () => {
      const text = Array.from(button.closest(".prompt").querySelectorAll("p"))
        .map((p) => p.innerText.trim()).join("\n\n");
      const done = () => {
        button.textContent = button.dataset.done || "Скопійовано";
        setTimeout(() => { button.textContent = idle; }, 2000);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, () => {});
      } else {
        const range = document.createRange();
        range.selectNodeContents(button.closest(".prompt").querySelector("p"));
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
  });

  // 4a. A quiet "copy" link in the corner of every code block:
  //     <pre class="code"><code>…</code></pre> gets a wrapper and a button.
  document.querySelectorAll("pre.code").forEach((pre) => {
    if (pre.closest(".sim")) return;   // code drawn inside an interactive figure
    const wrap = document.createElement("div");
    wrap.className = "code-wrap";
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "copy-code";
    button.textContent = "Копіювати";
    button.setAttribute("aria-label", "Скопіювати код");
    wrap.appendChild(button);
    button.addEventListener("click", () => {
      const text = pre.innerText.replace(/\s+$/, "") + "\n";
      const done = () => {
        button.textContent = "Скопійовано";
        setTimeout(() => { button.textContent = "Копіювати"; }, 2000);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, () => {});
      } else {
        const range = document.createRange();
        range.selectNodeContents(pre);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
  });

  // 5. For interactive figures. A figure inside a closed topic is not drawn,
  //    so start it when it comes into view and stop it when it leaves:
  //    course.onVisible(element, start, stop). course.reducedMotion is true
  //    when the reader asked the system for less motion: then show a still
  //    picture with a step button instead of a running animation.
  window.course = {
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    onVisible(element, start, stop) {
      if (!("IntersectionObserver" in window)) { start(); return; }
      new IntersectionObserver((entries) => {
        entries.forEach((entry) => { if (entry.isIntersecting) start(); else if (stop) stop(); });
      }).observe(element);
    },
  };
})();
