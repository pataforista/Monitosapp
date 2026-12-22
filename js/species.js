// Especies y razas de la app. `cat` es la categoría de Wikimedia Commons de la
// que salen las fotos y `words` lo que debe decir el nombre del archivo. Hacen
// falta ambos: las subcategorías incluyen esculturas, cómics y hasta personas.

export const GROUPS = {
  monkey: { emoji: "🐒", label: "Changos", next: "Otro chango" },
  cat: { emoji: "🐱", label: "Gatos", next: "Otro gato" },
  dog: { emoji: "🐶", label: "Perros", next: "Otro perro" },
  all: { emoji: "🐾", label: "Todos", next: "Otro animal" }
};

const monkey = [
  ["chimpance", "Chimpancé", "Pan troglodytes", "Fabrica herramientas: pela ramitas para pescar termitas.", /chimp|troglodytes|schimpans/i],
  ["bonobo", "Bonobo", "Pan paniscus", "En sus grupos, las hembras suelen llevar la voz cantante.", /bonobo|paniscus/i],
  ["gorila", "Gorila", "Gorilla", "Cada noche arma un nido nuevo de hojas para dormir.", /gorill(?!az)|gorila/i],
  ["orangutan", "Orangután", "Pongo", "Su nombre viene del malayo y significa «persona del bosque».", /orang|pongo/i],
  ["mandril", "Mandril", "Mandrillus sphinx", "Los machos dominantes lucen los colores más intensos en la cara.", /mandril/i],
  ["babuino", "Babuino oliva", "Papio anubis", "Vive en tropas que pueden pasar de cien integrantes.", /baboon|papio|pavian/i],
  ["gelada", "Gelada", "Theropithecus gelada", "Vive en las montañas de Etiopía y come sobre todo pasto.", /gelada|theropithecus/i],
  ["macaco-japones", "Macaco japonés", "Macaca fuscata", "En invierno, algunos se bañan en aguas termales para calentarse.", /japan|fuscata|snow monkey|jigokudani/i],
  ["macaco-rhesus", "Macaco rhesus", "Macaca mulatta", "El factor Rh de la sangre lleva su nombre.", /rhesus|mulatta/i],
  ["macaco-gibraltar", "Macaco de Berbería", "Macaca sylvanus", "Es el único mono que vive en libertad en Europa: en Gibraltar.", /barbary|sylvanus|gibraltar|berber|magot/i],
  ["lemur-anillado", "Lémur de cola anillada", "Lemur catta", "Los machos compiten con «peleas de olor» agitando la cola.", /ring.?tailed|catta|lemur/i],
  ["lemur-rojo", "Lémur rufo rojo", "Varecia rubra", "Bebe néctar y, de paso, poliniza las flores con el hocico.", /red ruffed|rubra|vari/i],
  ["gibon", "Gibón de manos blancas", "Hylobates lar", "Se columpia de rama en rama con los brazos: es un acróbata.", /gibbon|hylobates|lar\b/i],
  ["siamang", "Siamang", "Symphalangus syndactylus", "Infla un saco en la garganta para cantar a todo volumen.", /siamang|syndactylus/i],
  ["narigudo", "Mono narigudo", "Nasalis larvatus", "Es muy buen nadador y tiene los dedos parcialmente palmeados.", /proboscis|nasalis|larvatus|nasenaffe/i],
  ["mono-arana", "Mono araña", "Ateles geoffroyi", "Su cola funciona como una quinta mano.", /spider|ateles|geoffroyi|araña/i],
  ["titi", "Tití común", "Callithrix jacchus", "Roe la corteza de los árboles para beber su savia y su goma.", /marmoset|callithrix|jacchus|sagui|büschelaffe/i],
  ["tamarino-emperador", "Tamarino emperador", "Saguinus imperator", "Sí, las hembras también tienen bigotazo.", /emperor|imperator|kaiserschnurrbart/i],
  ["tamarino-leon", "Tití león dorado", "Leontopithecus rosalia", "Estuvo al borde de la extinción y los programas de cría lo ayudaron a volver.", /golden lion|leontopithecus|rosalia|l(ö|oe)wen/i],
  ["capuchino", "Mono capuchino", "Cebus capucinus", "Lo llamaron así porque recuerda el hábito de los frailes capuchinos.", /capuchin|cebus|capucinus|white.?(faced|headed)|cara ?blanca/i],
  ["mono-ardilla", "Mono ardilla", "Saimiri", "Usa la cola para equilibrarse, no para agarrarse.", /squirrel|saimiri|totenkopf/i],
  ["aullador", "Mono aullador", "Alouatta palliata", "Su rugido se oye a kilómetros de distancia.", /howler|alouatta|palliata|aullador|congo/i],
  ["uakari", "Uakarí calvo", "Cacajao calvus", "Una cara muy roja suele ser señal de buena salud.", /uakari|cacajao/i],
  ["saki", "Saki de cara blanca", "Pithecia pithecia", "Solo los machos tienen la cara blanca.", /saki|pithecia/i],
  ["colobo", "Colobo guereza", "Colobus guereza", "Casi no tiene pulgares, y aun así salta de maravilla.", /colob|guereza/i],
  ["loris", "Loris perezoso", "Nycticebus", "Es uno de los pocos mamíferos venenosos que existen.", /loris|nycticebus/i],
  ["tarsero", "Tarsero filipino", "Carlito syrichta", "No puede mover los ojos, así que gira la cabeza casi por completo.", /tarsi|syrichta/i],
  ["langur-dorado", "Langur chato dorado", "Rhinopithecus roxellana", "Soporta inviernos con nieve en las montañas de China.", /snub|roxellana|rhinopithecus|golden monkey|goldstumpf/i]
];

const cat = [
  ["siames", "Siamés", "Siamese cats", "Su pelaje es más oscuro donde el cuerpo está más frío.", /siam/i],
  ["persa", "Persa", "Persian cats", "Ese pelazo necesita cepillado prácticamente a diario.", /persian|perser|persa|persan/i],
  ["maine-coon", "Maine Coon", "Maine Coon cats", "Es una de las razas de gato doméstico más grandes.", /coon/i],
  ["bengali", "Bengalí", "Bengal cats", "Desciende de cruces entre gatos domésticos y gatos leopardo.", /bengal/i],
  ["esfinge", "Esfinge", "Sphynx (cat)", "No es del todo calvo: suele tener una pelusita fina.", /sphynx|sphinx/i],
  ["britanico", "Británico de pelo corto", "British Shorthair cats", "Se dice que inspiró al Gato de Cheshire.", /british|bsh\b|britisch/i],
  ["bosque-noruega", "Bosque de Noruega", "Norwegian Forest Cats", "Su pelaje doble lo protege del frío y del agua.", /norw|skogkatt|skaukatt/i],
  ["azul-ruso", "Azul ruso", "Russian Blue cats", "Su pelo azul grisáceo contrasta con unos ojos verdes.", /russian|russisch|russe/i],
  ["abisinio", "Abisinio", "Abyssinian cats", "Cada pelo de su lomo tiene varias bandas de color.", /abys|abes/i],
  ["ragdoll", "Ragdoll", "Ragdoll cats", "Su nombre significa «muñeca de trapo»: se afloja al cargarlo.", /ragdoll/i]
];

const dog = [
  ["labrador", "Labrador", "Labrador Retriever", "Sus antepasados ayudaban a pescadores en Terranova.", /labrador|\blab\b/i],
  ["golden", "Golden retriever", "Golden Retriever", "Nació en Escocia como perro cobrador de caza.", /golden/i],
  ["beagle", "Beagle", "Beagle (dog)", "Su olfato es tan bueno que trabaja en aeropuertos.", /beagle/i],
  ["salchicha", "Perro salchicha", "Dachshund", "Su nombre alemán significa «perro tejón».", /dachs|dackel|teckel|salchicha|wiener/i],
  ["pug", "Pug", "Pug", "Fue perro de compañía de la nobleza china.", /\bpug|mops|carlin/i],
  ["husky", "Husky siberiano", "Siberian Husky", "Puede tener un ojo de cada color.", /husk/i],
  ["border-collie", "Border collie", "Border Collie", "Una perrita llamada Chaser aprendió más de mil nombres de juguetes.", /collie/i],
  ["chihuahua", "Chihuahua", "Chihuahua (dog)", "Lleva el nombre del estado mexicano de Chihuahua.", /chihua/i],
  ["dalmata", "Dálmata", "Dalmatian", "Nace completamente blanco: las manchas aparecen después.", /dalmat/i],
  ["caniche", "Caniche", "Poodles", "Su corte famoso empezó como ayuda para nadar mejor.", /poodle|caniche|pudel/i],
  ["shiba", "Shiba inu", "Shiba Inu", "Es una raza japonesa y la cara del meme «doge».", /shiba/i],
  ["xolo", "Xoloitzcuintle", "Xoloitzquintle", "Los mexicas creían que guiaba a las almas al inframundo.", /xolo|mexican hairless/i],
  ["pastor-aleman", "Pastor alemán", "German Shepherd Dog", "Es de los perros más usados en búsqueda y rescate.", /shepherd|sch(ä|ae)ferhund|\bgsd\b|alsatian/i],
  ["san-bernardo", "San Bernardo", "St. Bernard dog", "Rescataba viajeros en los Alpes. El barrilito es leyenda.", /bernard|bernhard/i]
];

const build = (group, rows) =>
  rows.map(([id, name, commons, fact, words]) => ({ id, group, name, cat: commons, fact, words }));

export const SPECIES = [...build("monkey", monkey), ...build("cat", cat), ...build("dog", dog)];

const byId = new Map(SPECIES.map((s) => [s.id, s]));
export const getSpecies = (id) => byId.get(id) || null;
export const speciesOf = (group) =>
  group === "all" ? SPECIES : SPECIES.filter((s) => s.group === group);

/** Busca una especie por nombre en español, sin importar acentos ni mayúsculas. */
export function findSpecies(text) {
  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const q = norm(text).replace(/^(gato|perro|mono|chango)s? /, "");
  if (q.length < 3) return null;
  const singular = q.replace(/s$/, "");
  return SPECIES.find((s) => [q, singular].includes(norm(s.name).replace(/^(gato|perro|mono) /, ""))
    || norm(s.cat) === q) || null;
}
