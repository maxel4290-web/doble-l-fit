// Ayudas de interfaz compartidas por todas las vistas.
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

// Delegación de eventos: en(el, 'click', '[data-a="x"]', (e, objetivo) => …)
export function en(raiz, tipo, sel, fn) {
  raiz.addEventListener(tipo, (e) => {
    const obj = e.target.closest(sel);
    if (obj && raiz.contains(obj)) fn(e, obj);
  });
}

const trazo = (d, extra = '') => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
export const ICONO = {
  hoy: trazo('<path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10v9.5h11V10"/>'),
  entreno: trazo('<path d="M3.5 9.5v5M6.5 7v10M17.5 7v10M20.5 9.5v5M6.5 12h11"/>'),
  comida: trazo('<path d="M7 3.5v7a2 2 0 0 0 2 2v8M5 3.5v5M9 3.5v5M16.5 20.5v-17c-2 1.5-3 4-3 7.5h3"/>'),
  guia: trazo('<rect x="4" y="6.5" width="16" height="12.5" rx="2.5"/><circle cx="12" cy="12.8" r="3.2"/><path d="M9 6.5 10.2 4.5h3.6L15 6.5"/>'),
  progreso: trazo('<path d="M4 19.5h16M6.5 16l4-5 3 3 4.5-7"/>'),
  perfil: trazo('<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>'),
  atras: trazo('<path d="M14.5 5.5 8 12l6.5 6.5"/>'),
  mas: trazo('<path d="M12 5.5v13M5.5 12h13"/>'),
  camara: trazo('<rect x="3.5" y="7" width="17" height="12.5" rx="2.5"/><circle cx="12" cy="13.2" r="3.4"/><path d="M8.5 7 9.8 4.8h4.4L15.5 7"/>'),
  cambiar: trazo('<path d="M4.5 8.5h13l-3-3M19.5 15.5h-13l3 3"/>'),
  check: trazo('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  cerrar: trazo('<path d="m6 6 12 12M18 6 6 18"/>'),
  flecha: trazo('<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>'),
  buscar: trazo('<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>'),
  reloj: trazo('<circle cx="12" cy="12.5" r="7.5"/><path d="M12 8.5v4l2.5 2"/>'),
  info: trazo('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.2"/>'),
  basura: trazo('<path d="M5 7.5h14M9.5 7.5v-3h5v3M7 7.5l.8 12h8.4l.8-12"/>'),
};

let tAviso;
export function aviso(texto) {
  let el = $('#aviso');
  if (!el) {
    el = document.createElement('div');
    el.id = 'aviso';
    el.setAttribute('role', 'status');
    document.body.append(el);
  }
  el.textContent = texto;
  el.classList.add('ver');
  clearTimeout(tAviso);
  tAviso = setTimeout(() => el.classList.remove('ver'), 2600);
}

// Hoja inferior (modal). Devuelve el elemento del contenido; cerrarHoja() la quita.
export function hoja(titulo, html) {
  cerrarHoja();
  const fondo = document.createElement('div');
  fondo.className = 'hoja-fondo';
  fondo.innerHTML = `<div class="hoja" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
    <div class="hoja-cab"><h2>${esc(titulo)}</h2><button class="icono" data-cerrar aria-label="Cerrar">${ICONO.cerrar}</button></div>
    <div class="hoja-cuerpo">${html}</div></div>`;
  fondo.addEventListener('click', (e) => { if (e.target === fondo || e.target.closest('[data-cerrar]')) cerrarHoja(); });
  document.body.append(fondo);
  requestAnimationFrame(() => fondo.classList.add('ver'));
  return $('.hoja-cuerpo', fondo);
}
export function cerrarHoja() {
  $$('.hoja-fondo').forEach((f) => f.remove());
}

// Imagen de demostración del ejercicio (2D, hecha en Flow). Si aún no existe, queda un recuadro con el nombre.
// Cada ejercicio tiene dos fotos: <id>-1.webp (inicio) y <id>-2.webp (final). En chico sólo se ve la primera.
export function demo(ej, clase = '') {
  const musculo = esc(NOMBRE_MUSCULO[ej.musculo] || ej.musculo);
  const foto = (n, pie) => `<div class="demo ${clase}" data-musculo="${esc(ej.musculo)}">
    <img src="img/ejercicios/${esc(ej.id)}-${n}.webp" alt="${esc(ej.nombre)}: ${n === 1 ? 'posición inicial' : 'posición final'}" loading="lazy" onerror="this.remove()">
    <span>${pie}</span></div>`;
  if (clase.includes('mini')) return foto(1, musculo);
  return `<div class="demo-par">${foto(1, '1 · Inicio')}${foto(2, '2 · Final')}</div>`;
}

export const NOMBRE_MUSCULO = {
  pecho: 'Pecho', espalda: 'Espalda', hombro: 'Hombro', biceps: 'Bíceps', triceps: 'Tríceps', cuadriceps: 'Cuádriceps',
  femoral: 'Femoral', gluteo: 'Glúteo', pantorrilla: 'Pantorrilla', abdomen: 'Abdomen', antebrazo: 'Antebrazo',
  trapecio: 'Trapecio', espalda_baja: 'Espalda baja', aductor: 'Aductores', abductor: 'Abductores', cardio: 'Cardio',
};
export const NOMBRE_CATEGORIA = {
  selectorizada: 'Máquina de placas', discos: 'Máquina de discos', poleas: 'Poleas', peso_libre: 'Peso libre', cardio: 'Cardio', accesorio: 'Accesorio',
};

export const fecha = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });
export const num = (n, d = 0) => Number(n).toLocaleString('es-MX', { maximumFractionDigits: d });
export const sinAcentos = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Barra de avance: valor sobre meta.
export function barra(valor, meta, etiqueta, unidad = '') {
  const pct = meta > 0 ? Math.min(100, (valor / meta) * 100) : 0;
  return `<div class="barra"><div class="barra-txt"><span>${esc(etiqueta)}</span><b>${num(valor)}<i> / ${num(meta)} ${unidad}</i></b></div>
    <div class="barra-via"><div class="barra-lleno${valor > meta * 1.08 ? ' pasado' : ''}" style="width:${pct}%"></div></div></div>`;
}

// Lee una foto del usuario y la reduce para mandarla a la IA (lado mayor 1024 px, JPEG).
export function leerFoto(archivo, lado = 1024) {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      const f = Math.min(1, lado / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * f);
      c.height = Math.round(img.height * f);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); mal(new Error('No se pudo leer la foto.')); };
    img.src = url;
  });
}
