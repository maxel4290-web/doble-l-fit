// Caché para que la app abra sin señal (el gimnasio suele tener mala red).
// Al instalarse guarda todo menos las fotos; las fotos se guardan al verlas y app.js baja las de tu rutina.
// Si se agrega un archivo de js, css o datos va en BASE: herramientas/prueba-sin-conexion.py avisa si falta alguno.
// Al publicar cambios hay que subir este número: cada versión se guarda completa y no se mezcla con la anterior.
const CACHE = 'doblel-fit-v7';
const FOTOS = 'doblel-fotos-v2'; // aparte, para no bajarlas en cada versión; se sube sólo si cambian las fotos
const EN_PRUEBAS = self.location.hostname === 'localhost'; // aquí sí se pide primero a la red
const BASE = [
  './',
  'index.html',
  'fuentes.html',
  'manifest.webmanifest',
  'css/app.css',
  'datos/alimentos.json',
  'datos/comer-fuera.json',
  'datos/ejercicios.json',
  'datos/equipo.json',
  'datos/lugares-ranking.json',
  'datos/movimiento.json',
  'datos/precios.json',
  'datos/suplementos.json',
  'datos/tecnica/core-cardio.json',
  'datos/tecnica/empuje.json',
  'datos/tecnica/jalon.json',
  'datos/tecnica/pierna.json',
  'fuentes/LICENCIA-Inter.txt',
  'fuentes/inter.woff2',
  'img/icono.svg',
  'js/app.js',
  'js/archivos.js',
  'js/cotizador.js',
  'js/cuerpo.js',
  'js/ficha.js',
  'js/ia.js',
  'js/logros.js',
  'js/motor-dieta.js',
  'js/motor-rutina.js',
  'js/plan.js',
  'js/pasos.js',
  'js/platillos.js',
  'js/preferencias.js',
  'js/reglas.js',
  'js/sensores.js',
  'js/store.js',
  'js/ui.js',
  'js/unidades.js',
  'js/vistas/comida.js',
  'js/vistas/cuestionario.js',
  'js/vistas/editar.js',
  'js/vistas/entreno.js',
  'js/vistas/glp1.js',
  'js/vistas/guia-nutricion.js',
  'js/vistas/guia.js',
  'js/vistas/hoy.js',
  'js/vistas/listo.js',
  'js/vistas/logro.js',
  'js/vistas/menu-comun.js',
  'js/vistas/perfil.js',
  'js/vistas/primer-dia.js',
  'js/vistas/privacidad.js',
  'js/vistas/progreso.js',
  'js/vistas/semana.js',
  'js/vistas/sesion.js',
  'js/vistas/suplementos.js',
  'js/vistas/tratamiento.js',
  'img/icono-180.png',
  'img/icono-192.png',
  'img/icono-512.png',
];
const ESPERA = 4000; // con mala señal no se queda en blanco: a los 4 s usa lo guardado

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE.map((u) => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => /^(forja|doblel)/.test(k) && k !== CACHE && k !== FOTOS).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function responder(req) {
  const foto = /\/img\/ejercicios\//.test(req.url);
  const cache = await caches.open(foto ? FOTOS : CACHE);
  const guardado = await cache.match(req, { ignoreSearch: true });
  // Lo guardado se usa tal cual: abre rápido, no gasta datos y todos los archivos son de la misma versión.
  if (guardado && (!EN_PRUEBAS || foto)) return guardado;
  const red = fetch(req).then((r) => {
    if (r.ok) cache.put(req, r.clone());
    return r;
  });
  if (!guardado) return red.catch(async (err) => {
    const inicio = req.mode === 'navigate' && await cache.match('./');
    if (inicio) return inicio;
    throw err;
  });
  // Primero la red, para recibir cambios; si falla o tarda, lo guardado.
  const tarde = new Promise((ok) => setTimeout(() => ok(guardado), ESPERA));
  return Promise.race([red.catch(() => guardado), tarde]);
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  e.respondWith(responder(e.request));
});
