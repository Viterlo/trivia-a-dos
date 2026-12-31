// Cada pregunta: [enunciado, respuesta correcta, otra, otra, otra]. El juego baraja las opciones.
// En cada categoría van de la más fácil a la más difícil.
window.TABLEROS = {
  prueba: { nombre: 'Prueba rápida', cats: [
    ['Calentamiento', [
      ['¿Cuántas patas tiene una araña?', '8', '6', '10', '12'],
      ['¿Qué planeta es conocido como el planeta rojo?', 'Marte', 'Venus', 'Júpiter', 'Mercurio']]],
    ['Para probar', [
      ['¿De qué color es la caja negra de un avión?', 'Naranja', 'Negra', 'Amarilla', 'Roja'],
      ['¿Cuántos minutos tiene un día entero?', '1.440', '1.240', '1.640', '2.400']]]
  ]},
  uno: { nombre: 'Partida completa', cats: [
    ['Geografía actual', [
      ['¿Qué tres países organizaron el Mundial de fútbol de 2026?', 'Estados Unidos, México y Canadá', 'Estados Unidos, México y Cuba', 'España, Portugal y Marruecos', 'Argentina, Uruguay y Paraguay'],
      ['¿A qué reino pertenece Groenlandia como territorio autónomo?', 'Dinamarca', 'Noruega', 'Suecia', 'Reino Unido'],
      ['¿Qué país ocupa la orilla norte del estrecho de Ormuz?', 'Irán', 'Irak', 'Yemen', 'Arabia Saudí'],
      ['¿Qué país adoptó el euro el 1 de enero de 2026?', 'Bulgaria', 'Rumanía', 'Hungría', 'Polonia'],
      ['¿Cómo se llama la ciudad que Indonesia construye para sustituir a Yakarta como capital?', 'Nusantara', 'Surabaya', 'Bandung', 'Medan']]],
    ['Actualidad', [
      ['¿A qué selección ganó España en la final del Mundial de 2026?', 'Argentina', 'Francia', 'Brasil', 'Inglaterra'],
      ['¿Qué papa visitó Madrid, Barcelona y Canarias en junio de 2026?', 'León XIV', 'Francisco II', 'Juan XXIV', 'Pío XIII'],
      ['¿Quién marcó el gol de España en la final del Mundial de 2026?', 'Ferran Torres', 'Mikel Oyarzabal', 'Lamine Yamal', 'Nico Williams'],
      ['¿Qué misión llevó a cuatro astronautas alrededor de la Luna en abril de 2026?', 'Artemis II', 'Artemis IV', 'Apolo 18', 'Gemini 13'],
      ['En noviembre de 2026 se conoció el acuerdo para suceder a Christine Lagarde en el Banco Central Europeo. ¿Quién es el elegido?', 'Pablo Hernández de Cos', 'Luis de Guindos', 'José Luis Escrivá', 'Nadia Calviño']]],
    ['Famoseo y redes', [
      ['¿Quién organiza La Velada del Año?', 'Ibai Llanos', 'TheGrefg', 'AuronPlay', 'ElRubius'],
      ['¿En qué ciudad se celebró La Velada del Año 6, en julio de 2026?', 'Sevilla', 'Madrid', 'Barcelona', 'Valencia'],
      ['¿Contra quién peleó TheGrefg en el combate principal de La Velada del Año 6?', 'IlloJuan', 'Viruzz', 'Plex', 'ElXokas'],
      ['¿A quién ganó Marta Díaz en La Velada del Año 6?', 'Tatiana Käer', 'Samy Rivers', 'Alondrissa', 'Fabiana Sevillano'],
      ['¿Quién recibió el premio Ídolo Internacional en los Premios Ídolo 2026?', 'Chiara Ferragni', 'Khaby Lame', 'MrBeast', 'Léna Situations']]],
    ['Cultura general', [
      ['¿Cuántos lados tiene un hexágono?', '6', '5', '7', '8'],
      ['¿Quién pintó «Las meninas»?', 'Diego Velázquez', 'Francisco de Goya', 'El Greco', 'Bartolomé Murillo'],
      ['¿En qué año cayó el Muro de Berlín?', '1989', '1987', '1991', '1993'],
      ['¿Cuál es el hueso más pequeño del cuerpo humano?', 'El estribo', 'El martillo', 'El yunque', 'El pisiforme'],
      ['¿Quién escribió la novela «Middlemarch»?', 'George Eliot', 'Jane Austen', 'Charlotte Brontë', 'Virginia Woolf']]],
    ['Música actual', [
      ['¿Quién publicó el disco «Lux»?', 'Rosalía', 'Aitana', 'Bad Gyal', 'Lola Índigo'],
      ['¿Quién fue el artista más escuchado en Spotify en España en 2026?', 'Bad Bunny', 'Quevedo', 'Omar Courtz', 'Myke Towers'],
      ['¿Cuál fue la canción más escuchada en Spotify en España en 2026?', '«La Graciosa»', '«Superestrella»', '«Al golpito»', '«Ni borracho»'],
      ['¿Qué país ganó Eurovisión 2026?', 'Bulgaria', 'Israel', 'Rumanía', 'Italia'],
      ['¿Quién ganó el Latin Grammy 2026 a la grabación del año con «Niño»?', 'Milo J', 'Trueno', 'Duki', 'Nicki Nicole']]],
    ['Cine y series', [
      ['¿En qué serie aparece el personaje de Once (Eleven), una niña con poderes?', 'Stranger Things', 'Dark', 'Miércoles', 'Black Mirror'],
      ['¿Qué película ganó el Oscar 2026 a la mejor película de animación?', 'Las guerreras K-Pop', 'Zootrópolis 2', 'Elio', 'Arco'],
      ['¿Qué película ganó el Oscar 2026 a la mejor película?', 'Una batalla tras otra', 'Los pecadores', 'Hamnet', 'Frankenstein'],
      ['¿Qué película ganó el Goya 2026 a la mejor película?', 'Los domingos', 'Sirat', 'Sorda', 'La cena'],
      ['¿Quién ganó el Oscar 2026 a la mejor actriz de reparto?', 'Amy Madigan', 'Teyana Taylor', 'Ariana Grande', 'Elle Fanning']]]
  ]}
};
// ¿Quién se acerca más?: [pregunta, respuesta, unidad]. Unidad 'año' se escribe sin puntos. Salen 8 al azar.
window.NUMEROS = {
  prueba: [['¿Cuántas cartas tiene una baraja francesa, sin comodines?', 52, 'cartas'], ['¿Cuántas horas tiene una semana?', 168, 'horas']],
  uno: [
    ['¿Cuántos huesos tiene el cuerpo de un adulto?', 206, 'huesos'],
    ['¿Cuántos metros mide la Torre Eiffel, con las antenas?', 330, 'metros'],
    ['¿Cuántos metros de altura tiene el Everest?', 8849, 'metros'],
    ['¿Cuántos metros de altura tiene el Teide?', 3715, 'metros'],
    ['¿Cuántos países son miembros de la ONU?', 193, 'países'],
    ['¿Cuántas teclas tiene un piano normal?', 88, 'teclas'],
    ['¿Cuántos elementos tiene la tabla periódica?', 118, 'elementos'],
    ['¿Cuántos metros se corren en una maratón?', 42195, 'metros'],
    ['¿Cuántos kilómetros mide la vuelta a la Tierra por el ecuador?', 40075, 'kilómetros'],
    ['¿Cuántos kilómetros recorre la luz en un segundo, en el vacío?', 299792, 'kilómetros'],
    ['¿Cuántos episodios tiene «Friends»?', 236, 'episodios'],
    ['¿A qué edad murió Mozart?', 35, 'años de edad'],
    ['¿Cuántos Oscar ganó «Titanic»?', 11, 'premios'],
    ['¿En qué año salió a la venta el primer iPhone?', 2007, 'año'],
    ['¿En qué año se hundió el Titanic?', 1912, 'año'],
    ['¿En qué año se celebró el primer Festival de Eurovisión?', 1956, 'año'],
    ['¿En qué año se publicó la primera parte del «Quijote»?', 1605, 'año'],
    ['¿En qué año nació Rosalía?', 1992, 'año'],
    ['¿En qué año se fundó YouTube?', 2005, 'año'],
    ['¿En qué año se estrenó «Los Simpson» como serie propia?', 1989, 'año']]
};
// Final: temas con varias preguntas. En cada partida salen 5 temas al azar y una pregunta de cada uno.
window.FINAL = {
  prueba: [
    ['Colores', [['¿Qué color sale al mezclar azul y amarillo?', 'Verde', 'Naranja', 'Morado', 'Marrón']]],
    ['Calendario', [['¿Qué mes tiene 28 días en los años normales?', 'Febrero', 'Abril', 'Junio', 'Noviembre']]],
    ['Animales', [['¿Qué animal hace miel?', 'La abeja', 'La hormiga', 'La mosca', 'El grillo']]],
    ['Números', [['¿Cuánto es 7 por 8?', '56', '54', '64', '48']]],
    ['Mapas', [['¿Cuál es la capital de Francia?', 'París', 'Lyon', 'Marsella', 'Niza']]]],
  uno: [
    ['Geografía', [
      ['¿Cuál es la capital de Australia?', 'Canberra', 'Sídney', 'Melbourne', 'Perth'],
      ['¿Qué río pasa por Budapest?', 'El Danubio', 'El Rin', 'El Elba', 'El Vístula'],
      ['¿Cuál es el país más grande del mundo?', 'Rusia', 'Canadá', 'China', 'Estados Unidos']]],
    ['Historia', [
      ['¿En qué año llegó el ser humano a la Luna por primera vez?', '1969', '1965', '1972', '1959'],
      ['¿Quién fue la última reina del Egipto ptolemaico?', 'Cleopatra', 'Nefertiti', 'Hatshepsut', 'Nefertari'],
      ['¿En qué país empezó la Revolución Industrial?', 'Gran Bretaña', 'Francia', 'Alemania', 'Estados Unidos']]],
    ['Ciencia', [
      ['¿Cuál es el símbolo químico del oro?', 'Au', 'Ag', 'Or', 'Fe'],
      ['¿Qué planeta del sistema solar es el más grande?', 'Júpiter', 'Saturno', 'Neptuno', 'Urano'],
      ['¿Qué gas es el más abundante en el aire?', 'Nitrógeno', 'Oxígeno', 'Dióxido de carbono', 'Argón']]],
    ['Arte y libros', [
      ['¿Quién pintó el «Guernica»?', 'Pablo Picasso', 'Salvador Dalí', 'Joan Miró', 'Juan Gris'],
      ['¿Quién escribió «Cien años de soledad»?', 'Gabriel García Márquez', 'Mario Vargas Llosa', 'Julio Cortázar', 'Isabel Allende'],
      ['¿En qué ciudad está el Museo del Louvre?', 'París', 'Londres', 'Roma', 'Bruselas']]],
    ['Deporte', [
      ['¿Cuántos jugadores de un equipo de baloncesto están en la pista?', '5', '6', '7', '4'],
      ['¿En qué superficie se juega Roland Garros?', 'Tierra batida', 'Hierba', 'Pista dura', 'Moqueta'],
      ['¿En qué ciudad se celebraron los Juegos Olímpicos de 1992?', 'Barcelona', 'Atlanta', 'Seúl', 'Sídney']]],
    ['Cocina', [
      ['¿Cuál es el ingrediente principal del hummus?', 'Garbanzos', 'Lentejas', 'Berenjena', 'Alubias'],
      ['¿De qué país es originario el sushi?', 'Japón', 'Corea del Sur', 'Tailandia', 'Vietnam'],
      ['¿De qué planta se obtiene el azafrán?', 'De una flor', 'De una raíz', 'De una corteza', 'De un alga']]],
    ['Animales', [
      ['¿Cuál es el animal más grande del mundo?', 'La ballena azul', 'El elefante africano', 'El tiburón ballena', 'El cachalote'],
      ['¿Cuántos corazones tiene un pulpo?', '3', '1', '2', '8'],
      ['¿Qué animal terrestre es el más rápido?', 'El guepardo', 'El león', 'El antílope', 'El galgo']]],
    ['Música', [
      ['¿De qué ciudad eran los Beatles?', 'Liverpool', 'Londres', 'Mánchester', 'Birmingham'],
      ['¿Cuántas cuerdas tiene una guitarra española?', '6', '4', '5', '8'],
      ['¿Quién canta «Hips Don’t Lie»?', 'Shakira', 'Jennifer Lopez', 'Beyoncé', 'Rihanna']]],
    ['Cine', [
      ['¿Quién dirigió «Parque Jurásico»?', 'Steven Spielberg', 'James Cameron', 'George Lucas', 'Ridley Scott'],
      ['¿Quién dirigió «Volver»?', 'Pedro Almodóvar', 'Alejandro Amenábar', 'Álex de la Iglesia', 'Icíar Bollaín'],
      ['¿Cómo se llama el pez perdido de la película de Pixar de 2003?', 'Nemo', 'Dory', 'Marlin', 'Gill']]],
    ['España', [
      ['¿En qué ciudad está la Alhambra?', 'Granada', 'Córdoba', 'Sevilla', 'Málaga'],
      ['¿Cuál es la comunidad autónoma más extensa?', 'Castilla y León', 'Andalucía', 'Castilla-La Mancha', 'Aragón'],
      ['¿En qué ciudad se celebran las Fallas más famosas?', 'Valencia', 'Alicante', 'Castellón', 'Murcia']]]]
};
