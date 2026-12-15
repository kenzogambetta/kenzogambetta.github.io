(function () {
  // Íconos que reaccionan al tocarlos. Un toque hace la animación; otro toque la deshace (la hoja: vuela y llega otra cada vez).
  document.querySelectorAll(".ico").forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.classList.contains("ico-hoja")) {
        if (b.classList.contains("vuela")) return;
        b.classList.add("vuela");
        setTimeout(function () { b.classList.remove("vuela"); }, 2400);
        return;
      }
      var on = b.classList.toggle("on");
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  });
})();
