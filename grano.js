(function () {
  // Grano suave del manual: puntitos negros de 1 px al 18 %, sobre ~4 % de la superficie. Solo en fondos.
  try {
    var t = 160, c = document.createElement("canvas"); c.width = c.height = t;
    var g = c.getContext("2d"), img = g.createImageData(t, t), d = img.data;
    for (var i = 0; i < d.length; i += 4) { if (Math.random() < 0.04) { d[i] = d[i+1] = d[i+2] = 0; d[i+3] = 46; } }
    g.putImageData(img, 0, 0);
    document.documentElement.style.setProperty("--grano", "url(" + c.toDataURL() + ")");
  } catch (e) {}
})();
