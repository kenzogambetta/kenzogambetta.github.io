# Fuentes de la biblioteca de temas

- `biblioteca/*.txt`: un archivo por materia (formato: ver cabecera de `armar-biblioteca.py`).
- Para regenerar: `python3 fuentes/armar-biblioteca.py fuentes/biblioteca recursos/biblioteca.json`
- Solo contenido curricular. Nada de datos de alumnos.

## Formato de cada .txt
```
@materia Biología
@nivel Primaria        (solo en los archivos primaria-*.txt; si no está, es Liceo)
@acs-temario tema; tema; ...
@acs-area objetivo; ...
@acs-adaptados objetivo; ...
@acs-estrategias estrategia; ...

## Tema | curso (1º, 2º o 3º) | palabras clave para buscar
R: resumen de 3-4 frases cortas, con un anclaje concreto (en ciencias, de la cocina)
M: pregunta | correcta | incorrecta | incorrecta | incorrecta | por qué   (unas 6)
V: afirmación | V o F | por qué   (unas 8)
B: texto con [palabras] entre corchetes   (6 huecos)
A: pregunta abierta | inicio de frase | criterio de corrección   (3)
```
Reglas: frases de 15 palabras o menos, todo de reconocimiento, el mismo anclaje en todas las secciones, la pregunta abierta se responde con el resumen.
