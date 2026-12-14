(function () {
  // Arena de playa con física simple. Granos finos pegados a la página (no vuelven a ningún lugar "de origen").
  // - El dedo o el cursor barren: empujan los granos y los apilan.
  // - Los montoncitos se derrumban hacia un costado y los huecos se rellenan con arena de alrededor.
  // - De vez en cuando pasa una ráfaga de viento que renueva la arena: corre granos hacia un lado, y los que salen por un borde entran por el otro.
  // Rendimiento (pensado para el celular): la arena quieta es una imagen de fondo de cada sección clara, así que el scroll
  // no cuesta nada. Solo mientras hay granos moviéndose se muestra un lienzo encima, y solo en la sección que se ve.
  // La arena queda detrás del contenido, así que nunca tapa fotos, botones ni tarjetas.
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var CLARAS = "section.crema, section.crema2";
  var CELL = 12, YMAX = 120;
  var CFG = Object.assign({ push: 0.6, R: 70, wind: true, gustEvery: 14000 }, window.ARENA || {});
  var small = Math.min(innerWidth, innerHeight) < 700;
  var TONES = ["rgba(20,35,63,.30)", "rgba(20,35,63,.18)", "rgba(150,98,30,.32)"];
  var st = document.createElement("style");
  st.textContent = "canvas.arena{position:absolute;left:0;top:0;pointer-events:none;z-index:0;display:none}" +
    "section.crema>.wrap,section.crema2>.wrap{position:relative;z-index:1}";
  document.head.appendChild(st);

  var secs = [], W, H, N, x, y, y0, vx, vy, k, tone, cols, rows, cnt;
  var running = false, px = null, py = null, pvx = 0, pvy = 0;
  var activeUntil = 0, gust = null, zona = null;

  function build() {
    W = document.documentElement.clientWidth; H = innerHeight;
    var els = document.querySelectorAll(CLARAS), total = 0, i, s;
    secs.forEach(function (o) { o.c.remove(); o.el.style.backgroundImage = o.el.style.backgroundSize = o.el.style.backgroundRepeat = o.el.style.backgroundPosition = ""; if (o.url) URL.revokeObjectURL(o.url); });
    secs = [];
    for (s = 0; s < els.length; s++) {
      var el = els[s], b = el.getBoundingClientRect(), top = b.top + scrollY, h = Math.round(b.height);
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      var c = document.createElement("canvas"); c.className = "arena"; c.setAttribute("aria-hidden", "true");
      c.width = W; c.height = h; c.style.width = W + "px"; c.style.height = h + "px";
      el.insertBefore(c, el.firstChild);
      var n = Math.round(W * h * (small ? 0.009 : 0.0075));
      var cs = getComputedStyle(el);
      secs.push({ el: el, c: c, g: c.getContext("2d"), top: top, h: h, a: total, b: total + n, dirty: true, live: false, gen: 0, url: null,
        bg: [cs.backgroundImage, cs.backgroundSize, cs.backgroundRepeat, cs.backgroundPosition] });
      total += n;
    }
    N = total;
    x = new Float32Array(N); y = new Float32Array(N); y0 = new Float32Array(N); vx = new Float32Array(N); vy = new Float32Array(N);
    k = new Float32Array(N); tone = new Uint8Array(N);
    secs.forEach(function (o) {
      // ordenados por altura dentro de la sección
      var n = o.b - o.a, tmp = new Float32Array(n);
      for (var j = 0; j < n; j++) tmp[j] = Math.random() * o.h;
      tmp.sort();
      for (j = 0; j < n; j++) {
        var q = o.a + j; y[q] = y0[q] = o.top + tmp[j]; x[q] = Math.random() * W;
        k[q] = 0.4 + Math.random() * 1.1; // cada grano pesa distinto
        var r = Math.random(); tone[q] = r < 0.55 ? 0 : r < 0.8 ? 1 : 2;
      }
    });
    cols = Math.ceil(W / CELL) + 2; rows = Math.ceil(H / CELL) + 2; cnt = new Uint8Array(cols * rows);
    secs.forEach(function (o) { draw(o); o.c.style.display = "block"; o.live = true; freeze(o); });
  }
  // Lienzo visible solo mientras la arena se mueve
  function live(o) {
    if (o.live) return; o.live = true; o.gen++;
    o.c.style.display = "block";
    o.el.style.backgroundImage = o.el.style.backgroundSize = o.el.style.backgroundRepeat = o.el.style.backgroundPosition = "";
  }
  // Cuando se queda quieta, la arena pasa a ser una imagen de fondo y el lienzo se esconde
  // (si el navegador no deja usar la imagen, el lienzo simplemente queda visible)
  function freeze(o) {
    var gen = ++o.gen;
    o.c.toBlob(function (blob) {
      if (!blob || gen !== o.gen) return;
      var url = URL.createObjectURL(blob);
      usar(o, gen, url, function () { URL.revokeObjectURL(url); if (gen === o.gen) usar(o, gen, o.c.toDataURL(), null); });
    });
  }
  function usar(o, gen, url, siFalla) {
      var img = new Image();
      img.onerror = function () { if (siFalla) siFalla(); };
      img.onload = function () {
        if (gen !== o.gen) { if (url.indexOf("blob:") === 0) URL.revokeObjectURL(url); return; }
        var b = o.bg, none = !b[0] || b[0] === "none";
        o.el.style.backgroundImage = 'url("' + url + '")' + (none ? "" : ", " + b[0]);
        o.el.style.backgroundSize = W + "px " + o.h + "px" + (none ? "" : ", " + b[1]);
        o.el.style.backgroundRepeat = "no-repeat" + (none ? "" : ", " + b[2]);
        o.el.style.backgroundPosition = "0 0" + (none ? "" : ", " + b[3]);
        o.c.style.display = "none"; o.live = false;
        if (o.url) URL.revokeObjectURL(o.url); o.url = url.indexOf("blob:") === 0 ? url : null;
      };
      img.src = url;
  }
  function visibles() {
    var sy = scrollY, out = [];
    for (var s = 0; s < secs.length; s++) if (secs[s].top + secs[s].h > sy && secs[s].top < sy + H) out.push(secs[s]);
    return out;
  }
  function draw(o) {
    var g = o.g, top = o.top;
    g.clearRect(0, 0, W, o.h);
    for (var t = 0; t < 3; t++) {
      g.fillStyle = TONES[t];
      for (var i = o.a; i < o.b; i++) if (tone[i] === t) g.fillRect(x[i] | 0, (y[i] - top) | 0, 1, 1);
    }
    o.dirty = false;
  }
  // primer grano de la sección con y0 >= v (los granos están ordenados por altura de origen)
  function desde(o, v) { var lo = o.a, hi = o.b; while (lo < hi) { var m = (lo + hi) >> 1; if (y0[m] < v) lo = m + 1; else hi = m; } return lo; }
  // redibuja solo una franja de la sección (lo que se ve, con margen)
  function drawBand(o, t0, t1) {
    var g = o.g, top = o.top, a = Math.max(0, t0 - top) | 0, b = Math.min(o.h, t1 - top + 1) | 0;
    if (b <= a) return;
    g.clearRect(0, a, W, b - a);
    g.save(); g.beginPath(); g.rect(0, a, W, b - a); g.clip();
    var i0 = desde(o, t0 - YMAX - 1), i1 = desde(o, t1 + YMAX + 1);
    for (var t = 0; t < 3; t++) {
      g.fillStyle = TONES[t];
      for (var i = i0; i < i1; i++) if (tone[i] === t) g.fillRect(x[i] | 0, (y[i] - top) | 0, 1, 1);
    }
    g.restore();
  }
  function cap(v, m) { return v > m ? m : v < -m ? -m : v; }

  function step() {
    var now = performance.now(), sy = scrollY, vis = visibles(), moving = false, ie;
    var R = small ? CFG.R * 0.8 : CFG.R, R2 = R * R, speed = Math.sqrt(pvx * pvx + pvy * pvy);
    var gx = px, gy = py === null ? null : py + sy;
    var calma = Math.max(0, Math.min(1, (activeUntil - now) / 2500)), relax = calma > 0 || gust, i, s;
    if (calma === 0) zona = null;
    // mapa de densidad de lo que se ve, para que la arena sepa dónde hay montoncitos y dónde huecos
    var nvis = 0;
    if (relax) {
      cnt.fill(0);
      for (s = 0; s < vis.length; s++) for (i = desde(vis[s], sy - YMAX), ie = desde(vis[s], sy + H + YMAX); i < ie; i++) {
        var cy0 = ((y[i] - sy) / CELL) | 0, cx0 = (x[i] / CELL) | 0;
        if (cy0 >= 0 && cy0 < rows && cx0 >= 0 && cx0 < cols) { nvis++; if (cnt[cy0 * cols + cx0] < 255) cnt[cy0 * cols + cx0]++; }
      }
    }
    var gd = 0, gf = 0, avg = 0;
    if (relax) {
      var visH = 0; for (s = 0; s < vis.length; s++) visH += Math.min(vis[s].top + vis[s].h, sy + H) - Math.max(vis[s].top, sy);
      avg = visH > 0 ? nvis / ((W / CELL) * (visH / CELL)) * 0.9 : 0;
    }
    var hThr = Math.max(5, avg * 3);
    if (gust) {
      var gt = (now - gust.t0) / gust.dur;
      if (gt >= 1) { gust = null; } else { gd = gust.dir; gf = Math.sin(Math.PI * gt); }
    }
    for (s = 0; s < vis.length; s++) {
      var o = vis[s], lo = o.top, hi = o.top + o.h, moved = false;
      // solo se calculan los granos de lo que se ve (más un margen)
      for (i = desde(o, sy - YMAX), ie = desde(o, sy + H + YMAX); i < ie; i++) {
        // 1. barrido del dedo / cursor
        if (gx !== null && speed > 0.5) {
          var dx = x[i] - gx, dy = y[i] - gy, d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            var w = (1 - Math.sqrt(d2) / R) * k[i];
            vx[i] += pvx * CFG.push * w + (Math.random() - 0.5) * speed * CFG.push * 0.75 * w;
            vy[i] += pvy * CFG.push * w + (Math.random() - 0.5) * speed * CFG.push * 0.75 * w;
          }
        }
        if (relax) {
          var cx = (x[i] / CELL) | 0, cy = ((y[i] - sy) / CELL) | 0;
          if (cx > 0 && cx < cols - 1 && cy > 0 && cy < rows - 1) {
            var idx = cy * cols + cx, here = cnt[idx];
            // 2. gravedad de la arena: solo los granos que están amontonados se corren hacia donde hay menos
            var ddx = cnt[idx + 1] - cnt[idx - 1], ddy = cnt[idx + cols] - cnt[idx - cols], exceso = here - avg;
            var enZona = zona && x[i] > zona[0] && x[i] < zona[1] && y[i] > zona[2] && y[i] < zona[3];
            if (enZona && exceso > 1.2) {
              var fz = calma * 0.09 * k[i];
              vx[i] -= ddx * fz; vy[i] -= ddy * fz * 0.6;
            }
            // 3. un montoncito alto se derrumba hacia un costado (el del viento, o uno fijo por grano si no hay)
            if (here >= hThr && (enZona || gust)) vx[i] += (gd || ((i * 0.6180339) % 1 < 0.5 ? -1 : 1)) * 0.18 * k[i] * Math.min(3, here - hThr + 1) * (enZona ? calma : 0.5 * gf);
          }
          // 4. la ráfaga: mueve algunos granos hacia un lado, cada uno distinto, una sola vez
          if (gd && (i * 0.7548777) % 1 < 0.08 && Math.random() < 0.006 * gf) { vx[i] += gd * (0.5 + Math.random() * 1.3) * k[i]; }
        }
        if (vx[i] !== 0 || vy[i] !== 0) {
          x[i] += vx[i]; y[i] += vy[i]; moved = true;
          var f = 0.72 + 0.08 * (k[i] / 1.5); vx[i] *= f; vy[i] *= f;
          var ymax = Math.min(y0[i] + YMAX, hi - 1), ymin = Math.max(y0[i] - YMAX, lo);
          if (y[i] > ymax) { y[i] = ymax; vy[i] = 0; } else if (y[i] < ymin) { y[i] = ymin; vy[i] = 0; }
          if (x[i] < 0) x[i] += W; else if (x[i] >= W) x[i] -= W; // lo que sale por un borde entra por el otro: la arena se renueva
          if (Math.abs(vx[i]) < 0.02 && Math.abs(vy[i]) < 0.02) { vx[i] = vy[i] = 0; } else moving = true;
        }
      }
      if (moved || o.dirty) { if (!o.live) { draw(o); live(o); } else drawBand(o, sy - 2 * YMAX, sy + H + 2 * YMAX); o.moved = true; }
    }
    pvx *= 0.6; pvy *= 0.6;
    if (moving || speed > 0.5 || relax) requestAnimationFrame(step);
    else { running = false; secs.forEach(function (o) { if (o.moved) { o.moved = false; freeze(o); } }); }
  }
  function kick() { if (reduce) return; if (!running) { running = true; requestAnimationFrame(step); } }
  function enArena(cy) { var py2 = cy + scrollY; for (var s = 0; s < secs.length; s++) if (py2 > secs[s].top - 80 && py2 < secs[s].top + secs[s].h + 80) return true; return false; }
  function newGust() { if (!document.hidden && visibles().length) { gust = { t0: performance.now(), dur: 3600, dir: Math.random() < 0.5 ? -1 : 1 }; kick(); } }
  function scheduleGust() {
    if (reduce || !CFG.wind) return;
    setTimeout(function () { newGust(); scheduleGust(); }, CFG.gustEvery * (0.7 + Math.random() * 0.8));
  }
  addEventListener("pointermove", function (e) {
    if (!enArena(e.clientY)) { px = py = null; return; } // fuera de la arena no se calcula nada
    if (px !== null) { pvx = cap(e.clientX - px, 30); pvy = cap(e.clientY - py, 30); }
    px = e.clientX; py = e.clientY; activeUntil = performance.now() + 5500;
    var zx = e.clientX, zy = e.clientY + scrollY, m = 160;
    if (!zona) zona = [zx - m, zx + m, zy - m, zy + m]; else { zona[0] = Math.min(zona[0], zx - m); zona[1] = Math.max(zona[1], zx + m); zona[2] = Math.min(zona[2], zy - m); zona[3] = Math.max(zona[3], zy + m); }
    kick();
  }, { passive: true });
  function away() { px = py = null; pvx = pvy = 0; }
  addEventListener("pointercancel", away, { passive: true });
  addEventListener("pointerup", function (e) { if (e.pointerType === "touch") away(); }, { passive: true });
  document.addEventListener("mouseleave", away);
  var t; addEventListener("resize", function () {
    clearTimeout(t); t = setTimeout(function () {
      if (Math.abs(document.documentElement.clientWidth - W) > 40) build();
      else { H = innerHeight; rows = Math.ceil(H / CELL) + 2; cnt = new Uint8Array(cols * rows); }
    }, 250);
  });
  build(); addEventListener("load", build);
  setTimeout(function () { if (!reduce && CFG.wind) newGust(); scheduleGust(); }, 4000);
})();
