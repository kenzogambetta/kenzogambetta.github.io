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
  // Mar en toda la sección final: peces por atrás y migas de comida que caen con el clic.
  // Cada clic suelta de 2 a 5 migas que se hunden despacio; los peces las agarran en el agua. Solo se animan transform y opacity; pausa cuando no se ve.
  var sec = document.getElementById("mar-zona"), capa = document.getElementById("mar");
  if (!sec || !capa) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var hint = document.getElementById("mar-hint");
  var W = 0, H = 0, visible = false, raf = 0, last = 0, nextAmb = 0, nextSwarm = 0, firstSeen = true;
  var fish = [], foods = [];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var surf = 46, nextJump = 0;
  function size() { W = sec.clientWidth; H = sec.clientHeight; var o = document.querySelector("#contacto .ola"); surf = o ? o.offsetHeight : 46; }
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
    var f = { el: el, w: w, dir: dir, x: dir > 0 ? -w : W + w, y: rnd(H * 0.1, H * 0.92), base: 0, spd: rnd(20, 40), ph: ph,
              leaving: !!ambient, linger: 0, food: null, state: "swim", eatT: 0, tilt: 0 };
    f.base = f.y; fish.push(f); place(f); return f;
  }
  function removeFish(f) { if (f.el.parentNode) f.el.parentNode.removeChild(f.el); fish.splice(fish.indexOf(f), 1); }
  var TONOS = ["#F3B56B", "#D98E4A", "#E9CFA0", "#C97F3F"];
  function splash(x) {
    var aro = document.createElement("i"); aro.className = "mar-aro"; aro.style.transform = "translate(" + x.toFixed(0) + "px," + surf + "px)"; capa.appendChild(aro);
    var a = aro.animate([{ transform: "translate(" + x.toFixed(0) + "px," + surf + "px) scale(.3,.3)", opacity: .9 }, { transform: "translate(" + x.toFixed(0) + "px," + surf + "px) scale(1.5,1.2)", opacity: 0 }], { duration: 750, easing: "ease-out" });
    a.onfinish = function () { if (aro.parentNode) aro.parentNode.removeChild(aro); };
    for (var i = 0; i < 9; i++) {
      var g = document.createElement("i"); g.className = "mar-gota"; capa.appendChild(g);
      var ang = -Math.PI / 2 + (i - 4) * 0.28 + rnd(-0.1, 0.1), v = rnd(34, 78), dx = Math.cos(ang) * v, up = Math.sin(ang) * v;
      var tx = x + dx * 0.9, a2 = g.animate([
        { transform: "translate(" + x.toFixed(0) + "px," + surf + "px)", opacity: 1 },
        { transform: "translate(" + (x + dx * 0.55).toFixed(0) + "px," + (surf + up).toFixed(0) + "px)", opacity: 1, offset: 0.45 },
        { transform: "translate(" + tx.toFixed(0) + "px," + (surf + 8).toFixed(0) + "px) scale(.5)", opacity: 0 }], { duration: rnd(520, 760), easing: "ease-out" });
      a2.onfinish = (function (el) { return function () { if (el.parentNode) el.parentNode.removeChild(el); }; })(g);
    }
  }
  function jump(x) {
    var f = spawnFish(true); f.state = "jump"; f.leaving = true; f.dir = Math.random() < 0.5 ? 1 : -1; f.x = x; f.y = surf + 72; f.vy = -Math.sqrt(2 * 520 * 130); f.under = true; f.el.classList.add("salta");
    f.w2 = f.w; place(f);
  }
  function dropFood(x, y) {
    if (y < surf + 90 && performance.now() > nextJump && Math.random() < 0.6) { nextJump = performance.now() + 22000; setTimeout(function () { jump(x); }, 350); }
    var n = 2 + Math.floor(Math.random() * 4);
    for (var i = 0; i < n; i++) {
      var s = rnd(2, 3.6), el = document.createElement("i"); el.className = "mar-comida";
      el.style.width = el.style.height = s.toFixed(1) + "px"; el.style.margin = (-s / 2).toFixed(1) + "px 0 0 " + (-s / 2).toFixed(1) + "px";
      el.style.background = TONOS[Math.floor(Math.random() * TONOS.length)];
      capa.appendChild(el);
      var fd = { el: el, x: x + rnd(-16, 16), y: y + rnd(-8, 8), vy: rnd(26, 46), vx: rnd(-5, 5), ph: rnd(0, 6.28), claim: null };
      el.style.transform = "translate3d(" + fd.x.toFixed(1) + "px," + fd.y.toFixed(1) + "px,0)"; foods.push(fd);
    }
    if (hint) hint.classList.add("ya");
    if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function removeFood(fd) {
    if (fd.el.parentNode) fd.el.parentNode.removeChild(fd.el); var i = foods.indexOf(fd); if (i >= 0) foods.splice(i, 1);
    fish.forEach(function (f) { if (f.food === fd) { f.food = null; if (f.state === "chase") { f.state = "swim"; f.base = f.y; } } });
  }
  function nearestFood(o) {
    var best = null, bd = 1e9;
    foods.forEach(function (fd) {
      if (fd.claim && fd.claim !== o && fd.claim.food === fd) return;
      var d = Math.abs(fd.x - o.x) + Math.abs(fd.y - o.y); if (d < bd) { bd = d; best = fd; }
    });
    if (best) best.claim = o;
    return best;
  }
  sec.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("a,button,input,textarea,select,label,summary")) return;
    var r = sec.getBoundingClientRect(); dropFood(e.clientX - r.left, e.clientY - r.top);
  });

  function tick(now) {
    raf = 0; if (!visible) return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    // migas: se hunden despacio, con un leve vaivén; si llegan al fondo, desaparecen
    foods.slice().forEach(function (fd) {
      fd.y += fd.vy * dt; fd.x += (fd.vx + Math.sin(now / 700 + fd.ph) * 6) * dt;
      if (fd.y > H + 8) { removeFood(fd); return; }
      fd.el.style.transform = "translate3d(" + fd.x.toFixed(1) + "px," + fd.y.toFixed(1) + "px,0)";
    });
    // peces
    fish.slice().forEach(function (f) {
      var t = now / 1000;
      if (f.state === "swim" && !f.leaving && f.linger && now > f.linger) f.leaving = true;
      if (f.state === "swim" && !f.food && foods.length && !f.leaving) { var nf = nearestFood(f); if (nf) { f.food = nf; f.state = "chase"; } }
      if (f.state === "jump") {
        f.vy += 520 * dt; var py = f.y; f.y += f.vy * dt; f.x += f.dir * 60 * dt;
        if (py > surf && f.y <= surf) splash(f.x); else if (py <= surf && f.y > surf) splash(f.x);
        f.tilt = Math.max(-55, Math.min(55, f.vy / 400 * 55)) * f.dir;
        if (f.y > surf + 80 && f.vy > 0) { f.state = "swim"; f.base = f.y; f.tilt = 0; f.el.classList.remove("salta"); }
        place(f); return;
      }
      if (f.state === "chase" && f.food) {
        var dx = f.food.x - f.x, dy = f.food.y - f.y, d = Math.hypot(dx, dy), sp = f.spd * 2.2 * dt;
        if (d < 12) { var cf = f.food; f.food = null; removeFood(cf); f.state = "eat"; f.eatT = 0; f.linger = now + rnd(5000, 9000); }
        else { f.x += dx / d * Math.min(sp, d); f.y += dy / d * Math.min(sp, d); if (Math.abs(dx) > 4) f.dir = dx > 0 ? 1 : -1; f.tilt = Math.max(-16, Math.min(16, dy / d * 16 * f.dir)); }
      } else if (f.state === "eat") {
        f.eatT += dt; f.tilt = 10 * f.dir; f.x += Math.sin(now / 70) * 0.3;
        if (f.eatT > 0.35) { f.state = "swim"; f.base = f.y; }
      } else {
        f.state = "swim"; f.x += f.dir * f.spd * dt; f.y = f.base + Math.sin(now / 1000 * 1.5 + f.ph) * 10; f.tilt *= 0.9;
        if (!f.leaving) {
          if (f.x > W - f.w * 0.4) f.dir = -1; else if (f.x < f.w * 0.4) f.dir = 1;
        } else if (f.x < -f.w * 1.6 || f.x > W + f.w * 1.6) { removeFish(f); return; }
      }
      place(f);
    });
    // nuevos peces: ambientales cada tanto; con comida, se arma un cardumen
    var target = Math.min(12, foods.length ? 1 + Math.ceil(foods.length * 0.8) : 0);
    if (fish.length < target && now > nextSwarm) { spawnFish(false).linger = performance.now() + 20000; nextSwarm = now + 260; }
    if (!foods.length && fish.length < 3 && now > nextAmb) { spawnFish(true); nextAmb = now + rnd(5000, 10000); }
    raf = requestAnimationFrame(tick);
  }
  function arranca() {
    var n = performance.now();
    if (firstSeen) { firstSeen = false; nextAmb = n + 1500; }
    if (!raf) { last = n; raf = requestAnimationFrame(tick); }
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible) arranca(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: 0.05 }).observe(sec);
  }
})();

(function () {
  // Arena real sobre las tarjetas de "Capaz esto te resuena": un manto denso de granos que se desmorona
  // de arriba hacia abajo; cada grano cae con gravedad y sale por el borde de abajo. Solo corre unos segundos.
  var tiles = document.querySelectorAll(".bento .tile");
  if (!tiles.length) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var TONOS = ["#E9D9B0", "#DCC796", "#CDB47F", "#F2E6C8", "#BFA36C"];
  var PESOS = [0.32, 0.28, 0.16, 0.14, 0.10];
  function tono() { var r = Math.random(), a = 0; for (var i = 0; i < PESOS.length; i++) { a += PESOS[i]; if (r < a) return i; } return 0; }
  function textura(w, h, g) {
    var c = document.createElement("canvas"); c.width = w; c.height = h; var x = c.getContext("2d");
    x.fillStyle = TONOS[0]; x.fillRect(0, 0, w, h);
    for (var n = 0; n < (w * h) / (g * g) * 0.9; n++) { x.fillStyle = TONOS[tono()]; x.fillRect(Math.random() * w | 0, Math.random() * h | 0, g, g); }
    return c;
  }
  function cubrir(tile, delay) {
    var dpr = Math.min(1.5, window.devicePixelRatio || 1);
    var W = tile.clientWidth, H = tile.clientHeight;
    var cv = document.createElement("canvas"); cv.className = "arena-cv"; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    tile.appendChild(cv); tile.classList.add("arena-lista");
    var ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
    var G = 2, tex = textura(Math.ceil(W), Math.ceil(H), G);
    // frente irregular: la arena no se va en línea recta
    var cols = Math.ceil(W / G), off = new Float32Array(cols), ph1 = Math.random() * 6, ph2 = Math.random() * 6;
    for (var i = 0; i < cols; i++) { var x = i * G; off[i] = Math.sin(x / 47 + ph1) * 14 + Math.sin(x / 13 + ph2) * 5 + Math.random() * 3; }
    var front = new Float32Array(cols).fill(-40), xs = [], ys = [], vx = [], vy = [], ts = [];
    var T = 2200, t0 = 0, last = 0;
    function draw() {
      ctx.clearRect(0, 0, W, H);
      // manto quieto: debajo del frente
      ctx.save(); ctx.beginPath(); ctx.moveTo(0, H);
      for (var i = 0; i < cols; i++) ctx.lineTo(i * G, Math.max(0, front[i]));
      ctx.lineTo(W, Math.max(0, front[cols - 1])); ctx.lineTo(W, H); ctx.closePath(); ctx.clip();
      ctx.drawImage(tex, 0, 0, W, H);
      // borde del manto un poco más oscuro, como arena húmeda que se rompe
      ctx.fillStyle = "rgba(120,90,45,.18)";
      for (var k = 0; k < cols; k++) ctx.fillRect(k * G, front[k], G, 3);
      ctx.restore();
      // granos en el aire, agrupados por color
      for (var c = 0; c < TONOS.length; c++) {
        ctx.fillStyle = TONOS[c];
        for (var p = 0; p < xs.length; p++) if (ts[p] === c) ctx.fillRect(xs[p], ys[p], G, G);
      }
    }
    function step(now) {
      if (!t0) { t0 = now; last = now; }
      var dt = Math.min(0.04, (now - last) / 1000); last = now;
      var u = Math.min(1, (now - t0) / T), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      var base = -30 + e * (H + 60);
      for (var i = 0; i < cols; i++) {
        var nf = base + off[i];
        if (nf > front[i]) {
          for (var y = Math.max(0, front[i]); y < Math.min(H, nf); y += G) {
            if (Math.random() < 0.55) { xs.push(i * G + (Math.random() - 0.5)); ys.push(y); vx.push((Math.random() - 0.5) * 22); vy.push(Math.random() * 40); ts.push(tono()); }
          }
          front[i] = nf;
        }
      }
      var n = 0;
      for (var p = 0; p < xs.length; p++) {
        vy[p] += 1500 * dt; ys[p] += vy[p] * dt; xs[p] += vx[p] * dt;
        if (ys[p] < H + 4) { xs[n] = xs[p]; ys[n] = ys[p]; vx[n] = vx[p]; vy[n] = vy[p]; ts[n] = ts[p]; n++; }
      }
      xs.length = ys.length = vx.length = vy.length = ts.length = n;
      draw();
      if (u < 1 || n) requestAnimationFrame(step); else if (cv.parentNode) cv.parentNode.removeChild(cv);
    }
    draw();
    setTimeout(function () { requestAnimationFrame(step); }, delay);
  }
  var bt = document.querySelector(".bento");
  if (!("IntersectionObserver" in window)) { tiles.forEach(function (t) { t.classList.add("arena-lista"); }); return; }
  var io = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return; io.disconnect();
    tiles.forEach(function (t, i) { cubrir(t, 250 + i * 260); });
  }, { threshold: 0.25 });
  io.observe(bt);
})();
