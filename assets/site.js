// Shared by all pages.

// 1. Contact email. The address is not written whole in the HTML, so spam
//    collectors that scan pages for "name@domain" do not find it:
//    <a class="mail" data-u="kipz_sai" data-d="ztu.edu.ua">kipz_sai [at] ztu.edu.ua</a>
document.querySelectorAll("a.mail").forEach((a) => {
  const address = a.dataset.u + "@" + a.dataset.d;
  a.href = "mailto:" + address;
  a.textContent = address;
});

// 2. A link to a FAQ answer (register.html#signin, #who-does-what) opens that answer.
function openAnswer() {
  const d = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (d && d.tagName === "DETAILS") d.open = true;
}
window.addEventListener("hashchange", openAnswer);
openAnswer();
