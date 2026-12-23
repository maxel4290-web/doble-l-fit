// Racha, reto de arranque, récords y medallas. Todo sale del historial guardado en el teléfono.
import { hoy, diaSemana } from './store.js';
import { mejorMarca, esAsistido } from './motor-rutina.js';

const DIA = 864e5;
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const mediodia = (f) => new Date(`${f}T12:00:00`);
const lunesDe = (f) => { const d = mediodia(f); return iso(new Date(d.getTime() - diaSemana(d) * DIA)); };
export const metaSemana = (estado) => estado.rutina?.dias.filter((d) => d.ejercicios.length).length || estado.perfil?.dias || 3;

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

// La meta de cada semana es la que tenías entonces, no la de hoy.
function metasPorSemana(estado) {
  const m = new Map();
  estado.sesiones.forEach((s) => { if (s.meta) m.set(lunesDe(s.fecha), s.meta); });
  m.set(lunesDe(hoy()), metaSemana(estado));
  return (f) => m.get(f) || metaSemana(estado);
}

// Semanas seguidas cumpliendo tus días. La semana en curso suma si ya la cumpliste, pero nunca rompe la racha.
export function racha(estado) {
  const sem = porSemana(estado.sesiones);
  const meta = metasPorSemana(estado);
  const cumple = (f) => (sem.get(f)?.size || 0) >= meta(f);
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

// Días entrenados en cada una de las últimas semanas, de la más vieja a la actual.
export function ultimasSemanas(estado, cuantas = 8) {
  const sem = porSemana(estado.sesiones);
  const lunes = mediodia(lunesDe(hoy()));
  const metaDe = metasPorSemana(estado);
  return Array.from({ length: cuantas }, (_, i) => { const f = iso(new Date(lunes.getTime() - (cuantas - 1 - i) * 7 * DIA)); return { fecha: f, dias: sem.get(f)?.size || 0, meta: metaDe(f) }; });
}

// Series por músculo: una completa si es el principal y media si sólo ayuda (conteo fraccionado, Pelland 2026).
export function seriesPorMusculo(sesiones, ejercicioDe) {
  const v = {};
  sesiones.forEach((s) => s.ejercicios.forEach((e) => {
    const ej = ejercicioDe(e.id);
    if (!ej || ej.musculo === 'cardio') return;
    v[ej.musculo] = (v[ej.musculo] || 0) + e.series.length;
    (ej.secundarios || []).filter((m) => m !== ej.musculo).forEach((m) => { v[m] = (v[m] || 0) + e.series.length / 2; });
  }));
  return v;
}
// Kilos movidos: peso por repeticiones. Los de la máquina asistida son ayuda y no cuentan.
export const kilosDe = (sesiones, ejercicioDe) => sesiones.flatMap((s) => s.ejercicios).filter((e) => ejercicioDe(e.id) && !esAsistido(ejercicioDe(e.id))).reduce((t, e) => t + e.series.reduce((a, x) => a + x.kg * x.reps, 0), 0);
// Un litro de agua pesa un kilo: garrafón de 20 litros y tinaco de 1,100 litros.
export function comparacion(kilos) {
  if (kilos < 200) return '';
  const [n, uno, varios] = kilos >= 11000 ? [kilos / 1100, 'tinaco lleno', 'tinacos llenos'] : [kilos / 20, 'garrafón de agua', 'garrafones de agua'];
  const r = Math.round(n);
  return `${r.toLocaleString('es-MX')} ${r === 1 ? uno : varios}`;
}

// ---- Tu mes ----
export const mesDe = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const mesAnterior = () => { const d = new Date(); return mesDe(new Date(d.getFullYear(), d.getMonth() - 1, 1)); };
export const nombreMes = (m) => new Date(`${m}-15T12:00:00`).toLocaleDateString('es-MX', { month: 'long' });
export function resumenMes(estado, mes, ejercicioDe) {
  const ses = estado.sesiones.filter((s) => s.fecha.startsWith(mes));
  if (!ses.length) return null;
  const records = ses.flatMap((s) => recordsDe(estado, s, ejercicioDe));
  // El récord que se enseña: el de mayor fuerza estimada del mes.
  const mejor = [...records].sort((a, b) => mejorMarca([{ series: [b.serie] }]) - mejorMarca([{ series: [a.serie] }]))[0];
  return { mes, dias: new Set(ses.map((s) => s.fecha)), entrenos: ses.length, minutos: ses.reduce((t, s) => t + s.minutos, 0), kilos: kilosDe(ses, ejercicioDe), series: seriesPorMusculo(ses, ejercicioDe), records: records.length, mejor };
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
  const metaDe = metasPorSemana(estado);
  const llenas = [...sem].filter(([f, d]) => d.size >= metaDe(f)).length;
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
