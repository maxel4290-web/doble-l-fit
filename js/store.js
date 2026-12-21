// Estado de la app. Todo vive en el teléfono (localStorage); nada se sube.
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

// Versiones viejas guardaban «ninguna» dentro de las listas: hoy una lista vacía ya dice eso.
function alDia(e) {
  Object.entries(e.perfil || {}).forEach(([k, v]) => { if (Array.isArray(v)) e.perfil[k] = v.filter((x) => x !== 'ninguna'); });
  return e;
}

let estado = cargar();

function cargar() {
  try {
    const crudo = localStorage.getItem(CLAVE);
    return crudo ? alDia({ ...structuredClone(VACIO), ...JSON.parse(crudo) }) : structuredClone(VACIO);
  } catch {
    return structuredClone(VACIO);
  }
}

export const get = () => estado;

export function guardar(cambio) {
  if (typeof cambio === 'function') cambio(estado);
  else if (cambio) Object.assign(estado, cambio);
  try {
    localStorage.setItem(CLAVE, JSON.stringify(estado));
  } catch (e) {
    console.error('No se pudo guardar', e);
  }
  return estado;
}

export function borrarTodo() {
  estado = structuredClone(VACIO);
  localStorage.removeItem(CLAVE);
  try { indexedDB.deleteDatabase('doblel-archivos'); } catch { /* sin archivos */ }
}

export function exportar() {
  return JSON.stringify(estado, null, 2);
}

export function importar(texto) {
  const datos = JSON.parse(texto);
  if (!datos || typeof datos !== 'object' || !('perfil' in datos)) throw new Error('El archivo no es un respaldo de la app.');
  estado = alDia({ ...structuredClone(VACIO), ...datos });
  estado.fotos = []; // las imágenes no viajan en el respaldo
  guardar();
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
