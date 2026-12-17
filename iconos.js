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
  // Mar en toda la sección final: peces por atrás, un pulpo cada tanto, y comida con el clic.
  // Muchas migas atraen a muchos peces. Solo se animan transform y opacity; pausa cuando no se ve.
  var sec = document.getElementById("contacto"), capa = document.getElementById("mar");
  if (!sec || !capa) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var hint = document.getElementById("mar-hint");
  var W = 0, H = 0, visible = false, raf = 0, last = 0, nextAmb = 0, nextSwarm = 0, nextOct = 0, firstSeen = true;
  var fish = [], foods = [], oct = null;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function size() { W = sec.clientWidth; H = sec.clientHeight; }
  size(); addEventListener("resize", size);

  function place(o) {
    o.el.style.transform = "translate3d(" + o.x.toFixed(1) + "px," + o.y.toFixed(1) + "px,0) rotate(" + (o.tilt || 0).toFixed(1) + "deg) scaleX(" + (o.dir < 0 ? -1 : 1) + ")";
  }
  function spawnFish(ambient) {
    var w = Math.max(54, Math.min(96, W * 0.08)) * rnd(0.8, 1.15);
    var el = document.createElement("div"); el.className = "mar-p";
    el.style.width = w.toFixed(0) + "px";
    var img = document.createElement("img"); img.alt = ""; img.draggable = false;
    img.src = "img/web/pez-" + (1 + Math.floor(Math.random() * 3)) + ".svg";
    el.appendChild(img); capa.appendChild(el);
    var dir = Math.random() < 0.5 ? 1 : -1, ph = rnd(0, 6.28);
    var f = { el: el, w: w, dir: dir, x: dir > 0 ? -w : W + w, y: rnd(H * 0.1, H * 0.92), base: 0, spd: rnd(38, 78), ph: ph,
              leaving: !!ambient, linger: 0, food: null, state: "swim", eatT: 0, tilt: 0 };
    f.base = f.y; fish.push(f); place(f); return f;
  }
  function removeFish(f) { if (f.el.parentNode) f.el.parentNode.removeChild(f.el); fish.splice(fish.indexOf(f), 1); }
  function spawnOct() {
    if (oct) return;
    var w = Math.max(96, Math.min(150, W * 0.12));
    var el = document.createElement("div"); el.className = "mar-p"; el.style.width = w.toFixed(0) + "px";
    var inn = document.createElement("span"); inn.className = "mar-pulso";
    var img = document.createElement("img"); img.alt = ""; img.draggable = false; img.src = "img/web/pulpo.svg";
    inn.appendChild(img); el.appendChild(inn); capa.appendChild(el);
    var dir = Math.random() < 0.5 ? 1 : -1;
    oct = { el: el, w: w, dir: dir, x: dir > 0 ? -w : W + w, y: rnd(H * 0.45, H * 0.8), base: 0, ph: rnd(0, 6.28), t: 0, life: rnd(20, 28), food: null, eatT: 0, tilt: 0 };
    oct.base = oct.y; place(oct);
  }
  function dropFood(x, y) {
    var el = document.createElement("i"); el.className = "mar-comida"; capa.appendChild(el);
    var fd = { el: el, x: x, y: y, bites: 3, age: 0, eaters: 0 };
    el.style.transform = "translate3d(" + x + "px," + y + "px,0)"; foods.push(fd);
    if (hint) hint.classList.add("ya");
    if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function removeFood(fd) {
    if (fd.el.parentNode) fd.el.parentNode.removeChild(fd.el); foods.splice(foods.indexOf(fd), 1);
    fish.forEach(function (f) { if (f.food === fd) { f.food = null; f.state = "swim"; f.linger = performance.now() + rnd(6000, 11000); f.base = f.y; } });
    if (oct && oct.food === fd) oct.food = null;
  }
  function nearestFood(o, cap) {
    var best = null, bd = 1e9;
    foods.forEach(function (fd) {
      if (fd.bites <= 0 || fd.eaters >= cap) return;
      var d = Math.abs(fd.x - o.x) + Math.abs(fd.y - o.y); if (d < bd) { bd = d; best = fd; }
    });
    return best;
  }
  sec.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("a,button,input,textarea,select,label,summary")) return;
    var r = sec.getBoundingClientRect(); dropFood(e.clientX - r.left, e.clientY - r.top);
  });

  function tick(now) {
    raf = 0; if (!visible) return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    // comida: cae despacio, se come entre varios
    foods.slice().forEach(function (fd) {
      fd.age += dt; fd.eaters = 0;
      var floor = H - 18; if (fd.y < floor) fd.y = Math.min(floor, fd.y + 18 * dt);
    });
    // peces
    fish.slice().forEach(function (f) {
      var t = now / 1000;
      if (f.state === "swim" && !f.leaving && f.linger && now > f.linger) f.leaving = true;
      if (f.state === "swim" && f.leaving === false && !f.food) {
        var nf = nearestFood(f, 5); if (nf) { f.food = nf; f.state = "chase"; }
      } else if (f.state === "swim" && !f.food && foods.length) {
        var nf2 = nearestFood(f, 5); if (nf2 && !f.leaving) { f.food = nf2; f.state = "chase"; }
      }
      if (f.state === "chase" && f.food) {
        var dx = f.food.x - f.x, dy = f.food.y - f.y, d = Math.hypot(dx, dy), sp = f.spd * 2.4 * dt;
        if (d < 14) { f.state = "eat"; f.eatT = 0; }
        else { f.x += dx / d * Math.min(sp, d); f.y += dy / d * Math.min(sp, d); if (Math.abs(dx) > 4) f.dir = dx > 0 ? 1 : -1; f.tilt = Math.max(-14, Math.min(14, dy / d * 14 * f.dir)); }
      } else if (f.state === "eat" && f.food) {
        f.food.eaters++; f.food.bites -= dt * 0.9; f.eatT += dt;
        f.x += Math.sin(t * 9 + f.ph) * 0.35; f.y += Math.cos(t * 7 + f.ph) * 0.25; f.tilt = 12 * f.dir;
        if (f.food.bites <= 0) removeFood(f.food);
      } else {
        f.state = "swim"; f.x += f.dir * f.spd * dt; f.base += (Math.random() - 0.5) * 0; f.y = f.base + Math.sin(t * 1.5 + f.ph) * 10; f.tilt *= 0.9;
        if (!f.leaving) {
          if (f.x > W - f.w * 0.4) f.dir = -1; else if (f.x < f.w * 0.4) f.dir = 1;
        } else if (f.x < -f.w * 1.6 || f.x > W + f.w * 1.6) { removeFish(f); return; }
      }
      place(f);
    });
    // pulpo
    if (oct) {
      var o = oct, t2 = now / 1000; o.t += dt;
      if (!o.food && foods.length) o.food = nearestFood(o, 3);
      if (o.food && o.food.bites > 0) {
        var ddx = o.food.x - o.x, ddy = o.food.y - 12 - o.y, dd = Math.hypot(ddx, ddy);
        if (dd < 20) { o.food.eaters++; o.food.bites -= dt * 0.5; if (o.food.bites <= 0) removeFood(o.food); }
        else { var s2 = 46 * dt; o.x += ddx / dd * Math.min(s2, dd); o.y += ddy / dd * Math.min(s2, dd); o.dir = ddx > 0 ? 1 : -1; }
      } else {
        o.food = null;
        if (o.t < o.life) { o.x += o.dir * 26 * dt; o.y = o.base + Math.sin(t2 * 0.9 + o.ph) * 22; if (o.x > W + o.w * 0.5) o.dir = -1; else if (o.x < -o.w * 0.5 && o.t > 2) o.dir = 1; }
        else { o.x += o.dir * 40 * dt; o.y -= 6 * dt; }
      }
      o.tilt = Math.sin(t2 * 0.9 + o.ph) * 4; place(o);
      if (o.t > o.life && (o.x < -o.w * 1.2 || o.x > W + o.w * 1.2)) { if (o.el.parentNode) o.el.parentNode.removeChild(o.el); oct = null; nextOct = now + rnd(30000, 50000); }
    } else if (now > nextOct) { spawnOct(); }
    // nuevos peces: ambientales cada tanto; con comida, se arma un cardumen
    var target = Math.min(14, foods.length ? 2 + foods.length * 2 : 0);
    if (fish.length < target && now > nextSwarm) { spawnFish(false).linger = performance.now() + 20000; nextSwarm = now + 260; }
    if (!foods.length && fish.length < 3 && now > nextAmb) { spawnFish(true); nextAmb = now + rnd(5000, 10000); }
    if (fish.length || foods.length || oct || true) raf = requestAnimationFrame(tick);
  }
  function arranca() {
    var n = performance.now();
    if (firstSeen) { firstSeen = false; nextAmb = n + 1500; nextOct = n + 9000; }
    if (!raf) { last = n; raf = requestAnimationFrame(tick); }
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible) arranca(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: 0.05 }).observe(sec);
  }
})();
