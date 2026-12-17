/* Biblioteca de intereses: se usan en los ejemplos resueltos de la hoja y en los anclajes.
   Cada interés: n (nombre), e (edad: p = primaria, l = liceo, t = todos),
   mc [pregunta, correcta, mal, mal, mal], vf [afirmación verdadera], b [frase con [palabra]]. */
const INTERESES = [
  { n: 'Fútbol', e: 't', mc: ['¿Cuántos jugadores tiene un equipo en la cancha?', 'Once', 'Cinco', 'Veinte', 'Tres'], vf: 'El arquero puede agarrar la pelota con la mano en su área.', b: 'Para ganar hay que meter un [gol].' },
  { n: 'Selección uruguaya', e: 't', mc: ['¿De qué color es la camiseta de Uruguay?', 'Celeste', 'Roja', 'Verde', 'Amarilla'], vf: 'A la selección uruguaya le dicen «la Celeste».', b: 'La camiseta de Uruguay es [celeste].' },
  { n: 'Básquetbol', e: 'l', mc: ['¿Dónde hay que meter la pelota en el básquetbol?', 'En el aro', 'En el arco', 'En la red de vóley', 'En un hoyo'], vf: 'En el básquetbol la pelota se pica con la mano.', b: 'En el básquetbol se tira la pelota al [aro].' },
  { n: 'Minecraft', e: 't', mc: ['En Minecraft, ¿con qué se rompen los bloques más rápido?', 'Con un pico', 'Con una flor', 'Con agua', 'Con una cama'], vf: 'En Minecraft el mundo está hecho de bloques.', b: 'En Minecraft todo está hecho de [bloques].' },
  { n: 'Roblox', e: 't', mc: ['¿Qué es Roblox?', 'Una plataforma de juegos', 'Una fruta', 'Un deporte', 'Un instrumento'], vf: 'En Roblox hay juegos creados por otros usuarios.', b: 'En Roblox cada jugador tiene su [avatar].' },
  { n: 'Fortnite', e: 'l', mc: ['En Fortnite, ¿qué se arma para protegerse?', 'Paredes y rampas', 'Pasteles', 'Barcos de papel', 'Flores'], vf: 'En Fortnite los jugadores pueden construir.', b: 'En Fortnite gana el último que queda [vivo].' },
  { n: 'Pokémon', e: 't', mc: ['¿De qué tipo es Pikachu?', 'Eléctrico', 'Agua', 'Fuego', 'Planta'], vf: 'Pikachu es un Pokémon de tipo eléctrico.', b: 'Pikachu es de tipo [eléctrico].' },
  { n: 'Mario Bros', e: 't', mc: ['¿Qué come Mario para crecer?', 'Un hongo', 'Una manzana', 'Un helado', 'Un pescado'], vf: 'Mario tiene un hermano que se llama Luigi.', b: 'El hermano de Mario se llama [Luigi].' },
  { n: 'Sonic', e: 't', mc: ['¿Qué junta Sonic mientras corre?', 'Anillos', 'Monedas de chocolate', 'Hojas', 'Piedras'], vf: 'Sonic es un erizo azul muy rápido.', b: 'Sonic es un erizo de color [azul].' },
  { n: 'Bob Esponja', e: 'p', mc: ['¿Dónde vive Bob Esponja?', 'En una piña bajo el mar', 'En un castillo', 'En una nube', 'En el desierto'], vf: 'Bob Esponja trabaja en el Crustáceo Cascarudo.', b: 'El mejor amigo de Bob Esponja es [Patricio].' },
  { n: 'Peppa Pig', e: 'p', mc: ['¿Qué animal es Peppa?', 'Una cerdita', 'Una gata', 'Una vaca', 'Una oveja'], vf: 'A Peppa le encanta saltar en los charcos de barro.', b: 'Peppa salta en los [charcos].' },
  { n: 'Bluey', e: 'p', mc: ['¿Qué animal es Bluey?', 'Una perrita', 'Una coneja', 'Una osa', 'Una pata'], vf: 'Bluey tiene una hermana que se llama Bingo.', b: 'La hermana de Bluey se llama [Bingo].' },
  { n: 'Paw Patrol', e: 'p', mc: ['¿Quién es el líder de Paw Patrol?', 'Ryder', 'Chase', 'Marshall', 'Rubble'], vf: 'Los cachorros de Paw Patrol ayudan a la gente.', b: 'Los cachorros de Paw Patrol son [rescatistas].' },
  { n: 'Frozen', e: 'p', mc: ['¿Qué poder tiene Elsa?', 'Hacer hielo', 'Volar', 'Ser invisible', 'Hablar con peces'], vf: 'Elsa y Anna son hermanas.', b: 'Elsa puede crear [hielo].' },
  { n: 'Toy Story', e: 'p', mc: ['¿Cómo se llama el vaquero de Toy Story?', 'Woody', 'Buzz', 'Rex', 'Slinky'], vf: 'En Toy Story los juguetes cobran vida.', b: 'Buzz Lightyear es un [astronauta].' },
  { n: 'Spider-Man', e: 't', mc: ['¿Qué lanza Spider-Man de las manos?', 'Telarañas', 'Fuego', 'Agua', 'Hielo'], vf: 'Spider-Man se llama Peter Parker.', b: 'Spider-Man trepa por las [paredes].' },
  { n: 'Superhéroes de Marvel', e: 't', mc: ['¿Qué usa el Capitán América para protegerse?', 'Un escudo', 'Una escoba', 'Un paraguas', 'Una mochila'], vf: 'Thor tiene un martillo.', b: 'Iron Man usa una [armadura].' },
  { n: 'One Piece', e: 'l', mc: ['¿Qué quiere ser Luffy?', 'El Rey de los Piratas', 'Cocinero', 'Doctor', 'Maestro'], vf: 'Luffy se estira como si fuera de goma.', b: 'Luffy es el capitán de los [Sombrero] de Paja.' },
  { n: 'Dragon Ball', e: 'l', mc: ['¿Cómo se llama el protagonista de Dragon Ball?', 'Goku', 'Naruto', 'Luffy', 'Ash'], vf: 'En Dragon Ball buscan siete esferas del dragón.', b: 'Las esferas del dragón son [siete].' },
  { n: 'Naruto', e: 'l', mc: ['¿Qué quiere ser Naruto?', 'Hokage, el líder de la aldea', 'Pirata', 'Cantante', 'Cocinero'], vf: 'Naruto es un ninja.', b: 'Naruto es un [ninja] de la aldea de la Hoja.' },
  { n: 'Harry Potter', e: 'l', mc: ['¿A qué escuela va Harry Potter?', 'Hogwarts', 'Narnia', 'Springfield', 'Gotham'], vf: 'Harry Potter tiene una cicatriz en la frente.', b: 'Harry Potter es un [mago].' },
  { n: 'Los Simpson', e: 'l', mc: ['¿Cómo se llama el papá de Bart?', 'Homero', 'Ned', 'Moe', 'Krusty'], vf: 'Los Simpson viven en Springfield.', b: 'Homero trabaja en la planta [nuclear].' },
  { n: 'Música y cantar', e: 't', mc: ['¿Qué instrumento tiene seis cuerdas?', 'La guitarra', 'El tambor', 'La flauta', 'La trompeta'], vf: 'El tambor se toca golpeándolo.', b: 'La guitarra tiene seis [cuerdas].' },
  { n: 'Murga y carnaval', e: 't', mc: ['¿En qué mes es el carnaval en Uruguay?', 'Febrero', 'Julio', 'Octubre', 'Diciembre'], vf: 'En las murgas se canta en grupo.', b: 'El candombe se toca con [tambores].' },
  { n: 'Baile', e: 't', mc: ['¿Qué se necesita para bailar?', 'Música', 'Un libro', 'Una pelota', 'Un lápiz'], vf: 'Para bailar se sigue el ritmo de la música.', b: 'Bailamos al ritmo de la [música].' },
  { n: 'Cocinar', e: 't', mc: ['¿Qué se usa para batir huevos?', 'Un batidor', 'Un martillo', 'Una regla', 'Una tijera'], vf: 'El horno sirve para hornear tortas.', b: 'La torta se cocina en el [horno].' },
  { n: 'Animales y mascotas', e: 't', mc: ['¿Qué animal maúlla?', 'El gato', 'El perro', 'La vaca', 'El pato'], vf: 'Los perros mueven la cola cuando están contentos.', b: 'El perro [ladra] y el gato maúlla.' },
  { n: 'Dinosaurios', e: 'p', mc: ['¿Cuál era un dinosaurio carnívoro muy grande?', 'El tiranosaurio', 'El gorrión', 'El caballo', 'La tortuga'], vf: 'Los dinosaurios vivieron hace millones de años.', b: 'El tiranosaurio comía [carne].' },
  { n: 'Autos y motos', e: 't', mc: ['¿Qué le pone nafta a un auto?', 'El surtidor', 'El semáforo', 'El volante', 'La bocina'], vf: 'El semáforo en rojo significa parar.', b: 'En rojo el auto tiene que [parar].' },
  { n: 'Fórmula 1', e: 'l', mc: ['¿Qué hacen en los boxes de la Fórmula 1?', 'Cambian las ruedas', 'Venden helados', 'Pintan cuadros', 'Plantan árboles'], vf: 'En la Fórmula 1 gana el que termina primero.', b: 'Gana el auto que llega [primero].' },
  { n: 'Dibujar', e: 't', mc: ['¿Con qué se borra un dibujo a lápiz?', 'Con la goma', 'Con agua', 'Con la regla', 'Con la tijera'], vf: 'Con lápices de colores se pueden pintar dibujos.', b: 'El lápiz se borra con la [goma].' },
  { n: 'YouTube y streamers', e: 'l', mc: ['¿Qué hace un youtuber?', 'Sube videos', 'Arregla autos', 'Vende pan', 'Maneja aviones'], vf: 'En YouTube se pueden ver videos.', b: 'Un youtuber sube [videos].' },
  { n: 'Celulares y tecnología', e: 'l', mc: ['¿Qué hay que hacer cuando el celular tiene poca batería?', 'Cargarlo', 'Mojarlo', 'Congelarlo', 'Tirarlo'], vf: 'El celular se carga con un cargador.', b: 'Si tiene poca batería hay que [cargarlo].' },
  { n: 'Espacio y planetas', e: 't', mc: ['¿Cuál es el planeta donde vivimos?', 'La Tierra', 'Marte', 'Júpiter', 'Saturno'], vf: 'La Luna gira alrededor de la Tierra.', b: 'Vivimos en el planeta [Tierra].' },
  { n: 'Mar y playa', e: 't', mc: ['¿Qué hay que ponerse para que el sol no queme?', 'Protector solar', 'Una bufanda', 'Guantes', 'Botas'], vf: 'El agua del mar es salada.', b: 'El agua del mar es [salada].' },
  { n: 'Campo y caballos', e: 't', mc: ['¿Qué come el caballo?', 'Pasto', 'Carne', 'Pescado', 'Chocolate'], vf: 'Las vacas dan leche.', b: 'La vaca da [leche].' }
];
const buscarInteres = txt => {
  const t = String(txt || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (!t) return null;
  return INTERESES.find(i => { const n = i.n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return t.includes(n) || n.split(/[ ,]+/).some(w => w.length > 4 && t.includes(w)); }) || null;
};
