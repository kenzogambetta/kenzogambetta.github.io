(function () {
  // Arena de playa: granos finos pegados a la página. Solo se mueven los que estás tocando con el cursor o el dedo,
  // cada uno a su manera, y se quedan donde los dejás (como huellas). Al scrollear, apenas un brillo suelto.
  var CFG = Object.assign({ push: 0.16, R: 42, fr: 0.78, scat: 0.05, wash: false }, window.ARENA || {});
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var c = document.createElement("canvas");
  c.setAttribute("aria-hidden", "true");
  c.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50;mix-blend-mode:multiply";
  document.body.appendChild(c);
  var g = c.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2);
  var W, H, DH, N, hx, hy, x, y, vx, vy, k, tone, BAND = 200, bands, running = false;
  var lastTouch = 0, dirty = false, px = null, py = null, pvx = 0, pvy = 0, lastSY = scrollY;
  var small = Math.min(innerWidth, innerHeight) < 700;
  var TONES = ["rgba(20,35,63,.30)", "rgba(20,35,63,.18)", "rgba(150,98,30,.32)"];
  function build() {
    W = innerWidth; H = innerHeight; DH = document.documentElement.scrollHeight;
    c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var dens = small ? 0.011 : 0.010;
    N = Math.round(W * DH * dens);
    x = new Float32Array(N); y = new Float32Array(N); vx = new Float32Array(N); vy = new Float32Array(N);
    k = new Float32Array(N); tone = new Uint8Array(N); hx = new Float32Array(N); hy = new Float32Array(N);
    var nb = Math.ceil(DH / BAND) + 1, counts = new Uint32Array(nb), tmpY = new Float32Array(N);
    for (var i = 0; i < N; i++) { tmpY[i] = Math.random() * DH; counts[(tmpY[i] / BAND) | 0]++; }
    bands = new Uint32Array(nb + 1);
    for (var b = 0; b < nb; b++) bands[b + 1] = bands[b] + counts[b];
    var fill = bands.slice(0, nb);
    for (i = 0; i < N; i++) {
      var j = fill[(tmpY[i] / BAND) | 0]++;
      y[j] = tmpY[i]; x[j] = Math.random() * W;
      k[j] = 0.25 + Math.random() * 1.2; // cada grano pesa distinto
      hx[j] = x[j]; hy[j] = y[j];
      var r = Math.random(); tone[j] = r < 0.55 ? 0 : r < 0.8 ? 1 : 2; // algunos cálidos, como arena
    }
    draw();
  }
  function range(top, bottom) {
    var b0 = Math.max(0, ((top / BAND) | 0) - 1), b1 = Math.min(bands.length - 1, ((bottom / BAND) | 0) + 2);
    return [bands[b0], bands[b1]];
  }
  // La arena no se dibuja encima de tu foto, del menú ni de los botones.
  var LIBRE = ".foto .img, .top .barra, .btn, .sello, .movil, .chip";
  function huecos() {
    var out = [], els = document.querySelectorAll(LIBRE);
    for (var n = 0; n < els.length; n++) {
      var b = els[n].getBoundingClientRect();
      if (b.bottom > 0 && b.top < H && b.width > 0) out.push(b.left, b.top, b.right, b.bottom);
    }
    return out;
  }
  function draw() {
    var sy = scrollY, r = range(sy, sy + H), hq = huecos(), nh = hq.length;
    g.clearRect(0, 0, W, H);
    for (var t = 0; t < 3; t++) {
      g.fillStyle = TONES[t];
      for (var i = r[0]; i < r[1]; i++) if (tone[i] === t) {
        var yy = y[i] - sy, xx = x[i]; if (yy <= -2 || yy >= H) continue;
        var tapado = false;
        for (var q = 0; q < nh; q += 4) if (xx > hq[q] && xx < hq[q + 2] && yy > hq[q + 1] && yy < hq[q + 3]) { tapado = true; break; }
        if (!tapado) g.fillRect(xx, yy, 1, 1);
      }
    }
  }
  function step() {
    var sy = scrollY, r = range(sy, sy + H), moving = false;
    var R = small ? CFG.R * 0.8 : CFG.R, R2 = R * R, speed = Math.sqrt(pvx * pvx + pvy * pvy);
    var gx = px, gy = py === null ? null : py + sy;
    var now = performance.now(), washing = CFG.wash && dirty && now - lastTouch > 3500, viento = 0.5 + 0.5 * Math.sin(now / 2300), desplazados = 0;
    for (var i = r[0]; i < r[1]; i++) {
      if (gx !== null && speed > 0.5) {
        var dx = x[i] - gx, dy = y[i] - gy, d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          var w = (1 - Math.sqrt(d2) / R) * k[i];
          // barrido: empuja en la dirección del movimiento, con un poco de dispersión propia de cada grano
          vx[i] += pvx * CFG.push * w + (Math.random() - 0.5) * speed * CFG.push * 0.75 * w;
          vy[i] += pvy * CFG.push * w + (Math.random() - 0.5) * speed * CFG.push * 0.75 * w;
        }
      }
      if (washing && (x[i] !== hx[i] || y[i] !== hy[i])) {
        // el viento: de a poco, con ráfagas suaves, va llevando cada grano de vuelta; algunos tardan más que otros
        desplazados++;
        if (Math.random() < 0.35) {
          var ex = hx[i] - x[i], ey = hy[i] - y[i], lejos = Math.min(1, Math.sqrt(ex * ex + ey * ey) / 20);
          vx[i] += ex * 0.004 * k[i] * (0.6 + viento) + (Math.random() - 0.3) * 0.03 * viento * lejos;
          vy[i] += ey * 0.004 * k[i] * (0.6 + viento) + (Math.random() - 0.5) * 0.02 * lejos;
          if (ex * ex + ey * ey < 0.25) { x[i] = hx[i]; y[i] = hy[i]; vx[i] = vy[i] = 0; desplazados--; }
        }
      }
      if (vx[i] !== 0 || vy[i] !== 0) {
        x[i] += vx[i]; y[i] += vy[i];
        var f = CFG.fr + 0.06 * (k[i] / 1.45); // los livianos frenan más tarde
        vx[i] *= f; vy[i] *= f;
        if (Math.abs(vx[i]) < 0.02 && Math.abs(vy[i]) < 0.02) { vx[i] = vy[i] = 0; } else moving = true;
        if (x[i] < 0) x[i] += W; else if (x[i] >= W) x[i] -= W;
      }
    }
    pvx *= 0.6; pvy *= 0.6;
    draw();
    if (washing && desplazados === 0) dirty = false;
    if (moving || speed > 0.5 || (CFG.wash && dirty)) requestAnimationFrame(step); else running = false;
  }
  function kick() { if (reduce) { draw(); return; } if (!running) { running = true; requestAnimationFrame(step); } }
  function cap(v, m) { return v > m ? m : v < -m ? -m : v; }
  addEventListener("pointermove", function (e) {
    if (px !== null) { pvx = cap(e.clientX - px, 30); pvy = cap(e.clientY - py, 30); }
    px = e.clientX; py = e.clientY; lastTouch = performance.now(); dirty = true; kick();
  }, { passive: true });
  function away() { px = py = null; pvx = pvy = 0; }
  addEventListener("pointercancel", away, { passive: true });
  addEventListener("pointerup", function (e) { if (e.pointerType === "touch") away(); }, { passive: true });
  document.addEventListener("mouseleave", away);
  // Al scrollear: unos pocos granos sueltos se corren apenas, cada uno para su lado, como arena que se acomoda.
  addEventListener("scroll", function () {
    var d = cap(scrollY - lastSY, 80); lastSY = scrollY;
    if (!reduce && Math.abs(d) > 2) {
      var r = range(scrollY, scrollY + H), a = Math.abs(d) * 0.012 * (CFG.push / 0.16);
      for (var i = r[0]; i < r[1]; i++) if (Math.random() < CFG.scat) { vx[i] += (Math.random() - 0.5) * a * k[i]; vy[i] += (d > 0 ? 1 : -1) * Math.random() * a * k[i] * 0.6; }
    }
    if (running) return; if (reduce) { draw(); return; } kick();
  }, { passive: true });
  var t; function rebuild() { clearTimeout(t); t = setTimeout(build, 250); }
  addEventListener("resize", function () { if (Math.abs(innerWidth - W) > 40) rebuild(); else { H = innerHeight; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); draw(); } });
  if (document.readyState === "complete") build(); else { build(); addEventListener("load", build); }
})();
