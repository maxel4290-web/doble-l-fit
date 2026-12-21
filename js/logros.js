// Racha, reto de arranque, récords y medallas. Todo sale del historial guardado en el teléfono.
import { hoy, diaSemana } from './store.js';
import { mejorMarca, esAsistido } from './motor-rutina.js';

const DIA = 864e5;
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const mediodia = (f) => new Date(`${f}T12:00:00`);
const lunesDe = (f) => { const d = mediodia(f); return iso(new Date(d.getTime() - diaSemana(d) * DIA)); };
export const metaSemana = (estado) => estado.rutina?.dias.length || estado.perfil?.dias || 3;

// Los 7 días de esta semana (lunes a domingo): qué día se entrenó, cuál es hoy.
export function semanaActual(estado, de = hoy()) {
  const lunes = mediodia(lunesDe(de));
  const hechos = new Set(estado.sesiones.map((s) => s.fecha));
  return ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((letra, i) => {
    const f = iso(new Date(lunes.getTime() + i * DIA));
    return { letra, fecha: f, hecho: hechos.has(f), hoy: f === hoy() };
  });
}

function porSemana(sesiones) {
  const m = new Map();
  sesiones.forEach((s) => { const k = lunesDe(s.fecha); m.set(k, (m.get(k) || new Set()).add(s.fecha)); });
  return m;
}

// Semanas seguidas cumpliendo tus días. La semana en curso suma si ya la cumpliste, pero nunca rompe la racha.
export function racha(estado) {
  const sem = porSemana(estado.sesiones);
  const meta = metaSemana(estado);
  const cumple = (f) => (sem.get(f)?.size || 0) >= meta;
  let f = lunesDe(hoy());
  let n = cumple(f) ? 1 : 0;
  for (;;) {
    f = iso(new Date(mediodia(f).getTime() - 7 * DIA));
    if (!cumple(f)) return n;
    n += 1;
  }
}

// Reto de arranque: los entrenos de tus primeras 4 semanas. Lo aceptas tú; empieza ese día.
export const SEMANAS_RETO = 4;
export function reto(estado) {
  const meta = estado.reto?.meta || metaSemana(estado) * SEMANAS_RETO;
  if (!estado.reto) return { activo: false, meta, hechos: 0 };
  const fin = iso(new Date(mediodia(estado.reto.inicio).getTime() + (SEMANAS_RETO * 7 - 1) * DIA));
  const hechos = new Set(estado.sesiones.filter((s) => s.fecha >= estado.reto.inicio && s.fecha <= fin).map((s) => s.fecha)).size;
  const quedan = Math.min(SEMANAS_RETO * 7, Math.max(0, Math.round((mediodia(fin) - mediodia(hoy())) / DIA) + 1));
  return { activo: true, meta, hechos: Math.min(hechos, meta), fin, quedan, logrado: hechos >= meta, vencido: hechos < meta && quedan === 0 };
}

// Ejercicios de una sesión en los que se superó la mejor marca anterior (nunca la primera vez).
export function recordsDe(estado, sesion, ejercicioDe) {
  const antes = estado.sesiones.slice(0, estado.sesiones.indexOf(sesion));
  return sesion.ejercicios.filter((e) => {
    const ej = ejercicioDe(e.id);
    if (!ej || esAsistido(ej)) return false;
    const previa = mejorMarca(antes.flatMap((s) => s.ejercicios.filter((x) => x.id === e.id)));
    return previa > 0 && mejorMarca([e]) > previa + 0.05;
  }).map((e) => ({ ej: ejercicioDe(e.id), serie: e.series.filter((x) => x.reps <= 12).sort((a, b) => b.kg * (1 + b.reps / 30) - a.kg * (1 + a.reps / 30))[0] }));
}

export function medallas(estado, ejercicioDe) {
  const n = estado.sesiones.length;
  const sem = porSemana(estado.sesiones);
  const meta = metaSemana(estado);
  const llenas = [...sem.values()].filter((d) => d.size >= meta).length;
  const hayRecord = estado.sesiones.some((s) => recordsDe(estado, s, ejercicioDe).length);
  const r = racha(estado);
  const ya = new Set(estado.medallas || []);
  return [
    { id: 'primero', icono: '1', nombre: 'Primer día', pide: 'Termina tu primer entrenamiento', ganada: n >= 1 },
    { id: 'semana', icono: '7', nombre: 'Semana completa', pide: `Entrena ${meta} días en una semana`, ganada: llenas >= 1 },
    { id: 'record', icono: '↑', nombre: 'Primer récord', pide: 'Supera tu mejor marca en un ejercicio', ganada: hayRecord },
    { id: 'diez', icono: '10', nombre: '10 entrenos', pide: 'Llega a 10 entrenamientos', ganada: n >= 10 },
    { id: 'reto', icono: '★', nombre: 'Reto cumplido', pide: `Termina tu reto de ${SEMANAS_RETO} semanas`, ganada: Boolean(estado.retosLogrados) || Boolean(reto(estado).logrado) },
    { id: 'racha', icono: '×4', nombre: '4 semanas seguidas', pide: 'Cumple tus días 4 semanas seguidas', ganada: r >= 4  },
    { id: 'veinticinco', icono: '25', nombre: '25 entrenos', pide: 'Llega a 25 entrenamientos', ganada: n >= 25 },
    { id: 'cien', icono: '100', nombre: '100 entrenos', pide: 'Llega a 100 entrenamientos', ganada: n >= 100 },
  ].map((m) => ({ ...m, ganada: m.ganada || ya.has(m.id) }));
}
