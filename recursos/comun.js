/* Utilidades compartidas por armar, practicar y clave. Todo queda en el navegador (localStorage). */
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ALMACEN = {
  leer(k, def) { try { const v = localStorage.getItem('rec.' + k); return v ? JSON.parse(v) : def; } catch (e) { return def; } },
  guardar(k, v) { try { localStorage.setItem('rec.' + k, JSON.stringify(v)); } catch (e) {} },
  borrar(k) { try { localStorage.removeItem('rec.' + k); } catch (e) {} }
};

const PERFIL_BASE = {
  nombre: '', curso: '', cuesta: [], funciona: [], intereses: '',
  letra: 'georgia', color: 'azul', claveEnHoja: true,
  ayuda: ['Solo', 'Con internet (¿cuál?) ________', 'Con alguien (¿quién?) ________'],
  sentir: ['Tranquilo/a', 'Bien', 'Me costó', 'Me frustré'],
  entrega: 'Fecha de entrega', notas: [], bloqueado: false, etiqueta: ''
};

const COLORES = {
  azul: { c: '#5C92FF', cl: '#C9D9FB', cf: '#EEF3FF', ct: '#1F4FB8' },
  naranja: { c: '#FFA449', cl: '#F6D3AE', cf: '#FFF3E6', ct: '#9A4A00' }
};

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const dd = n => String(n).padStart(2, '0');
const fechaCorta = d => dd(d.getDate()) + '/' + dd(d.getMonth() + 1) + '/' + d.getFullYear();
const fechaLarga = d => DIAS[d.getDay()] + ' ' + fechaCorta(d);

/* Link de práctica: el contenido viaja en el propio link (después del #), comprimido. No pasa por ningún servidor. */
function b64url(bytes) { let s = ''; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function desdeB64url(t) { t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
async function empaquetar(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  if (window.CompressionStream) {
    const z = await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
    return 'z' + b64url(new Uint8Array(z));
  }
  return 'p' + b64url(bytes);
}
async function desempaquetar(t) {
  const modo = t[0], bytes = desdeB64url(t.slice(1));
  let txt;
  if (modo === 'z') txt = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  else txt = new TextDecoder().decode(bytes);
  return JSON.parse(txt);
}

async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; }
  catch (e) {
    const t = document.createElement('textarea'); t.value = texto; document.body.appendChild(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} t.remove(); return ok;
  }
}
