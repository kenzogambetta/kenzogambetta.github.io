/* Práctica en pantalla: lee las preguntas del propio link. Una pregunta por vez, devolución inmediata, sin puntaje que castigue. */
let D = null, ORDEN = [], i = 0, bien = 0, primeraVez = [], clave = '';
const P = () => $('prac');
let A = {}; // ayudas que vienen en el link (los links viejos no traen)

function mezclar(a) { a = a.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; }

function inicio() {
  const n = D.n ? ', ' + esc(D.n) : '';
  const res = A.g ? String(D.r).split('\n').map(x => '<span class="reng">• ' + esc(x) + '</span>').join('') : esc(D.r);
  P().innerHTML = '<p class="etiqueta">' + esc(D.m || 'Práctica') + '</p><h1 class="grande">Hola' + n + '</h1>' +
    '<p style="font-size:1.15rem">Hoy practicamos <b>' + esc(D.t || 'el tema de clase') + '</b>. Son ' + D.q.length + ' preguntas, de a una.</p>' +
    (D.r ? '<div class="resumen"><b>Antes de empezar, leé esto:</b><br>' + res + '</div>' : '') +
    (Array.isArray(A.m) ? '<div class="resumen modelo"><b>Mirá este ya resuelto:</b><br>' + esc(A.m[0]) + ' <b>→ ' + esc(A.m[1]) + '</b>' + (A.m[2] ? '<br>Por qué: ' + esc(A.m[2]) : '') + '</div>' : '') +
    (A.c ? '<p>Podés usar la calculadora y hacer las cuentas en una hoja.</p>' : '') + (A.t ? '<p>Tomate el tiempo que necesites.</p>' : '') +
    '<div><button class="boton boton--azul" id="bEmpezar" type="button" style="font-size:1.1rem">Empezar</button></div>';
  $('bEmpezar').onclick = () => { i = 0; bien = 0; primeraVez = []; pregunta(); };
}
function pausa() {
  P().innerHTML = '<div class="barra" aria-hidden="true"><i style="width:' + Math.round(i / ORDEN.length * 100) + '%"></i></div><h1 class="grande">Pausa corta</h1>' +
    '<p style="font-size:1.15rem">Vas ' + i + ' de ' + ORDEN.length + '. Levantá la vista y respirá. Seguí cuando quieras.</p><div><button class="boton boton--azul" id="bSeguir" type="button">Seguir</button></div>';
  $('bSeguir').onclick = () => pregunta(true); $('bSeguir').focus();
}
function pregunta(sinPausa) {
  if (i >= ORDEN.length) return final();
  if (A.p && i && i % A.p === 0 && sinPausa !== true) return pausa();
  const q = ORDEN[i];
  const ops = q.k === 'm' ? mezclar([q.o, ...q.x]) : ['Verdadero', 'Falso'];
  P().innerHTML = '<div class="barra" aria-hidden="true"><i style="width:' + Math.round(i / ORDEN.length * 100) + '%"></i></div>' +
    '<p class="etiqueta">Pregunta ' + (i + 1) + ' de ' + ORDEN.length + '</p>' +
    (A.r ? '<div class="acordate">Acordate: ' + esc(A.r) + '</div>' : '') +
    '<div class="tarjeta">' + (A.q ? '<div class="que-hago">' + (q.k === 'm' ? 'Leé la pregunta y todas las opciones. Después tocá una.' : 'Leé la frase. Tocá Verdadero si es verdad y Falso si no.') + '</div>' : '') + '<div class="preg">' + (q.k === 'v' ? '¿Verdadero o falso?<br>' : '') + esc(q.p) + '</div>' +
    '<div class="opc' + (q.k === 'v' ? ' vfb' : '') + '">' + ops.map(o => '<button type="button" data-o="' + esc(o) + '">' + esc(o) + '</button>').join('') + '</div>' +
    '<div id="devol"></div></div>';
  let intentos = 0;
  P().querySelectorAll('.opc button').forEach(b => b.onclick = () => {
    const elegida = b.dataset.o;
    const ok = q.k === 'm' ? elegida === q.o : (elegida === 'Verdadero') === (q.o === 1);
    intentos++;
    if (ok) {
      b.classList.add('bien'); P().querySelectorAll('.opc button').forEach(x => x.disabled = true);
      if (intentos === 1) bien++;
      $('devol').innerHTML = '<div class="devol bien">¡Bien!' + (q.w ? ' ' + esc(q.w) : '') + '</div><div style="margin-top:.8rem"><button class="boton boton--azul" id="bSig" type="button">' + (i + 1 < ORDEN.length ? 'Siguiente' : 'Terminar') + '</button></div>';
      $('bSig').onclick = () => { i++; pregunta(); }; $('bSig').focus();
    } else {
      b.classList.add('mal'); b.disabled = true;
      $('devol').innerHTML = '<div class="devol mal">Esa no es. Volvé a leer la pregunta con calma y probá otra.</div>';
      if (q.k === 'v') { // en V/F, al segundo intento ya no queda otra: mostramos la explicación
        P().querySelectorAll('.opc button').forEach(x => { if (!x.disabled) { x.classList.add('bien'); x.disabled = true; } });
        $('devol').innerHTML = '<div class="devol mal">Era ' + (q.o === 1 ? 'verdadero' : 'falso') + '.' + (q.w ? ' ' + esc(q.w) : '') + '</div><div style="margin-top:.8rem"><button class="boton boton--azul" id="bSig" type="button">' + (i + 1 < ORDEN.length ? 'Siguiente' : 'Terminar') + '</button></div>';
        $('bSig').onclick = () => { i++; pregunta(); };
      }
    }
  });
}
function final() {
  const hist = ALMACEN.leer('prac.' + clave, { veces: 0, mejor: 0 });
  hist.veces++; hist.mejor = Math.max(hist.mejor, bien); ALMACEN.guardar('prac.' + clave, hist);
  P().innerHTML = '<div class="barra" aria-hidden="true"><i style="width:100%"></i></div>' +
    '<h1 class="grande">¡Terminaste!</h1>' +
    '<p style="font-size:1.2rem">Acertaste <b>' + bien + ' de ' + ORDEN.length + '</b> al primer intento.</p>' +
    (hist.veces > 1 ? '<p style="color:var(--marron-suave)">Ya la hiciste ' + hist.veces + ' veces. Tu mejor marca: ' + hist.mejor + ' de ' + ORDEN.length + '.</p>' : '') +
    '<p>Contale a tu acompañante cómo te fue y qué pregunta te costó más.</p>' +
    '<div class="acciones"><button class="boton boton--azul" id="bOtra" type="button">Practicar de nuevo</button></div>';
  $('bOtra').onclick = () => { ORDEN = mezclar(D.q); i = 0; bien = 0; pregunta(); };
}

(async () => {
  const h = location.hash.slice(1);
  try {
    if (!h) throw 0;
    D = await desempaquetar(h);
    if (!D || !Array.isArray(D.q) || !D.q.length) throw 0;
  } catch (e) {
    P().innerHTML = '<h1 class="grande">No encontré la práctica</h1><p>El link vino incompleto. Pedile a tu acompañante que te lo mande de nuevo, copiándolo entero.</p>';
    return;
  }
  A = D.a && typeof D.a === 'object' ? D.a : {};
  if (A.l) P().classList.add(A.l === 'mg' ? 'letra-mg' : 'letra-g');
  if (D.l === 'atk') P().classList.add('atk');
  clave = String(h.length) + h.slice(-12);
  ORDEN = D.q.slice();
  document.title = (D.t || 'Práctica') + ' · Práctica';
  // Queda anotada en este dispositivo, para encontrarla después en «Mis prácticas».
  const mand = ALMACEN.leer('mandadas', []).filter(x => x.url !== location.href);
  mand.push({ url: location.href, t: D.t, m: D.m, f: fechaCorta(new Date()) });
  ALMACEN.guardar('mandadas', mand.slice(-30));
  inicio();
})();
