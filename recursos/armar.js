/* Armador de materiales. Sin servidor: la acompañante escribe el contenido y la página arma la hoja. */
const CUESTA = ['Atención', 'Memoria de trabajo', 'Organizarse', 'Leer textos largos', 'Escribir', 'Comprensión de consignas', 'Cálculo', 'Ubicarse en la hoja'];
const FUNCIONA = ['Consignas cortas y de a una', 'Apoyo visual', 'Ejemplos concretos', 'Ejemplo resuelto', 'Responder en voz alta', 'Tiempo extra', 'Menos ejercicios juntos'];
const CANT = {
  deber: { mc: 4, vf: 4, ab: 1, ptsAb: 6, palabras: 6 },
  escrito: { mc: 8, vf: 10, ab: 3, ptsAb: 4, palabras: 8 },
  ficha: { mc: 0, vf: 6, ab: 1, ptsAb: 0, palabras: 6 }
};
const NOMBRE_TIPO = { deber: 'Tarea del día', escrito: 'Escrito', acs: 'Adecuación curricular', ficha: 'Ficha para estudiar', cierre: 'Cierre de la semana' };

let PERFIL = Object.assign({}, PERFIL_BASE, ALMACEN.leer('perfil', {}));
let TIPO = 'deber';
let DOC = null;
let PAGINAS = [], CLAVE = [];

function docVacio(tipo) {
  if (tipo === 'acs') return { materia: '', temario: '', objetivosArea: '', objetivosAdaptados: '', estrategias: '', profe: '' };
  if (tipo === 'cierre') return {};
  const n = CANT[tipo];
  return {
    materia: '', tema: '', resumen: '',
    mc: Array.from({ length: n.mc }, () => ({ p: '', ok: '', mal: ['', '', ''], porque: '' })),
    vf: Array.from({ length: n.vf }, () => ({ a: '', v: true, porque: '' })),
    banco: '',
    ab: Array.from({ length: n.ab }, () => ({ p: '', inicio: '', criterio: '' }))
  };
}
function cargarDoc(tipo) { DOC = Object.assign(docVacio(tipo), ALMACEN.leer('doc.' + tipo, {})); }
function guardarDoc() { ALMACEN.guardar('doc.' + TIPO, DOC); }

/* ───────── Perfil ───────── */
function pintarPerfil() {
  const chips = (cont, lista, sel, clave) => {
    $(cont).innerHTML = lista.map(x => '<label><input type="checkbox" value="' + esc(x) + '"' + (sel.includes(x) ? ' checked' : '') + '> ' + esc(x) + '</label>').join('');
    $(cont).querySelectorAll('input').forEach(i => i.onchange = () => { PERFIL[clave] = [...$(cont).querySelectorAll('input:checked')].map(x => x.value); guardarPerfil(); pintarEfectos(); });
  };
  chips('pCuesta', CUESTA, PERFIL.cuesta, 'cuesta');
  chips('pFunciona', FUNCIONA, PERFIL.funciona, 'funciona');
  $('pNombre').value = PERFIL.nombre; $('pCurso').value = PERFIL.curso; $('pIntereses').value = PERFIL.intereses;
  $('pTam').value = PERFIL.tam || 'n'; $('pClave').checked = !!PERFIL.claveEnHoja;
  [['pNombre', 'nombre'], ['pCurso', 'curso'], ['pIntereses', 'intereses']].forEach(([id, k]) => $(id).oninput = () => { PERFIL[k] = $(id).value; guardarPerfil(); if (k === 'intereses') pintarEfectos(); });
  if (typeof INTERESES !== 'undefined' && !$('listaIntereses')) { const dl = document.createElement('datalist'); dl.id = 'listaIntereses'; dl.innerHTML = INTERESES.map(i => '<option value="' + esc(i.n) + '">').join(''); document.body.appendChild(dl); $('pIntereses').setAttribute('list', 'listaIntereses'); }
  $('pTam').onchange = () => { PERFIL.tam = $('pTam').value; guardarPerfil(); };
  pintarEfectos();
  $('pClave').onchange = () => { PERFIL.claveEnHoja = $('pClave').checked; guardarPerfil(); };
  const pa = $('perfilActivo');
  if (PERFIL.bloqueado) {
    pa.innerHTML = '<div class="perfil-activo"><span>Estás usando la configuración <b>' + esc(PERFIL.etiqueta) + '</b>. Escribí el tema en el paso 3 y elegí: hoja para imprimir o link de práctica. Si le mandás el link, queda guardado en sus «Mis prácticas».</span><button class="quitar" id="bSalirPerfil" type="button">Salir</button></div>';
    $('bSalirPerfil').onclick = () => { ALMACEN.borrar('perfil'); PERFIL = Object.assign({}, PERFIL_BASE); pintarPerfil(); refrescar(); };
  } else pa.innerHTML = '';
  if (!PERFIL.cuesta.length && !PERFIL.funciona.length && !PERFIL.bloqueado) $('pasoPerfil').open = true;
}
/* Qué cambia en la hoja según el perfil */
function ajustes() {
  const c = PERFIL.cuesta || [], f = PERFIL.funciona || [], tam = PERFIL.tam || 'n';
  return {
    pocos: c.includes('Atención') || f.includes('Menos ejercicios juntos') || tam === 'mg',
    acordate: c.includes('Memoria de trabajo'),
    resumenCorto: c.includes('Leer textos largos'),
    escribirMenos: c.includes('Escribir'),
    pasos: c.includes('Organizarse') || f.includes('Consignas cortas y de a una'),
    int: typeof buscarInteres === 'function' ? buscarInteres(PERFIL.intereses) : null,
    ejemplo: c.includes('Comprensión de consignas') || f.includes('Ejemplo resuelto') || !!(typeof buscarInteres === 'function' && buscarInteres(PERFIL.intereses)),
    ubicar: c.includes('Ubicarse en la hoja'),
    visual: f.includes('Apoyo visual'),
    oral: f.includes('Responder en voz alta'),
    tiempo: f.includes('Tiempo extra'),
    tam
  };
}
const EFECTOS = {
  pocos: 'menos ejercicios por sección', acordate: 'un recordatorio del tema arriba de cada sección', resumenCorto: 'un resumen más corto',
  escribirMenos: 'menos líneas para escribir y siempre un inicio de frase', pasos: 'las secciones numeradas como pasos, con consignas cortas',
  ejemplo: 'un ejemplo resuelto antes de cada tipo de ejercicio (con lo que le interesa, si lo elegiste)', ubicar: 'cada sección en su propio recuadro, con más aire',
  visual: 'las palabras clave del resumen en negrita', oral: 'la opción de contestar en voz alta', tiempo: 'un aviso de que puede tomarse más tiempo'
};
function pintarEfectos() {
  const a = ajustes(), l = Object.keys(EFECTOS).filter(k => a[k]).map(k => EFECTOS[k]);
  $('pEfectos').textContent = l.length ? 'Con esto la hoja va a tener: ' + l.join(', ') + '.' : '';
}
function guardarPerfil() { ALMACEN.guardar('perfil', PERFIL); refrescarPronto(); }

/* ───────── Editor de contenido ───────── */
function campo(etq, valor, ruta, tipo, extra) {
  const id = 'f_' + ruta.replace(/\W/g, '_');
  const ctrl = tipo === 'area'
    ? '<textarea id="' + id + '" data-ruta="' + ruta + '" rows="' + ((extra && extra.rows) || 3) + '"' + (extra && extra.ph ? ' placeholder="' + esc(extra.ph) + '"' : '') + '>' + esc(valor) + '</textarea>'
    : '<input type="text" id="' + id + '" data-ruta="' + ruta + '" value="' + esc(valor) + '"' + (extra && extra.ph ? ' placeholder="' + esc(extra.ph) + '"' : '') + ' autocomplete="off">';
  return '<label class="campo">' + etq + ctrl + '</label>';
}
function pintarEditor() {
  const ed = $('editor');
    $('pasoContenido').hidden = TIPO === 'cierre';
  $('bLink').hidden = !(TIPO === 'deber' || TIPO === 'escrito');
  if (TIPO === 'cierre') { ed.innerHTML = ''; return; }
  if (TIPO === 'acs') {
    ed.innerHTML = '<div class="grupo">' + campo('Materia', DOC.materia, 'materia') +
      campo('Temario <span class="sub">(un tema por renglón)</span>', DOC.temario, 'temario', 'area', { rows: 4 }) +
      campo('Objetivos del área <span class="sub">(uno por renglón)</span>', DOC.objetivosArea, 'objetivosArea', 'area', { rows: 4 }) +
      campo('Objetivos adaptados <span class="sub">(uno por renglón, empezando con un verbo)</span>', DOC.objetivosAdaptados, 'objetivosAdaptados', 'area', { rows: 5, ph: 'Reconocer…\nIdentificar con apoyo visual…' }) +
      campo('Estrategias de evaluación <span class="sub">(una por renglón)</span>', DOC.estrategias, 'estrategias', 'area', { rows: 5 }) +
      campo('Profesor referente', DOC.profe, 'profe') + '</div>';
  } else {
    const n = CANT[TIPO];
    let h = '<div class="grupo"><div class="fila">' + campo('Materia', DOC.materia, 'materia') + campo('Tema', DOC.tema, 'tema') + '</div>' +
      campo('¿Qué vimos hoy? <span class="sub">(resumen de 2 o 3 líneas, con un ejemplo concreto)</span>', DOC.resumen, 'resumen', 'area') + '</div>';
    h += '<div class="grupo"><h3>Opción múltiple <small>' + DOC.mc.length + ' de ' + n.mc + '</small></h3>';
    DOC.mc.forEach((q, i) => {
      h += '<div class="item"><div class="item-cab">Pregunta ' + (i + 1) + '<button class="quitar" data-quitar="mc.' + i + '" type="button">Quitar</button></div>' +
        campo('Pregunta', q.p, 'mc.' + i + '.p') + campo('Respuesta correcta', q.ok, 'mc.' + i + '.ok') +
        '<div class="fila">' + campo('Incorrecta 1', q.mal[0], 'mc.' + i + '.mal.0') + campo('Incorrecta 2', q.mal[1], 'mc.' + i + '.mal.1') + '</div>' +
        campo('Incorrecta 3', q.mal[2], 'mc.' + i + '.mal.2') +
        campo('Por qué es la correcta <span class="sub">(se muestra en la práctica)</span>', q.porque, 'mc.' + i + '.porque') + '</div>';
    });
    h += '<button class="mas" data-mas="mc" type="button">+ Agregar pregunta</button></div>';
    h += '<div class="grupo"><h3>Verdadero o falso <small>' + DOC.vf.length + ' de ' + n.vf + '</small></h3>';
    DOC.vf.forEach((q, i) => {
      h += '<div class="item"><div class="item-cab">Afirmación ' + (i + 1) + '<button class="quitar" data-quitar="vf.' + i + '" type="button">Quitar</button></div>' +
        campo('Afirmación', q.a, 'vf.' + i + '.a') +
        '<div class="fila"><label class="campo">Es…<select data-ruta="vf.' + i + '.v"><option value="1"' + (q.v ? ' selected' : '') + '>Verdadera</option><option value="0"' + (!q.v ? ' selected' : '') + '>Falsa</option></select></label>' +
        campo('Por qué <span class="sub">(opcional)</span>', q.porque, 'vf.' + i + '.porque') + '</div></div>';
    });
    h += '<button class="mas" data-mas="vf" type="button">+ Agregar afirmación</button></div>';
    h += '<div class="grupo"><h3>Banco de palabras <small>' + contarHuecos(DOC.banco) + ' palabras</small></h3>' +
      campo('Párrafo <span class="sub">(poné entre corchetes las palabras que tiene que completar)</span>', DOC.banco, 'banco', 'area', { rows: 4, ph: 'En 1789 el pueblo de París tomó la [Bastilla], una [prisión]…' }) + '</div>';
    h += '<div class="grupo"><h3>Contestá con tus palabras <small>' + DOC.ab.length + ' de ' + n.ab + '</small></h3>';
    DOC.ab.forEach((q, i) => {
      h += '<div class="item"><div class="item-cab">Pregunta abierta ' + (i + 1) + (DOC.ab.length > 1 ? '<button class="quitar" data-quitar="ab.' + i + '" type="button">Quitar</button>' : '<span></span>') + '</div>' +
        campo('Pregunta <span class="sub">(corta, que se pueda contestar con el resumen)</span>', q.p, 'ab.' + i + '.p') +
        campo('Inicio de frase <span class="sub">(opcional, como ayuda)</span>', q.inicio, 'ab.' + i + '.inicio') +
        campo('Qué cuenta como correcta <span class="sub">(para corregir, no va en la hoja)</span>', q.criterio, 'ab.' + i + '.criterio') + '</div>';
    });
    h += '<button class="mas" data-mas="ab" type="button">+ Agregar pregunta</button></div>';
    h += '<div class="acciones-app"><button class="quitar" id="bVaciar" type="button">Vaciar todo y empezar de cero</button></div>';
    ed.innerHTML = h;
  }
  ed.querySelectorAll('[data-ruta]').forEach(el => {
    const ev = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(ev, () => { ponerRuta(DOC, el.dataset.ruta, el.tagName === 'SELECT' ? el.value === '1' : el.value); guardarDoc(); refrescarPronto(); if (el.dataset.ruta === 'banco') ed.querySelector('.grupo h3 small') && actualizarContadorBanco(); });
  });
  ed.querySelectorAll('[data-quitar]').forEach(b => b.onclick = () => { const [k, i] = b.dataset.quitar.split('.'); DOC[k].splice(+i, 1); guardarDoc(); pintarEditor(); refrescar(); });
  ed.querySelectorAll('[data-mas]').forEach(b => b.onclick = () => {
    const k = b.dataset.mas; DOC[k].push(k === 'mc' ? { p: '', ok: '', mal: ['', '', ''], porque: '' } : k === 'vf' ? { a: '', v: true, porque: '' } : { p: '', inicio: '', criterio: '' });
    guardarDoc(); pintarEditor(); refrescar();
  });
  if ($('bVaciar')) $('bVaciar').onclick = () => { if (confirmarVaciar()) { DOC = docVacio(TIPO); guardarDoc(); pintarEditor(); refrescar(); } };
}
function confirmarVaciar() { const b = $('bVaciar'); if (b.dataset.seguro) return true; b.dataset.seguro = '1'; b.textContent = 'Tocá de nuevo para confirmar'; setTimeout(() => { if (b) { delete b.dataset.seguro; b.textContent = 'Vaciar todo y empezar de cero'; } }, 4000); return false; }
function actualizarContadorBanco() { const hs = [...$('editor').querySelectorAll('.grupo h3')].find(h => h.textContent.startsWith('Banco')); if (hs) hs.querySelector('small').textContent = contarHuecos(DOC.banco) + ' palabras'; }
function ponerRuta(obj, ruta, valor) { const p = ruta.split('.'); let o = obj; for (let i = 0; i < p.length - 1; i++) o = o[isNaN(p[i]) ? p[i] : +p[i]]; o[p[p.length - 1]] = valor; }
function contarHuecos(t) { return ((t || '').match(/\[[^\]]+\]/g) || []).length; }

function msg(id, t, tipo) { const m = $(id); m.textContent = t; m.className = 'msg ' + (tipo || 'ok'); if (!t) m.className = 'msg'; }

/* ───────── Hoja ───────── */
function mezclar(arr, semilla) { const a = arr.slice(); let s = semilla; for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function semillaDe(t) { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) % 233280; return h; }
const corr = n => '<span class="corr">Corrección: ___/' + n + '</span>';
const lineas = n => '<div class="ln"></div>'.repeat(n);

function seccionesHoja() {
  const hoy = new Date(), sec = [], clave = [];
  const nombre = PERFIL.nombre ? esc(PERFIL.nombre) : '______________________________';
  if (TIPO === 'cierre') return seccionesCierre(hoy);
  if (TIPO === 'acs') return seccionesACS(hoy);
  if (TIPO === 'ficha') return seccionesFicha();
  const esEsc = TIPO === 'escrito', n = CANT[TIPO], A = ajustes();
  let mc = DOC.mc.filter(q => q.p.trim()), vf = DOC.vf.filter(q => q.a.trim()), ab = DOC.ab.filter(q => q.p.trim());
  if (A.pocos) { const tope = esEsc ? 6 : 3; mc = mc.slice(0, tope); vf = vf.slice(0, tope); if (esEsc) ab = ab.slice(0, 2); }
  const frases = String(DOC.resumen || '').match(/[^.!?]+[.!?]*/g) || [];
  const resumen = A.resumenCorto ? frases.slice(0, 2).join(' ').trim() : DOC.resumen;
  const ancla = (frases[0] || '').trim();
  const acordate = () => A.acordate && ancla ? '<div class="acordate">Acordate: ' + esc(ancla) + '</div>' : '';
  const nSec = [resumen.trim(), mc.length, vf.length, (DOC.banco || '').includes('['), ab.length].filter(Boolean).length;
  let paso = 0; const tit = (largo, corto) => A.pasos ? 'Paso ' + (++paso) + ' de ' + nSec + ' · ' + corto : largo;
  const huecos = [...(DOC.banco || '').matchAll(/\[([^\]]+)\]/g)].map(m => m[1].trim());
  const ptsAb = n.ptsAb, total = mc.length + vf.length + huecos.length + ab.length * ptsAb;
  const entrega = new Date(hoy.getTime() + 7 * 864e5);
  sec.push('<div style="display:flex;justify-content:space-between;margin-bottom:6px"><div>Nombre: <b>' + nombre + '</b></div>' + (esEsc ? '<div style="font-weight:bold;letter-spacing:.04em">ESCRITO</div>' : '') + '</div>' +
    '<div class="cab"><div class="mt">' + esc(DOC.materia || 'Materia') + ' — ' + esc(DOC.tema || 'Tema') + '</div>' +
    (esEsc ? '<div>Fecha: ' + fechaCorta(hoy) + '</div>' : '<div class="ent">' + esc(PERFIL.entrega || 'Fecha de entrega') + ': ' + fechaLarga(entrega) + '</div>') +
    '<div>' + (esEsc ? 'Tenés el tiempo que necesites. Leé cada consigna con calma.' : 'Fecha de emisión: ' + fechaCorta(hoy)) + '</div>' +
    '<div class="nota">Nota final: ___/' + total + '</div></div>');
  if (resumen.trim()) {
    let txt = esc(resumen);
    if (A.visual) [...(DOC.banco || '').matchAll(/\[([^\]]+)\]/g)].map(m => m[1].trim()).filter(w => w.length > 3)
      .forEach(w => { txt = txt.replace(new RegExp('(^|[^\\wáéíóúñ])(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\wáéíóúñ])', 'i'), '$1<b>$2</b>'); });
    sec.push('<div class="sc"><div class="th">' + tit('¿Qué vimos hoy?', 'Leé lo que vimos') + '</div><div class="caja">' + txt + '</div>' + (A.tiempo ? '<div class="crit">Podés tomarte el tiempo que necesites.</div>' : '') + '</div>');
  }
  let num = 0;
  if (mc.length) {
    let h = '<div class="sc"><div class="th"><span>' + tit('Opción múltiple · Marcá con una X la respuesta correcta', 'Marcá con una X la correcta') + '</span>' + corr(mc.length) + '</div>' + acordate();
    if (A.ejemplo) { const e = A.int ? A.int.mc : ['¿De qué color es el cielo en un día de sol?', 'Celeste', 'Verde', 'Rojo', 'Negro'];
      h += '<div class="ejemplo"><b>Ejemplo:</b> ' + esc(e[0]) + ' &nbsp; ☒ ' + esc(e[1]) + ' &nbsp; ☐ ' + esc(e[2]) + ' &nbsp; ☐ ' + esc(e[3]) + ' &nbsp; ☐ ' + esc(e[4]) + '</div>'; }
    mc.forEach(q => {
      num++;
      const ops = mezclar([q.ok, ...q.mal.filter(x => x.trim())], semillaDe(q.p));
      h += '<div class="q"><div class="enun">' + num + '. ' + esc(q.p) + '</div><div class="ops">' + ops.map(o => '<div>☐ ' + esc(o) + '</div>').join('') + '</div></div>';
      clave.push(num + '. ' + q.ok);
    });
    sec.push(h + '</div>');
  }
  if (vf.length) {
    let h = '<div class="sc"><div class="th"><span>' + tit('Verdadero o falso · Marcá V o F', 'Marcá V si es verdad y F si es falso') + '</span>' + corr(vf.length) + '</div>' + acordate();
    if (A.ejemplo) h += '<div class="ejemplo vf"><div><b>Ejemplo:</b> ' + esc(A.int ? A.int.vf : 'El agua moja.') + '</div><div class="m">☒ V &nbsp; ☐ F</div></div>';
    vf.forEach(q => { num++; h += '<div class="vf"><div>' + num + '. ' + esc(q.a) + '</div><div class="m">☐ V &nbsp; ☐ F</div></div>'; clave.push(num + '. ' + (q.v ? 'V' : 'F')); });
    sec.push(h + '</div>');
  }
  if (huecos.length) {
    const banco = mezclar(huecos, semillaDe(DOC.banco));
    const parrafo = esc(DOC.banco).replace(/\[([^\]]+)\]/g, () => '<span class="hueco">&nbsp;</span>');
    sec.push('<div class="sc"><div class="th"><span>' + tit('Banco de palabras · Completá con las palabras del cuadro', 'Completá con las palabras del cuadro') + '</span>' + corr(huecos.length) + '</div>' + acordate() + (A.ejemplo ? (() => { const f = A.int ? A.int.b : 'De día sale el [sol].', w = (f.match(/\[([^\]]+)\]/) || [, ''])[1];
      return '<div class="ejemplo"><b>Ejemplo:</b> Palabras: <i>' + esc(w) + '</i>. &nbsp; ' + esc(f).replace(/\[([^\]]+)\]/, '<u>&nbsp;$1&nbsp;</u>') + '</div>'; })() : '') + '<div class="banco">' + banco.map(esc).join(' · ') + '</div><div style="line-height:1.9">' + parrafo + '</div></div>');
    clave.push('Banco: ' + huecos.join(', '));
  }
  if (ab.length) {
    const oral = A.oral;
    let h = '<div class="sc"><div class="th"><span>' + tit('Contestá con tus palabras', 'Contestá con tus palabras') + '</span>' + corr(ab.length * ptsAb) + '</div>' + acordate();
    ab.forEach((q, i) => {
      num++;
      h += '<div class="q"><div class="enun">' + num + '. ' + esc(q.p) + '</div>' + (q.inicio || A.escribirMenos ? '<div class="rs">' + esc(q.inicio || 'Mi respuesta es') + ' ________________________________</div>' : '') + lineas(A.escribirMenos ? 2 : esEsc ? 3 : 4) + '</div>';
      clave.push(num + '. Criterio: ' + (q.criterio || '(sin criterio)'));
    });
    if (oral) h += '<div class="crit">Si te resulta más fácil, podés contestar en voz alta y tu acompañante lo anota.</div>';
    sec.push(h + '</div>');
  }
  sec.push('<div class="total"><span>Corrección docente</span><span>TOTAL: ___/' + total + '</span></div>');
  if (!esEsc) {
    sec.push('<div class="sc"><div class="th">Autoevaluación</div><table class="auto"><tr><td>Ayuda que usé</td><td>' + PERFIL.ayuda.map(a => '☐ ' + esc(a)).join(' &nbsp;&nbsp; ') + '</td></tr>' +
      '<tr><td>Cómo me sentí</td><td>' + PERFIL.sentir.map(a => '☐ ' + esc(a)).join(' &nbsp;&nbsp; ') + '</td></tr></table></div>');
  }
  sec.push('<div class="check"><b>Antes de entregar:</b> ☐ Puse mi nombre &nbsp; ☐ Contesté todas las partes &nbsp; ☐ Revisé las respuestas' + (esEsc ? '' : ' &nbsp; ☐ Marqué la autoevaluación') + '</div>');
  return { sec, clave, multi: esEsc, ubicar: A.ubicar, pieClave: !esEsc && PERFIL.claveEnHoja ? clave : [] };
}
function seccionesFicha() {
  const A = ajustes(), sec = [], clave = [];
  const frases = (String(DOC.resumen || '').match(/[^.!?]+[.!?]*/g) || []).map(s => s.trim()).filter(Boolean);
  const palabras = [...(DOC.banco || '').matchAll(/\[([^\]]+)\]/g)].map(m => m[1].trim());
  const resaltar = t => { let x = esc(t); palabras.filter(w => w.length > 2).forEach(w => { x = x.replace(new RegExp('(^|[^\\wáéíóúñ])(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\wáéíóúñ])', 'i'), '$1<b>$2</b>'); }); return x; };
  sec.push('<div class="f-cab"><div><div class="f-mat">' + esc(DOC.materia || 'Materia') + ' · Para estudiar</div><div class="f-tit">' + esc(DOC.tema || 'Tema') + '</div></div><div class="f-nom">Nombre: <b>' + (PERFIL.nombre ? esc(PERFIL.nombre) : '____________________') + '</b></div></div>');
  if (frases.length) sec.push('<div class="f-idea"><span>La idea en una frase</span>' + resaltar(frases[0]) + '</div>');
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const resto = (A.resumenCorto ? frases.slice(1, 3) : frases.slice(1)).flatMap(f => f.split(/;\s*/)).map(s => cap(s.trim().replace(/^y\s+/i, ''))).filter(s => s.length > 3);
  if (resto.length) sec.push('<div class="sc"><div class="th">Paso a paso</div><div class="f-pasos">' + resto.map((f, i) => '<div class="f-paso"><i>' + (i + 1) + '</i><span>' + resaltar(f) + '</span></div>').join('<div class="f-flecha">↓</div>') + '</div></div>');
  if (palabras.length) {
    const fuentes = frases.flatMap(f => f.split(/[;:]\s*/)).concat(DOC.vf.filter(q => q.v && q.a.trim()).map(q => q.a)).map(s => cap(s.trim().replace(/^y\s+/i, '')));
    const usadas = new Set();
    const tarjetas = palabras.map(w => { const c = fuentes.filter(s => s.toLowerCase().includes(w.toLowerCase())).sort((a, b) => (usadas.has(a) - usadas.has(b)) || a.length - b.length); const f = c[0] || ''; usadas.add(f); return '<div class="f-tarj"><b>' + esc(w) + '</b>' + (f ? '<small>' + esc(f) + '</small>' : '') + '</div>'; });
    sec.push('<div class="sc"><div class="th">Palabras clave</div><div class="f-tarjs">' + tarjetas.join('') + '</div></div>');
  }
  if (A.int) sec.push('<div class="f-int">Para arrancar, con ' + esc(A.int.n) + ': ' + esc(A.int.vf) + '</div>');
  const vf = DOC.vf.filter(q => q.a.trim()).slice(0, A.pocos ? 3 : 4);
  if (vf.length) {
    let h = '<div class="sc"><div class="th">¿Lo entendí? · Marcá V o F</div>';
    vf.forEach((q, i) => { h += '<div class="vf"><div>' + (i + 1) + '. ' + esc(q.a) + '</div><div class="m">☐ V &nbsp; ☐ F</div></div>'; clave.push((i + 1) + '. ' + (q.v ? 'V' : 'F')); });
    sec.push(h + '</div>');
  }
  const ab = DOC.ab.find(q => q.p.trim());
  if (ab) sec.push('<div class="sc"><div class="th">Para charlar con tu acompañante</div><div class="enun">' + esc(ab.p) + '</div>' + (ab.inicio ? '<div class="rs">' + esc(ab.inicio) + ' ________________________________</div>' : '') + '</div>');
  return { sec, clave, multi: false, ubicar: A.ubicar, pieClave: [] };
}
function seccionesACS(hoy) {
  const li = t => { const a = String(t || '').split('\n').map(s => s.trim()).filter(Boolean); return a.length ? '<ul class="ul">' + a.map(x => '<li>' + esc(x.replace(/^[-•·]\s*/, '')) + '</li>').join('') + '</ul>' : lineas(3); };
  const sec = [];
  sec.push('<div class="titulo-doc">ADECUACIÓN CURRICULAR · ' + esc((DOC.materia || 'MATERIA').toUpperCase()) + '</div>' +
    '<div class="cab"><div>Estudiante: <b>' + esc(PERFIL.nombre || '') + '</b></div><div>Curso: ' + esc(PERFIL.curso || '') + '</div><div>Año: ' + hoy.getFullYear() + '</div><div>Fecha: ' + fechaCorta(hoy) + '</div></div>');
  [['Temario', 'temario'], ['Objetivos del área', 'objetivosArea'], ['Objetivos adaptados', 'objetivosAdaptados'], ['Estrategias de evaluación', 'estrategias']].forEach(([t, k]) => sec.push('<div class="sc"><div class="th">' + t + '</div>' + li(DOC[k]) + '</div>'));
  sec.push('<div class="sc"><div class="th">Profesor referente</div><div style="display:flex;justify-content:space-between;margin-top:10px"><div>Nombre: ' + (DOC.profe ? '<b>' + esc(DOC.profe) + '</b>' : '______________________________') + '</div><div>Firma: ______________________</div></div></div>');
  return { sec, clave: [], multi: true, pieClave: [] };
}
function seccionesCierre(hoy) {
  const w = hoy.getDay(), l = new Date(hoy.getTime() + (w === 0 ? -6 : 1 - w) * 864e5), v = new Date(l.getTime() + 4 * 864e5);
  const sec = [];
  sec.push('<div class="titulo-doc">Cierre de la semana</div><div class="cab"><div>Nombre: <b>' + esc(PERFIL.nombre || '') + '</b></div><div>Semana del ' + fechaCorta(l).slice(0, 5) + ' al ' + fechaCorta(v).slice(0, 5) + '</div><div>Lo completo con: ________________</div><div>Fecha: ' + fechaCorta(hoy) + '</div></div>');
  sec.push('<div class="sc"><div class="th">1. Esta semana trabajé en…</div><div class="rs">☐ Idioma Español / Literatura &nbsp; ☐ Matemática &nbsp; ☐ Historia &nbsp; ☐ Geografía &nbsp; ☐ Biología &nbsp; ☐ Física &nbsp; ☐ Química &nbsp; ☐ Inglés &nbsp; ☐ Otra: ____________</div><div class="rs" style="margin-top:6px">El tema más importante fue: ______________________________________________</div></div>');
  sec.push('<div class="sc"><div class="th">2. Lo que más me salió</div><div class="rs crit">Empezá así: «Me salió bien… porque…»</div>' + lineas(2) + '</div>');
  sec.push('<div class="sc"><div class="th">3. Lo que más me costó</div><div class="rs crit">Empezá así: «Me costó… Me ayudaría…»</div>' + lineas(2) + '</div>');
  sec.push('<div class="sc"><div class="th">4. Cómo me sentí esta semana</div><div class="rs">☐ Tranquilo/a &nbsp;&nbsp; ☐ Bien &nbsp;&nbsp; ☐ Más o menos &nbsp;&nbsp; ☐ Cansado/a &nbsp;&nbsp; ☐ Me frustré &nbsp;&nbsp; ☐ Otra: __________</div></div>');
  sec.push('<div class="sc"><div class="th">5. Ayuda que usé</div><div class="rs">☐ Hice cosas solo/a &nbsp;&nbsp; ☐ Con mi acompañante &nbsp;&nbsp; ☐ Con un profe &nbsp;&nbsp; ☐ Con alguien de mi casa &nbsp;&nbsp; ☐ Con internet o materiales</div></div>');
  sec.push('<div class="sc"><div class="th">6. Para la semana que viene me propongo</div><div class="rs">Elegí uno o dos: ☐ Anotar los deberes el mismo día &nbsp; ☐ Preguntar cuando no entiendo &nbsp; ☐ Practicar 15 minutos por día &nbsp; ☐ Traer los materiales &nbsp; ☐ Entregar todo a tiempo &nbsp; ☐ Otra: ____________________</div></div>');
  sec.push('<div class="sc"><div class="th">7. Para quien acompaña (observaciones)</div>' + lineas(4) + '</div>');
  sec.push('<div class="check"><b>Antes de guardar:</b> ☐ Puse mi nombre &nbsp; ☐ Contesté las 6 partes &nbsp; ☐ Lo charlé con mi acompañante</div>');
  return { sec, clave: [], multi: false, pieClave: [] };
}

const ALTO = 1123, PAD_V = 30 + 26, RESERVA_PIE = 22;
function nuevaHoja(fs) {
  const c = COLORES.azul;
  const h = document.createElement('div');
  h.className = 'hoja' + (PERFIL.letra === 'atk' ? ' atk' : '') + (UBICAR ? ' ubicar' : '');
  h.style.cssText = '--c:' + c.c + ';--cl:' + c.cl + ';--cf:' + c.cf + ';--ct:' + c.ct + ';font-size:' + fs + 'px';
  const cuerpo = document.createElement('div'); cuerpo.className = 'cuerpo'; h.appendChild(cuerpo);
  return h;
}
let UBICAR = false;
const TAM = { n: { ini: 16, min: 9, multi: 14.5 }, g: { ini: 18, min: 11.5, multi: 16.5 }, mg: { ini: 20, min: 13, multi: 18.5 } };
function paginar(r) {
  const med = $('medidor'); med.innerHTML = ''; UBICAR = !!r.ubicar;
  const T = TAM[PERFIL.tam] || TAM.n;
  const reservaClave = r.pieClave.length ? 30 : 0;
  const disp = ALTO - PAD_V - RESERVA_PIE - reservaClave;
  if (!r.multi) {
    // Una sola página: arranca grande y achica hasta que entra. Si sobra lugar, separa más los bloques.
    for (let fs = T.ini + (TIPO === 'ficha' ? 5 : 0); fs >= T.min; fs -= 0.5) {
      const h = nuevaHoja(fs); h.querySelector('.cuerpo').innerHTML = r.sec.join(''); med.appendChild(h);
      const alto = h.querySelector('.cuerpo').scrollHeight; med.innerHTML = '';
      if (alto <= disp || fs <= T.min) {
        const sobra = Math.max(0, disp - alto), gaps = Math.max(1, r.sec.length - 1);
        const final = nuevaHoja(fs); final.querySelector('.cuerpo').innerHTML = r.sec.join('');
        final.querySelectorAll('.sc, .total, .check').forEach(s => s.style.marginTop = (10 + Math.min(18, sobra / gaps)) + 'px');
        return [final];
      }
    }
  }
  const fs = T.multi, pags = []; let h = nuevaHoja(fs), cuerpo = h.querySelector('.cuerpo'); med.appendChild(h);
  r.sec.forEach(s => {
    const tmp = document.createElement('div'); tmp.innerHTML = s; const nodos = [...tmp.childNodes];
    nodos.forEach(nd => cuerpo.appendChild(nd));
    if (cuerpo.scrollHeight > disp && cuerpo.childNodes.length > nodos.length) {
      nodos.forEach(nd => cuerpo.removeChild(nd));
      pags.push(h); h = nuevaHoja(fs); cuerpo = h.querySelector('.cuerpo'); med.appendChild(h);
      nodos.forEach(nd => cuerpo.appendChild(nd));
    }
  });
  pags.push(h); med.innerHTML = '';
  return pags;
}
function refrescar() {
  const r = seccionesHoja();
  PAGINAS = paginar(r); CLAVE = r.clave;
  PAGINAS.forEach((p, i) => {
    const f = document.createElement('div'); f.className = 'firma'; f.textContent = 'Kenzo Gambetta · Herramientas para acompañantes' + (PAGINAS.length > 1 ? ' · pág. ' + (i + 1) + '/' + PAGINAS.length : ''); p.appendChild(f);
    if (i === PAGINAS.length - 1 && r.pieClave.length) { const k = document.createElement('div'); k.className = 'clave-pie'; k.textContent = 'Clave: ' + r.pieClave.join(' · '); p.appendChild(k); }
  });
  const v = $('vista'); v.innerHTML = '';
  const ancho = Math.min(v.clientWidth - 24, 794), esc_ = Math.max(.3, ancho / 794);
  PAGINAS.forEach(p => {
    const m = document.createElement('div'); m.className = 'marco'; m.style.width = (794 * esc_) + 'px'; m.style.height = (ALTO * esc_) + 'px';
    const c = p.cloneNode(true); c.style.transform = 'scale(' + esc_ + ')'; c.style.transformOrigin = 'top left'; m.appendChild(c); v.appendChild(m);
  });
  $('vistaInfo').textContent = NOMBRE_TIPO[TIPO] + ' · ' + PAGINAS.length + ' página' + (PAGINAS.length > 1 ? 's' : '');
  const vacio = (TIPO === 'deber' || TIPO === 'escrito' || TIPO === 'ficha') && !DOC.mc.some(q => q.p.trim()) && !DOC.vf.some(q => q.a.trim()) && !DOC.ab.some(q => q.p.trim()) && !contarHuecos(DOC.banco);
  if (vacio) msg('msgVista', 'La hoja está vacía: escribí el contenido en el paso 3.', 'ok');
  else if ($('msgVista').textContent.startsWith('La hoja está vacía')) msg('msgVista', '');
  const ca = $('claveApp');
  if (CLAVE.length) {
    ca.hidden = false;
    ca.innerHTML = '<h3>Clave de corrección</h3><p class="ayuda" style="margin-bottom:.4rem">' + (TIPO === 'escrito' || !PERFIL.claveEnHoja ? 'No va en la hoja del estudiante.' : 'También va chiquita y gris al pie de la hoja.') + '</p><ol>' + CLAVE.map(c => '<li>' + esc(c.replace(/^\d+\.\s*/, '')) + '</li>').join('') + '</ol><div class="acciones-app" style="margin-top:.6rem"><button class="boton boton--borde" id="bCopiarClave" type="button">Copiar la clave</button></div>';
    $('bCopiarClave').onclick = async () => msg('msgVista', (await copiar(CLAVE.join('\n'))) ? 'Clave copiada.' : 'No pude copiarla: seleccioná el texto y copialo.', 'ok');
  } else { ca.hidden = true; ca.innerHTML = ''; }
}
let tRefresco = 0;
function refrescarPronto() { clearTimeout(tRefresco); tRefresco = setTimeout(refrescar, 250); }

function nombreArchivo() {
  const base = TIPO === 'cierre' ? 'Cierre_de_la_semana' : TIPO === 'acs' ? 'Adecuacion_' + (DOC.materia || 'Materia') : (DOC.materia || 'Materia') + '_' + (DOC.tema || 'tema');
  return (base + '_' + fechaCorta(new Date()).replace(/\//g, '-') + (TIPO === 'escrito' ? '_ESCRITO' : TIPO === 'deber' ? '_DEBER' : TIPO === 'ficha' ? '_FICHA' : ''))
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\-]+/g, '_').replace(/_+/g, '_');
}
function imprimir() {
  const z = $('zona-impresion'); z.innerHTML = '';
  PAGINAS.forEach(p => z.appendChild(p.cloneNode(true)));
  const tituloViejo = document.title; document.title = nombreArchivo();
  document.body.classList.add('imprimiendo');
  const fin = () => { document.body.classList.remove('imprimiendo'); document.title = tituloViejo; z.innerHTML = ''; window.removeEventListener('afterprint', fin); };
  window.addEventListener('afterprint', fin);
  setTimeout(() => { window.print(); setTimeout(fin, 500); }, 60);
}

async function linkPractica() {
  const mc = DOC.mc.filter(q => q.p.trim() && q.ok.trim()), vf = DOC.vf.filter(q => q.a.trim());
  if (mc.length + vf.length < 1) { msg('msgVista', 'Primero cargá al menos una pregunta de opción múltiple o de verdadero o falso.', 'err'); return; }
  const datos = { v: 1, m: DOC.materia, t: DOC.tema, r: DOC.resumen, l: PERFIL.letra, n: PERFIL.nombre ? PERFIL.nombre.split(' ')[0] : '',
    q: [...mc.map(q => ({ k: 'm', p: q.p, o: q.ok, x: q.mal.filter(s => s.trim()), w: q.porque })), ...vf.map(q => ({ k: 'v', p: q.a, o: q.v ? 1 : 0, w: q.porque }))] };
  const url = new URL('practicar.html', location.href).href + '#' + (await empaquetar(datos));
  const ok = await copiar(url);
  msg('msgVista', ok ? 'Link copiado. Pegalo en WhatsApp: se abre en el celular y no necesita cuenta.' : 'No pude copiar el link. Copialo de acá: ' + url, ok ? 'ok' : 'err');
}

/* ───────── Arranque ───────── */
function elegirTipo(t) {
  TIPO = NOMBRE_TIPO[t] ? t : 'deber';
  document.querySelectorAll('#tipos input').forEach(i => i.checked = i.value === TIPO);
  cargarDoc(TIPO); pintarEditor(); refrescar();
}
document.querySelectorAll('#tipos input').forEach(i => i.onchange = () => { history.replaceState(null, '', '#' + i.value); elegirTipo(i.value); });
$('bPdf').onclick = imprimir;
$('bLink').onclick = linkPractica;
window.addEventListener('resize', refrescarPronto);
pintarPerfil();
elegirTipo((location.hash || '#deber').slice(1));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(refrescar);
