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
  guia: trazo('<path d="M12 6.8C10 5.3 7.4 4.8 4 5v13c3.4-.2 6 .3 8 1.8 2-1.5 4.6-2 8-1.8V5c-3.4-.2-6 .3-8 1.8zM12 6.8v13"/>'),
  menos: trazo('<path d="M5.5 12h13"/>'),
  compartir: trazo('<path d="M12 15V4M8 7.5 12 3.8l4 3.7M6 11.5v7.5h12v-7.5"/>'),
  fuego: trazo('<path d="M12 3.5c.6 3.2 4.8 5 4.8 9.8a4.8 4.8 0 0 1-9.6 0c0-2 .9-3.2 1.9-4.2.2 1.4.8 2.2 1.6 2.6-.3-3 .2-5.8 1.3-8.2z"/>'),
  candado: trazo('<rect x="5.5" y="10.5" width="13" height="9" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'),
  sonido: trazo('<path d="M5 9.5v5h3l4 3.5v-12l-4 3.5zM15.5 9.5a3.5 3.5 0 0 1 0 5M17.8 7.2a6.8 6.8 0 0 1 0 9.6"/>'),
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
  editar: trazo('<path d="M5 19l.8-3.6L16 5.2a1.7 1.7 0 0 1 2.4 0l.4.4a1.7 1.7 0 0 1 0 2.4L8.6 18.2z"/>'),
  subir: trazo('<path d="m6 14.5 6-6 6 6"/>'),
  bajar: trazo('<path d="m6 9.5 6 6 6-6"/>'),
  ver: trazo('<path d="M8.5 6v12l9.5-6z" fill="currentColor"/>'),
  puntos: trazo('<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="3"/>'),
  nota: trazo('<path d="M6 4.5h12v10l-4.5 5H6zM13.5 19.5v-5H18M9 8.5h6M9 11.5h4"/>'),
  disco: trazo('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 6.2a5.8 5.8 0 0 1 5.8 5.8"/>'),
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
  seguirTeclado(fondo);
  requestAnimationFrame(() => fondo.classList.add('ver'));
  return $('.hoja-cuerpo', fondo);
}
export function cerrarHoja() {
  $$('.hoja-fondo').forEach((f) => { f.quitarTeclado?.(); f.remove(); });
}
// En iPhone el teclado tapa lo que está pegado abajo: la hoja se acomoda al área que sí se ve.
function seguirTeclado(fondo) {
  const vv = window.visualViewport;
  if (!vv) return;
  const ajusta = () => {
    const tapado = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    fondo.style.top = `${vv.offsetTop}px`;
    fondo.style.height = `${vv.height}px`;
    fondo.style.bottom = 'auto';
    fondo.classList.toggle('teclado', tapado > 80);
  };
  ajusta();
  vv.addEventListener('resize', ajusta);
  vv.addEventListener('scroll', ajusta);
  fondo.quitarTeclado = () => { vv.removeEventListener('resize', ajusta); vv.removeEventListener('scroll', ajusta); };
}

// Imagen de demostración del ejercicio (2D, hecha en Flow). Si aún no existe, queda un recuadro con el nombre.
// Cada ejercicio tiene dos fotos: <id>-1.webp (inicio) y <id>-2.webp (final). En chico sólo se ve la primera.
// Con la IA de fotos encendida, la imagen sí sale del teléfono: se avisa junto a cada botón.
export const AVISO_IA = '<p class="nota">La foto se manda a un servicio de inteligencia artificial para reconocerla.</p>';

export const SIN_FOTO = ['curl_femoral_toalla', 'patada_gluteo_liga', 'abduccion_sentada_liga']; // faltan por hacer: no se piden para no fallar
export function demo(ej, clase = '') {
  if (ej.vacio) return `<div class="demo vacia ${clase}">${ICONO.mas}</div>`;
  const musculo = esc(NOMBRE_MUSCULO[ej.musculo] || ej.musculo);
  const foto = (n, pie) => `<div class="demo ${clase}" data-musculo="${esc(ej.musculo)}">
    ${SIN_FOTO.includes(ej.id) ? ICONO.entreno : `<img src="img/ejercicios/${esc(ej.id)}-${n}.webp" alt="${esc(ej.nombre)}: ${n === 1 ? 'posición inicial' : 'posición final'}" loading="lazy" onerror="this.remove()">`}
    <span>${pie}</span></div>`;
  if (clase.includes('mini')) return foto(1, musculo);
  return `<div class="demo-par">${foto(1, '1 · Inicio')}${foto(2, '2 · Final')}</div>`;
}

// Dónde está la persona en cada foto (datos/movimiento.json): sirve para que no brinque al cambiar de una a otra y para la flecha.
let puntos = {};
export const ponerPuntos = (p) => { puntos = p || {}; };
function flecha(f) {
  if (!f) return '';
  const [x1, y1, x2, y2] = f;
  const largo = Math.hypot(x2 - x1, y2 - y1) || 1;
  const cx = (x1 + x2) / 2 - ((y2 - y1) / largo) * largo * 0.16; // curva leve, como se mueve de verdad una articulación
  const cy = (y1 + y2) / 2 + ((x2 - x1) / largo) * largo * 0.16;
  const g = Math.atan2(y2 - cy, x2 - cx);
  const p = (a) => `${(x2 - 3.4 * Math.cos(g + a)).toFixed(1)} ${(y2 - 3.4 * Math.sin(g + a)).toFixed(1)}`;
  const d = `M${x1} ${y1}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2} ${y2}`;
  return `<svg class="flecha-mov" viewBox="0 0 100 75" aria-hidden="true"><path class="sombra" d="${d}M${p(0.6)}L${x2} ${y2}L${p(-0.6)}"/><path class="trazo" pathLength="100" d="${d}"/><path class="punta" d="M${p(0.6)}L${x2} ${y2}L${p(-0.6)}"/></svg>`;
}
// Las dos posiciones alineadas dentro de un cuadro 4:3 que cubre el marco.
function escena(ej) {
  const m = puntos[ej.id];
  const img = (n) => `<img class="p${n}" ${m ? `style="transform:translate(${m[n === 1 ? 'a' : 'b'][0]}%,${m[n === 1 ? 'a' : 'b'][1]}%) scale(${m[n === 1 ? 'a' : 'b'][2]})"` : ''} src="img/ejercicios/${esc(ej.id)}-${n}.webp" alt="${esc(ej.nombre)}: ${n === 1 ? 'posición inicial' : 'posición final'}" onerror="this.closest('.viva,.foto-grande-c').classList.add('sin-foto');this.remove()">`;
  return `<div class="escena">${img(1)}${img(2)}${flecha(m?.f)}</div>`;
}
// Foto de pantalla completa: las fotos son horizontales, así que se acerca hasta que la persona llena el marco sin cortarse
// (caja c de movimiento.json) y el resto se rellena con la misma foto ya desenfocada (m).
export function fotoGrande(ej) {
  if (ej.vacio || SIN_FOTO.includes(ej.id)) return `<div class="foto-grande-c vacia">${ICONO.entreno}</div>`;
  const [x0, y0, x1, y1] = puntos[ej.id]?.c || [15, 5, 85, 95];
  const v = { cx: (x0 + x1) / 200, cy: (y0 + y1) / 200, bw: Math.max(0.2, (x1 - x0) / 100), bh: Math.max(0.3, (y1 - y0) / 100) };
  return `<div class="foto-grande-c" style="${Object.entries(v).map(([k, n]) => `--${k}:${n.toFixed(3)}`).join(';')}">${puntos[ej.id]?.m ? `<img class="ambiente" src="data:image/webp;base64,${puntos[ej.id].m}" alt="">` : ''}<div class="marco">${escena(ej)}</div></div>`;
}
// Foto que llena un recuadro de la forma que se pida (ancho/alto) sin sacar a la persona. Usa la misma caja c.
export const cajaDe = (id) => puntos[id]?.c || [15, 5, 85, 95];
export function fotoEn(id, forma, n = 1) {
  if (!id || SIN_FOTO.includes(id)) return `<span class="sin-foto-c">${ICONO.entreno}</span>`;
  const [x0, y0, x1, y1] = cajaDe(id);
  const k = 4 / 3 / forma; // más de 1: sobra a los lados; menos de 1: sobra arriba y abajo
  const pos = (centro, sobra) => Math.round(Math.max(0, Math.min(1, (centro * sobra - 0.5) / (sobra - 1 || 1))) * 100);
  return `<img src="img/ejercicios/${esc(id)}-${n}.webp" alt="" loading="lazy" style="object-position:${k > 1.01 ? pos((x0 + x1) / 200, k) : 50}% ${k < 0.99 ? pos((y0 + y1) / 200, 1 / k) : 50}%" onerror="const s=document.createElement('span');s.className='sin-foto-c';this.replaceWith(s)">`;
}
// Visor grande: el movimiento solo, o parado en cada posición para verla con calma.
export function visor(ej, texto = '') {
  if (SIN_FOTO.includes(ej.id)) return `<div class="visor-c">${fotoGrande(ej)}<div class="velo"></div>${texto}</div>`;
  return `<div class="visor" data-fase="auto"><div class="visor-c">${fotoGrande(ej)}<div class="velo"></div><div class="fase"><span>1 · Empieza así</span><span>2 · Llega hasta aquí</span></div>${texto}</div>
    <div class="seg" role="group" aria-label="Qué posición ver"><button data-fase-ver="auto" aria-pressed="true">Movimiento</button><button data-fase-ver="1" aria-pressed="false">Inicio</button><button data-fase-ver="2" aria-pressed="false">Final</button></div></div>`;
}

// Palabras de gimnasio, explicadas con un toque. Cualquier botón con data-ayuda="clave" las abre (app.js).
export const GLOSARIO = {
  reserva: ['¿Cuándo termino la serie?', 'Termina la serie cuando sientas que todavía te saldrían las repeticiones que te marca (casi siempre 2 o 3), bien hechas. No hace falta llegar al límite para avanzar.'],
  fuerza: ['¿Qué es la fuerza estimada?', 'Es el peso que quizá podrías levantar una sola vez, calculado con tus series (fórmula de Epley). No lo intentes para probarlo: sirve para comparar tu avance. Sólo cuenta series de 12 repeticiones o menos y es más confiable con 10 o menos.'],
  series: ['¿Series y repeticiones?', 'Una repetición es hacer el movimiento una vez. Una serie es hacerlo varias veces seguidas. «3 series de 8 a 12» es: haz de 8 a 12, descansa y repítelo 3 veces.'],
  ayuda: ['¿Kilos de ayuda?', 'En esta máquina las placas te empujan hacia arriba: más placas es más fácil. Avanzar es ir quitando ayuda.'],
  segundos: ['¿Cómo se cuenta?', 'Este ejercicio se aguanta. Toca «Empezar a contar», sostén la posición y toca «Ya bajé» cuando pierdas la postura. Se anota solo.'],
  calentar: ['Cómo calentar', '5 minutos de cardio suave. Antes del primer ejercicio pesado, haz 2 o 3 series ligeras subiendo el peso: por ejemplo la mitad de tu peso × 8, luego un poco más × 5 y casi todo × 2. Si es tu primera vez, basta con una serie muy ligera.'],
};
export const ayuda = (clave, texto) => `<button class="ayuda" data-ayuda="${clave}">${texto}<i>?</i></button>`;

// Aro de avance: valor de 0 a 1.
export const aro = (f, dentro = '', clase = '') => `<div class="aro ${clase}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="lleno" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="${Math.max(0, Math.min(1, f)) * 100} 100"/></svg><div>${dentro}</div></div>`;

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
