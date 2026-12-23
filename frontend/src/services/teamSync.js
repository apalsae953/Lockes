const signature = ({ name, pokemon }) =>
  JSON.stringify([name, (pokemon ?? []).map(p => p && [p.id, p.item?.name ?? null])]);

/** Los equipos enviados que el servidor no devuelve: no están guardados y no se pueden borrar de aquí. */
export function notSaved(sent, returned) {
  const saved = new Set((returned ?? []).map(signature));
  return sent.filter(team => !saved.has(signature(team)));
}
