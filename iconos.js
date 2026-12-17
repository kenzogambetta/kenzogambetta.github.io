(function () {
  // Íconos que reaccionan al tocarlos. La puerta, la cabeza y las personas van y vuelven con cada toque;
  // la hoja, el libro y el sol hacen su movimiento entero cada vez.
  var unaVez = { "ico-hoja": ["vuela", 2400], "ico-libro": ["escribe", 2000], "ico-camino": ["sale", 2700] };
  document.querySelectorAll(".ico").forEach(function (b) {
    b.addEventListener("click", function () {
      for (var k in unaVez) {
        if (b.classList.contains(k)) {
          var c = unaVez[k][0];
          if (b.classList.contains(c)) return;
          b.classList.add(c);
          setTimeout(function () { b.classList.remove(c); }, unaVez[k][1]);
          return;
        }
      }
      var on = b.classList.toggle("on");
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  });
})();

(function () {
  // Posteos de Instagram: se inclinan un poquito hacia donde pasás el dedo o el mouse, y al deslizarlos en el celular se mueven apenas.
  var posts = document.querySelectorAll(".post");
  if (!posts.length || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
  posts.forEach(function (p) {
    var raf = 0, ev;
    function aplicar() {
      raf = 0;
      var r = p.getBoundingClientRect();
      p.style.setProperty("--rx", Math.max(-1, Math.min(1, ((ev.clientX - r.left) / r.width - 0.5) * 2)).toFixed(2));
      p.style.setProperty("--ry", Math.max(-1, Math.min(1, ((ev.clientY - r.top) / r.height - 0.5) * 2)).toFixed(2));
    }
    p.addEventListener("pointermove", function (e) { ev = e; if (!raf) raf = requestAnimationFrame(aplicar); });
    function soltar() { p.style.setProperty("--rx", 0); p.style.setProperty("--ry", 0); }
    p.addEventListener("pointerleave", soltar); p.addEventListener("pointercancel", soltar); p.addEventListener("pointerup", soltar);
  });
  var cont = document.querySelector(".posts"), r2 = 0;
  function desliza() {
    r2 = 0;
    var cr = cont.getBoundingClientRect(), mid = cr.left + cr.width / 2;
    posts.forEach(function (p) {
      var b = p.getBoundingClientRect();
      p.style.setProperty("--p", Math.max(-1.5, Math.min(1.5, ((b.left + b.width / 2) - mid) / cr.width * 2)).toFixed(2));
    });
  }
  if (cont) { cont.addEventListener("scroll", function () { if (!r2) r2 = requestAnimationFrame(desliza); }, { passive: true }); desliza(); }
})();
