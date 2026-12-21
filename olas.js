(function () {
  // Bordes de ola entre secciones: el color de la sección de arriba entra en la de abajo con una ola lenta.
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var st = document.createElement("style");
  st.textContent = ".ola{position:absolute;left:0;right:0;top:-1px;height:clamp(30px,4.6vw,62px);overflow:hidden;pointer-events:none;z-index:1}" +
    ".ola svg{position:absolute;top:0;left:0;width:200%;height:100%;animation:ola var(--t,22s) linear infinite}" +
    ".ola svg+svg{opacity:.45;animation-duration:calc(var(--t,22s)*1.6);animation-direction:reverse}" +
    ".ola-abajo{top:auto;bottom:-1px;transform:scaleY(-1);z-index:3}" +
    "@keyframes ola{to{transform:translateX(-50%)}}" +
    "@media (prefers-reduced-motion:reduce){.ola svg{animation:none}}";
  document.head.appendChild(st);
  var wave = "M0,0 H2400 V18 C2300,46 2200,2 2100,22 C2000,44 1900,4 1800,22 C1700,44 1600,2 1500,22 C1400,44 1300,4 1200,22 C1100,46 1000,2 900,22 C800,44 700,4 600,22 C500,44 400,2 300,22 C200,44 100,4 0,18 Z";
  var edge = wave.replace("M0,0 H2400 V18", "M2400,18").replace(/ Z$/, "");
  function svg(color, foam) {
    return '<svg viewBox="0 0 2400 48" preserveAspectRatio="none" aria-hidden="true"><path d="' + wave + '" fill="' + color + '"/>' +
      (foam ? '<path d="' + edge + '" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-dasharray="14 6 3 8"/>' : "") + '</svg>';
  }
  function bg(el) { var c = getComputedStyle(el).backgroundColor; return c && c !== "rgba(0, 0, 0, 0)" && c !== "transparent" ? c : null; }
  var secs = document.querySelectorAll("main > *, body > section, body > div");
  document.querySelectorAll("section.sec").forEach(function (s, i) {
    var host = s.parentElement && s.parentElement.classList.contains("mar-zona") ? s.parentElement : s;
    var p = host.previousElementSibling; while (p && !bg(p)) p = p.previousElementSibling;
    if (!p) return; var col = bg(p); if (!col || col === bg(host)) return;
    if (p.classList.contains("arroyo-sec")) return; // el arroyo ya termina del color de la sección siguiente
    var d = document.createElement("div"); d.className = "ola"; d.style.setProperty("--t", (18 + (i % 3) * 5) + "s");
    d.innerHTML = svg(col, false) + svg(col, false);
    if (getComputedStyle(s).position === "static") s.style.position = "relative";
    s.insertBefore(d, s.firstChild);
  });
  // Entre la portada y la franja de frases: la franja sube como agua sobre el final de la portada.
  document.querySelectorAll(".cinta").forEach(function (cin) {
    var p = cin.previousElementSibling; if (!p || !bg(cin)) return;
    var d = document.createElement("div"); d.className = "ola ola-abajo"; d.style.setProperty("--t", "24s");
    d.innerHTML = svg(bg(cin), false) + svg(bg(cin), false);
    if (getComputedStyle(p).position === "static") p.style.position = "relative";
    p.appendChild(d);
  });
  // Rendimiento: las secciones que no están en pantalla pausan sus animaciones (olas, reflejos, sol, brisa).
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("fuera", !e.isIntersecting); }); }, { rootMargin: "100px 0px" });
    document.querySelectorAll("main > section, main > div, .cinta").forEach(function (s) { io.observe(s); });
  }
})();
