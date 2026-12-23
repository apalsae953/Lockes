import axios from 'axios';
import { TYPE_ES } from '../constants/typeData';
import { findDexId, formatPokemonName, isMegaForm, isRegionalForm, plain, REGIONAL_SUFFIXES } from './pokemonNames';

export { formatPokemonName };

export const POKEAPI = 'https://pokeapi.co/api/v2';
const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';

// Los datos de PokéAPI no cambian: cada dirección se pide una vez por visita.
// Los fallos no se guardan, para poder reintentar.
const cache = new Map();

export function getJson(url) {
  if (!cache.has(url)) {
    const request = axios.get(url, { timeout: 20000 }).then(res => res.data);
    request.catch(() => cache.delete(url));
    cache.set(url, request);
  }
  return cache.get(url);
}

const isNotFound = (error) => error.response?.status === 404;

const LAST_DEX_ID = 1025;
// Formas que solo existen en combate, totems…: no se enseñan.
const BATTLE_FORMS = ['-totem', '-own-tempo', '-busted', '-hangry', '-noice', '-gulping', '-gorging', '-hero'];

/** Todos los Pokémon y sus formas: [{ id, dexId, name }]. Lanza si no hay conexión. */
export const getAllPokemonNames = async () => {
  const { results } = await getJson(`${POKEAPI}/pokemon?limit=3000`);

  const list = results.map(({ name, url }) => ({ id: Number(url.split('/').at(-2)), name }));
  const dex = Object.fromEntries(list.filter(p => p.id <= LAST_DEX_ID).map(p => [p.name, p.id]));

  return list
    .filter(p => !BATTLE_FORMS.some(form => p.name.includes(form)))
    .filter(p => p.id <= LAST_DEX_ID || p.name === 'floette-eternal' || isRegionalForm(p.name) || isMegaForm(p.name))
    .map(p => ({ ...p, dexId: p.id <= LAST_DEX_ID ? p.id : findDexId(p.name, dex) ?? p.id }));
};

/** Nombres de los Pokémon de un tipo. Lanza si no hay conexión. */
export const getPokemonByType = async (type) => {
  const data = await getJson(`${POKEAPI}/type/${type}`);
  return new Set(data.pokemon.map(p => p.pokemon.name));
};

const spanish = (entries) => entries.find(e => e.language.name === 'es');

/** Los textos de los juegos traen saltos de línea y guiones de corte invisibles. */
export const cleanText = (text) => text.replace(/\u00ad\s*/g, '').replace(/\s+/g, ' ').trim();

export const getAbilityName = (data) => spanish(data.names)?.name || data.name.replace(/-/g, ' ');

export const getPokemonSpecies = async (id) => {
  // Las formas (Raichu de Alola…) tienen id propio: la especie sale del Pokémon.
  const pokemon = await getJson(`${POKEAPI}/pokemon/${id}`);
  const { flavor_text_entries: entries } = await getJson(pokemon.species.url);
  const entry = spanish(entries) || entries.find(e => e.language.name === 'en');
  return entry ? cleanText(entry.flavor_text) : 'No hay descripción disponible.';
};

/** Datos de la API → lo que usan la Pokédex y su ficha. */
export const toPokemonCard = (data) => ({
  id: data.id,
  dexNumber: data.species.url.split('/').filter(Boolean).pop().padStart(3, '0'),
  name: formatPokemonName(data.name),
  image: data.sprites.other['official-artwork'].front_default || data.sprites.front_default,
  types: data.types.map(t => t.type.name),
  stats: data.stats.map(s => ({ name: s.stat.name, value: s.base_stat })),
  abilities: data.abilities.map(a => ({ name: a.ability.name, url: a.ability.url, isHidden: a.is_hidden })),
});

export const getPokemonCard = async (id) => toPokemonCard(await getJson(`${POKEAPI}/pokemon/${id}`));

const spritesOf = ({ sprites }) => [sprites.front_default, sprites.front_female].filter(Boolean);

/**
 * Imágenes de una especie escrita a mano, con sus formas. Devuelve [] si no existe
 * (por ejemplo, un Pokémon inventado de un fan game) y lanza si no hay conexión.
 */
export const findPokemonSprites = async (pokemonName) => {
  const name = plain(pokemonName).replace(/['’.:]/g, '').replace(/[\s-]+/g, '-');

  // Los dos Nidoran son especies distintas.
  if (name === 'nidoran') {
    const both = await Promise.all(['nidoran-m', 'nidoran-f'].map(n => getJson(`${POKEAPI}/pokemon/${n}`)));
    return both.flatMap(spritesOf);
  }

  try {
    return spritesOf(await getJson(`${POKEAPI}/pokemon/${encodeURIComponent(name)}`));
  } catch (error) {
    if (!isNotFound(error)) throw error;
  }

  // "deoxys" o "basculin" no existen como Pokémon, solo como especie con formas.
  try {
    const species = await getJson(`${POKEAPI}/pokemon-species/${encodeURIComponent(name)}`);
    const forms = await Promise.all(species.varieties.map(v => getJson(v.pokemon.url)));
    return [...new Set(forms.flatMap(spritesOf))];
  } catch (error) {
    if (!isNotFound(error)) throw error;
    return [];
  }
};

export const getEvolutionChain = async (id) => {
  const pokemon = await getJson(`${POKEAPI}/pokemon/${id}`);
  const currentPokemonName = pokemon.name;
  const species = await getJson(pokemon.species.url);
  if (!species.evolution_chain) return [];
  const evolution = await getJson(species.evolution_chain.url);
  
  const regionalKeywords = ['alola', 'galar', 'hisui', 'paldea'];
  const activeSuffix = REGIONAL_SUFFIXES.find(s => currentPokemonName.endsWith(s)) || '';

  const chain = [];
  const current = evolution.chain;

  const capitalize = (str) => {
    const translations = {
      'moss-rock': 'Roca Musgo', 'ice-rock': 'Roca Hielo',
      'leaf-stone': 'Piedra Hoja', 'ice-stone': 'Piedra Hielo',
      'fire-stone': 'Piedra Fuego', 'water-stone': 'Piedra Agua',
      'thunder-stone': 'Piedra Trueno', 'moon-stone': 'Piedra Lunar',
      'sun-stone': 'Piedra Solar', 'shiny-stone': 'Piedra Día',
      'dusk-stone': 'Piedra Noche', 'dawn-stone': 'Piedra Alba',
      'everstone': 'Piedra Eterna'
    };
    if (translations[str]) return translations[str];
    return str.charAt(0).toUpperCase() + str.slice(1).replace(/-/g, ' ');
  };

  const processStep = async (step, evolvesFromId = null, parentSuffix = '') => {
    const speciesName = step.species.name;
    const sData = await getJson(step.species.url);
    
    // Lista de Pokémon cuya forma regional evoluciona de una pre-evolución estándar
    const regionalBranchers = [
      'raichu-alola', 'exeggutor-alola', 'marowak-alola', 
      'weezing-galar', 'lilligant-hisui', 'braviary-hisui', 
      'sliggoo-hisui', 'avalugg-hisui', 'decidueye-hisui', 
      'typhlosion-hisui', 'samurott-hisui', 'kleavor', 'ursaluna'
    ];

    // Obtenemos todas las variedades relevantes (Base + Regionales + Eternales)
    let relevantVarieties = sData.varieties.filter(v => {
      const n = v.pokemon.name;
      if (n === speciesName) return true;
      if (n.endsWith('-eternal')) return true;
      return REGIONAL_SUFFIXES.some(suffix => n.endsWith(suffix));
    });

    // Filtrado inteligente según el ancestro
    if (parentSuffix) {
      const hasRegionalVariety = relevantVarieties.some(v => v.pokemon.name.includes(parentSuffix));
      if (hasRegionalVariety) {
        // Este eslabón tiene forma regional: continuar solo en esa línea
        relevantVarieties = relevantVarieties.filter(v => v.pokemon.name.includes(parentSuffix));
      } else {
        // Este eslabón no tiene forma regional (ej: Pichu/Pikachu en cadena Alola):
        // usar la base y propagar el sufijo al siguiente paso
        relevantVarieties = relevantVarieties.filter(v => v.pokemon.name === speciesName);
      }
    } else {
      // Si venimos de un estándar, queremos el base y solo regionales que ramifican de estándar
      relevantVarieties = relevantVarieties.filter(v =>
        v.pokemon.name === speciesName ||
        v.pokemon.name.endsWith('-eternal') ||
        regionalBranchers.some(b => v.pokemon.name.includes(b))
      );
    }

    for (const variety of relevantVarieties) {
      const vParts = variety.pokemon.url.split('/');
      const vId = vParts[vParts.length - 2];
      const vName = variety.pokemon.name;
      const currentVarietySuffix = REGIONAL_SUFFIXES.find(s => vName.endsWith(s)) || '';

      const detailsArray = step.evolution_details || [];
      const methods = detailsArray.map(d => {
        let trigger = '';
        const conditions = [];
        if (d.trigger) {
          const tName = d.trigger.name;
          if (tName === 'level-up') trigger = 'Subir Nivel';
          else if (tName === 'use-item') trigger = 'Usar';
          else if (tName === 'trade') trigger = 'Intercambio';
          else trigger = capitalize(tName);
        }
        if (d.min_level) conditions.push(`Nivel ${d.min_level}`);
        if (d.min_happiness) conditions.push('Felicidad');
        if (d.min_affection) conditions.push('Afecto');
        if (d.known_move) conditions.push(`Conoce ${capitalize(d.known_move.name)}`);
        if (d.known_move_type) {
          const typeEs = TYPE_ES[d.known_move_type.name] || d.known_move_type.name;
          conditions.push(`Mov. Tipo ${capitalize(typeEs)}`);
        }
        if (d.held_item) conditions.push(`Llevando ${capitalize(d.held_item.name)}`);
        if (d.item) conditions.push(capitalize(d.item.name));
        if (d.location) conditions.push('Lugar Especial');
        if (d.time_of_day) conditions.push({ day: 'Día', dusk: 'Atardecer' }[d.time_of_day] ?? 'Noche');
        return { trigger, condition: conditions.join(' + ') };
      });

      let filteredMethods = methods;
      if (currentVarietySuffix && methods.length > 1) {
        const specific = methods.find(m => m.condition.toLowerCase().includes(currentVarietySuffix.replace('-', '')) || m.condition.includes('Noche') || m.condition.includes('Hielo'));
        if (specific) filteredMethods = [specific];
      } else if (!currentVarietySuffix && methods.length > 1) {
        filteredMethods = methods.filter(m => !regionalKeywords.some(key => m.condition.toLowerCase().includes(key)));
        if (['rattata', 'raticate', 'exeggutor', 'raichu', 'marowak'].includes(vName)) {
           filteredMethods = filteredMethods.filter(m => !m.condition.includes('Noche'));
        }
      }

      // Simplificación de condiciones para evitar redundancia (ej: Felicidad y Afecto son casi lo mismo)
      const processedConditions = filteredMethods.map(m => {
        let c = m.condition;
        if (c.includes('Felicidad') && c.includes('Afecto')) return c.replace(' + Afecto', '');
        return c;
      });

      // Eliminar duplicados lógicos después de simplificar
      const uniqueConditions = [...new Set(processedConditions)];
      
      let finalCondition = uniqueConditions.join(' o ') || (methods[0]?.condition || '');
      const finalTrigger = filteredMethods[0]?.trigger || (methods[0]?.trigger || '');
      
      // Caso ultra-específico para Sylveon y similares
      if (uniqueConditions.length > 1 && 
          uniqueConditions.every(c => c.includes('Mov. Tipo Hada')) &&
          uniqueConditions.some(c => c.includes('Felicidad')) && 
          uniqueConditions.some(c => c.includes('Afecto'))) {
        finalCondition = 'Amistad + Mov. Tipo Hada';
      }

      chain.push({
        id: vId,
        dexId: sData.id.toString(),
        name: formatPokemonName(vName),
        image: `${SPRITES}/other/official-artwork/${vId}.png`,
        trigger: finalTrigger,
        level: finalCondition,
        evolvesFromId
      });

      // Añadir Megas/Primales como hijos directos sin condición de evolución
      if (!vName.includes('-mega') && !vName.includes('-primal')) {
        const megaForms = sData.varieties.filter(v => {
          const n = v.pokemon.name;
          return n.includes('-mega') || n.includes('-primal');
        });
        for (const mega of megaForms) {
          const megaParts = mega.pokemon.url.split('/');
          const megaId = megaParts[megaParts.length - 2];
          chain.push({
            id: megaId,
            dexId: sData.id.toString(),
            name: formatPokemonName(mega.pokemon.name),
            image: `${SPRITES}/other/official-artwork/${megaId}.png`,
            trigger: '',
            level: '',
            evolvesFromId: vId
          });
        }
      }

      // Solo propagar la cadena desde la variedad canónica o la forma regional,
      // nunca desde formas especiales (eternal, etc.) que no evolucionan.
      // Propagamos currentVarietySuffix || parentSuffix para mantener el contexto
      // regional cuando el eslabón actual no tiene forma propia (ej: Pichu en cadena Alola).
      const canPropagate = vName === speciesName || REGIONAL_SUFFIXES.some(s => vName.endsWith(s));
      if (canPropagate && step.evolves_to.length > 0) {
        const nextSuffix = currentVarietySuffix || parentSuffix;
        for (const nextStep of step.evolves_to) {
          await processStep(nextStep, vId, nextSuffix);
        }
      }
    }
  };

  await processStep(current, null, activeSuffix);
  return chain;
};

export const getTypeColor = (type) => {
  return `var(--type-${type}, var(--bg-card))`;
};

/** Color de tipo con transparencia (los colores son variables CSS, no hexadecimales). */
export const withAlpha = (color, percent) => `color-mix(in srgb, ${color} ${percent}%, transparent)`;

/** Nombres de especie para sugerir al escribir: "Mr Mime", "Deoxys"… */
export const getSpeciesNames = async () => {
  const { results } = await getJson(`${POKEAPI}/pokemon-species?limit=2000`);
  return results.map(({ name }) => name.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '));
};
