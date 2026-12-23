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
  torsoA: { nombre: 'Parte de arriba A', slots: [s('empuje_horizontal', 'pecho'), s('jalon_horizontal', 'espalda'), s('empuje_vertical', 'hombro'), s('jalon_vertical', 'espalda'), s('aislamiento', 'pecho', A), s('aislamiento', 'hombro', A), s('aislamiento', 'biceps', A), s('aislamiento', 'triceps', A)] },
  torsoB: { nombre: 'Parte de arriba B', slots: [s('jalon_vertical', 'espalda'), s('empuje_vertical', 'hombro'), s('jalon_horizontal', 'espalda'), s('empuje_horizontal', 'pecho'), s('aislamiento', 'hombro', A), s('aislamiento', 'triceps', A), s('aislamiento', 'biceps', A), s('core', 'abdomen', A)] },
  piernaA: { nombre: 'Pierna A', slots: [s('sentadilla', 'cuadriceps'), s('bisagra', 'femoral'), s('zancada', 'cuadriceps'), s('aislamiento', 'femoral', A), s('aislamiento', 'cuadriceps', A), s('pantorrilla', 'pantorrilla', A), s('core', 'abdomen', A)] },
  piernaB: { nombre: 'Pierna B', slots: [s('bisagra', 'gluteo'), s('sentadilla', 'cuadriceps'), s('aislamiento', 'femoral', A), s('zancada', 'gluteo'), s('aislamiento', 'cuadriceps', A), s('pantorrilla', 'pantorrilla', A), s('core', 'abdomen', A)] },
  empuje: { nombre: 'Pecho, hombro y tríceps', slots: [s('empuje_horizontal', 'pecho'), s('empuje_vertical', 'hombro'), s('empuje_horizontal', 'pecho'), s('aislamiento', 'hombro', A), s('aislamiento', 'triceps', A), s('aislamiento', 'pecho', A), s('aislamiento', 'triceps', A)] },
  jalon: { nombre: 'Espalda y bíceps', slots: [s('jalon_vertical', 'espalda'), s('jalon_horizontal', 'espalda'), s('jalon_vertical', 'espalda'), s('aislamiento', 'hombro', A), s('aislamiento', 'biceps', A), s('aislamiento', 'biceps', A), s('core', 'abdomen', A)] },
};

// Glúteo y pierna. Cada hueco trae su prescripción del informe (series para intermedia; principiante −1, avanzada +0)
// y los ejercicios preferidos en orden; si el gimnasio no los tiene, el motor busca otro del mismo patrón y músculo.
const g = (patron, musculo, tipo, pref, series, reps, rir, descanso, casa) => ({ patron, musculo, tipo, pref, fijo: { series, reps, rir, descanso, casa } });
const SENT = ['sentadilla_barra', 'sentadilla_hack', 'sentadilla_goblet', 'sentadilla_smith'];
const HT = ['hip_thrust_barra', 'hip_thrust_maquina_ej', 'puente_gluteo_una_pierna', 'puente_gluteo'];
const RDL = ['peso_muerto_rumano', 'peso_muerto_rumano_mancuernas', 'peso_muerto_una_pierna'];
const BULG = ['sentadilla_bulgara', 'desplante_atras', 'subida_cajon', 'desplante_mancuernas'];
const CURL = ['curl_femoral_sentado_ej', 'curl_femoral_acostado_ej', 'curl_femoral_pelota', 'curl_femoral_toalla'];
const ABD = ['abduccion_maquina', 'abduccion_sentada_liga', 'caminata_lateral_banda'];
const PATADA = ['patada_gluteo_polea', 'patada_gluteo_maquina', 'patada_gluteo_liga', 'pull_through'];
const GLUTEO = {
  gA: { nombre: 'Glúteo y pierna A', slots: [g('sentadilla', 'cuadriceps', C, SENT, 3, [6, 10], 2, 150, [12, 20]), g('bisagra', 'gluteo', C, HT, 3, [8, 12], 1, 120, [12, 20]), g('aislamiento', 'femoral', A, CURL, 3, [10, 15], 1, 90, [8, 15]), g('jalon_horizontal', 'espalda', C, [], 3, [8, 12], 2, 90), g('empuje_horizontal', 'pecho', C, [], 2, [8, 12], 2, 90), g('aislamiento', 'abductor', A, ABD, 2, [12, 20], 1, 60, [20, 30])] },
  gB: { nombre: 'Glúteo y pierna B', slots: [g('bisagra', 'femoral', C, RDL, 3, [6, 10], 2, 150, [10, 15]), g('zancada', 'cuadriceps', C, BULG, 3, [8, 12], 2, 90, [10, 15]), g('bisagra', 'gluteo', C, [...HT].reverse(), 2, [10, 15], 1, 90, [12, 20]), g('aislamiento', 'cuadriceps', A, ['extension_cuadriceps_ej', 'sentadilla_pared'], 2, [10, 15], 1, 75, [15, 25]), g('jalon_vertical', 'espalda', C, [], 3, [8, 12], 2, 90), g('empuje_vertical', 'hombro', C, [], 2, [8, 12], 2, 90)] },
  // Rutina principal de 3 días.
  g1: { nombre: 'Cuádriceps y glúteo', slots: [g('sentadilla', 'cuadriceps', C, SENT, 3, [6, 10], 2, 150, [12, 20]), g('bisagra', 'gluteo', C, HT, 3, [8, 12], 1, 120, [12, 20]), g('aislamiento', 'femoral', A, CURL, 3, [10, 15], 1, 90, [8, 15]), g('jalon_horizontal', 'espalda', C, [], 3, [8, 12], 2, 90), g('aislamiento', 'abductor', A, ABD, 2, [12, 20], 1, 60, [20, 30])] },
  g2: { nombre: 'Femoral, glúteo y parte de arriba', slots: [g('bisagra', 'femoral', C, RDL, 3, [6, 10], 2, 150, [10, 15]), g('zancada', 'cuadriceps', C, BULG, 3, [8, 12], 2, 90, [10, 15]), g('aislamiento', 'cuadriceps', A, ['extension_cuadriceps_ej', 'sentadilla_pared'], 3, [10, 15], 1, 75, [15, 25]), g('empuje_horizontal', 'pecho', C, [], 3, [8, 12], 2, 90), g('jalon_vertical', 'espalda', C, [], 3, [8, 12], 2, 90)] },
  g3: { nombre: 'Glúteo y femoral', slots: [g('bisagra', 'gluteo', C, HT, 3, [6, 10], 1, 120, [10, 15]), g('sentadilla', 'cuadriceps', C, ['prensa_piernas', 'prensa_horizontal_ej', 'sentadilla_goblet'], 3, [10, 15], 2, 120, [10, 15]), g('aislamiento', 'femoral', A, CURL, 3, [10, 15], 1, 90, [10, 15]), g('aislamiento', 'gluteo', A, PATADA, 2, [12, 15], 1, 60, [15, 25]), g('empuje_vertical', 'hombro', C, [], 2, [8, 12], 2, 75)] },
  // 4 días: 2 de pierna y 2 de tren superior con glúteo.
  g4a: { nombre: 'Pierna · cuádriceps', slots: [g('sentadilla', 'cuadriceps', C, SENT, 4, [6, 10], 2, 150, [12, 20]), g('sentadilla', 'cuadriceps', C, ['prensa_piernas', 'prensa_horizontal_ej', 'sentadilla_goblet'], 3, [10, 15], 2, 120, [12, 20]), g('aislamiento', 'cuadriceps', A, ['extension_cuadriceps_ej'], 3, [10, 15], 1, 90, [15, 25]), g('aislamiento', 'femoral', A, CURL, 3, [10, 15], 1, 90, [8, 15]), g('aislamiento', 'abductor', A, ABD, 2, [15, 20], 1, 60, [20, 30])] },
  g4b: { nombre: 'Tren superior y glúteo A', slots: [g('bisagra', 'gluteo', C, HT, 4, [8, 12], 1, 120, [12, 20]), g('empuje_horizontal', 'pecho', C, [], 3, [8, 12], 2, 90), g('jalon_horizontal', 'espalda', C, [], 3, [8, 12], 2, 90), g('empuje_vertical', 'hombro', C, [], 2, [8, 12], 2, 90), g('aislamiento', 'hombro', A, [], 2, [12, 20], 1, 60), g('aislamiento', 'abductor', A, ABD, 2, [15, 20], 1, 60, [20, 30])] },
  g4c: { nombre: 'Pierna · femoral y glúteo', slots: [g('bisagra', 'femoral', C, RDL, 3, [6, 10], 2, 150, [10, 15]), g('zancada', 'cuadriceps', C, BULG, 3, [8, 12], 2, 90, [10, 15]), g('aislamiento', 'femoral', A, CURL, 3, [10, 15], 1, 90, [10, 15]), g('aislamiento', 'gluteo', A, PATADA, 2, [12, 15], 1, 60, [15, 25]), g('pantorrilla', 'pantorrilla', A, [], 3, [10, 15], 1, 60)] },
  g4d: { nombre: 'Tren superior y glúteo B', slots: [g('bisagra', 'gluteo', C, ['puente_gluteo_una_pierna', 'hip_thrust_maquina_ej', 'hip_thrust_barra', 'puente_gluteo'], 3, [10, 15], 1, 90, [10, 15]), g('jalon_vertical', 'espalda', C, [], 3, [8, 12], 2, 90), g('empuje_horizontal', 'pecho', C, [], 3, [8, 12], 2, 90), g('jalon_horizontal', 'espalda', C, [], 3, [8, 12], 2, 90), g('aislamiento', 'biceps', A, [], 2, [10, 15], 1, 60), g('aislamiento', 'abductor', A, ABD, 2, [15, 20], 1, 60, [20, 30])] },
};
const DIVISIONES_GLUTEO = {
  2: { nombre: 'Glúteo y pierna, 2 días (cuerpo completo)', dias: ['gA', 'gB'], semana: [0, 3] },
  3: { nombre: 'Glúteo y pierna, 3 días', dias: ['g1', 'g2', 'g3'], semana: [0, 2, 4] },
  4: { nombre: 'Glúteo y pierna, 4 días', dias: ['g4a', 'g4b', 'g4c', 'g4d'], semana: [0, 1, 3, 4] },
};

const DIVISIONES = {
  2: { nombre: 'Cuerpo completo, 2 días', dias: ['completoA', 'completoB'], semana: [0, 3] },
  3: { nombre: 'Cuerpo completo, 3 días', dias: ['completoA', 'completoB', 'completoC'], semana: [0, 2, 4] },
  4: { nombre: 'Arriba y pierna, 4 días', dias: ['torsoA', 'piernaA', 'torsoB', 'piernaB'], semana: [0, 1, 3, 4] },
  5: { nombre: 'Por músculos, 5 días', dias: ['torsoA', 'piernaA', 'empuje', 'jalon', 'piernaB'], semana: [0, 1, 3, 4, 5] },
  6: { nombre: 'Por músculos, 6 días', dias: ['empuje', 'jalon', 'piernaA', 'empuje', 'jalon', 'piernaB'], semana: [0, 1, 2, 3, 4, 5] },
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

// Se aguantan por tiempo o distancia: la rutina cuenta repeticiones, así que no los pone sola (están en la guía).
const POR_TIEMPO = /^(plancha|plancha_lateral|sentadilla_pared|paseo_granjero)$/;
export const esTiempo = (id) => POR_TIEMPO.test(id);
export const RANGO_TIEMPO = [10, 30]; // segundos: Harvard, Tecnica-fina/Core-y-cardio.md
// Versiones fáciles para quien empieza: con más nivel sólo salen si no hay otra.
const FACILES = ['lagartija_rodillas', 'sentadilla_caja'];

const MAQUINA = ['selectorizada', 'poleas', 'discos'];

function candidatos(lib, slot, perfil, catEquipo = {}) {
  const ok = lib.filter((e) => disponible(e, perfil) && !POR_TIEMPO.test(e.id));
  // Huecos con ejercicios preferidos (rutina de glúteo): primero los de la lista que se puedan hacer, en su orden.
  if (slot.pref && slot.pref.length) {
    const pref = slot.pref.map((id) => ok.find((e) => e.id === id)).filter(Boolean);
    if (pref.length) return [...pref, ...candidatos(lib, { ...slot, pref: null }, perfil, catEquipo).filter((e) => !pref.includes(e))];
  }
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
    // La asistida se entiende al revés (más placas, más fácil): primero algo directo, como el jalón al pecho.
    (esAsistido(e) ? 1.5 : 0) +
    (perfil.lugar && e.lugar && e.lugar[0] === perfil.lugar ? 0 : 0.5) +
    // En el gimnasio los aislados van mejor en máquina o polea: más estables y fáciles de progresar.
    (perfil.lugar === 'gimnasio' && !esComp && !enMaquina(e) ? 1 : 0);
  const orden = c.map((e, i) => ({ e, p: puntos(e), i })).sort((a, b) => a.p - b.p || a.i - b.i).map((x) => x.e);
  const sinFaciles = orden.filter((e) => perfil.nivel === 'principiante' || !FACILES.includes(e.id));
  return sinFaciles.length ? sinFaciles : orden;
}

export function minutosDe(dia) {
  const seg = dia.ejercicios.reduce((t, x) => t + x.series * (SEG_POR_SERIE_TRABAJO + x.descanso), 0);
  return Math.round(MIN_CALENTAMIENTO + seg / 60);
}

function volumenDe(dias, gluteo) {
  const volumen = {};
  dias.forEach((d) => d.ejercicios.forEach((x) => { volumen[x.slot.musculo] = (volumen[x.slot.musculo] || 0) + x.series; }));
  // Glúteo: conteo fraccionado de Pelland 2026 como en el informe (sentadilla y zancada 1, prensa y peso muerto rumano 0.5, abducción 1).
  if (gluteo) {
    let extra = 0;
    dias.forEach((d) => d.ejercicios.forEach((x) => {
      if (x.slot.musculo === 'cuadriceps' && x.slot.tipo === C) extra += /prensa/.test(x.id) ? x.series * 0.5 : x.series;
      if (x.slot.musculo === 'femoral' && x.slot.patron === 'bisagra') extra += x.series * 0.5;
      if (x.slot.musculo === 'abductor') extra += x.series;
    }));
    volumen.gluteo = Math.round(((volumen.gluteo || 0) + extra) * 2) / 2;
  }
  return volumen;
}

const EN_NOMBRE = { pecho: 'pecho', espalda: 'espalda', hombro: 'hombro', biceps: 'bíceps', triceps: 'tríceps', cuadriceps: 'pierna', femoral: 'femoral', gluteo: 'glúteo', pantorrilla: 'pantorrilla' };

export function generarRutina(perfil, lib, equipo = []) {
  const catEquipo = Object.fromEntries(equipo.map((e) => [e.id, e.categoria]));
  let nDias = Math.min(6, Math.max(2, perfil.dias || 3));
  const notas = [];
  // A un principiante no le conviene más de 4 días de pesas: los demás días, cardio suave o caminar.
  if (perfil.nivel === 'principiante' && nDias > 4) {
    notas.push(`Pediste ${nDias} días. Para empezar rinden más 4 días de pesas bien hechos; los otros ${nDias - 4} úsalos para caminar o cardio suave. Cuando pases a intermedio, la app te abre más días.`);
    nDias = 4;
  }
  const gluteo = perfil.objetivo === 'gluteo';
  if (gluteo && nDias > 4) {
    notas.push(`Tu rutina de glúteo y pierna rinde mejor en 4 días bien hechos (cada músculo 2–3 veces por semana). Los otros ${nDias - 4} días, camina o haz cardio suave.`);
    nDias = 4;
  }
  const division = gluteo ? DIVISIONES_GLUTEO[nDias] : DIVISIONES[nDias];
  const DIAS_USO = gluteo ? GLUTEO : DIAS;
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
  division.dias.forEach((d) => DIAS_USO[d].slots.forEach((sl) => { veces[sl.musculo] = (veces[sl.musculo] || 0) + 1; }));

  const usados = {}; // rota ejercicios del mismo hueco entre días
  const elegidosSemana = new Set();
  const sinCubrir = new Set();
  const dias = division.dias.map((clave, idx) => {
    const plantilla = DIAS_USO[clave];
    const enDia = new Set();
    let compuestos = 0;
    const faltan = new Set(); // músculos sin ningún ejercicio posible con tu equipo y lo que cuidamos
    const ejercicios = [];
    plantilla.slots.forEach((slot) => {
      const lista = candidatos(lib, slot, perfil, catEquipo).filter((e) => !enDia.has(e.id));
      if (!lista.length) { if (slot.musculo !== 'abdomen') faltan.add(slot.musculo); return; }
      const k = `${slot.patron}|${slot.musculo}`;
      const n = usados[k] || 0;
      // Prioriza uno que no se haya usado esta semana, para dar variedad.
      const nuevo = lista.find((e) => !elegidosSemana.has(e.id));
      // En la rutina de glúteo manda el orden del informe (el primero que se pueda hacer).
      const ej = slot.pref ? lista[0] : n === 0 || !nuevo ? lista[n % lista.length] : nuevo;
      usados[k] = n + 1;
      enDia.add(ej.id);
      elegidosSemana.add(ej.id);
      const esComp = slot.tipo === C;
      let p = esComp ? pres.compuesto : pres.aislamiento;
      if (perfil.objetivo === 'fuerza' && esComp && compuestos >= 2) p = { reps: [6, 10], rir: 2, descanso: 120 };
      // Series de 3 a 6 sólo donde se puede cargar pesado; con tu cuerpo o en aislados, las repeticiones normales.
      if (perfil.objetivo === 'fuerza' && esComp && (!ej.compuesto || !(ej.equipo || []).length)) p = PRESCRIPCION.musculo[ej.compuesto ? 'compuesto' : 'aislamiento'];
      if (esComp) compuestos += 1;
      const meta = vol[1] * (INDIRECTO[slot.musculo] || 1);
      let series = Math.max(minSerie(esComp), Math.min(maxSeries, Math.round(meta / veces[slot.musculo])));
      if (slot.fijo) {
        // Rutina de glúteo: series del informe. Principiante una menos (mínimo 2); en 4 días, la intermedia una menos en glúteo.
        series = slot.fijo.series - (perfil.nivel === 'principiante' ? 1 : 0) - (nDias === 4 && perfil.nivel === 'intermedio' && slot.musculo === 'gluteo' ? 1 : 0);
        series = Math.max(2, series);
        // En casa, con poco peso: más repeticiones cerca del fallo (Schoenfeld 2017).
        const casa = (perfil.lugar || 'gimnasio') !== 'gimnasio' && slot.fijo.casa;
        p = { reps: casa ? slot.fijo.casa : slot.fijo.reps, rir: slot.fijo.rir, descanso: slot.fijo.descanso };
      }
      // En fuerza, los dos básicos del día llevan al menos 3 series pesadas.
      if (perfil.objetivo === 'fuerza' && esComp && compuestos <= 2) series = Math.max(3, series);
      ejercicios.push({ id: ej.id, slot, series, reps: [...p.reps], rir: p.rir + extraRir, descanso: p.descanso });
    });
    // En casa y con una molestia pueden quedar muy pocos: el día se completa con abdomen.
    while (ejercicios.length < 4) {
      const slot = { patron: 'core', musculo: 'abdomen', tipo: A };
      const ej = candidatos(lib, slot, perfil, catEquipo).find((e) => e.musculo === 'abdomen' && !enDia.has(e.id));
      if (!ej) break;
      enDia.add(ej.id);
      ejercicios.push({ id: ej.id, slot, series: minSerie(false), reps: [...pres.aislamiento.reps], rir: pres.aislamiento.rir + extraRir, descanso: pres.aislamiento.descanso });
    }
    const dia = { clave, nombre: plantilla.nombre, diaSemana: division.semana[idx], ejercicios };
    // Si el nombre del día promete un músculo que no se pudo cubrir, el día se llama por lo que sí trae.
    const hay = [...new Set(ejercicios.map((x) => x.slot.musculo))].filter((m) => m !== 'abdomen');
    const sin = [...faltan].filter((m) => !hay.includes(m) && EN_NOMBRE[m]);
    if (sin.some((m) => plantilla.nombre.toLowerCase().includes(EN_NOMBRE[m])) || (!hay.length && sin.length)) {
      const l = hay.map((m) => EN_NOMBRE[m]).filter(Boolean).slice(0, 3);
      const n = l.length ? `${l.slice(0, -1).join(', ')}${l.length > 1 ? ' y ' : ''}${l[l.length - 1]}` : 'abdomen';
      dia.nombre = n[0].toUpperCase() + n.slice(1);
      dia.propio = true;
      sin.forEach((m) => sinCubrir.add(EN_NOMBRE[m]));
    }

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
    // Si sobra tiempo, una serie más a los básicos (sin pasar del máximo del nivel). La rutina de glúteo ya viene armada.
    let sobra = !gluteo;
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
  for (let vuelta = 0; vuelta < (gluteo ? 0 : 200); vuelta++) {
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
  if (sinCubrir.size) notas.unshift(`Con el equipo que tienes y lo que cuidamos por ti no encontré ejercicios seguros de ${[...sinCubrir].join(', ')}: esos días van con lo que sí puedes hacer. Si tienes más equipo, cámbialo en tu perfil.`);
  if (gluteo) notas.push('Baja profundo en la sentadilla y aprieta arriba en el hip thrust: la sentadilla completa hizo crecer más el glúteo que la media (Kubo 2019). Mide tu cadera y toma fotos cada 4 semanas; la báscula sola no cuenta la historia.');
  if (perfil.nivel === 'principiante') notas.push('Empieza con pesos que domines. Las primeras semanas el avance viene de aprender el movimiento.');
  if ((perfil.molestias || []).length) notas.push('Quitamos ejercicios que suelen molestar en las zonas que marcaste. Si algo duele (dolor agudo, no cansancio), detente y cámbialo.');
  if (perfil.edad >= 60) notas.push('Sube de peso poco a poco y ten de dónde agarrarte en los ejercicios de equilibrio.');

  ponerLlaves(dias);
  // Series semanales reales por músculo, para mostrar el porqué.
  const volumen = volumenDe(dias, gluteo);

  return {
    creada: new Date().toISOString(), // con hora: dos rutinas del mismo día no se confunden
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

// ---------- Ayudas para cargar y para días cortos ----------
// Discos por lado. barra: lo que pesa la barra (0 en máquinas de discos). Devuelve los discos y lo que no se puede completar.
export const DISCOS_KG = [25, 20, 15, 10, 5, 2.5, 1.25];
export const DISCOS_LB = [45, 35, 25, 10, 5, 2.5];
export function discosPorLado(total, barra, juego) {
  let falta = Math.round(((total - barra) / 2) * 100) / 100;
  const discos = [];
  if (falta < 0) return { discos, falta: 0, menos: true };
  juego.forEach((d) => { while (falta >= d - 1e-6) { discos.push(d); falta = Math.round((falta - d) * 100) / 100; } });
  return { discos, falta: Math.round(falta * 2 * 100) / 100, menos: false };
}

// Series ligeras antes del primer ejercicio pesado (Entrenamiento.md, tema 10: de 1 a 3 series ligeras del primer ejercicio;
// los porcentajes son propuesta de la app). Con poco peso basta una.
export function calentamiento(kg, salto) {
  if (!(kg >= salto * 4)) return [];
  const pasos = kg >= salto * 8 ? [[0.5, 8], [0.7, 5], [0.85, 2]] : [[0.5, 8]];
  return pasos.map(([p, reps]) => ({ kg: Math.max(salto, Math.floor((kg * p) / salto) * salto), reps })).filter((x, i, l) => x.kg < kg && (!i || x.kg > l[i - 1].kg));
}

// «Hoy tengo poco tiempo»: los primeros ejercicios del día (van de más a menos importantes) con menos series.
// Entrenamiento.md, tabla D: hasta 30 min, 3 o 4 ejercicios de 2 series; 45 min, 5 o 6 de 2 o 3.
export function versionCorta(dia, minutos) {
  const tope = minutos <= 30 ? 2 : 3;
  const l = dia.ejercicios.slice(0, minutos <= 20 ? 3 : minutos <= 30 ? 4 : 6).map((x) => ({ ...x, series: Math.min(x.series, tope) }));
  while (minutosDe({ ejercicios: l }) > minutos + 2) {
    const x = [...l].reverse().find((y) => y.series > 2);
    if (x) x.series -= 1; else if (l.length > 2) l.pop(); else break;
  }
  return l.map((x) => x.series);
}

// ---------- Tu propia rutina ----------
// Un ejercicio que agregas tú: series, repeticiones, reserva y descanso salen de la misma tabla que la rutina automática.
export function huecoPara(ej, perfil) {
  const tipo = ej.compuesto ? C : A;
  const pres = PRESCRIPCION[perfil.objetivo] || PRESCRIPCION.musculo;
  const p = perfil.objetivo === 'fuerza' && (!ej.compuesto || !(ej.equipo || []).length) ? PRESCRIPCION.musculo[tipo] : pres[tipo];
  return { id: ej.id, slot: { patron: ej.patron, musculo: ej.musculo, tipo }, series: 3, reps: [...p.reps], rir: p.rir + (perfil.nivel === 'principiante' ? RIR_EXTRA_PRINCIPIANTE : 0), descanso: p.descanso };
}

// Después de editar: minutos de cada día y series por músculo.
export function recalcular(rutina) {
  rutina.dias.forEach((d) => { d.minutos = minutosDe(d); });
  rutina.volumen = volumenDe(rutina.dias, rutina.objetivo === 'gluteo');
}

// Nombre vigente de un día o división: las rutinas guardadas antes traen el nombre viejo.
// La primera vez que aparece un día conserva su llave de siempre; si se repite en la semana, la segunda estrena una y se lleva los cambios que compartían.
export function ponerLlaves(dias, cambios = {}) {
  const vistas = new Set(dias.map((d) => d.llave).filter(Boolean));
  dias.forEach((d) => {
    if (d.llave) return;
    let k = d.clave;
    for (let n = 2; vistas.has(k); n += 1) k = `${d.clave}-${n}`;
    vistas.add(k);
    d.llave = k;
    if (k !== d.clave) Object.keys(cambios).filter((x) => x.startsWith(`${d.clave}:`)).forEach((x) => { cambios[`${k}:${x.split(':')[1]}`] ??= cambios[x]; });
  });
}

export const nombreDia = (dia) => (dia.mio || dia.propio ? dia : DIAS[dia.clave] || GLUTEO[dia.clave] || dia).nombre;

// ---------- Progresión ----------
// Cómo se escribe un peso en los textos; la app lo cambia a libras si así lo eliges.
export const formato = { peso: (kg) => `${kg} kg` };
const P = (kg) => formato.peso(kg);
export const e1rm = (kg, reps) => (reps <= 1 ? kg : kg * (1 + reps / 30)); // Epley; fiable hasta ~10 reps

const redondear = (kg, salto) => Math.max(salto, Math.round(kg / salto) * salto);

// historial: sesiones previas de ese ejercicio, de la más vieja a la más nueva: [{fecha, series:[{kg, reps, rir}]}]
// En la máquina asistida las placas son ayuda: avanzar es quitar kilos, no subirlos.
export const esAsistido = (ej) => (ej?.equipo || []).includes('asistida_dominadas_fondos');

function sugerirAsistido(ult, prev, plan, salto) {
  const [min, max] = plan.reps;
  const kg = Math.min(...ult.series.map((x) => x.kg));
  const top = ult.series.filter((x) => x.kg === kg);
  const bajo = (ses) => ses && ses.series.some((x) => x.reps < min);
  if (kg === 0) return { kg, reps: min, tipo: 'mantener', texto: 'Ya la haces sin ayuda. Puedes cambiarla por dominadas normales.' };
  if (top.length >= Math.min(plan.series, 2) && top.every((x) => x.reps >= max)) {
    const nuevo = kg > salto ? redondear(kg - salto, salto) : 0;
    return { kg: nuevo, reps: min, tipo: 'subir', texto: `Completaste ${max} en todas: ${nuevo ? `baja la ayuda a ${P(nuevo)}` : 'inténtalo sin ayuda'} y busca ${min}–${max}.` };
  }
  if (bajo(ult) && bajo(prev)) {
    const nuevo = redondear(kg + salto, salto);
    return { kg: nuevo, reps: max - 1, tipo: 'bajar', texto: `Dos sesiones sin llegar a ${min}: pon ${P(nuevo)} de ayuda y reconstruye con buena técnica.` };
  }
  return { kg, reps: Math.min(max, Math.min(...top.map((x) => x.reps)) + 1), tipo: 'mantener', texto: `Misma ayuda (${P(kg)}). Meta: una repetición más por serie, hasta ${max}.` };
}

export function sugerir(historial, plan, salto = 2.5, nivel = 'intermedio', asistido = false) {
  const [min, max] = plan.reps;
  const ult = historial[historial.length - 1];
  if (asistido && (!ult || !ult.series.length)) {
    return { kg: null, reps: min, tipo: 'prueba', texto: `Primera vez: aquí los kilos son ayuda (más placas, más fácil). Pon la ayuda con la que hagas ${max} y sientas que podrías hacer ${plan.rir} más.` };
  }
  if (asistido) return sugerirAsistido(ult, historial[historial.length - 2], plan, salto);
  if (!ult || !ult.series.length) {
    // Entrenamiento.md, tema 5: no hay ensayo sobre el peso inicial; se busca con series de prueba (propuesta con apoyo de ACSM 2009 y Helms 2016).
    const texto = nivel === 'principiante'
      ? `Primera vez: empieza ligero, casi sin peso, y cuida la técnica. Si haces ${max} y te sobran más de 4, la app te dice cuánto subir en la siguiente serie.`
      : `Primera vez: usa un peso con el que hagas ${max} y sientas que podrías hacer ${plan.rir} más. Anota lo que hiciste y la app ajusta la siguiente serie.`;
    return { kg: null, reps: min, tipo: 'prueba', texto };
  }
  const kg = Math.max(...ult.series.map((x) => x.kg));
  const top = ult.series.filter((x) => x.kg === kg);
  const todasTope = top.length >= Math.min(plan.series, 2) && top.every((x) => x.reps >= max);
  const bajo = (ses) => ses && ses.series.some((x) => x.reps < min);
  const prev = historial[historial.length - 2];
  if (todasTope && kg === 0) return { kg, reps: max, tipo: 'mantener', texto: `Completaste ${max} en todas sin peso extra: pasa a la variante más difícil de su ficha o agrega peso.` };
  if (todasTope) {
    const nuevo = redondear(Math.max(kg + salto, kg * (1 + PROGRESION.subirPct[0])), salto);
    return { kg: nuevo, reps: min, tipo: 'subir', texto: `Completaste ${max} en todas: sube a ${P(nuevo)} y busca ${min}–${max}.` };
  }
  if (bajo(ult) && bajo(prev) && kg > salto) {
    const nuevo = Math.min(redondear(kg * (1 - PROGRESION.bajarPct), salto), kg - salto);
    return { kg: nuevo, reps: max - 1, tipo: 'bajar', texto: `Dos sesiones sin llegar a ${min}: baja a ${P(nuevo)} y reconstruye con buena técnica.` };
  }
  const mejor = Math.min(...top.map((x) => x.reps));
  return { kg, reps: Math.min(max, mejor + 1), tipo: 'mantener', texto: `${kg ? `Mismo peso (${P(kg)})` : 'Sin peso extra'}. Meta: una repetición más por serie, hasta ${max}.` };
}

// Ajuste dentro de la sesión: con la serie que acabas de hacer, qué peso usar en la siguiente.
// Usa Epley (fiable hasta ~10–12 reps) para pasar de las reps hechas a las de la meta. Regla de la nota: si sobran más de 4, subir.
export function siguienteSerie(kg, reps, plan, salto = 2.5, asistido = false) {
  const [min, max] = plan.reps;
  if (!(kg > 0) || !(reps > 0)) return null;
  if (asistido) {
    if (reps >= min && reps <= max) return { tipo: 'igual', kg, texto: `Bien: sigue con ${P(kg)} de ayuda.` };
    const con = Math.max(0, kg + (reps > max ? -salto : salto));
    return reps > max
      ? { tipo: 'subir', kg: con, texto: `Hiciste ${reps}, más de ${max}: ${con ? `baja la ayuda a ${P(con)}` : 'quita la ayuda'} en la siguiente.` }
      : { tipo: 'bajar', kg: con, texto: `Hiciste ${reps}, menos de ${min}: pon ${P(con)} de ayuda en la siguiente.` };
  }
  if (reps >= min && reps <= max) return { tipo: 'igual', kg, texto: `Bien: sigue con ${P(kg)}.` };
  const meta = Math.round((min + max) / 2);
  const est = e1rm(kg, Math.min(reps, 15)) / (1 + (meta + (plan.rir || 2)) / 30);
  let nuevo = redondear(est, salto);
  if (reps > max && nuevo <= kg) nuevo = kg + salto;
  if (reps < min && nuevo >= kg) nuevo = Math.max(0, kg - salto);
  return reps > max
    ? { tipo: 'subir', kg: nuevo, texto: `Hiciste ${reps}, más de ${max}: sube a ${P(nuevo)} en la siguiente.` }
    : { tipo: 'bajar', kg: nuevo, texto: `Hiciste ${reps}, menos de ${min}: baja a ${P(nuevo)} en la siguiente.` };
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
