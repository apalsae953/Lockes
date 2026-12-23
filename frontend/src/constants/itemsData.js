// Objetos equipables más usados. Los nombres en español son los oficiales (PokéAPI).
export const COMMON_ITEMS = [
  // Objetos competitivos comunes
  { name: 'leftovers', es: 'Restos', desc: 'Recupera 1/16 de los PS máximos al final de cada turno.' },
  { name: 'life-orb', es: 'Vidasfera', desc: 'Potencia los movimientos un 30% a costa de perder un 10% de PS máximos.' },
  { name: 'choice-band', es: 'Cinta Elección', desc: 'Aumenta el Ataque un 50% pero solo permite usar un movimiento.' },
  { name: 'choice-specs', es: 'Gafas Elección', desc: 'Aumenta el Ataque Especial un 50% pero solo permite usar un movimiento.' },
  { name: 'choice-scarf', es: 'Pañuelo Elección', desc: 'Aumenta la Velocidad un 50% pero solo permite usar un movimiento.' },
  { name: 'eviolite', es: 'Mineral Evol', desc: 'Aumenta un 50% la Defensa y Def. Especial de un Pokémon que pueda evolucionar.' },
  { name: 'rocky-helmet', es: 'Casco Dentado', desc: 'Resta 1/6 de los PS máximos al rival que le golpee con un ataque de contacto.' },
  { name: 'focus-sash', es: 'Banda Aguante', desc: 'Evita el debilitamiento fulminante dejando 1 PS si el portador tiene el 100% de PS.' },
  { name: 'black-sludge', es: 'Lodo Negro', desc: 'Restaura 1/16 de PS al tipo Veneno. Daña a otros tipos.' },
  { name: 'expert-belt', es: 'Cinta Experto', desc: 'Potencia los movimientos súper efectivos un 20%.' },
  { name: 'assault-vest', es: 'Chaleco Asalto', desc: 'Aumenta la Defensa Especial un 50% pero impide usar movimientos de estado.' },
  { name: 'light-clay', es: 'Refleluz', desc: 'Prolonga la duración de Reflejo y Pantalla de Luz a 8 turnos.' },
  { name: 'heavy-duty-boots', es: 'Botas Gruesas', desc: 'Evita los daños y efectos de las trampa de entrada (Trampa Rocas, Red Viscosa, etc.).' },
  { name: 'air-balloon', es: 'Globo Helio', desc: 'Otorga inmunidad a movimientos de tipo Tierra. Estalla al recibir un golpe.' },
  { name: 'weakness-policy', es: 'Seguro Debilidad', desc: 'Aumenta mucho el Ataque y At. Especial al recibir un golpe súper efectivo.' },
  { name: 'shell-bell', es: 'Cascabel Concha', desc: 'El portador recupera un 1/8 del daño infligido al oponente.' },
  { name: 'quick-claw', es: 'Garra Rápida', desc: 'Otorga un 20% de probabilidad de atacar en primer lugar dentro de la prioridad.' },
  { name: 'bright-powder', es: 'Polvo Brillo', desc: 'Reduce un 10% la precisión de los movimientos del rival.' },
  { name: 'scope-lens', es: 'Periscopio', desc: 'Aumenta la probabilidad de asestar golpes críticos en un nivel.' },
  { name: 'wide-lens', es: 'Lupa', desc: 'Aumenta un 10% la precisión de los movimientos del portador.' },
  { name: 'zoom-lens', es: 'Telescopio', desc: 'Aumenta la precisión un 20% si el portador ataca después del objetivo.' },
  { name: 'muscle-band', es: 'Cinta Fuerte', desc: 'Aumenta la potencia de los movimientos físicos un 10%.' },
  { name: 'wise-glasses', es: 'Gafas Especiales', desc: 'Aumenta la potencia de los movimientos especiales un 10%.' },
  { name: 'flame-orb', es: 'Llamasfera', desc: 'Induce quemadura al portador al final del turno.' },
  { name: 'toxic-orb', es: 'Toxisfera', desc: 'Induce envenenamiento grave al portador al final del turno.' },
  { name: 'focus-band', es: 'Cinta Aguante', desc: 'Tiene un 10% de probabilidad de evitar el debilitamiento dejando al portador con 1 PS.' },
  { name: 'soothe-bell', es: 'Cascabel Alivio', desc: 'El portador gana más amistad de lo habitual.' },
  { name: 'amulet-coin', es: 'Moneda Amuleto', desc: 'Duplica las ganancias de dinero en los combates.' },
  { name: 'lucky-egg', es: 'Huevo Suerte', desc: 'Aumenta la experiencia ganada en combate un 50%.' },
  { name: 'exp-share', es: 'Repartir Exp', desc: 'Comparte parte de la experiencia ganada con el portador.' },

  // Bayas
  { name: 'oran-berry', es: 'Baya Aranja', desc: 'Restaura 10 PS si los PS bajan del 50%.' },
  { name: 'sitrus-berry', es: 'Baya Zidra', desc: 'Restaura un 25% de los PS máximos si los PS bajan del 50%.' },
  { name: 'lum-berry', es: 'Baya Ziuela', desc: 'Cura cualquier estado alterado o la confusión en combate.' },
  { name: 'pecha-berry', es: 'Baya Meloc', desc: 'Cura el envenenamiento en combate.' },
  { name: 'cheri-berry', es: 'Baya Zreza', desc: 'Cura la parálisis en combate.' },
  { name: 'chesto-berry', es: 'Baya Atania', desc: 'Despierta al portador del sueño en combate.' },
  { name: 'rawst-berry', es: 'Baya Safre', desc: 'Cura las quemaduras en combate.' },
  { name: 'aspear-berry', es: 'Baya Perasi', desc: 'Cura la congelación en combate.' },
  { name: 'leppa-berry', es: 'Baya Zanama', desc: 'Restaura 10 PP de un movimiento cuyo PP llegue a 0.' },
  { name: 'persim-berry', es: 'Baya Caquic', desc: 'Cura la confusión en combate.' },
  { name: 'yache-berry', es: 'Baya Rimoya', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Hielo.' },
  { name: 'chilan-berry', es: 'Baya Chilan', desc: 'Reduce a la mitad el daño de un ataque de tipo Normal.' },
  { name: 'babiri-berry', es: 'Baya Baribá', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Acero.' },
  { name: 'colbur-berry', es: 'Baya Dillo', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Siniestro.' },
  { name: 'payapa-berry', es: 'Baya Payapa', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Psíquico.' },
  { name: 'shuca-berry', es: 'Baya Acardo', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Tierra.' },
  { name: 'coba-berry', es: 'Baya Kouba', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Volador.' },
  { name: 'tanga-berry', es: 'Baya Yecana', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Bicho.' },
  { name: 'haban-berry', es: 'Baya Anjiro', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Dragón.' },
  { name: 'roseli-berry', es: 'Baya Hibis', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Hada.' },
  { name: 'chople-berry', es: 'Baya Pomaro', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Lucha.' },
  { name: 'kebia-berry', es: 'Baya Kebia', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Veneno.' },
  { name: 'kasib-berry', es: 'Baya Drasi', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Fantasma.' },
  { name: 'rindo-berry', es: 'Baya Tamar', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Planta.' },
  { name: 'occa-berry', es: 'Baya Caoca', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Fuego.' },
  { name: 'passho-berry', es: 'Baya Pasio', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Agua.' },
  { name: 'wacan-berry', es: 'Baya Gualot', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Eléctrico.' },
  { name: 'charti-berry', es: 'Baya Alcho', desc: 'Reduce a la mitad el daño de un ataque súper efectivo de tipo Roca.' },

  // Objetos potenciadores de tipo
  { name: 'charcoal', es: 'Carbón', desc: 'Aumenta la potencia de los movimientos de tipo Fuego un 20%.' },
  { name: 'mystic-water', es: 'Agua Mística', desc: 'Aumenta la potencia de los movimientos de tipo Agua un 20%.' },
  { name: 'miracle-seed', es: 'Semilla Milagro', desc: 'Aumenta la potencia de los movimientos de tipo Planta un 20%.' },
  { name: 'magnet', es: 'Imán', desc: 'Aumenta la potencia de los movimientos de tipo Eléctrico un 20%.' },
  { name: 'never-melt-ice', es: 'Hielo Perpetuo', desc: 'Aumenta la potencia de los movimientos de tipo Hielo un 20%.' },
  { name: 'sharp-beak', es: 'Pico Afilado', desc: 'Aumenta la potencia de los movimientos de tipo Volador un 20%.' },
  { name: 'poison-barb', es: 'Flecha Venenosa', desc: 'Aumenta la potencia de los movimientos de tipo Veneno un 20%.' },
  { name: 'soft-sand', es: 'Arena Fina', desc: 'Aumenta la potencia de los movimientos de tipo Tierra un 20%.' },
  { name: 'spell-tag', es: 'Hechizo', desc: 'Aumenta la potencia de los movimientos de tipo Fantasma un 20%.' },
  { name: 'twisted-spoon', es: 'Cuchara Torcida', desc: 'Aumenta la potencia de los movimientos de tipo Psíquico un 20%.' },
  { name: 'silk-scarf', es: 'Pañuelo de Seda', desc: 'Aumenta la potencia de los movimientos de tipo Normal un 20%.' },
  { name: 'silver-powder', es: 'Polvo Plata', desc: 'Aumenta la potencia de los movimientos de tipo Bicho un 20%.' },
  { name: 'dragon-fang', es: 'Colmillo de Dragón', desc: 'Aumenta la potencia de los movimientos de tipo Dragón un 20%.' },
  { name: 'black-belt', es: 'Cinturón Negro', desc: 'Aumenta la potencia de los movimientos de tipo Lucha un 20%.' },
  { name: 'black-glasses', es: 'Gafas de Sol', desc: 'Aumenta la potencia de los movimientos de tipo Siniestro un 20%.' },
  { name: 'hard-stone', es: 'Piedra Dura', desc: 'Aumenta la potencia de los movimientos de tipo Roca un 20%.' },
  { name: 'metal-coat', es: 'Revest. Metálico', desc: 'Aumenta la potencia de los movimientos de tipo Acero un 20%.' },

  // Piedras y evolutivos comunes
  { name: 'fire-stone', es: 'Piedra Fuego', desc: 'Piedra evolutiva para ciertos Pokémon de tipo Fuego.' },
  { name: 'water-stone', es: 'Piedra Agua', desc: 'Piedra evolutiva para ciertos Pokémon de tipo Agua.' },
  { name: 'thunder-stone', es: 'Piedra Trueno', desc: 'Piedra evolutiva para ciertos Pokémon de tipo Eléctrico.' },
  { name: 'leaf-stone', es: 'Piedra Hoja', desc: 'Piedra evolutiva para ciertos Pokémon de tipo Planta.' },
  { name: 'moon-stone', es: 'Piedra Lunar', desc: 'Piedra evolutiva para ciertos Pokémon.' },
  { name: 'sun-stone', es: 'Piedra Solar', desc: 'Piedra evolutiva para ciertos Pokémon.' },
  { name: 'shiny-stone', es: 'Piedra Día', desc: 'Piedra evolutiva para ciertos Pokémon.' },
  { name: 'dusk-stone', es: 'Piedra Noche', desc: 'Piedra evolutiva para ciertos Pokémon.' },
  { name: 'dawn-stone', es: 'Piedra Alba', desc: 'Piedra evolutiva para ciertos Pokémon de género específico.' },
  { name: 'ice-stone', es: 'Piedra Hielo', desc: 'Piedra evolutiva para ciertos Pokémon de tipo Hielo.' },
  { name: 'everstone', es: 'Piedra Eterna', desc: 'Evita que el Pokémon portador evolucione.' }
];

// Los que se ofrecen antes de escribir nada en el buscador.
export const POPULAR_ITEMS = [
  'leftovers', 'life-orb', 'eviolite', 'choice-band', 'choice-specs', 'choice-scarf',
  'rocky-helmet', 'focus-sash', 'assault-vest', 'black-sludge', 'expert-belt',
  'oran-berry', 'sitrus-berry', 'lum-berry', 'chesto-berry', 'quick-claw',
  'lucky-egg', 'amulet-coin', 'exp-share', 'heavy-duty-boots',
];

export const itemSprite = (name) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${name}.png`;

/**
 * Objeto guardado en un Pokémon → { name, label, sprite }, o null si no lleva.
 * Los equipos antiguos guardan solo el nombre, o un `displayName` mal traducido.
 */
export function describeItem(item) {
  const name = typeof item === 'object' ? item?.name : item;
  if (!name) return null;
  const known = COMMON_ITEMS.find(i => i.name === name);
  return { name, label: known?.es ?? item.displayName ?? name.replace(/-/g, ' '), sprite: itemSprite(name) };
}
