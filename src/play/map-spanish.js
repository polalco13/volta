// The city's names are Catalan, but many people type them in Spanish: "Plaza de España", "Calle Aragón", "Paseo de San Juan".
// Pairs of a Spanish word and the Catalan one that stands in the names, written as plain() of map-search.js leaves them: lower case, no accents.

const KINDS = 'c carrer, calle carrer, av avinguda, avda avinguda, avenida avinguda, pg passeig, paseo passeig, pl placa, plaza placa, ptge passatge, pasaje passatge, travesera travessera, camino cami, parque parc, jardines jardins, ramblas rambla';
const WORDS = 'andres andreu, antonio antoni, aragon arago, arco arc, asuncion assumpcio, ayuntamiento ajuntament, barrio barri, borne born, bosque bosc, bruch bruc, carmen carme, caspe casp, castillo castell, cataluna catalunya, cementerio cementiri, cerdena sardenya, ciento cent, ciudadela ciutadella, clemente climent, colon colom, comercio comerc, concepcion concepcio, conde comte, consejo consell, corcega corsega, cortes corts, cruz creu, cubierta coberta, diputacion diputacio, duque duc, encantes encants, entenza entenca, espana espanya, estacion estacio, estadio estadi, felipe felip, fernando ferran, francisco francesc, fuente font, gerona girona, gervasio gervasi, glorias glories, iglesia esglesia, jaime jaume, jorge jordi, jose josep, juan joan, lauria lluria, layetana laietana, lepanto lepant, lerida lleida, lorenzo llorenc, luis lluis, march marc, maritimo maritim, martin marti, mayo maig, mayor major, mercado mercat, merced merce, miguel miquel, montana muntanya, montjuich montjuic, muelle moll, museo museu, napoles napols, norte nord, nueva nova, nuevo nou, obispo bisbe, olimpico olimpic, pablo pau, palacio palau, paralelo parallel, pedro pere, pelayo pelai, playa platja, provenza provenca, pueblo poble, puerto port, real reial, rey rei, rosellon rossello, san sant, santo sant, sebastian sebastia, seco sec, teatro teatre, trinidad trinitat, triunfo triomf, universidad universitat, urgel urgell, valle vall, vicente vicenc, vieja vella';
/** Names that are not put over word by word. */
const WHOLE = [['mayor de gracia', 'gran de gracia'], ['puerta del angel', 'portal de langel'], ['virgen', 'mare de deu']];

const pairs = s => s.split(', ').map(p => p.split(' ')), NAMES = pairs(WORDS), CATALAN = new Map([...pairs(KINDS), ...NAMES]);

/** Plain text with its Spanish words in Catalan. The last word may be unfinished: "rosell" is on its way to "rosellon". Not so for the kinds of street: "call" is the Carrer del Call. */
export function catalan(t) {
  for (const [es, ca] of WHOLE) t = t.replace(new RegExp(`\\b${es}\\b`), ca);
  const words = t.split(' '), last = words.at(-1); if (last.length > 3 && !CATALAN.has(last)) for (const [es, ca] of NAMES) if (es.startsWith(last) && !ca.startsWith(last)) { words[words.length - 1] = ca; break; }
  return words.map(w => CATALAN.get(w) || w).join(' ');
}
