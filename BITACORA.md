# Bitácora de Lockes

## 1. Qué es

Lockes (NuzTracker) es un tracker de partidas Nuzlocke de Pokémon: partidas, reglas, equipos y Pokédex. Funciona en web y como app Android.

- **Frontend:** React + Vite + Capacitor (Android), en Vercel: `https://lockes.vercel.app`.
- **Backend:** Laravel (PHP 8.4, Apache, Docker), en Render plan gratis: `https://lockes.onrender.com`.
- **Base de datos:** Postgres en Supabase plan gratis (proyecto `lockes-db`).

Comandos:

- Frontend (`frontend/`): `npm run dev` (puerto 5173, habla con la API de producción por `VITE_API_URL`), `npm run build`, `npm run lint`, `npm test`.
- Backend (`backend/`): `composer test` (SQLite en memoria; `TestCase.php` se niega a usar otra cosa).
- **Ojo:** el `backend/.env` local apunta a la base de datos de PRODUCCIÓN. No ejecutar `php artisan serve`, `migrate` ni `tinker` sin cambiar antes `DB_*` a una base temporal.
- Desplegar: push a `main`; Vercel y Render despliegan solos. Si Render no arranca el despliegue, lanzarlo con "Manual Deploy".

## 2. Mapa

- `backend/routes/api.php`: API (`/api/health`, login y registro, `runs`, `teams`, perfil).
- `backend/routes/web.php`: login con Google (`/auth/google` y su callback).
- `backend/app/Http/Controllers/`: `AuthController`, `RunController`, `TeamController`.
- `backend/app/Models/`: `User`, `Run`, `Team`.
- `backend/app/Providers/AppServiceProvider.php`: límites de intentos de login y registro.
- `backend/bootstrap/app.php`: proxies de confianza, CSRF, errores siempre en JSON para `/api` y `/up` (no toca la base de datos).
- `backend/tests/Feature/`: `AuthTest`, `RunTest`, `TeamTest`, `AppTest`.
- `backend/Dockerfile`: al arrancar limpia cachés, ejecuta `migrate --force` y lanza Apache.
- `frontend/src/App.jsx`: rutas (HashRouter, URLs tipo `/#/mis-reglas`).
- `frontend/src/pages/`: una pantalla por archivo (`MisPartidas`, `PartidaTracker`, `MisReglas`, `TeamBuilder`, `Pokedex`…).
- `frontend/src/services/`: `api.js` (axios, token, mensajes de error), `AuthContext.jsx` y `useAuth.js` (sesión), `runs.js` (formato de partida y cambios como funciones puras), `saver.js` (cola de guardado), `teams.js` y `teamSync.js` (equipos), `customRules.js` (reglas propias), `pokeApi.js`, `pokemonNames.js`, `abilityNames.js` (nombres en español).
- `frontend/src/hooks/`: `useRun` (carga y autoguardado), `useTeams`, `useLoad` (carga con reintento), `useUi` (avisos y confirmaciones), `useDialog`, `useRowDrag`.
- `frontend/src/components/`: `Modal`, `Feedback`, `UiProvider`, `tracker/` y `teams/` (piezas de esas dos pantallas).
- `frontend/src/constants/`: juegos y jefes, tipos, objetos.
- `frontend/vercel.json`: reenvía `/api`, `/sanctum` y `/auth` a Render. Es la única configuración de Vercel; no crear `vercel.js`.
- `frontend/android/`: proyecto Android de Capacitor.

## 3. Decisiones y convenciones

- **Seguir en Supabase, no migrar a Firebase:** el único problema era la pausa por inactividad y se resuelve con un ping periódico.
- **Keep-alive:** cron-job.org llama cada 10 minutos a `https://lockes.vercel.app/api/health`, que hace una consulta real a `users`. Mantiene despierto Render (se duerme a los 15 min sin tráfico) y activa Supabase (se pausa a los 7 días).
- **El ping va por Vercel, nunca directo a `lockes.onrender.com`:** con Render dormido, las llamadas directas de cron-job.org reciben un 503 inmediato y no lo despiertan. Tras varios fallos seguidos, cron-job.org desactiva el cronjob. Por Vercel sí despierta (unos 16 s; el límite de cron-job.org es 30 s).
- **Aviso del cronjob:** solo escribe tras 2 fallos seguidos. Un "Timeout" suelto no es una caída: mirar si en los registros de Render aparece `GET /api/health` con 200 a esa hora. El límite de 30 s ya es el máximo configurado.
- **Horas gratis de Render:** 750 al mes para todo el workspace. Lockes encendido siempre gasta hasta 744, así que otro servicio gratis encendido puede agotarlas, y entonces Render suspende todos hasta el mes siguiente.
- **Seguridad de Supabase:** RLS activo en todas las tablas de `public`, sin políticas y sin permisos para `anon`/`authenticated`. Laravel no se ve afectado porque conecta como dueño de las tablas. Un event trigger activa RLS en las tablas nuevas. Esta migración se aplicó en Supabase y no está en el repo.
- **Reglas personalizadas:** viven en `localStorage`, clave `customRules`, formato `{ id, name, description }`. Usar siempre `customRules.js`, que también recupera el formato antiguo.
- **Partidas:** un único formato, el de `normalizeRun` en `runs.js`; todo cambio pasa por `update` de `useRun`. Invitado: `localStorage` (`lockeRuns`); con cuenta: API.
- **No perder datos:** una copia local solo se borra cuando el servidor confirma que la tiene, y un fallo de red nunca cierra la sesión ni vacía listas.
- **Lista de partidas** (`GET /api/runs`): no incluye `encounters`, solo `captures_count` y `deaths_count`.
- **Avisos y confirmaciones:** `useUi` (`toast`, `confirm`), nunca `alert` ni `confirm` del navegador.
- **Google en local (Windows):** si PHP no tiene certificados raíz, indicar un `cacert.pem` en `GOOGLE_CA_FILE`. No desactivar la verificación TLS.
- Vercel publica antes que Render: la web nueva debe funcionar unos minutos con la API anterior.
- El repo es público: no subir archivos comprimidos ni `.env`.

## 4. Estado actual

- Web, API y base de datos funcionan.
- Cronjob activo, con las respuestas guardadas en su historial.
- Recuperación de contraseña y página de contacto desactivadas (rutas comentadas).
- Revisión completa del 2026-12-23 publicada el 2026-12-25 en Vercel y Render, comprobada como invitado.
- Sin probar: entrar de verdad con Google y la app Android con estos cambios. Los errores de Google no salen en los registros de Render (Laravel los escribe en un archivo del contenedor).
- Faltan 9 imágenes de jefes de Pokémon Z en `frontend/public/bosses/pokemonz/` (canola, hisopo, zafra, clavelina, hibis, anturia, rupico, arrayan, siempreviva); sale una Poké Ball de reserva.

## 5. Próximos pasos

- Comprobar en producción el login con Google y el guardado con una cuenta real.
- Decidir si se hace copia periódica de la base de datos: el plan gratis de Supabase no la incluye.
- Tarea de seguridad del backend de noviembre (pendiente del usuario).
- Vigilar las horas gratis de Render si se reactiva otro servicio del workspace.

## 6. Historial

- 2026-12-25: publicada la revisión. Cronjob: hubo un "Timeout" suelto a las 06:20 GMT; el servidor contestó 200 en 2 s y se perdió la respuesta. Ahora avisa tras 2 fallos seguidos.
- 2026-12-23: revisión general. API: sesión, límites, mensajes en español y tests. Web: autoguardado con reintento, subida de partidas y equipos locales a la cuenta, tracker, equipos, Pokédex y Habilidex rehechos, móvil y modo claro, carga inicial más ligera.
- 2026-12-22: cronjob arreglado. Llevaba desactivado desde el 16-12 porque Render se durmió y rechazaba el ping directo; ahora va por Vercel. Creada esta bitácora.
- 2026-11-17: vuelven a verse las reglas oficiales y se unifica el guardado de las personalizadas (`customRules.js`).
- 2026-11-17: borrado `frontend/vercel.js`, que rompía los despliegues de Vercel.
- 2026-11-17: quitado del repo un archivo comprimido del backend e ignorados los comprimidos. Cerrado el acceso público a las tablas de Supabase.
- 2026-11-12: Supabase reactivado sin pérdida de datos y creado `/api/health`.
