// Especies y razas de la app. `cat` es la categoría de Wikimedia Commons de la
// que salen las fotos: es lo que garantiza que el nombre y la foto coincidan.

export const GROUPS = {
  monkey: { emoji: "🐒", label: "Changos", next: "Otro chango" },
  cat: { emoji: "🐱", label: "Gatos", next: "Otro gato" },
  dog: { emoji: "🐶", label: "Perros", next: "Otro perro" },
  all: { emoji: "🐾", label: "Todos", next: "Otro animal" }
};

const monkey = [
  ["chimpance", "Chimpancé", "Pan troglodytes", "Fabrica herramientas: pela ramitas para pescar termitas."],
  ["bonobo", "Bonobo", "Pan paniscus", "En sus grupos, las hembras suelen llevar la voz cantante."],
  ["gorila", "Gorila", "Gorilla", "Cada noche arma un nido nuevo de hojas para dormir."],
  ["orangutan", "Orangután", "Pongo", "Su nombre viene del malayo y significa «persona del bosque»."],
  ["mandril", "Mandril", "Mandrillus sphinx", "Los machos dominantes lucen los colores más intensos en la cara."],
  ["babuino", "Babuino oliva", "Papio anubis", "Vive en tropas que pueden pasar de cien integrantes."],
  ["gelada", "Gelada", "Theropithecus gelada", "Vive en las montañas de Etiopía y come sobre todo pasto."],
  ["macaco-japones", "Macaco japonés", "Macaca fuscata", "En invierno, algunos se bañan en aguas termales para calentarse."],
  ["macaco-rhesus", "Macaco rhesus", "Macaca mulatta", "El factor Rh de la sangre lleva su nombre."],
  ["macaco-gibraltar", "Macaco de Berbería", "Macaca sylvanus", "Es el único mono que vive en libertad en Europa: en Gibraltar."],
  ["lemur-anillado", "Lémur de cola anillada", "Lemur catta", "Los machos compiten con «peleas de olor» agitando la cola."],
  ["lemur-rojo", "Lémur rufo rojo", "Varecia rubra", "Bebe néctar y, de paso, poliniza las flores con el hocico."],
  ["gibon", "Gibón de manos blancas", "Hylobates lar", "Se columpia de rama en rama con los brazos: es un acróbata."],
  ["siamang", "Siamang", "Symphalangus syndactylus", "Infla un saco en la garganta para cantar a todo volumen."],
  ["narigudo", "Mono narigudo", "Nasalis larvatus", "Es muy buen nadador y tiene los dedos parcialmente palmeados."],
  ["mono-arana", "Mono araña", "Ateles geoffroyi", "Su cola funciona como una quinta mano."],
  ["titi", "Tití común", "Callithrix jacchus", "Roe la corteza de los árboles para beber su savia y su goma."],
  ["tamarino-emperador", "Tamarino emperador", "Saguinus imperator", "Sí, las hembras también tienen bigotazo."],
  ["tamarino-leon", "Tití león dorado", "Leontopithecus rosalia", "Estuvo al borde de la extinción y los programas de cría lo ayudaron a volver."],
  ["capuchino", "Mono capuchino", "Cebus capucinus", "Lo llamaron así porque recuerda el hábito de los frailes capuchinos."],
  ["mono-ardilla", "Mono ardilla", "Saimiri", "Usa la cola para equilibrarse, no para agarrarse."],
  ["aullador", "Mono aullador", "Alouatta palliata", "Su rugido se oye a kilómetros de distancia."],
  ["uakari", "Uakarí calvo", "Cacajao calvus", "Una cara muy roja suele ser señal de buena salud."],
  ["saki", "Saki de cara blanca", "Pithecia pithecia", "Solo los machos tienen la cara blanca."],
  ["colobo", "Colobo guereza", "Colobus guereza", "Casi no tiene pulgares, y aun así salta de maravilla."],
  ["loris", "Loris perezoso", "Nycticebus", "Es uno de los pocos mamíferos venenosos que existen."],
  ["tarsero", "Tarsero filipino", "Carlito syrichta", "No puede mover los ojos, así que gira la cabeza casi por completo."],
  ["langur-dorado", "Langur chato dorado", "Rhinopithecus roxellana", "Soporta inviernos con nieve en las montañas de China."]
];

const cat = [
  ["siames", "Siamés", "Siamese cats", "Su pelaje es más oscuro donde el cuerpo está más frío."],
  ["persa", "Persa", "Persian cats", "Ese pelazo necesita cepillado prácticamente a diario."],
  ["maine-coon", "Maine Coon", "Maine Coon", "Es una de las razas de gato doméstico más grandes."],
  ["bengali", "Bengalí", "Bengal cats", "Desciende de cruces entre gatos domésticos y gatos leopardo."],
  ["esfinge", "Esfinge", "Sphynx cats", "No es del todo calvo: suele tener una pelusita fina."],
  ["britanico", "Británico de pelo corto", "British Shorthair", "Se dice que inspiró al Gato de Cheshire."],
  ["bosque-noruega", "Bosque de Noruega", "Norwegian Forest Cat", "Su pelaje doble lo protege del frío y del agua."],
  ["azul-ruso", "Azul ruso", "Russian Blue", "Su pelo azul grisáceo contrasta con unos ojos verdes."],
  ["abisinio", "Abisinio", "Abyssinian cats", "Cada pelo de su lomo tiene varias bandas de color."],
  ["ragdoll", "Ragdoll", "Ragdoll", "Su nombre significa «muñeca de trapo»: se afloja al cargarlo."]
];

const dog = [
  ["labrador", "Labrador", "Labrador Retriever", "Sus antepasados ayudaban a pescadores en Terranova."],
  ["golden", "Golden retriever", "Golden Retriever", "Nació en Escocia como perro cobrador de caza."],
  ["beagle", "Beagle", "Beagle", "Su olfato es tan bueno que trabaja en aeropuertos."],
  ["salchicha", "Perro salchicha", "Dachshund", "Su nombre alemán significa «perro tejón»."],
  ["pug", "Pug", "Pug", "Fue perro de compañía de la nobleza china."],
  ["husky", "Husky siberiano", "Siberian Husky", "Puede tener un ojo de cada color."],
  ["border-collie", "Border collie", "Border Collie", "Una perrita llamada Chaser aprendió más de mil nombres de juguetes."],
  ["chihuahua", "Chihuahua", "Chihuahua (dog)", "Lleva el nombre del estado mexicano de Chihuahua."],
  ["dalmata", "Dálmata", "Dalmatian (dog)", "Nace completamente blanco: las manchas aparecen después."],
  ["caniche", "Caniche", "Poodle", "Su corte famoso empezó como ayuda para nadar mejor."],
  ["shiba", "Shiba inu", "Shiba Inu", "Es una raza japonesa y la cara del meme «doge»."],
  ["xolo", "Xoloitzcuintle", "Xoloitzcuintle", "Los mexicas creían que guiaba a las almas al inframundo."],
  ["pastor-aleman", "Pastor alemán", "German Shepherd Dog", "Es de los perros más usados en búsqueda y rescate."],
  ["san-bernardo", "San Bernardo", "St. Bernard (dog)", "Rescataba viajeros en los Alpes. El barrilito es leyenda."]
];

const build = (group, rows) =>
  rows.map(([id, name, commons, fact]) => ({ id, group, name, cat: commons, fact }));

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
