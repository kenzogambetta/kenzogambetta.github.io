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

(function () {
  // Un mar para pescar pececitos: aparecen de a uno, cada tanto. Tocás uno y salta; después vuelve al mar. Sin puntaje, sin apuro.
  var mar = document.getElementById("mar");
  if (!mar || !mar.animate) return;
  var txt = document.getElementById("mar-txt"), cnt = document.getElementById("mar-n");
  var quieto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var visible = false, vivos = 0, pescados = 0, timer = 0;
  var frases = ["Uno al mar otra vez. Sin apuro.", "Ahí va. Vienen solos.", "Respirá. Ya aparece otro.", "Lo pescaste y lo devolviste. Suave."];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function aparece() {
    if (!visible || vivos >= 2) return;
    var w = mar.clientWidth, h = mar.clientHeight, ancho = Math.min(112, Math.max(74, w * 0.11)) + 28;
    var b = document.createElement("button"); b.type = "button"; b.className = "pez"; b.setAttribute("aria-label", "Pescar un pececito");
    var izq = Math.random() < 0.5; if (izq) b.classList.add("va-izq");
    b.innerHTML = '<span class="pez-in"><img alt="" draggable="false" src="img/web/pez-' + (1 + Math.floor(Math.random() * 3)) + '.svg"></span>';
    var y = rnd(h * 0.3, h * 0.72);
    b.style.top = y + "px";
    mar.appendChild(b); vivos++;
    var x0 = izq ? w + 10 : -ancho - 10, x1 = izq ? -ancho - 10 : w + 10;
    var dur = quieto ? 16000 : rnd(16000, 24000);
    var mov = quieto
      ? b.animate([{ transform: "translateX(" + (w * 0.4) + "px)", opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .8 }, { transform: "translateX(" + (w * 0.4 + 30) + "px)", opacity: 0 }], { duration: dur })
      : b.animate([{ transform: "translateX(" + x0 + "px)" }, { transform: "translateX(" + x1 + "px)" }], { duration: dur, easing: "linear" });
    var fin = false;
    function quitar() { if (fin) return; fin = true; vivos--; if (b.parentNode) b.parentNode.removeChild(b); }
    mov.onfinish = quitar;
    b.addEventListener("click", function () {
      if (fin) return; fin = true; vivos--; mov.pause(); b.disabled = true;
      var r = b.getBoundingClientRect(), m = mar.getBoundingClientRect();
      var aro = document.createElement("i"); aro.className = "mar-aro"; aro.style.left = (r.left - m.left + r.width / 2) + "px"; aro.style.top = (r.top - m.top + r.height / 2) + "px"; mar.appendChild(aro);
      aro.animate([{ transform: "scale(.3)", opacity: .9 }, { transform: "scale(2.2)", opacity: 0 }], { duration: 900, easing: "ease-out" }).onfinish = function () { if (aro.parentNode) aro.parentNode.removeChild(aro); };
      var salto = quieto ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: "translateY(0) rotate(0deg)", opacity: 1 }, { transform: "translateY(-" + Math.min(90, y * 0.5) + "px) rotate(" + (izq ? 18 : -18) + "deg)", opacity: 1, offset: .45 }, { transform: "translateY(10px) rotate(" + (izq ? -10 : 10) + "deg)", opacity: 0 }];
      var a = b.querySelector(".pez-in").animate(salto, { duration: 1100, easing: "ease-in-out" });
      a.onfinish = function () { if (b.parentNode) b.parentNode.removeChild(b); };
      pescados++; cnt.textContent = pescados === 1 ? "Pescaste 1 pececito" : "Pescaste " + pescados + " pececitos";
      txt.textContent = frases[(pescados - 1) % frases.length];
    });
  }
  function proximo() { clearTimeout(timer); timer = setTimeout(function () { aparece(); proximo(); }, rnd(5500, 11000)); }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      var v = es[0].isIntersecting;
      if (v && !visible) { visible = true; setTimeout(aparece, 1800); proximo(); }
      if (!v) { visible = false; clearTimeout(timer); }
    }, { threshold: 0.25 }).observe(mar);
  }
})();
