// Consultas compartidas sobre el plan del usuario.
import { calcularDieta, sumar } from './motor-dieta.js';
import { hoy } from './store.js';
import { mejorMarca, esAsistido, esTiempo } from './motor-rutina.js';
import { NOMBRE_MUSCULO } from './ui.js';
import { peso as kg, mostrar, unidad } from './unidades.js';

// Con antecedente de trastorno alimentario la app no enseña calorías, rachas, medallas ni metas de peso.
export const cuidar = (p) => (p?.condiciones || []).includes('tca');

// ---- Sesión abierta ----
export const completo = (reg) => reg.series.every((s) => s.hecha);
// Series ya marcadas, contando las del ejercicio que cambiaste a media sesión.
export const hechasDe = (curso) => (curso ? [...(curso.aparte || []), ...curso.ejercicios].reduce((n, e) => n + e.series.filter((s) => s.hecha).length, 0) : 0);
// Anotar el peso de hoy también actualiza tu perfil: de ahí salen tus calorías.
export function anotarPeso(s, kg) {
  s.pesos = [...s.pesos.filter((p) => p.fecha !== hoy()), { fecha: hoy(), kg }];
  if (s.perfil) s.perfil.peso = kg;
}
// El siguiente ejercicio con series por hacer, empezando después del actual.
export function pendiente(curso, desde) {
  const n = curso.ejercicios.length;
  for (let k = 1; k <= n; k += 1) { const i = (desde + k) % n; if (!completo(curso.ejercicios[i])) return i; }
  return -1;
}
export const actualDe = (curso) => Math.min(curso.actual ?? Math.max(0, pendiente(curso, -1)), curso.ejercicios.length - 1);
export function acabarDescanso(s) {
  if (!s.enCurso) return;
  s.enCurso.descanso = null;
  const i = actualDe(s.enCurso);
  if (completo(s.enCurso.ejercicios[i])) { const otro = pendiente(s.enCurso, i); if (otro >= 0) s.enCurso.actual = otro; }
}

// Ejercicio que toca en un hueco, respetando los cambios del usuario.
export function ejercicioDe(estado, datos, dia, i) {
  if (!dia.ejercicios[i]) return { id: '', nombre: 'Día vacío', musculo: '', vacio: true, tecnica: [], errores: [], variantes: [], equipo: [] };
  const id = estado.cambios[`${dia.llave || dia.clave}:${i}`] || dia.ejercicios[i].id;
  return datos.porId.ejercicio[id] || datos.porId.ejercicio[dia.ejercicios[i].id] || { id, nombre: id, musculo: dia.ejercicios[i].slot.musculo, tecnica: [], errores: [], variantes: [], equipo: [] };
}

// El plan rota: toca el día siguiente al último que se hizo (si faltas un día, no pierdes el orden).
export function siguienteDia(estado) {
  const dias = estado.rutina?.dias || [];
  if (!dias.length) return 0;
  const ult = [...estado.sesiones].reverse().find((s) => s.rutina === estado.rutina.creada);
  const desde = ult ? ult.diaIdx + 1 : 0;
  for (let k = 0; k < dias.length; k += 1) { const i = (desde + k) % dias.length; if (dias[i].ejercicios.length) return i; } // se salta los días vacíos
  return 0;
}

export const entrenoHoy = (estado) => estado.sesiones.find((s) => s.fecha === hoy());

export const dietaActual = (estado) => calcularDieta(estado.perfil, estado.ajusteKcal || 0);

export function totalDia(estado, fecha = hoy()) {
  return sumar((estado.diario[fecha] || []).map((x) => ({ kcal: x.kcal, prot: x.prot, carb: x.carb, grasa: x.grasa, fibra: x.fibra || 0 })));
}

// Sesiones hechas en los últimos 7 días, contando hoy.
export function sesionesSemana(estado) {
  const limite = new Date(`${hoy()}T00:00:00`).getTime() - 6 * 864e5;
  return estado.sesiones.filter((s) => new Date(`${s.fecha}T12:00:00`).getTime() >= limite).length;
}

// Se redondea lo que se enseña (kilos o libras), no lo guardado.
const entero = (v) => `${Math.round(mostrar(v)).toLocaleString('es-MX')} ${unidad()}`;
// Resumen de avance de un ejercicio: { etiqueta, valor, avance }. El avance sólo sale cuando hay con qué compararlo.
export function avanceDe(ej, historial) {
  if (esAsistido(ej)) {
    const ayuda = (ses) => Math.min(...ses.series.map((x) => x.kg));
    const ahora = ayuda(historial[historial.length - 1]);
    const menos = ayuda(historial[0]) - ahora;
    return { etiqueta: 'Ayuda', valor: ahora ? kg(ahora) : 'sin ayuda', avance: menos > 0 ? `−${kg(menos)}` : '' };
  }
  const marca = mejorMarca(historial);
  if (marca > 0) {
    const primera = historial.map((h) => mejorMarca([h])).find((m) => m > 0);
    return { etiqueta: 'Fuerza estimada', valor: entero(marca), avance: mostrar(marca) - mostrar(primera) >= 0.5 ? `+${entero(marca - primera)}` : '' };
  }
  const mejor = historial.flatMap((h) => h.series).reduce((a, b) => (b.kg > a.kg || (b.kg === a.kg && b.reps > a.reps) ? b : a));
  return { etiqueta: 'Mejor serie', valor: mejor.kg ? `${kg(mejor.kg)} × ${mejor.reps}` : `${mejor.reps} ${esTiempo(ej.id) ? 'segundos' : 'repeticiones'}`, avance: '' };
}

export const textoPlan = (x) => `${x.series} series de ${x.reps[0]} a ${x.reps[1]}`;

// ¿Ya contestó lo necesario para calcular su comida?
export const dietaLista = (p) => Boolean(p && p.sexo && p.peso && p.estatura && p.edad && p.actividad && p.comidas);

// Músculos de un día, del más trabajado al menos: «Espalda · Bíceps · Hombro».
export function musculosDia(estado, datos, dia, max = 3) {
  const n = {};
  dia.ejercicios.forEach((x, i) => { const m = ejercicioDe(estado, datos, dia, i).musculo; n[m] = (n[m] || 0) + x.series; });
  return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, max).map(([m]) => NOMBRE_MUSCULO[m] || m);
}
export const textoDescanso = (seg) => (seg >= 120 ? `${Math.round((seg / 60) * 10) / 10} min` : `${seg} s`);
