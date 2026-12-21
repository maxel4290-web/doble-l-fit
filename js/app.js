// Arranque, datos y rutas.
import * as store from './store.js';
import { $, en, esc, ICONO, cerrarHoja, hoja, aviso, GLOSARIO, SIN_FOTO } from './ui.js';
import { iaActiva } from './ia.js';
import { ejercicioDe, cuidar, acabarDescanso } from './plan.js';
import { sonar } from './sensores.js';
import { formato } from './motor-rutina.js';
import { peso } from './unidades.js';

const VISTAS = {
  cuestionario: () => import('./vistas/cuestionario.js'),
  hoy: () => import('./vistas/hoy.js'),
  entreno: () => import('./vistas/entreno.js'),
  sesion: () => import('./vistas/sesion.js'),
  comida: () => import('./vistas/comida.js'),
  guia: () => import('./vistas/guia.js'),
  progreso: () => import('./vistas/progreso.js'),
  perfil: () => import('./vistas/perfil.js'),
  tratamiento: () => import('./vistas/tratamiento.js'),
  listo: () => import('./vistas/listo.js'),
  logro: () => import('./vistas/logro.js'),
};
const PESTANAS = [
  ['hoy', 'Hoy'], ['entreno', 'Entreno'], ['comida', 'Comida'], ['guia', 'Guía'], ['progreso', 'Progreso'],
];

const datos = { ejercicios: [], equipo: [], alimentos: [], fuera: [], porId: {} };

async function cargar(nombre) {
  try {
    const r = await fetch(`datos/${nombre}.json`);
    return r.ok ? await r.json() : [];
  } catch {
    return [];
  }
}

async function cargarDatos() {
  const [ejercicios, equipo, alimentosBase, fuera, lugares, precios, suplementos] = await Promise.all(['ejercicios', 'equipo', 'alimentos', 'comer-fuera', 'lugares-ranking', 'precios', 'suplementos'].map(cargar));
  // Productos de marca (pan Doble Cero, leche con proteína…) entran como alimentos más, con su etiqueta oficial.
  const alimentos = [...alimentosBase, ...((precios && precios.productos) || []).filter((x) => x.por100 && x.por100.kcal).map((x) => ({ estado: 'listo', alias: [], ...x }))];
  Object.assign(datos, { ejercicios, equipo, alimentos, fuera, lugares: lugares?.lugares || [], precios, suplementos });
  // Guía fina de técnica (ajustes, agarre, recorrido), por partes. Si falta una parte, la ficha sale sin ella.
  const partes = await Promise.all(['empuje', 'jalon', 'pierna', 'core-cardio'].map((n) => cargar(`tecnica/${n}`)));
  datos.fina = Object.assign({}, ...partes.filter((x) => x && !Array.isArray(x)));
  datos.porId = {
    ejercicio: Object.fromEntries(ejercicios.map((e) => [e.id, e])),
    equipo: Object.fromEntries(equipo.map((e) => [e.id, e])),
    alimento: Object.fromEntries(alimentos.map((e) => [e.id, e])),
  };
}

export const ir = (ruta) => { location.hash = `#/${ruta}`; };

function pintarNav(activa, oculto) {
  const nav = $('#nav');
  nav.hidden = oculto;
  nav.innerHTML = PESTANAS.map(([id, nombre]) =>
    `<a href="#/${id}" class="${id === activa ? 'activa' : ''}" ${id === activa ? 'aria-current="page"' : ''}>${ICONO[id]}<span>${nombre}</span></a>`).join('');
}

function pintarCab(titulo, { atras, sinPerfil } = {}) {
  $('#cab').innerHTML = `
    ${atras ? `<a class="icono" href="#/${esc(atras)}" aria-label="Regresar">${ICONO.atras}</a>` : `<span class="marca"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 3h6.5v19.5H21V29H3z" fill="#F5F5F7"/><path d="M29 29h-6.5V9.5H11V3h18z" fill="#A78BFA"/></svg><span>Doble L <i>Fit</i></span></span>`}
    <h1>${esc(titulo || '')}</h1>
    ${sinPerfil ? '<span class="icono"></span>' : `<a class="icono" href="#/perfil" aria-label="Perfil y ajustes">${ICONO.perfil}</a>`}`;
}

formato.peso = peso; // los consejos de peso salen en kilos o libras, como elijas
let invitado = null; // plan con el que te invitaron por link
let turno = 0;
async function navegar() {
  const mio = ++turno;
  const partes = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch { return ''; } });
  let [nombre, ...params] = partes;
  const estado = store.get();
  if (nombre === 'con') { [invitado] = params; nombre = estado.perfil ? 'hoy' : 'cuestionario'; params = []; }
  if (!estado.perfil && nombre !== 'cuestionario') { nombre = 'cuestionario'; params = []; }
  if (!VISTAS[nombre]) nombre = estado.perfil ? 'hoy' : 'cuestionario';

  const vista = (await VISTAS[nombre]()).default;
  if (mio !== turno) return;
  const ctx = { estado, datos, ir, params, invitado, guardar: store.guardar, refrescar: navegar };
  cerrarHoja(); // si se regresó con el gesto, la hoja no se queda encima
  document.body.classList.toggle('sin-numeros', cuidar(estado.perfil));
  const el = $('#vista');
  const cab = vista.cabecera ? vista.cabecera(ctx) : { titulo: vista.titulo };
  pintarCab(cab.titulo, cab);
  pintarNav(vista.pestana || nombre, Boolean(vista.sinNav));
  // Se reemplaza el nodo para soltar los eventos de la vista anterior.
  const nuevo = el.cloneNode(false);
  nuevo.innerHTML = vista.render(ctx);
  el.replaceWith(nuevo);
  nuevo.dataset.vista = nombre;
  vista.montar?.(nuevo, ctx);
  if (!vista.conservaScroll) window.scrollTo(0, 0);
}

// Baja de fondo las fotos de los ejercicios de tu rutina, para verlas en el gimnasio sin señal.
let fotosDe = null;
async function guardarFotos() {
  const estado = store.get();
  if (!estado.rutina || fotosDe === estado.rutina.creada || navigator.connection?.saveData || !navigator.serviceWorker.controller) return;
  fotosDe = estado.rutina.creada;
  const ids = [...new Set(estado.rutina.dias.flatMap((d) => d.ejercicios.map((_, i) => ejercicioDe(estado, datos, d, i).id)))];
  for (const id of ids.filter((x) => !SIN_FOTO.includes(x))) await Promise.all([1, 2].map((n) => fetch(`img/ejercicios/${id}-${n}.webp`).catch(() => {})));
}

window.addEventListener('hashchange', navegar);

// El descanso sigue corriendo aunque te salgas a ver la guía: se ve arriba y avisa al terminar.
setInterval(() => {
  const d = store.get().enCurso?.descanso;
  const pastilla = $('#descansando');
  if (!pastilla) return;
  const fuera = Boolean(d) && $('#vista')?.dataset.vista !== 'sesion';
  pastilla.hidden = !fuera;
  document.body.classList.toggle('descansando', fuera);
  if (!fuera) return;
  const queda = Math.ceil((d.fin - Date.now()) / 1000);
  if (queda > 0) { pastilla.textContent = `Descanso ${Math.floor(queda / 60)}:${String(queda % 60).padStart(2, '0')}`; pastilla.href = `#/sesion/${store.get().enCurso.diaIdx}`; return; }
  store.guardar(acabarDescanso);
  pastilla.hidden = true;
  document.body.classList.remove('descansando');
  if (queda > -60) { sonar('fin'); aviso('Terminó tu descanso'); }
}, 500);
// Cualquier «?» explica su palabra en una hoja.
en(document.body, 'click', '[data-ayuda]', (e, b) => { const [titulo, texto] = GLOSARIO[b.dataset.ayuda]; hoja(titulo, `<p class="sub">${texto}</p><button class="btn sec" data-cerrar>Entendido</button>`); });

(async () => {
  await Promise.all([cargarDatos(), iaActiva().then((si) => { datos.ia = si; })]);
  await navegar().catch((e) => setTimeout(() => { throw e; })); // aunque falle una pantalla, sigue y puede actualizarse
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // Llegó una versión nueva: se recarga sola, menos a media sesión o contestando.
  const habia = Boolean(navigator.serviceWorker.controller);
  let nueva = false;
  const estrenar = () => { if (nueva && !store.get().enCurso && store.get().perfil && $('#vista')?.dataset.vista !== 'cuestionario') location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { nueva = habia; estrenar(); }, { once: true });
  window.addEventListener('hashchange', estrenar);
  await navigator.serviceWorker.ready;
  guardarFotos();
  window.addEventListener('hashchange', guardarFotos);
})();
