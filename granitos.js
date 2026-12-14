(function () {
  // Arena de playa con física simple. Granos finos pegados a la página (no vuelven a ningún lugar "de origen").
  // - El dedo o el cursor barren: empujan los granos y los apilan.
  // - Los montoncitos se derrumban hacia un costado y los huecos se rellenan con arena de alrededor.
  // - De vez en cuando pasa una ráfaga de viento que renueva la arena: corre granos hacia un lado, y los que salen por un borde entran por el otro.
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var c = document.createElement("canvas");
  c.setAttribute("aria-hidden", "true");
  c.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50;mix-blend-mode:multiply";
  document.body.appendChild(c);
  var g = c.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2);
  var CELL = 12, BAND = 200, YMAX = 120;
  var CFG = Object.assign({ push: 0.6, R: 70, wind: true, gustEvery: 14000 }, window.ARENA || {});
  var W, H, N, x, y, y0, vx, vy, k, tone, bands, cols, rows, cnt;
  var running = false, px = null, py = null, pvx = 0, pvy = 0, lastSY = scrollY;
  var activeUntil = 0, gust = null, nextGust = 0, zona = null;
  var small = Math.min(innerWidth, innerHeight) < 700;
  var TONES = ["rgba(20,35,63,.30)", "rgba(20,35,63,.18)", "rgba(150,98,30,.32)"];

  function build() {
    W = innerWidth; H = innerHeight;
    var DH = document.documentElement.scrollHeight;
    c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    N = Math.round(W * DH * (small ? 0.009 : 0.0075));
    x = new Float32Array(N); y = new Float32Array(N); y0 = new Float32Array(N); vx = new Float32Array(N); vy = new Float32Array(N);
    k = new Float32Array(N); tone = new Uint8Array(N);
    var nb = Math.ceil(DH / BAND) + 1, counts = new Uint32Array(nb), tmpY = new Float32Array(N);
    for (var i = 0; i < N; i++) { tmpY[i] = Math.random() * DH; counts[(tmpY[i] / BAND) | 0]++; }
    bands = new Uint32Array(nb + 1);
    for (var b = 0; b < nb; b++) bands[b + 1] = bands[b] + counts[b];
    var fill = bands.slice(0, nb);
    for (i = 0; i < N; i++) {
      var j = fill[(tmpY[i] / BAND) | 0]++;
      y[j] = y0[j] = tmpY[i]; x[j] = Math.random() * W;
      k[j] = 0.4 + Math.random() * 1.1; // cada grano pesa distinto
      var r = Math.random(); tone[j] = r < 0.55 ? 0 : r < 0.8 ? 1 : 2;
    }
    cols = Math.ceil(W / CELL) + 2; rows = Math.ceil(H / CELL) + 2; cnt = new Uint8Array(cols * rows);
    draw();
  }
  function range(top, bottom) {
    var b0 = Math.max(0, ((top / BAND) | 0) - 1), b1 = Math.min(bands.length - 1, ((bottom / BAND) | 0) + 2);
    return [bands[b0], bands[b1]];
  }
  var LIBRE = ".foto .img, .top .barra, .btn, .sello, .movil, .chip, .tile, .panel, .ig a";
  function huecos() {
    var out = [], els = document.querySelectorAll(LIBRE);
    for (var n = 0; n < els.length; n++) {
      var b = els[n].getBoundingClientRect();
      if (b.bottom > 0 && b.top < H && b.width > 0) out.push(b.left, b.top, b.right, b.bottom);
    }
    return out;
  }
  // La arena solo se ve sobre las secciones claras (fondo crema/blanco), no sobre el azul, el amarillo ni lo oscuro.
  var CLARAS = "section.crema, section.crema2";
  function claras() {
    var out = [], els = document.querySelectorAll(CLARAS);
    for (var n = 0; n < els.length; n++) { var b = els[n].getBoundingClientRect(); if (b.bottom > 0 && b.top < H) out.push(b); }
    return out;
  }
  function draw() {
    var sy = scrollY, r = range(sy, sy + H), hq = huecos(), nh = hq.length, cl = claras();
    g.clearRect(0, 0, W, H);
    g.save(); g.beginPath();
    for (var z = 0; z < cl.length; z++) g.rect(0, cl[z].top, W, cl[z].height);
    g.clip();
    for (var t = 0; t < 3; t++) {
      g.fillStyle = TONES[t];
      for (var i = r[0]; i < r[1]; i++) if (tone[i] === t) {
        var yy = y[i] - sy, xx = x[i]; if (yy <= -2 || yy >= H) continue;
        var tapado = false;
        for (var q = 0; q < nh; q += 4) if (xx > hq[q] && xx < hq[q + 2] && yy > hq[q + 1] && yy < hq[q + 3]) { tapado = true; break; }
        if (!tapado) g.fillRect(xx, yy, 1, 1);
      }
    }
    g.restore();
  }
  function cap(v, m) { return v > m ? m : v < -m ? -m : v; }

  function step() {
    var now = performance.now(), sy = scrollY, r = range(sy, sy + H), moving = false;
    var R = small ? CFG.R * 0.8 : CFG.R, R2 = R * R, speed = Math.sqrt(pvx * pvx + pvy * pvy);
    var gx = px, gy = py === null ? null : py + sy;
    var calma = Math.max(0, Math.min(1, (activeUntil - now) / 2500)), relax = calma > 0 || gust, i;
    if (calma === 0) zona = null;
    // mapa de densidad de lo que se ve, para que la arena sepa dónde hay montoncitos y dónde huecos
    if (relax) {
      cnt.fill(0);
      for (i = r[0]; i < r[1]; i++) {
        var cy0 = ((y[i] - sy) / CELL) | 0, cx0 = (x[i] / CELL) | 0;
        if (cy0 >= 0 && cy0 < rows && cx0 >= 0 && cx0 < cols && cnt[cy0 * cols + cx0] < 255) cnt[cy0 * cols + cx0]++;
      }
    }
    var gd = 0, gf = 0, avg = 0;
    if (relax) { avg = (r[1] - r[0]) / (cols * rows) * 0.9; }
    var hThr = Math.max(5, avg * 3);
    if (gust) {
      var gt = (now - gust.t0) / gust.dur;
      if (gt >= 1) { gust = null; } else { gd = gust.dir; gf = Math.sin(Math.PI * gt); }
    }
    for (i = r[0]; i < r[1]; i++) {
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
        // 4. la ráfaga: mueve algunos granos hacia un lado, cada uno distinto
        if (gd && (i * 0.7548777) % 1 < 0.08 && Math.random() < 0.006 * gf) { vx[i] += gd * (0.5 + Math.random() * 1.3) * k[i]; } // solo algunos granos, y cada uno se corre una vez
      }
      if (vx[i] !== 0 || vy[i] !== 0) {
        x[i] += vx[i]; y[i] += vy[i];
        var f = 0.72 + 0.08 * (k[i] / 1.5); vx[i] *= f; vy[i] *= f;
        if (y[i] > y0[i] + YMAX) { y[i] = y0[i] + YMAX; vy[i] = 0; } else if (y[i] < y0[i] - YMAX) { y[i] = y0[i] - YMAX; vy[i] = 0; }
        if (x[i] < 0) x[i] += W; else if (x[i] >= W) x[i] -= W; // lo que sale por un borde entra por el otro: la arena se renueva
        if (Math.abs(vx[i]) < 0.02 && Math.abs(vy[i]) < 0.02) { vx[i] = vy[i] = 0; } else moving = true;
      }
    }
    pvx *= 0.6; pvy *= 0.6;
    draw();
    if (moving || speed > 0.5 || relax) requestAnimationFrame(step); else running = false;
  }
  function kick() { if (reduce) return; if (!running) { running = true; requestAnimationFrame(step); } }
  function scheduleGust() {
    if (reduce || !CFG.wind) return;
    setTimeout(function () {
      if (!document.hidden) { gust = { t0: performance.now(), dur: 3600, dir: Math.random() < 0.5 ? -1 : 1 }; kick(); }
      scheduleGust();
    }, CFG.gustEvery * (0.7 + Math.random() * 0.8));
  }
  addEventListener("pointermove", function (e) {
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
  addEventListener("scroll", function () {
    var d = cap(scrollY - lastSY, 80); lastSY = scrollY;
    if (!reduce && Math.abs(d) > 2) {
      var rr = range(scrollY, scrollY + H), a = Math.abs(d) * 0.012;
      for (var i = rr[0]; i < rr[1]; i++) if (Math.random() < 0.05) { vx[i] += (Math.random() - 0.5) * a * k[i]; vy[i] += (d > 0 ? 1 : -1) * Math.random() * a * k[i] * 0.6; }
    }
    if (running) return; if (reduce) { draw(); return; } kick();
  }, { passive: true });
  var t; addEventListener("resize", function () { clearTimeout(t); t = setTimeout(function () { if (Math.abs(innerWidth - W) > 40) build(); else { H = innerHeight; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); rows = Math.ceil(H / CELL) + 2; cnt = new Uint8Array(cols * rows); draw(); } }, 250); });
  build(); addEventListener("load", function () { build(); });
  nextGust = 4000; setTimeout(function () { if (!reduce && CFG.wind && !document.hidden) { gust = { t0: performance.now(), dur: 3600, dir: Math.random() < 0.5 ? -1 : 1 }; kick(); } scheduleGust(); }, nextGust);
})();
