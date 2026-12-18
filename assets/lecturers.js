// Lecturer popups for program.html and the lecturer cards on index.html.
// Each name button or card carries data-id;
// clicking it fills the <dialog id="bio"> from the table below.
// Only confirmed lecturers go here. Photos live in assets/people/
// (320 x 320 JPEG); without a photo the popup shows initials.
(function () {
  const ZTU = "Сторінка на сайті Житомирської політехніки";
  const L = {
    pugachova: {
      name: "Олена Пугачова",
      photo: "assets/people/pugachova.jpg",
      role: "Доцентка кафедри соціології, Національний університет «Києво-Могилянська академія»; викладає також в Університеті Бабеш-Бояї (Клуж-Напока, Румунія)",
      bio: "Освіта: механіко-математичний факультет КНУ імені Тараса Шевченка; кандидатка економічних наук. Професійний шлях почався з моделювання нелінійних процесів в Інституті кібернетики імені Глушкова. Досліджує складні системи і самоорганізацію; серед робіт – агентні моделі виборчого процесу, перерозподілу доходів і епідемії COVID-19.",
      links: [
        ["https://sociology.ukma.edu.ua/wp-content/uploads/2022/08/%D0%9F%D1%83%D0%B3%D0%B0%D1%87%D0%BE%D0%B2%D0%B0-%D0%9E%D0%BB%D0%B5%D0%BD%D0%B0-CV-%D1%83%D0%BA%D1%80.pdf", "Резюме на сайті кафедри соціології НаУКМА"],
        ["https://scholar.google.com/citations?user=3GBwN8MAAAAJ&hl=uk", "Google Scholar"],
      ],
    },
    serdyuk: {
      name: "Артем Сердюк",
      photo: "assets/people/serdyuk.jpg",
      role: "Доктор філософії з соціології, старший викладач кафедри права, публічного управління та адміністрування, Житомирська політехніка",
      bio: "Досліджує агентне моделювання соціальних процесів, методологію і валідацію агентних моделей, адаптацію українських університетів в умовах війни та міграційні рішення українських біженців. Має сертифікат керівника проєктів PMP.",
      links: [["https://ztu.edu.ua/teacher/720.html", ZTU], ["https://ekartem.github.io/", "Особистий сайт"]],
    },
    moskalyk: {
      name: "Дмитро Москалик",
      photo: "assets/people/moskalyk.jpg",
      role: "Доктор філософії з інженерії програмного забезпечення, доцент кафедри інженерії програмного забезпечення (викладач-практик), Житомирська політехніка",
      bio: "Провідний архітектор програмного забезпечення в Sana Commerce. Понад 20 років у розробці: від розробника і тимліда до архітектора та керівника інженерної команди. Доктор філософії (PhD) з інженерії програмного забезпечення, Житомирська політехніка.",
      links: [["https://ztu.edu.ua/teacher/693.html", ZTU], ["https://ua.linkedin.com/in/dmytro-moskalyk", "LinkedIn"]],
    },
    antoniuk: {
      name: "Дмитро Антонюк",
      photo: "assets/people/antoniuk.jpg",
      role: "Доктор педагогічних наук, доцент кафедри інженерії програмного забезпечення (викладач-практик), Житомирська політехніка",
      bio: "Понад 20 років створював і очолював українські софтверні компанії в нідерландсько-українському бізнесі, з командами понад 200 людей. Дисертацію присвятив симуляторам у навчанні економіки для студентів технічних спеціальностей. Має MBA (Rotterdam School of Management) і сертифікат Harvard Kennedy School з публічного лідерства. Викладає управління технологіями, підприємництво і фінансову освіту.",
      links: [["https://ztu.edu.ua/teacher/474.html", ZTU], ["https://www.linkedin.com/in/dmitryantonyuk/", "LinkedIn"]],
    },
    semenchuk: {
      name: "Максим Семенчук",
      photo: "assets/people/semenchuk.jpg",
      role: "Дослідник і соціальний підприємець",
      bio: "Працює на перетині громадянських технологій, відкритих даних і науки про складні системи; досліджує, як співпрацюють територіальні громади України. Працював з Міністерством цифрової трансформації, Web3 Institute та Support Ukraine Now.",
      links: [["https://www.maxsemenchuk.com/", "Особистий сайт"]],
    },
    kovalevsky: {
      name: "В'ячеслав Ковалевський",
      photo: "assets/people/kovalevsky.jpg",
      role: "Доктор філософії з інженерії програмного забезпечення, доцент кафедри інженерії програмного забезпечення (викладач-практик), Житомирська політехніка",
      bio: "Архітектор інфраструктури в Sana Commerce. Досліджує захист сервісів електронної комерції; дисертацію присвятив тому, як оцінювати ефективність систем захисту з урахуванням їхнього впливу на бізнес-показники.",
      links: [["https://ztu.edu.ua/teacher/692.html", ZTU], ["https://www.linkedin.com/in/slavakovalevsky/", "LinkedIn"]],
    },
    ksendzuk: {
      name: "Валентина Ксендзук",
      photo: "assets/people/ksendzuk.jpg",
      role: "Докторка наук з державного управління, професорка кафедри права, публічного управління та адміністрування, заступниця декана факультету національної безпеки, права та міжнародних відносин, Житомирська політехніка",
      bio: "Має вчене звання професора. Досліджує зовнішньоторговельну політику держави, роботу міжнародних організацій і зовнішньоекономічну діяльність підприємств. Авторка й співавторка понад 80 наукових і навчально-методичних праць. Стажувалася в університетах Словаччини і Польщі.",
      links: [["https://ztu.edu.ua/teacher/620.html", ZTU], ["https://scholar.google.com/citations?user=_-NSDE0AAAAJ", "Google Scholar"]],
    },
    bilchuk: {
      name: "Олександр Більчук",
      photo: "assets/people/bilchuk.jpg",
      role: "Асистент кафедри права, публічного управління та адміністрування, Житомирська політехніка",
      bio: "Адвокат, член Національної асоціації адвокатів України. Вивчав правознавство в Національному університеті «Острозька академія» і публічне управління та адміністрування в Житомирській політехніці. Досліджує докази і доказування в публічних процедурах та правове регулювання адміністративної процедури. Автор і співавтор понад 20 наукових і навчально-методичних праць.",
      links: [["https://ztu.edu.ua/teacher/627.html", ZTU], ["https://scholar.google.com/citations?user=XoD-jEAAAAAJ", "Google Scholar"]],
    },
  };

  const dlg = document.getElementById("bio");
  if (!dlg) return;
  const $ = (s) => dlg.querySelector(s);
  const initials = (n) => n.split(" ").map((w) => w[0]).join("");

  document.querySelectorAll("button.lect").forEach((b) => {
    b.addEventListener("click", () => {
      const p = L[b.dataset.id];
      if (!p) return;
      const ph = $(".b-photo");
      if (p.photo) {
        ph.innerHTML = "";
        const img = document.createElement("img");
        // a missing photo file falls back to initials
        img.onerror = () => { ph.textContent = initials(p.name); };
        img.src = p.photo; img.alt = p.name;
        ph.appendChild(img);
      } else {
        ph.textContent = initials(p.name);
      }
      $(".b-name").textContent = p.name;
      $(".b-role").textContent = p.role;
      $(".b-bio").textContent = p.bio;
      const box = $(".b-links");
      box.innerHTML = "";
      p.links.forEach(([href, text]) => {
        const a = document.createElement("a");
        a.href = href; a.target = "_blank"; a.rel = "noopener";
        a.textContent = text + " →";
        box.appendChild(a);
      });
      dlg.showModal();
    });
  });
  $(".b-close").addEventListener("click", () => dlg.close());
  // click on the backdrop closes the popup
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
})();
