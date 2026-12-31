/* Biblioteca de temas: se carga biblioteca.json y, al elegir un tema, completa la hoja según el tipo elegido. */
let BIBLIO = { materias: [], temas: [] }, FILTRO = '', ELEGIDO = null, NIVEL = ALMACEN.leer('nivel', 'Liceo');
const deNivel = x => (x.nivel || 'Liceo') === NIVEL;
/* Buzón de pedidos: formulario de Google de Kenzo. Vacío = sin botón. */
const PEDIDOS = { form: '', campo: '' };
const sinTildes = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function pintarNivel() {
  $('bNivel').innerHTML = ['Liceo', 'Primaria'].map(n => '<label class="' + (NIVEL === n ? 'on' : '') + '"><input type="radio" name="bn" value="' + n + '" hidden' + (NIVEL === n ? ' checked' : '') + '>' + n + '</label>').join('');
  $('bNivel').querySelectorAll('input').forEach(i => i.onchange = () => { NIVEL = i.value; ALMACEN.guardar('nivel', NIVEL); FILTRO = ''; pintarNivel(); pintarMaterias(); pintarTemas(); });
}
function pintarMaterias() {
  const ms = ['Todas', ...BIBLIO.materias.filter(deNivel).map(m => m.nombre)];
  $('bMaterias').innerHTML = ms.map(m => '<label class="' + ((FILTRO || 'Todas') === m ? 'on' : '') + '"><input type="radio" name="bm" value="' + esc(m) + '"' + ((FILTRO || 'Todas') === m ? ' checked' : '') + ' hidden>' + esc(m) + '</label>').join('');
  $('bMaterias').querySelectorAll('input').forEach(i => i.onchange = () => { FILTRO = i.value === 'Todas' ? '' : i.value; pintarMaterias(); pintarTemas(); });
}
function pintarTemas() {
  const q = sinTildes($('bBuscar').value.trim());
  const ul = $('bResultados');
  if (TIPO === 'cierre') { $('pasoBiblio').hidden = true; return; }
  $('pasoBiblio').hidden = false;
  if (TIPO === 'acs') {
    const ms = BIBLIO.materias.filter(m => m.acs && deNivel(m) && (!FILTRO || m.nombre === FILTRO) && (!q || sinTildes(m.nombre).includes(q)));
    $('biblioAyuda').textContent = 'Elegí la materia. La adecuación se completa con el temario y objetivos habituales, y después la ajustás.';
    ul.innerHTML = ms.length ? ms.map(m => '<li><button type="button" data-m="' + esc(m.nombre) + '"><b>' + esc(m.nombre) + '</b><small>' + m.acs.temario.length + ' temas en el temario</small></button></li>').join('') : '<li class="vacio">No hay adecuación armada para esa materia todavía.</li>';
    ul.querySelectorAll('button').forEach(b => b.onclick = () => usarACS(b.dataset.m));
    return;
  }
  $('biblioAyuda').textContent = 'Buscá lo que están dando en clase. La hoja se completa sola y después la podés ajustar.';
  let ts = BIBLIO.temas.filter(t => deNivel(t) && (!FILTRO || t.materia === FILTRO));
  if (q) ts = ts.filter(t => sinTildes(t.tema + ' ' + t.materia + ' ' + (t.claves || '') + ' ' + t.resumen).includes(q));
  ul.innerHTML = ts.length ? ts.slice(0, 80).map(t => '<li><button type="button" data-id="' + esc(t.id) + '"' + (ELEGIDO === t.id ? ' class="elegido"' : '') + '><b>' + esc(t.tema) + '</b><small>' + esc(t.materia) + (t.curso ? ' · ' + esc(t.curso) : '') + '</small></button></li>').join('')
    : '<li class="vacio">Todavía no tenemos ese tema.' + (q && PEDIDOS.form ? ' <button type="button" class="pedir">Pedir este tema</button> Lo sumamos a la biblioteca en uno o dos días.' : '') + ' Mientras tanto podés escribir el contenido en el paso 4.</li>';
  ul.querySelectorAll('button[data-id]').forEach(b => b.onclick = () => usarTema(b.dataset.id));
  const pb = ul.querySelector('button.pedir'); if (pb) pb.onclick = () => pedirTema(pb);
}
function usarTema(id) {
  const t = BIBLIO.temas.find(x => x.id === id); if (!t) return;
  const esc2 = TIPO === 'escrito', n = CANT[TIPO];
  // Mezcla estable: cada vez que se elige el mismo tema sale igual, para poder reimprimir.
  DOC = {
    materia: t.materia, tema: t.tema, resumen: t.resumen,
    mc: t.mc.slice(0, n.mc).map(q => ({ p: q.p, ok: q.ok, mal: q.mal.slice(0, 3), porque: q.porque || '' })),
    vf: t.vf.slice(0, n.vf).map(q => ({ a: q.a, v: !!q.v, porque: q.porque || '' })),
    banco: t.banco,
    ab: t.ab.slice(0, n.ab).map(q => ({ p: q.p, inicio: q.inicio || '', criterio: q.criterio || '' }))
  };
  const sobra = t.mc.slice(n.mc), m = sobra.find(sirveDeModelo);
  if (m) DOC.modelo = { p: m.p, ok: m.ok, porque: m.porque || '' };
  ELEGIDO = id; guardarDoc(); pintarEditor(); refrescar(); pintarTemas();
  msg('msgBiblio', 'Listo: «' + t.tema + '». Mirá la hoja a la derecha. Si querés cambiar algo, abrí el paso 4.', 'ok');
  if (window.innerWidth < 960) $('vista').scrollIntoView({ behavior: 'smooth' });
}
function usarACS(nombre) {
  const m = BIBLIO.materias.find(x => x.nombre === nombre && deNivel(x)); if (!m || !m.acs) return;
  DOC = { materia: m.nombre, temario: m.acs.temario.join('\n'), objetivosArea: m.acs.objetivosArea.join('\n'), objetivosAdaptados: m.acs.objetivosAdaptados.join('\n'), estrategias: estrategiasPerfil(m.acs.estrategias, m.nombre).join('\n'), profe: DOC.profe || '' };
  guardarDoc(); pintarEditor(); refrescar();
  msg('msgBiblio', 'Listo: adecuación de ' + m.nombre + '. Revisala en el paso 4 y sumá el nombre del profesor referente.', 'ok');
}
(async () => {
  try {
    const r = await fetch('biblioteca.json', { cache: 'no-cache' });
    BIBLIO = await r.json();
  } catch (e) { msg('msgBiblio', 'No pude cargar la biblioteca. Revisá la conexión y recargá la página.', 'err'); }
  $('bBuscar').oninput = pintarTemas;
  pintarNivel(); pintarMaterias(); pintarTemas();
  document.querySelectorAll('#tipos input').forEach(i => i.addEventListener('change', () => { ELEGIDO = null; msg('msgBiblio', ''); pintarTemas(); }));
})();

function pedirTema(boton) {
  const texto = $('#bBuscar').value.trim() + (FILTRO ? ' (' + FILTRO + ')' : '');
  const datos = new FormData(); datos.append(PEDIDOS.campo, texto);
  fetch(PEDIDOS.form, { method: 'POST', mode: 'no-cors', body: datos }).catch(() => {});
  boton.replaceWith(Object.assign(document.createElement('b'), { textContent: '¡Pedido! ' }));
}

function estrategiasPerfil(base, materia) {
  const A = ajustes(), extra = [];
  if (A.pocos) extra.push('Menos ejercicios simultáneos; pruebas fraccionadas');
  if (A.muyPocos) extra.push('Pausas breves marcadas entre una parte y otra');
  if (A.pasos) extra.push('Consignas cortas, de a una y numeradas como pasos');
  if (A.ejemplo) extra.push('Ejemplo resuelto antes de cada tipo de ejercicio');
  if (A.acordate) extra.push('Resumen o recordatorio del tema a la vista durante la prueba');
  if (A.queHago) extra.push('Consigna explicada paso a paso antes de empezar');
  if (A.cuentas && CON_CUENTAS.includes(materia)) extra.push('Uso de calculadora y fórmulas a la vista');
  if (A.oral) extra.push('Opción de respuesta oral');
  if (A.tiempo) extra.push('Tiempo extra');
  if (A.visual) extra.push('Apoyo visual: esquemas y palabras clave resaltadas');
  if (A.escribirMenos) extra.push('Menor carga de escritura; inicios de frase');
  if (A.tam !== 'n') extra.push('Letra ampliada');
  const low = base.map(s => s.toLowerCase());
  return base.concat(extra.filter(e => !low.some(s => s.includes(e.toLowerCase().split(/[;:,]/)[0].slice(0, 18)))));
}
