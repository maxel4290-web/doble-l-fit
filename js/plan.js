// Consultas compartidas sobre el plan del usuario.
import { calcularDieta, sumar } from './motor-dieta.js';
import { hoy } from './store.js';

// Ejercicio que toca en un hueco, respetando los cambios del usuario.
export function ejercicioDe(estado, datos, dia, i) {
  const id = estado.cambios[`${dia.clave}:${i}`] || dia.ejercicios[i].id;
  return datos.porId.ejercicio[id] || datos.porId.ejercicio[dia.ejercicios[i].id] || { id, nombre: id, musculo: dia.ejercicios[i].slot.musculo, tecnica: [], errores: [], variantes: [], equipo: [] };
}

// El plan rota: toca el día siguiente al último que se hizo (si faltas un día, no pierdes el orden).
export function siguienteDia(estado) {
  const dias = estado.rutina?.dias || [];
  if (!dias.length) return 0;
  const ult = [...estado.sesiones].reverse().find((s) => s.rutina === estado.rutina.creada);
  return ult ? (ult.diaIdx + 1) % dias.length : 0;
}

export const entrenoHoy = (estado) => estado.sesiones.find((s) => s.fecha === hoy());

export const dietaActual = (estado) => calcularDieta(estado.perfil, estado.ajusteKcal || 0);

export function totalDia(estado, fecha = hoy()) {
  return sumar((estado.diario[fecha] || []).map((x) => ({ kcal: x.kcal, prot: x.prot, carb: x.carb, grasa: x.grasa, fibra: x.fibra || 0 })));
}

// Sesiones hechas en los últimos 7 días.
export function sesionesSemana(estado) {
  const limite = Date.now() - 7 * 864e5;
  return estado.sesiones.filter((s) => new Date(`${s.fecha}T12:00:00`).getTime() >= limite).length;
}

export const textoPlan = (x) => `${x.series} × ${x.reps[0]}–${x.reps[1]}`;
export const textoDescanso = (seg) => (seg >= 120 ? `${Math.round((seg / 60) * 10) / 10} min` : `${seg} s`);
