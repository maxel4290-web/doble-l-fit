// Motor de rutinas: del cuestionario a un plan semanal, y progresión de pesos.
import {
  VOLUMEN, PRESCRIPCION, RIR_EXTRA_PRINCIPIANTE, PROGRESION, SEG_POR_SERIE_TRABAJO,
  MIN_CALENTAMIENTO, CARDIO, nivelNum,
} from './reglas.js';

const C = 'compuesto';
const A = 'aislamiento';
const s = (patron, musculo, tipo = C) => ({ patron, musculo, tipo });

// Plantillas de día: orden = prioridad (lo más pesado y técnico primero).
const DIAS = {
  completoA: { nombre: 'Cuerpo completo A', slots: [s('sentadilla', 'cuadriceps'), s('empuje_horizontal', 'pecho'), s('jalon_horizontal', 'espalda'), s('bisagra', 'femoral'), s('empuje_vertical', 'hombro'), s('aislamiento', 'biceps', A), s('aislamiento', 'triceps', A), s('core', 'abdomen', A)] },
  completoB: { nombre: 'Cuerpo completo B', slots: [s('bisagra', 'gluteo'), s('jalon_vertical', 'espalda'), s('empuje_horizontal', 'pecho'), s('zancada', 'cuadriceps'), s('aislamiento', 'hombro', A), s('aislamiento', 'triceps', A), s('aislamiento', 'biceps', A), s('pantorrilla', 'pantorrilla', A)] },
  completoC: { nombre: 'Cuerpo completo C', slots: [s('sentadilla', 'cuadriceps'), s('empuje_vertical', 'hombro'), s('jalon_horizontal', 'espalda'), s('aislamiento', 'femoral', A), s('aislamiento', 'pecho', A), s('jalon_vertical', 'espalda'), s('pantorrilla', 'pantorrilla', A), s('core', 'abdomen', A)] },
  torsoA: { nombre: 'Torso A', slots: [s('empuje_horizontal', 'pecho'), s('jalon_horizontal', 'espalda'), s('empuje_vertical', 'hombro'), s('jalon_vertical', 'espalda'), s('aislamiento', 'pecho', A), s('aislamiento', 'hombro', A), s('aislamiento', 'biceps', A), s('aislamiento', 'triceps', A)] },
  torsoB: { nombre: 'Torso B', slots: [s('jalon_vertical', 'espalda'), s('empuje_vertical', 'hombro'), s('jalon_horizontal', 'espalda'), s('empuje_horizontal', 'pecho'), s('aislamiento', 'hombro', A), s('aislamiento', 'triceps', A), s('aislamiento', 'biceps', A), s('core', 'abdomen', A)] },
  piernaA: { nombre: 'Pierna A', slots: [s('sentadilla', 'cuadriceps'), s('bisagra', 'femoral'), s('zancada', 'cuadriceps'), s('aislamiento', 'femoral', A), s('aislamiento', 'cuadriceps', A), s('pantorrilla', 'pantorrilla', A), s('core', 'abdomen', A)] },
  piernaB: { nombre: 'Pierna B', slots: [s('bisagra', 'gluteo'), s('sentadilla', 'cuadriceps'), s('aislamiento', 'femoral', A), s('zancada', 'gluteo'), s('aislamiento', 'cuadriceps', A), s('pantorrilla', 'pantorrilla', A), s('core', 'abdomen', A)] },
  empuje: { nombre: 'Empuje (pecho, hombro, tríceps)', slots: [s('empuje_horizontal', 'pecho'), s('empuje_vertical', 'hombro'), s('empuje_horizontal', 'pecho'), s('aislamiento', 'hombro', A), s('aislamiento', 'triceps', A), s('aislamiento', 'pecho', A), s('aislamiento', 'triceps', A)] },
  jalon: { nombre: 'Jalón (espalda, bíceps)', slots: [s('jalon_vertical', 'espalda'), s('jalon_horizontal', 'espalda'), s('jalon_vertical', 'espalda'), s('aislamiento', 'hombro', A), s('aislamiento', 'biceps', A), s('aislamiento', 'biceps', A), s('core', 'abdomen', A)] },
};

const DIVISIONES = {
  2: { nombre: 'Cuerpo completo, 2 días', dias: ['completoA', 'completoB'], semana: [0, 3] },
  3: { nombre: 'Cuerpo completo, 3 días', dias: ['completoA', 'completoB', 'completoC'], semana: [0, 2, 4] },
  4: { nombre: 'Torso / pierna, 4 días', dias: ['torsoA', 'piernaA', 'torsoB', 'piernaB'], semana: [0, 1, 3, 4] },
  5: { nombre: 'Torso / pierna + empuje / jalón / pierna, 5 días', dias: ['torsoA', 'piernaA', 'empuje', 'jalon', 'piernaB'], semana: [0, 1, 3, 4, 5] },
  6: { nombre: 'Empuje / jalón / pierna, 6 días', dias: ['empuje', 'jalon', 'piernaA', 'empuje', 'jalon', 'piernaB'], semana: [0, 1, 2, 3, 4, 5] },
};
export const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

// Músculos que ya reciben trabajo indirecto en los ejercicios compuestos.
const INDIRECTO = { biceps: 0.7, triceps: 0.7, hombro: 0.85, gluteo: 0.8, abdomen: 0.6, pantorrilla: 0.7 };

// Cosas chicas que cualquier gimnasio tiene: no se preguntan.
export const EQUIPO_SIEMPRE = ['discos', 'collarines', 'agarres_polea', 'tapete'];

// ¿El gimnasio del usuario tiene todo lo que pide el ejercicio? Sin lista guardada, se supone que sí.
export function hayEquipo(ej, perfil) {
  if ((perfil.lugar || 'gimnasio') !== 'gimnasio' || !Array.isArray(perfil.equipo)) return true;
  return (ej.equipo || []).every((id) => EQUIPO_SIEMPRE.includes(id) || perfil.equipo.includes(id));
}

export function disponible(ej, perfil) {
  if (!hayEquipo(ej, perfil)) return false;
  const lugar = perfil.lugar || 'gimnasio';
  if (ej.lugar && ej.lugar.length && !ej.lugar.includes(lugar)) {
    // Lo de casa y sin equipo también se puede hacer en el gimnasio.
    if (!(lugar === 'gimnasio') && !(lugar === 'casa_mancuernas' && ej.lugar.includes('sin_equipo'))) return false;
  }
  if (nivelNum(ej.nivel) > nivelNum(perfil.nivel)) return false;
  const mol = perfil.molestias || [];
  if ((ej.evitar_si || []).some((z) => mol.includes(z))) return false;
  if (ej.patron === 'cardio') return false;
  return true;
}

const MAQUINA = ['selectorizada', 'poleas', 'discos'];

function candidatos(lib, slot, perfil, catEquipo = {}) {
  const ok = lib.filter((e) => disponible(e, perfil) && !/isom[eé]tric|plancha lateral/i.test(e.nombre));
  const enMaquina = (e) => (e.equipo || []).some((id) => MAQUINA.includes(catEquipo[id]));
  const esComp = slot.tipo === C;
  let c = ok.filter((e) => e.patron === slot.patron && e.musculo === slot.musculo);
  const aislado = ['aislamiento', 'core', 'pantorrilla'].includes(slot.patron);
  if (slot.patron === 'aislamiento') c = ok.filter((e) => e.musculo === slot.musculo && !e.compuesto);
  // Si no hay el ejercicio ideal: otro del mismo patrón (sólo en compuestos) o del mismo músculo. Si no, el hueco se omite.
  if (!c.length && !aislado) c = ok.filter((e) => e.patron === slot.patron);
  if (!c.length) c = ok.filter((e) => e.musculo === slot.musculo);
  if (!c.length && !aislado) c = ok.filter((e) => (e.secundarios || []).includes(slot.musculo) && e.compuesto);
  // Preferencias: que el tipo coincida y, en principiantes, lo más sencillo primero.
  const puntos = (e) =>
    (Boolean(e.compuesto) === esComp ? 0 : 4) +
    (perfil.nivel === 'principiante' ? nivelNum(e.nivel) * 2 : Math.abs(nivelNum(e.nivel) - Math.min(1, nivelNum(perfil.nivel)))) +
    (perfil.lugar && e.lugar && e.lugar[0] === perfil.lugar ? 0 : 0.5) +
    // En el gimnasio los aislados van mejor en máquina o polea: más estables y fáciles de progresar.
    (perfil.lugar === 'gimnasio' && !esComp && !enMaquina(e) ? 1 : 0);
  return c.map((e, i) => ({ e, p: puntos(e), i })).sort((a, b) => a.p - b.p || a.i - b.i).map((x) => x.e);
}

function minutosDe(dia) {
  const seg = dia.ejercicios.reduce((t, x) => t + x.series * (SEG_POR_SERIE_TRABAJO + x.descanso), 0);
  return Math.round(MIN_CALENTAMIENTO + seg / 60);
}

export function generarRutina(perfil, lib, equipo = []) {
  const catEquipo = Object.fromEntries(equipo.map((e) => [e.id, e.categoria]));
  let nDias = Math.min(6, Math.max(2, perfil.dias || 3));
  const notas = [];
  // A un principiante no le conviene más de 4 días de pesas: los demás días, cardio suave o caminar.
  if (perfil.nivel === 'principiante' && nDias > 4) {
    notas.push(`Pediste ${nDias} días. Para empezar rinden más 4 días de pesas bien hechos; los otros ${nDias - 4} úsalos para caminar o cardio suave. Cuando pases a intermedio, la app te abre más días.`);
    nDias = 4;
  }
  const division = DIVISIONES[nDias];
  const vol = (VOLUMEN[perfil.objetivo] || VOLUMEN.musculo)[perfil.nivel] || [6, 9, 12];
  const pres = PRESCRIPCION[perfil.objetivo] || PRESCRIPCION.musculo;
  const extraRir = perfil.nivel === 'principiante' ? RIR_EXTRA_PRINCIPIANTE : 0;
  const maxSeries = perfil.nivel === 'principiante' ? 3 : perfil.nivel === 'avanzado' ? 5 : 4;
  // Entrenamiento.md, tabla D (tiempo por sesión): ≤30 min 3–4 ejercicios de 2 series; 45 min 5–6 de 2–3; 60+ min 6–8 de 3–4.
  const limite = perfil.minutos || 60;
  const maxEj = limite <= 30 ? 4 : limite <= 45 ? 6 : 8;
  const minSerie = (esComp) => (limite >= 60 ? 3 : limite >= 45 && esComp ? 3 : 2);

  // Cuántas veces aparece cada músculo en la semana.
  const veces = {};
  division.dias.forEach((d) => DIAS[d].slots.forEach((sl) => { veces[sl.musculo] = (veces[sl.musculo] || 0) + 1; }));

  const usados = {}; // rota ejercicios del mismo hueco entre días
  const elegidosSemana = new Set();
  const dias = division.dias.map((clave, idx) => {
    const plantilla = DIAS[clave];
    const enDia = new Set();
    let compuestos = 0;
    const ejercicios = [];
    plantilla.slots.forEach((slot) => {
      const lista = candidatos(lib, slot, perfil, catEquipo).filter((e) => !enDia.has(e.id));
      if (!lista.length) return;
      const k = `${slot.patron}|${slot.musculo}`;
      const n = usados[k] || 0;
      // Prioriza uno que no se haya usado esta semana, para dar variedad.
      const nuevo = lista.find((e) => !elegidosSemana.has(e.id));
      const ej = n === 0 || !nuevo ? lista[n % lista.length] : nuevo;
      usados[k] = n + 1;
      enDia.add(ej.id);
      elegidosSemana.add(ej.id);
      const esComp = slot.tipo === C;
      let p = esComp ? pres.compuesto : pres.aislamiento;
      if (perfil.objetivo === 'fuerza' && esComp && compuestos >= 2) p = { reps: [6, 10], rir: 2, descanso: 120 };
      if (esComp) compuestos += 1;
      const meta = vol[1] * (INDIRECTO[slot.musculo] || 1);
      let series = Math.max(minSerie(esComp), Math.min(maxSeries, Math.round(meta / veces[slot.musculo])));
      // En fuerza, los dos básicos del día llevan al menos 3 series pesadas.
      if (perfil.objetivo === 'fuerza' && esComp && compuestos <= 2) series = Math.max(3, series);
      ejercicios.push({ id: ej.id, slot, series, reps: [...p.reps], rir: p.rir + extraRir, descanso: p.descanso });
    });
    const dia = { clave, nombre: plantilla.nombre, diaSemana: division.semana[idx], ejercicios };

    // Pocos ejercicios bien hechos rinden más que muchos con 2 series: tope de ejercicios según el tiempo.
    // Se quitan primero aislamientos de un músculo que ya se trabaja ese día, luego los del final.
    const quitarUno = () => {
      const rev = [...dia.ejercicios].reverse();
      const repetido = rev.find((x) => x.slot.tipo === A && dia.ejercicios.some((y) => y !== x && y.slot.musculo === x.slot.musculo));
      const victima = repetido || rev.find((x) => x.slot.tipo === A) || rev[0];
      dia.ejercicios.splice(dia.ejercicios.indexOf(victima), 1);
    };
    while (dia.ejercicios.length > maxEj) quitarUno();
    // Ajuste fino al tiempo: menos series de aislamiento, luego menos ejercicios, al final menos series de básicos.
    let recorte = false;
    while (minutosDe(dia) > limite) {
      recorte = true;
      const aisl = [...dia.ejercicios].reverse().find((x) => x.slot.tipo === A && x.series > minSerie(false));
      if (aisl) { aisl.series -= 1; continue; }
      if (dia.ejercicios.length > 4) { quitarUno(); continue; }
      const comp = [...dia.ejercicios].filter((x) => x.series > 2).sort((p, q) => q.series - p.series)[0];
      if (comp) { comp.series -= 1; continue; }
      break;
    }
    // Si sobra tiempo, una serie más a los básicos (sin pasar del máximo del nivel).
    let sobra = true;
    while (sobra) {
      sobra = false;
      for (const x of dia.ejercicios.filter((y) => y.slot.tipo === C)) {
        if (x.series >= maxSeries) continue;
        x.series += 1;
        if (minutosDe(dia) > limite || x.series > Math.round(vol[2] / Math.max(1, veces[x.slot.musculo]))) x.series -= 1;
        else sobra = true;
      }
    }
    if (recorte) dia.recortado = true;
    dia.minutos = minutosDe(dia);
    return dia;
  });

  // Tope útil de series por semana (Entrenamiento.md, tabla B): si un músculo se pasa, se quita un ejercicio repetido de ese músculo o una serie.
  const serieDe = () => { const v = {}; dias.forEach((d) => d.ejercicios.forEach((x) => { v[x.slot.musculo] = (v[x.slot.musculo] || 0) + x.series; })); return v; };
  for (let vuelta = 0; vuelta < 200; vuelta++) {
    const v = serieDe();
    const m = Object.keys(v).find((k) => v[k] > vol[2] + 1);
    if (!m) break;
    const conM = dias.filter((d) => d.ejercicios.filter((x) => x.slot.musculo === m).length > 1 && d.ejercicios.length > 3);
    if (conM.length) {
      const d = conM.sort((p, q) => q.ejercicios.length - p.ejercicios.length)[0];
      const lista = d.ejercicios.filter((x) => x.slot.musculo === m);
      d.ejercicios.splice(d.ejercicios.indexOf(lista[lista.length - 1]), 1);
      continue;
    }
    const x = dias.flatMap((d) => d.ejercicios).filter((y) => y.slot.musculo === m && y.series > minSerie(y.slot.tipo === C)).sort((p, q) => q.series - p.series)[0];
    if (!x) {
      // Antes que dejar series de 2, se quita un ejercicio de ese músculo en el día que más tenga.
      const d = dias.filter((dd) => dd.ejercicios.length > 3 && dd.ejercicios.some((y) => y.slot.musculo === m)).sort((p, q) => q.ejercicios.length - p.ejercicios.length)[0];
      if (!d) break;
      const l = d.ejercicios.filter((y) => y.slot.musculo === m);
      d.ejercicios.splice(d.ejercicios.indexOf(l[l.length - 1]), 1);
      continue;
    }
    x.series -= 1;
  }
  dias.forEach((d) => { d.minutos = minutosDe(d); });

  if (dias.some((d) => d.recortado)) notas.push(`Ajustamos el plan a tus ${perfil.minutos} minutos: se quedó lo que más rinde. Si un día tienes más tiempo, agrega una serie a los últimos ejercicios.`);
  if (perfil.nivel === 'principiante') notas.push('Empieza con pesos que domines. Las primeras semanas el avance viene de aprender el movimiento.');
  if ((perfil.molestias || []).length) notas.push('Quitamos ejercicios que suelen molestar en las zonas que marcaste. Si algo duele (dolor agudo, no cansancio), detente y cámbialo.');
  if (perfil.edad >= 60) notas.push('A tu edad las pesas son de lo mejor que puedes hacer. Sube poco a poco y cuida el equilibrio.');

  // Series semanales reales por músculo, para mostrar el porqué.
  const volumen = {};
  dias.forEach((d) => d.ejercicios.forEach((x) => { volumen[x.slot.musculo] = (volumen[x.slot.musculo] || 0) + x.series; }));

  return {
    creada: new Date().toISOString().slice(0, 10),
    division: division.nombre,
    objetivo: perfil.objetivo,
    nivel: perfil.nivel,
    dias,
    volumen,
    rangoVolumen: vol,
    cardio: CARDIO[perfil.objetivo] || CARDIO.salud,
    notas,
  };
}

// Sustitutos de un ejercicio que el usuario sí puede hacer (máquina ocupada, molestia, gusto).
export function sustitutosDe(ej, lib, perfil) {
  const porId = new Map(lib.map((e) => [e.id, e]));
  const directos = (ej.sustitutos || []).map((id) => porId.get(id)).filter(Boolean);
  const parecidos = lib.filter((e) => e.id !== ej.id && e.musculo === ej.musculo && e.patron === ej.patron);
  const mismos = lib.filter((e) => e.id !== ej.id && e.musculo === ej.musculo && Boolean(e.compuesto) === Boolean(ej.compuesto));
  const vistos = new Set();
  return [...directos, ...parecidos, ...mismos]
    .filter((e) => disponible(e, perfil) && !vistos.has(e.id) && vistos.add(e.id))
    .slice(0, 6);
}

// Máquina ocupada: opciones que trabajan lo mismo SIN usar el equipo que está ocupado.
export function variantesSinEquipo(ej, lib, perfil) {
  const ocupado = (ej.equipo || []).filter((id) => !EQUIPO_SIEMPRE.includes(id));
  const libre = (e) => !(e.equipo || []).some((id) => ocupado.includes(id));
  const porId = new Map(lib.map((e) => [e.id, e]));
  const mismo = (e) => e.musculo === ej.musculo || (e.secundarios || []).includes(ej.musculo);
  const directos = (ej.sustitutos || []).map((id) => porId.get(id)).filter((e) => e && mismo(e));
  const patron = lib.filter((e) => e.musculo === ej.musculo && e.patron === ej.patron);
  const musculo = lib.filter((e) => e.musculo === ej.musculo && Boolean(e.compuesto) === Boolean(ej.compuesto));
  const resto = lib.filter((e) => e.musculo === ej.musculo);
  const vistos = new Set([ej.id]);
  return [...directos, ...patron, ...musculo, ...resto]
    .filter((e) => libre(e) && disponible(e, perfil) && !vistos.has(e.id) && vistos.add(e.id))
    .slice(0, 6);
}

// ---------- Progresión ----------
export const e1rm = (kg, reps) => (reps <= 1 ? kg : kg * (1 + reps / 30)); // Epley; fiable hasta ~10 reps

const redondear = (kg, salto) => Math.max(salto, Math.round(kg / salto) * salto);

// historial: sesiones previas de ese ejercicio, de la más vieja a la más nueva: [{fecha, series:[{kg, reps, rir}]}]
export function sugerir(historial, plan, salto = 2.5, nivel = 'intermedio') {
  const [min, max] = plan.reps;
  const ult = historial[historial.length - 1];
  if (!ult || !ult.series.length) {
    // Entrenamiento.md, tema 5: no hay ensayo sobre el peso inicial; se busca con series de prueba (propuesta con apoyo de ACSM 2009 y Helms 2016).
    const texto = nivel === 'principiante'
      ? `Primera vez: empieza ligero, casi sin peso, y cuida la técnica. Si haces ${max} y te sobran más de 4, la app te dice cuánto subir en la siguiente serie.`
      : `Primera vez: usa un peso con el que hagas ${max} guardándote ${plan.rir}. Anota lo que hiciste y la app ajusta la siguiente serie.`;
    return { kg: null, reps: min, tipo: 'prueba', texto };
  }
  const kg = Math.max(...ult.series.map((x) => x.kg));
  const top = ult.series.filter((x) => x.kg === kg);
  const todasTope = top.length >= Math.min(plan.series, 2) && top.every((x) => x.reps >= max);
  const bajo = (ses) => ses && ses.series.some((x) => x.reps < min);
  const prev = historial[historial.length - 2];
  if (todasTope) {
    const nuevo = redondear(Math.max(kg + salto, kg * (1 + PROGRESION.subirPct[0])), salto);
    return { kg: nuevo, reps: min, tipo: 'subir', texto: `Completaste ${max} en todas: sube a ${nuevo} kg y busca ${min}–${max}.` };
  }
  if (bajo(ult) && bajo(prev) && kg > salto) {
    const nuevo = redondear(kg * (1 - PROGRESION.bajarPct), salto);
    return { kg: nuevo, reps: max - 1, tipo: 'bajar', texto: `Dos sesiones sin llegar a ${min}: baja a ${nuevo} kg y reconstruye con buena técnica.` };
  }
  const mejor = Math.min(...top.map((x) => x.reps));
  return { kg, reps: Math.min(max, mejor + 1), tipo: 'mantener', texto: `Mismo peso (${kg} kg). Meta: una repetición más por serie, hasta ${max}.` };
}

// Ajuste dentro de la sesión: con la serie que acabas de hacer, qué peso usar en la siguiente.
// Usa Epley (fiable hasta ~10–12 reps) para pasar de las reps hechas a las de la meta. Regla de la nota: si sobran más de 4, subir.
export function siguienteSerie(kg, reps, plan, salto = 2.5) {
  const [min, max] = plan.reps;
  if (!(kg > 0) || !(reps > 0)) return null;
  if (reps >= min && reps <= max) return { tipo: 'igual', kg, texto: `Bien: sigue con ${kg} kg.` };
  const meta = Math.round((min + max) / 2);
  const est = e1rm(kg, Math.min(reps, 15)) / (1 + (meta + (plan.rir || 2)) / 30);
  let nuevo = redondear(est, salto);
  if (reps > max && nuevo <= kg) nuevo = kg + salto;
  if (reps < min && nuevo >= kg) nuevo = Math.max(0, kg - salto);
  return reps > max
    ? { tipo: 'subir', kg: nuevo, texto: `Hiciste ${reps}, más de ${max}: sube a ${nuevo} kg en la siguiente.` }
    : { tipo: 'bajar', kg: nuevo, texto: `Hiciste ${reps}, menos de ${min}: baja a ${nuevo} kg en la siguiente.` };
}

export function mejorMarca(historial) {
  let m = 0;
  historial.forEach((ses) => ses.series.forEach((x) => { if (x.reps <= 12) m = Math.max(m, e1rm(x.kg, x.reps)); }));
  return m;
}

// ¿Toca semana de descarga? Señal: muchas semanas seguidas o baja de rendimiento.
export function tocaDescarga(semanasSeguidas) {
  return semanasSeguidas > 0 && semanasSeguidas % PROGRESION.semanasDescarga === 0;
}
