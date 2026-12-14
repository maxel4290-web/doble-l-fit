// Arranque, datos y rutas.
import * as store from './store.js';
import { $, esc, ICONO } from './ui.js';
import { APP } from './reglas.js';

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

let turno = 0;
async function navegar() {
  const mio = ++turno;
  const partes = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  let [nombre, ...params] = partes;
  const estado = store.get();
  if (!estado.perfil && nombre !== 'cuestionario') { nombre = 'cuestionario'; params = []; }
  if (!VISTAS[nombre]) nombre = estado.perfil ? 'hoy' : 'cuestionario';

  const vista = (await VISTAS[nombre]()).default;
  if (mio !== turno) return;
  const ctx = { estado, datos, ir, params, guardar: store.guardar, refrescar: navegar };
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

window.addEventListener('hashchange', navegar);

(async () => {
  await cargarDatos();
  await navegar();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
