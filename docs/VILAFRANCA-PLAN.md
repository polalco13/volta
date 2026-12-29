# Plan: Vilafranca, tan jugable como Barcelona y con más detalle

Estado: en marcha desde el 29/12/2026. Hecho: fase 0; de la fase 1, las fachadas del casco antiguo (582 casas; faltan tejados, árboles, suelo, mobiliario y tiendas), la fase 2 (32 monumentos nuevos y el ayuntamiento rehecho, la ruta modernista de 33 paradas, el álbum y los dibujos del mapa; faltan las cavas por fuera), y la fase 3 entera: las 8 misiones nuevas (con el R4, la basílica con su cripta y una cava por dentro, que adelantan parte de las fases 4 y 5), trucos, carreras, persecuciones, encargos y retos. Cada fase acaba en algo que se puede probar con `npm run dev:vilafranca`.

## La idea

Barcelona gana en cantidad. Vilafranca puede ganar en **verdad por metro cuadrado**: hay 611 casas a menos de 250 m de la Plaça de la Vila, y 1.399 a menos de 400 m. En una ciudad de ese tamaño se puede copiar cada fachada, cada tejado y cada plaza, y llenar el pueblo de cosas que solo pasan aquí: el mercado de los sábados, las cavas, el tren y, sobre todo, la Festa Major.

## Dónde estamos

| | Barcelona | Vilafranca hoy | Objetivo |
|---|---:|---:|---:|
| Misiones fijas (bici, a pie, paloma, coche) | 24 | 24 | 28 |
| Historias secretas de la paloma | 5 | 5 | 12 |
| Encargos en bici | 12 | 15 | 15 |
| Retos en bici | 19 | 18 | 18 |
| Retos de la paloma | 13 | 13 | 13 |
| Lugares con ficha | 46 | 50 | 50 |
| Paradas de la ruta modernista | 16 | 33 | 33 |
| Modelos de monumentos | 152 | 37 | 25 |
| Fachadas copiadas de la casa real | unas 2.900 | 582 | 587, después 1.399 |
| Rampas y bordillos para trucos / saltos / pruebas | 34 / 14 / 11 | 18 / 8 / 6 | 18 / 8 / 6 |
| Carreras / controles / escondites de coche | 12 / 11 / 11 | 6 / 7 / 8 | 6 / 5 / 8 |
| Edificios famosos donde se entra | 1 | 1 (y una cava y la estación) | 3 |
| Tren y autobús en marcha | sí | no | sí |

## Fases

### 0. Base firme (pequeña)
- Cerrar el arreglo de Magí: hoy queda 1 de 81 lugares del mapa donde aún se puede quedar encerrado (Casa Josep Cerdà).
- Un comprobador que recorra solo todos los lugares y termine todas las misiones. Se pasa al final de cada fase.

**Se prueba:** ningún punto del mapa te deja atrapado.

### 1. El casco antiguo, casa por casa (grande)
Primero una calle piloto, **Carrer de la Cort**, para decidir el nivel de detalle antes de seguir.
- **Fachadas reales:** leer las fotos oficiales del Catastro (puertas, balcones, persianas, color, piedra) y pasarlas al juego. El proyecto ya tiene la herramienta; la foto nunca se usa como imagen. **Hecho en 582 de las 587 casas** con fachada a menos de 250 m de la Plaça de la Vila (las 611 de arriba son todos los edificios del Catastro; aquí solo cuentan los que tienen una pared a la calle); 3 tienen la foto vacía, 1 estaba en obras y 1 era un solar. Después, hasta 1.399.
- **Tejados y árboles reales:** sacarlos del láser del ICGC en lugar de ponerlos por regla.
- **Suelo y mobiliario:** pavimento, farolas, bancos, fuentes y pilones de cada plaza.
- **Tiendas:** los nombres que están en OpenStreetMap (72), completados con los rótulos que se lean en las fotos y confirmados por ti.

**Se prueba:** pasear de la Rambla a la basílica y reconocer cada casa.

### 2. Monumentos y ruta modernista (grande)
- **Modelos propios:** Palau Reial (Vinseum), Palau Baltà, Sant Joan, Sant Francesc, la Trinitat, la estación, la Casa de la Festa Major, Cal Figarot, Casa Miró, Casa Berger, Casa Guasch, Casa de la Font-rodona, monument a Milà i Fontanals, monument als Falcons y dos o tres cavas. **Hechos todos menos las cavas**, y además otras casas de la ruta: 37 modelos en total, con el Casino (y su discoteca por dentro: `src/vila/casino.js`).
- **Las 33 paradas de la ruta modernista oficial** (la edición de 2025 tiene 33, no 34), con dirección, año y arquitecto, como colección que se completa a pie o en bici. **Hecho:** 3,9 km; 27 paradas con modelo propio y 6 con la fachada leída de su foto.
- Álbum de fotos propio. **Hecho:** 36 fotos guía, 155 placas de casas antiguas y los monumentos dibujados en el mapa.

**Se prueba:** completar la ruta modernista entera.

### 3. Jugabilidad al nivel de Barcelona (mediana)
Sustituir las 8 misiones que solo tenían sentido en Barcelona:

| En Barcelona | En Vilafranca |
|---|---|
| Ladrón en La Rambla | Carterista en el mercado del sábado |
| Truco en el MACBA | Truco en las gradas de una plaza |
| Metro o autobús | Coger la R4 en la estación |
| Entrevista de trabajo | Un día de vendimia: te contratan o no |
| Visitar la Sagrada Família | Entrar en la basílica y bajar a la cripta |
| Remar en la Ciutadella | Remover y servir en una cava |
| Zoo | Encontrar las bestias de la Festa Major |
| Acelerón en Plaça d'Espanya | Acelerón en la recta entre viñas |

Además: zonas de trucos, 6 carreras (ronda, viñas, polígono, Sant Pau, estación, nocturna), persecuciones con controles, 15 encargos y los retos que faltan.

**Hecho el 29/12/2026:** las 8 misiones de la tabla y todo lo del apartado «Además».

**Se prueba:** la lista de misiones llena en los cuatro modos.

### 4. Un pueblo vivo (grande)
- **Mercado de los sábados**, de 8 a 14 h: más de 200 paradas en Font dels Alls, Rambla de Sant Francesc, Carrer de la Cort y las plazas de la Vila, Sant Joan, Constitució, Vall del Castell, l'Oli y Jaume I. Producto de la tierra en Sant Joan y Constitució; planter en la Font dels Alls.
- **Tren R4** con el horario oficial de Renfe, y poder subir hasta el final del mapa.
- **Autobuses** en las 39 paradas del mapa. No he encontrado un horario abierto del bus urbano: sería estimado.
- **Viñas según el mes:** brotes, verde, vendimia, rojo y poda. Tractores en septiembre.
- Terrazas, repartos, salida del colegio y campanas a su hora.

**Se prueba:** el mismo paseo un sábado por la mañana y un martes por la noche.

### 5. Entrar en los edificios (grande)
Uno cada vez, por este orden: **basílica y cripta**, **una cava subterránea** y **Cal Figarot** en noche de ensayo.

**Se prueba:** entrar y salir andando y como paloma.

### 6. Festa Major (la joya, muy grande)
Un interruptor «Festa Major» que transforma el pueblo del 29 de agosto al 2 de septiembre, con los actos en su sitio y a su hora:
- **29:** repique y Tronada a las 12 h en la Rambla de Sant Francesc, cercavila, primera procesión y fuegos.
- **30:** matinades a las 7 h, diada castellera en la Plaça de la Vila, procesión a las 19:30 y entrada de Sant Fèlix hacia las 23:30.
- **31 y 1:** Falcons, Sant Ramon, Festa Major dels Petits y Ball de Foc.
- **2:** castillo de fuegos final.
- **El castell se juega:** colocar la pinya, seguir la gralla, subir a la canalla, cargar y descargar sin caer.
- **Los balls:** Drac, Diables, Àliga, Gegants, Nans, Cotonines, Panderetes, Pastorets, Cercolets, Figuetaires, Bastoners, Panderos, Gitanes, Falcons y los demás, cada uno con su traje y su paso.
- Se puede vivir como público, dentro de la pinya, como dimoni o como paloma.

**Se prueba:** vivir el día de Sant Fèlix de la mañana a la noche.

### 7. La historia y el pulido (mediana)
- Una campaña que enlaza paloma, encargos, vendimia y Festa Major, con los mismos personajes.
- Tutorial y portada propios, rendimiento, móvil y revisión de textos.

## Orden recomendado
0 → 1 (calle piloto) → 3 → 1 (resto) → 2 → 4 → 6 → 5 → 7.
La jugabilidad va pronto para que haya algo que hacer mientras crece el detalle. La Festa Major va antes que los interiores porque es lo que ningún otro juego tiene.

## Reglas de todas las fases
- Barcelona no cambia: tests y arranque de las dos ciudades antes de cada commit.
- Cada dato lleva fuente, y lo estimado o inventado se marca en `docs/CITIES.md`.
- Personas y diálogos inventados; ninguna persona real. Entidades y marcas reales, solo como lugar, sin poner palabras en su boca.
- Nada de pago sin tu permiso. Los textos van sin voces grabadas: el proyecto original usa ElevenLabs, que es de pago.
- Mantener la fluidez actual: detalle completo cerca y versiones sencillas de lejos.

## Riesgos
| Riesgo | Qué hago |
|---|---|
| Fotos del Catastro antiguas, tapadas o ausentes | Marcar la casa como dudosa y dejar la fachada estimada. He visto una foto real; falta medir cuántas hay |
| Los trajes y pasos de los balls son delicados: un error se nota en el pueblo | Contrastarlos con las fichas de patrimonio de cada ball y que los revises tú antes de darlos por buenos |
| Un castell con pinya llena y la plaza repleta pesan mucho | Probar primero el rendimiento con figuras sencillas |
| El orden actual del seguici no está comprobado | Buscar el protocolo municipal de 2006 |

## Fuentes consultadas
- [Ruta Modernista, Turisme Vilafranca (2025)](https://www.turismevilafranca.com/sites/default/files/2026-05/4_Revista%20Ruta%20Modernista%20cat-eng_2025.pdf%20%281%29.pdf)
- [Ruta Modernista, Turisme Vilafranca (2017)](https://www.turismevilafranca.com/sites/default/files/2023-10/Ruta%20Modernista.pdf)
- [El Mercat dels dissabtes, Turisme Vilafranca](https://www.turismevilafranca.com/sites/default/files/2023-10/Mercat%20dissabtes.pdf)
- [Festa Major de Sant Fèlix, mapa de patrimoni de la Diputació](https://patrimonicultural.diba.cat/print/pdf/node/73500)
- [Festa Major de Vilafranca del Penedès, Viquipèdia](https://ca.wikipedia.org/wiki/Festa_Major_de_Vilafranca_del_Pened%C3%A8s)
- [Horarios de Cercanías, Renfe, CC BY 4.0](https://data.renfe.com/dataset/horarios-cercanias)
- Recuentos: código de esta rama, Catastro y OpenStreetMap, diciembre de 2026
