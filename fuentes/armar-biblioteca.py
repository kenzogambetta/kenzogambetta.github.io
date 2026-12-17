"""Arma recursos/biblioteca.json desde los .txt de biblioteca/ (un archivo por materia).
Formato de cada .txt:
  @materia Nombre
  @nivel Primaria   (opcional; por defecto Liceo)
  @acs-temario a; b; c      @acs-area ...   @acs-adaptados ...   @acs-estrategias ...   (listas separadas por ;)
  ## Tema | curso | palabras clave
  R: resumen
  M: pregunta | correcta | incorrecta | incorrecta | incorrecta | por qué
  V: afirmación | V o F | por qué
  B: párrafo con [palabras] entre corchetes
  A: pregunta | inicio de frase | criterio
Uso: python3 armar-biblioteca.py <carpeta biblioteca> <salida biblioteca.json>
"""
import sys, json, re, unicodedata, pathlib
src, out = pathlib.Path(sys.argv[1]), sys.argv[2]
def slug(t): return re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFD', t.lower()).encode('ascii', 'ignore').decode()).strip('-')
materias, temas, errores = [], [], []
for f in sorted(src.glob('*.txt')):
    mat, acs, t, nivel = None, {}, None, 'Liceo'
    def cerrar():
        if t:
            for k, mn in (('mc', 4), ('vf', 4), ('ab', 1)):
                if len(t[k]) < mn: errores.append(f'{f.name}: «{t["tema"]}» tiene {len(t[k])} {k}')
            if len(re.findall(r'\[[^\]]+\]', t['banco'])) < 4: errores.append(f'{f.name}: «{t["tema"]}» banco corto')
            temas.append(t)
    for n, linea in enumerate(f.read_text(encoding='utf-8').splitlines(), 1):
        l = linea.strip()
        if not l or l.startswith('#!'): continue
        if l.startswith('@materia '): mat = l[9:].strip(); continue
        if l.startswith('@nivel '): nivel = l[7:].strip(); continue
        if l.startswith('@acs-'):
            k, v = l[5:].split(' ', 1); acs[{'temario': 'temario', 'area': 'objetivosArea', 'adaptados': 'objetivosAdaptados', 'estrategias': 'estrategias'}[k]] = [x.strip() for x in v.split(';') if x.strip()]; continue
        if l.startswith('## '):
            cerrar(); p = [x.strip() for x in l[3:].split('|')]
            t = {'id': slug(('' if nivel == 'Liceo' else nivel + '-') + mat + '-' + p[0]), 'nivel': nivel, 'materia': mat, 'tema': p[0], 'curso': p[1] if len(p) > 1 else '', 'claves': p[2] if len(p) > 2 else '', 'resumen': '', 'mc': [], 'vf': [], 'banco': '', 'ab': []}; continue
        tipo, _, resto = l.partition(': '); p = [x.strip() for x in resto.split('|')]
        if tipo == 'R': t['resumen'] = resto.strip()
        elif tipo == 'M':
            if len(p) < 5: errores.append(f'{f.name}:{n} M con {len(p)} partes'); continue
            t['mc'].append({'p': p[0], 'ok': p[1], 'mal': p[2:5], 'porque': p[5] if len(p) > 5 else ''})
        elif tipo == 'V':
            if p[1] not in ('V', 'F'): errores.append(f'{f.name}:{n} V sin V/F'); continue
            t['vf'].append({'a': p[0], 'v': p[1] == 'V', 'porque': p[2] if len(p) > 2 else ''})
        elif tipo == 'B': t['banco'] = resto.strip()
        elif tipo == 'A': t['ab'].append({'p': p[0], 'inicio': p[1] if len(p) > 1 else '', 'criterio': p[2] if len(p) > 2 else ''})
        else: errores.append(f'{f.name}:{n} línea rara: {l[:40]}')
    cerrar()
    materias.append({'nombre': mat, 'nivel': nivel, 'acs': acs if acs.get('temario') else None})
ids = [t['id'] for t in temas]
for i in set(ids):
    if ids.count(i) > 1: errores.append('id repetido ' + i)
json.dump({'materias': materias, 'temas': temas}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(materias), 'materias,', len(temas), 'temas')
for e in errores: print('  !', e)
