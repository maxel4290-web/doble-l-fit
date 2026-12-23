// Estado de la app. Todo vive en el teléfono (localStorage); nada se sube.
import { ponerLlaves } from './motor-rutina.js';

const CLAVE = 'forja.v1';

const VACIO = {
  perfil: null, // respuestas del cuestionario
  rutina: null, // plan generado
  cambios: {}, // sustituciones del usuario: { 'claveDia:indice': idEjercicio }
  sesiones: [], // [{fecha, dia, nombre, minutos, ejercicios:[{id, series:[{kg, reps, rir}]}]}]
  enCurso: null, // sesión abierta
  pesos: [], // [{fecha, kg}]
  diario: {}, // { 'YYYY-MM-DD': [{id, nombre, g, comida, kcal, prot, carb, grasa}] }
  alacena: [], // ids de alimentos que hay en casa
  ajusteKcal: 0, // ajuste adaptativo acumulado
  pasos: {}, // { fecha: pasos }
  fuera: null, // { fecha, tipo, kcal, prot }: comida de hoy fuera de casa
};

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const objeto = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const lista = (x) => (Array.isArray(x) ? x : []);
const cifra = (x, min, max) => { const n = Number(x); return x !== '' && x != null && n >= min && n <= max ? n : null; };
const clave = (x) => typeof x === 'string' && /^[\w:.-]{1,80}$/.test(x);

// Deja los datos con la forma que la app espera, vengan de una versión vieja, de un respaldo dañado o de un archivo que alguien manipuló.
// Lo que no se entiende se quita; nunca se inventa.
function alDia(e) {
  if (e.perfil) {
    const p = (e.perfil = { ...objeto(e.perfil) });
    // Versiones viejas guardaban «ninguna» dentro de las listas: hoy una lista vacía ya dice eso.
    Object.entries(p).forEach(([k, v]) => { if (Array.isArray(v)) p[k] = v.filter((x) => typeof x === 'string' && x !== 'ninguna'); else if (v && typeof v === 'object') delete p[k]; });
    ['molestias', 'noCome', 'alergias', 'gustos', 'noQuiere', 'suplementos', 'condiciones'].forEach((k) => { if (k in p && !Array.isArray(p[k])) p[k] = []; });
    if (p.suplementos) p.suplementos = p.suplementos.filter(clave);
    if ('equipo' in p && !Array.isArray(p.equipo)) delete p.equipo;
    [['edad', 10, 100], ['peso', 25, 350], ['estatura', 100, 250], ['dias', 1, 7], ['minutos', 10, 240], ['comidas', 3, 5], ['presupuesto', 0, 1e6]].forEach(([k, a, b]) => { if (k in p) { const n = cifra(p[k], a, b); if (n == null) delete p[k]; else p[k] = n; } });
    [['objetivo', ['musculo', 'grasa', 'recomposicion', 'gluteo', 'fuerza', 'salud'], 'musculo'], ['nivel', ['principiante', 'intermedio', 'avanzado'], 'principiante'], ['lugar', ['gimnasio', 'casa_mancuernas', 'sin_equipo'], 'gimnasio']].forEach(([k, v, base]) => { if (!v.includes(p[k])) p[k] = base; });
    p.dias ||= 3; p.minutos ||= 60;
  } else e.perfil = null;

  const serie = (s) => { const kg = cifra(s?.kg, 0, 700) ?? 0; const reps = cifra(s?.reps, 1, 600); return reps == null ? null : { kg, reps: Math.round(reps) }; };
  e.sesiones = lista(e.sesiones).filter((s) => s && FECHA.test(s.fecha)).map((s) => ({
    ...s, nombre: String(s.nombre || 'Entrenamiento'), minutos: Math.round(cifra(s.minutos, 0, 1440) ?? 0), diaIdx: cifra(s.diaIdx, 0, 6) ?? 0,
    ejercicios: lista(s.ejercicios).filter((x) => clave(x?.id)).map((x) => ({ id: x.id, series: lista(x.series).map(serie).filter(Boolean) })).filter((x) => x.series.length),
  })).filter((s) => s.ejercicios.length);

  const r = objeto(e.rutina);
  const sirve = Array.isArray(r.dias) && r.dias.length > 0 && r.dias.length <= 7 && r.dias.every((d) => d && typeof d.clave === 'string' && Array.isArray(d.ejercicios) && d.ejercicios.every((x) => clave(x?.id) && x.slot && Array.isArray(x.reps) && cifra(x.series, 1, 20) && cifra(x.descanso, 1, 1200)));
  if (!sirve) { e.rutina = null; e.enCurso = null; } else {
    r.volumen = objeto(r.volumen); r.notas = lista(r.notas).map(String); r.cardio = { minutos: 150, pasos: 8000, nota: '', ...objeto(r.cardio) };
    r.cardio.minutos = cifra(r.cardio.minutos, 0, 2000) ?? 150; r.cardio.pasos = cifra(r.cardio.pasos, 0, 1e5) ?? 8000;
    if (!Array.isArray(r.rangoVolumen) || r.rangoVolumen.some((n) => cifra(n, 0, 60) == null)) r.rangoVolumen = [6, 9, 12];
    Object.keys(r.volumen).forEach((k) => { r.volumen[k] = cifra(r.volumen[k], 0, 200) ?? 0; });
    r.creada = String(r.creada || ''); // fecha en que se armó: liga cada entrenamiento con su rutina
    r.dias.forEach((d) => { d.minutos = cifra(d.minutos, 0, 600) ?? 0; d.ejercicios.forEach((x) => { x.series = Number(x.series); x.descanso = Number(x.descanso); x.reps = [cifra(x.reps[0], 1, 100) ?? 8, cifra(x.reps[1], 1, 100) ?? 12]; x.rir = cifra(x.rir, 0, 10) ?? 2; }); });
    // Cada día tiene su propia llave: dos días iguales en la semana ya no comparten los cambios de ejercicio.
    e.cambios = { ...objeto(e.cambios) };
    ponerLlaves(r.dias, e.cambios);
  }
  Object.keys(objeto(e.cambios)).forEach((k) => { if (!clave(e.cambios[k])) delete e.cambios[k]; });
  e.cambios = objeto(e.cambios);
  // Los días que te propusiste se guardan en cada entrenamiento: cambiar tu plan hoy no borra la racha de antes.
  const meta = e.rutina?.dias.filter((d) => d.ejercicios.length).length || e.perfil?.dias || 3;
  e.sesiones.forEach((s) => { s.meta = cifra(s.meta, 1, 7) ?? meta; });

  const c = e.enCurso;
  if (c && !(e.rutina?.dias[c.diaIdx] && Array.isArray(c.ejercicios) && c.ejercicios.length && c.ejercicios.length <= e.rutina.dias[c.diaIdx].ejercicios.length && c.ejercicios.every((x) => clave(x?.id) && Array.isArray(x.series) && x.series.length))) e.enCurso = null;
  if (e.enCurso?.descanso && !(Number(e.enCurso.descanso.fin) > 0 && Number(e.enCurso.descanso.total) > 0)) e.enCurso.descanso = null;

  e.pesos = lista(e.pesos).map((p) => ({ fecha: p?.fecha, kg: cifra(p?.kg, 25, 350) })).filter((p) => FECHA.test(p.fecha) && p.kg);
  e.diario = Object.fromEntries(Object.entries(objeto(e.diario)).filter(([f, l]) => FECHA.test(f) && Array.isArray(l)).map(([f, l]) => [f, l.filter((x) => x && x.nombre).map((x) => ({ ...x, nombre: String(x.nombre), ...Object.fromEntries(['g', 'kcal', 'prot', 'carb', 'grasa', 'fibra'].map((k) => [k, cifra(x[k], 0, 20000) ?? 0])) }))]));
  e.alacena = lista(e.alacena).filter(clave);
  e.ajusteKcal = cifra(e.ajusteKcal, -1000, 1000) ?? 0;
  e.pasos = objeto(e.pasos);
  if (e.fuera && !(FECHA.test(e.fuera.fecha) && typeof e.fuera.tipo === 'string')) e.fuera = null;
  if (e.fuera) { e.fuera.kcal = cifra(e.fuera.kcal, 0, 5000) ?? 0; e.fuera.prot = cifra(e.fuera.prot, 0, 400) ?? 0; }
  if ('notas' in e) e.notas = Object.fromEntries(Object.entries(objeto(e.notas)).map(([k, v]) => [k, String(v).slice(0, 120)]));
  if (e.reto && !FECHA.test(e.reto.inicio)) delete e.reto;
  if (e.reto) { const m = cifra(e.reto.meta, 1, 60); if (m == null) delete e.reto; else e.reto.meta = m; }
  if ('fotos' in e) e.fotos = lista(e.fotos).filter((f) => f && FECHA.test(f.fecha) && cifra(f.id, 1, 1e15));
  if ('medallas' in e) e.medallas = lista(e.medallas).filter(clave);
  if (e.trat) {
    const t = (e.trat = objeto(e.trat));
    ['aplicaciones', 'medidas', 'labs', 'archivos', 'cambiosDosis'].forEach((k) => { if (k in t) t[k] = lista(t[k]).filter((x) => x && FECHA.test(x.fecha)); });
    (t.medidas || []).forEach((m) => ['cintura', 'cadera', 'brazo', 'muslo'].forEach((k) => { if (k in m) { const n = cifra(m[k], 5, 300); if (n == null) delete m[k]; else m[k] = n; } }));
    if ('sintomas' in t) t.sintomas = Object.fromEntries(Object.entries(objeto(t.sintomas)).filter(([f, d]) => FECHA.test(f) && d && typeof d === 'object').map(([f, d]) => [f, { ...d, lista: Object.fromEntries(Object.entries(objeto(d.lista)).map(([k, i]) => [k, cifra(i, 0, 3) ?? 0])) }]));
  }
  return e;
}

let estado = cargar();

function cargar() {
  let crudo;
  try { crudo = localStorage.getItem(CLAVE); } catch { return structuredClone(VACIO); }
  if (!crudo) return structuredClone(VACIO);
  try {
    return alDia({ ...structuredClone(VACIO), ...objeto(JSON.parse(crudo)) });
  } catch (e) {
    console.error('Datos dañados', e);
    try { localStorage.setItem(`${CLAVE}.danado`, crudo); } catch { /* sin espacio */ } // no se pierde el original
    return structuredClone(VACIO);
  }
}

export const get = () => estado;

let lleno = false;
function escribir() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(estado));
    if (lleno) { lleno = false; dispatchEvent(new CustomEvent('espacio', { detail: true })); }
    return true;
  } catch (e) {
    console.error('No se pudo guardar', e);
    lleno = true;
    dispatchEvent(new CustomEvent('espacio', { detail: false })); // la app lo avisa y no deja que se pierda callado
    return false;
  }
}

export function guardar(cambio) {
  if (typeof cambio === 'function') cambio(estado);
  else if (cambio) Object.assign(estado, cambio);
  escribir();
  return estado;
}

// Lee el archivo que eligió la persona; falla con un mensaje claro si no es un respaldo.
export const importarArchivo = async (archivo) => importar(await archivo.text());
// Quedó una copia dañada y todavía no hay nada nuevo: la bienvenida lo explica.
export const hayDanado = () => { try { return Boolean(localStorage.getItem(`${CLAVE}.danado`)); } catch { return false; } };

export function borrarTodo() {
  estado = structuredClone(VACIO);
  [CLAVE, `${CLAVE}.antes`, `${CLAVE}.danado`].forEach((k) => localStorage.removeItem(k));
  try { indexedDB.deleteDatabase('doblel-archivos'); } catch { /* sin archivos */ }
}

export function exportar() {
  return JSON.stringify(estado, null, 2);
}

export function importar(texto) {
  let datos;
  try { datos = JSON.parse(texto); } catch { throw new Error('El archivo está dañado o no es un respaldo de la app. Tus datos siguen igual.'); }
  if (!datos || typeof datos !== 'object' || !datos.perfil || typeof datos.perfil !== 'object') throw new Error('El archivo no es un respaldo de la app. Tus datos siguen igual.');
  const antes = estado;
  let nuevo;
  try { nuevo = alDia({ ...structuredClone(VACIO), ...datos }); } catch { throw new Error('El respaldo está dañado. Tus datos siguen igual.'); }
  nuevo.fotos = []; // las imágenes no viajan en el respaldo
  if (antes.perfil) try { localStorage.setItem(`${CLAVE}.antes`, JSON.stringify(antes)); } catch { /* sin espacio para la copia */ }
  estado = nuevo;
  if (!escribir()) { estado = antes; throw new Error('No hay espacio en el teléfono para restaurar. Tus datos siguen igual.'); }
}

export const hoy = (d = new Date()) => {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Historial de un ejercicio, de la sesión más vieja a la más nueva.
export function historialDe(id) {
  return estado.sesiones
    .filter((s) => s.ejercicios.some((e) => e.id === id && e.series.length))
    .map((s) => ({ fecha: s.fecha, series: s.ejercicios.find((e) => e.id === id).series }));
}

// Día de la semana con lunes = 0.
export const diaSemana = (d = new Date()) => (d.getDay() + 6) % 7;
