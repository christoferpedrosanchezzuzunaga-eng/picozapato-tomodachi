/**
 * Field Journal pages, cosmetic hats, and growth stage metadata for Picozapato (Balaeniceps rex).
 * All user-facing copy is in natural Spanish with real Shoebill Stork biology.
 */

export const STAGE_NAMES = ['Huevo', 'Polluelo', 'Joven', 'Adulto', 'Soberano'];

export const HATS = [
  {
    id: null,
    name: 'Sin accesorio',
    unlockHint: 'Disponible desde el inicio',
    cost: 0,
  },
  {
    id: 'lily',
    name: 'Nenúfar Real',
    unlockHint: 'Consíguelo con 12 peces del pantano',
    cost: 12,
  },
  {
    id: 'explorer',
    name: 'Casco Explorador',
    unlockHint: 'Consíguelo con 20 peces del pantano',
    cost: 20,
  },
  {
    id: 'crown',
    name: 'Corona del Rey',
    unlockHint: 'Consíguelo con 35 peces para coronar al rey del humedal',
    cost: 35,
  },
];

export const BOOK_PAGES = [
  {
    id: 1,
    title: 'El Huevo del Pantano',
    subtitle: 'Un nido flotante entre papiros africanos',
    category: 'Origen',
    unlockHint: 'Desbloqueada al comenzar tu aventura',
    fact: 'El picozapato (Balaeniceps rex) construye enormes nidos flotantes de hasta un metro de diámetro con tallos de papiro y juncos en humedales de África oriental y central. Allí deposita entre uno y tres huevos blancos con tonos azulados.',
    funNote: 'Cuando hace demasiado calor, los padres llenan su gran pico de agua del pantano y la vierten suavemente sobre los huevos para mantenerlos frescos.',
    iconId: 'egg',
  },
  {
    id: 2,
    title: '¡Nació el Polluelo!',
    subtitle: 'Plumón gris plateado y mucha hambre',
    category: 'Crecimiento',
    unlockHint: 'Calienta el huevo hasta que eclosione',
    fact: 'Tras unos 30 días de incubación, nace un polluelo cubierto de suave plumón gris plateado. Al principio su pico es más pequeño y recto, pero crece rápidamente durante las primeras semanas mientras los padres lo alimentan con pescado.',
    funNote: 'El joven picozapato tarda alrededor de tres meses en dar sus primeros vuelos sobre el pantano.',
    iconId: 'chick',
  },
  {
    id: 3,
    title: 'El Pico de Zueco',
    subtitle: 'Una herramienta única de 24 centímetros',
    category: 'Anatomía',
    unlockHint: 'Alimenta a tu picozapato 3 veces',
    fact: 'Su enorme pico con forma de zueco puede medir hasta 24 cm de largo y 10 cm de ancho, siendo uno de los más anchos del mundo aviar. Termina en un gancho afilado perfecto para sujetar presas resbaladizas.',
    funNote: 'Su nombre científico, Balaeniceps rex, significa literalmente «rey cabeza de ballena» por la silueta maciza de su cabeza y pico.',
    iconId: 'beak',
  },
  {
    id: 4,
    title: 'La Reverencia Real',
    subtitle: 'Etiqueta elegante del humedal',
    category: 'Conducta',
    unlockHint: 'Haz 3 reverencias con tu picozapato',
    fact: 'El picozapato es famoso por saludar inclinando profundamente la cabeza, agitando ligeramente el cuello y desplegando sus alas. En la naturaleza usa este gesto cortés con su pareja o en encuentros pacíficos.',
    funNote: 'Quienes trabajan en reservas naturales suelen devolverle la reverencia: si le respondes con respeto, suele mostrarse tranquilo y confiado.',
    iconId: 'bow',
  },
  {
    id: 5,
    title: 'Sonido de Ametralladora',
    subtitle: 'Percusión rápida con el pico hueco',
    category: 'Comunicación',
    unlockHint: 'Haz 3 clac-clac o alcanza la etapa Joven',
    fact: 'Aunque pasa casi todo el día en silencio absoluto, el picozapato golpea rápidamente sus dos mandíbulas huecas para producir un estruendoso «clac-clac-clac» muy parecido al repiqueteo de una ametralladora.',
    funNote: 'Este redoble resuena a larga distancia entre los papiros y sirve para saludar a su pareja, defender el nido o mostrar emoción.',
    iconId: 'clatter',
  },
  {
    id: 6,
    title: 'El Cazador Estatua',
    subtitle: 'Paciencia infinita y emboscada relámpago',
    category: 'Caza',
    unlockHint: 'Atrapa 3 peces en el minijuego Cazador Estatua',
    fact: 'Caza quedándose completamente inmóvil durante largos minutos en aguas poco profundas. Cuando un pez pulmonado (Protopterus), una tilapia o una serpiente acuática sube a respirar, se lanza de golpe hacia adelante.',
    funNote: 'Su ataque se llama «colapso»: se deja caer con las alas abiertas sobre el agua y atrapa a la presa con un solo chasquido del pico.',
    iconId: 'fish',
  },
  {
    id: 7,
    title: 'Guardián del Humedal',
    subtitle: 'Especialista de los pantanos de papiro',
    category: 'Hábitat',
    unlockHint: 'Limpia el humedal 3 veces',
    fact: 'Habita extensos pantanos de agua dulce como el Sudd en Sudán del Sur, el lago Victoria en Uganda y Bangweulu en Zambia. Sus dedos largos y delgados reparten su peso para caminar sobre vegetación flotante sin hundirse.',
    funNote: 'Los humedales sanos limpian el agua y albergan cientos de especies; cuidar su pantano mantiene vivo todo el ecosistema.',
    iconId: 'swamp',
  },
  {
    id: 8,
    title: 'Un Dinosaurio Vivo',
    subtitle: 'Especie Vulnerable que debemos proteger',
    category: 'Conservación',
    unlockHint: 'Haz crecer a tu picozapato hasta la etapa Adulto',
    fact: 'Con hasta 1,5 metros de altura y más de 2,5 metros de envergadura, el picozapato parece sacado de la era de los dinosaurios. A pesar de su aspecto de cigüeña, sus parientes más cercanos son los pelícanos.',
    funNote: 'Está clasificado como especie Vulnerable por la UICN: se estima que quedan entre 3.300 y 5.300 adultos en libertad debido a la pérdida de humedales.',
    iconId: 'crown',
  },
  {
    id: 9,
    title: 'El Soberano del Sudd',
    subtitle: 'Majestad milenaria de los humedales',
    category: 'Leyenda',
    unlockHint: 'Alcanza la etapa final Soberano',
    fact: 'En libertad un picozapato puede superar los 35 años de vida. Con hasta 2,6 metros de envergadura, planea en silencio aprovechando las corrientes térmicas sobre los pantanos de papiro.',
    funNote: 'Aunque impone respeto por su tamaño prehistórico, suele ser un ave solitaria, serena y muy territorial con su humedal.',
    iconId: 'crown',
  },
];
