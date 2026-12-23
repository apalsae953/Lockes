const capitalize = (text) => text.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

export const formatPokemonName = (name) => {
  if (name.includes('-mega')) {
    const [base, suffix = ''] = name.split('-mega');
    return `Mega ${capitalize(base)} ${suffix.replace(/-/g, ' ').trim().toUpperCase()}`.trim();
  }
  if (name.includes('-primal')) {
    return `Primal ${capitalize(name.replace('-primal', ''))}`;
  }
  return name.replace(/-/g, ' ');
};

export const REGIONAL_SUFFIXES = ['-alola', '-galar', '-hisui', '-paldea'];
export const isRegionalForm = (name) => REGIONAL_SUFFIXES.some(suffix => name.includes(suffix));
export const isMegaForm = (name) => name.includes('-mega') || name.includes('-primal');

/**
 * Número nacional de una forma ("magearna-original-mega" → 801). `dex` relaciona los
 * nombres base con su número; algunos llevan su propia forma ("zygarde-50").
 */
export function findDexId(name, dex) {
  const parts = name.split('-');
  for (let length = parts.length - 1; length > 0; length--) {
    const base = parts.slice(0, length).join('-');
    const match = dex[base] ? base : Object.keys(dex).find(other => other.startsWith(`${base}-`));
    if (match) return dex[match];
  }
  return undefined;
}

/** Minúsculas y sin acentos. */
export const plain = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const flat = (text) => plain(text).replace(/[^a-z0-9]/g, '');

/** Busca por número nacional o por nombre: "mr mime", "flabébé", "mega charizard", "raichu alola". */
export function matchesPokemon({ dexId, name }, query) {
  const words = plain(query).split(/[^a-z0-9]+/).filter(Boolean);
  if (words.length === 0) return false;
  if (words.length === 1 && /^\d+$/.test(words[0])) return dexId === Number(words[0]);

  const official = flat(name);
  return official.includes(words.join('')) || words.every(word => official.includes(word));
}
