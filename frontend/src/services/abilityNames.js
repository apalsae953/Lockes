import { cleanText, getAbilityName, getJson } from './pokeApi';

const STORAGE_KEY = 'abilityNames';
const BATCH = 20;

/** Nombre y descripción en español ya descargados: { [name]: { es, text } }. */
export function loadAbilityNames() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

/**
 * Descarga los que falten. PokéAPI obliga a una petición por habilidad, así que se
 * guardan en el navegador. Las que fallan no se guardan y se piden otra vez a la próxima.
 */
export async function fetchAbilityNames(abilities, { onProgress, isActive }) {
  let names = loadAbilityNames();
  const missing = abilities.filter(a => !names[a.name]);

  for (let i = 0; i < missing.length && isActive(); i += BATCH) {
    const results = await Promise.allSettled(missing.slice(i, i + BATCH).map(a => getJson(a.url)));
    const loaded = results.filter(r => r.status === 'fulfilled').map(({ value }) => {
      const flavor = value.flavor_text_entries.findLast(e => e.language.name === 'es');
      return [value.name, { es: getAbilityName(value), text: flavor ? cleanText(flavor.flavor_text) : '' }];
    });
    if (loaded.length === 0) return; // sin conexión
    names = { ...names, ...Object.fromEntries(loaded) };
    if (isActive()) onProgress(names);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(names));
    } catch {
      // Sin espacio: se usarán solo durante esta visita.
    }
  }
}
