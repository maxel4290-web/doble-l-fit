// Reglas del motor. Cada número debe tener su fuente en la sede:
// 10-Proyectos/app-gimnasio/Investigacion/Entrenamiento.md y Nutricion.md
// Si cambia la evidencia, se cambia aquí y nada más.

export const APP = { nombre: 'Doble L Fit', version: '0.4.0', contacto: '' }; // contacto: correo que Axel elija para dudas de privacidad

export const OBJETIVOS = {
  musculo: { nombre: 'Ganar músculo', corto: 'Músculo' },
  grasa: { nombre: 'Perder grasa', corto: 'Grasa' },
  fuerza: { nombre: 'Ganar fuerza', corto: 'Fuerza' },
  recomposicion: { nombre: 'Definir (bajar grasa y cuidar músculo)', corto: 'Definición' },
  salud: { nombre: 'Salud y condición general', corto: 'Salud' },
  gluteo: { nombre: 'Crecer glúteo y pierna', corto: 'Glúteo y pierna' },
};

export const NIVELES = {
  principiante: { nombre: 'Principiante', ayuda: 'Menos de 6 meses entrenando seguido' },
  intermedio: { nombre: 'Intermedio', ayuda: 'De 6 meses a 2 años, ya domino la técnica' },
  avanzado: { nombre: 'Avanzado', ayuda: 'Más de 2 años constantes y ya subo lento' },
};
const ORDEN_NIVEL = ['principiante', 'intermedio', 'avanzado'];
export const nivelNum = (n) => Math.max(0, ORDEN_NIVEL.indexOf(n));

// Series semanales por grupo muscular (series duras, cerca del fallo).
export const VOLUMEN = {
  // objetivo: { nivel: [mínimo, meta, tope] } — Entrenamiento.md, tabla B (ACSM 2026, Schoenfeld 2017, Pelland 2026)
  musculo: { principiante: [6, 8, 12], intermedio: [10, 13, 20], avanzado: [12, 16, 20] },
  recomposicion: { principiante: [6, 8, 12], intermedio: [10, 12, 20], avanzado: [12, 14, 20] },
  // En déficit: parte baja del rango y mantener la carga.
  grasa: { principiante: [6, 7, 12], intermedio: [10, 11, 20], avanzado: [12, 13, 20] },
  fuerza: { principiante: [4, 6, 8], intermedio: [6, 8, 10], avanzado: [8, 10, 12] },
  salud: { principiante: [4, 5, 8], intermedio: [4, 6, 10], avanzado: [6, 8, 12] },
  // Glúteo: series semanales de glúteo (Pelland 2026, Sports Med; los cortes por nivel son propuesta del informe, Investigacion/Gluteo-y-pierna.md).
  gluteo: { principiante: [6, 10, 16], intermedio: [10, 14, 20], avanzado: [14, 20, 26] },
};

// Repeticiones, cercanía al fallo (RIR = repeticiones que te guardas) y descanso (segundos).
// Entrenamiento.md, tabla A. Los RIR exactos son propuesta dentro del rango 1–3 (ACSM 2026: no hay un RIR óptimo fijo).
export const PRESCRIPCION = {
  musculo: {
    compuesto: { reps: [6, 10], rir: 2, descanso: 120 },
    aislamiento: { reps: [10, 15], rir: 1, descanso: 75 },
  },
  recomposicion: {
    compuesto: { reps: [6, 10], rir: 2, descanso: 120 },
    aislamiento: { reps: [10, 15], rir: 1, descanso: 75 },
  },
  grasa: {
    compuesto: { reps: [8, 12], rir: 2, descanso: 105 },
    aislamiento: { reps: [10, 15], rir: 2, descanso: 60 },
  },
  fuerza: {
    compuesto: { reps: [3, 6], rir: 2, descanso: 180 },
    aislamiento: { reps: [6, 10], rir: 2, descanso: 90 },
  },
  salud: {
    compuesto: { reps: [8, 12], rir: 3, descanso: 90 },
    aislamiento: { reps: [8, 12], rir: 2, descanso: 60 },
  },
};
// Los principiantes se guardan una repetición más: primero la técnica.
export const RIR_EXTRA_PRINCIPIANTE = 1;

// Cardio y pasos por objetivo (minutos por semana de intensidad moderada).
export const CARDIO = {
  gluteo: { minutos: 60, pasos: 7000, nota: 'Caminar está bien. El cardio no hace crecer el glúteo: lo que lo hace crecer son las pesas y comer suficiente.' },
  musculo: { minutos: 60, pasos: 7000, nota: 'Poco cardio y suave: caminar. No debe quitarte fuerza para las pesas.' },
  fuerza: { minutos: 60, pasos: 7000, nota: 'Caminar o bici suave en días distintos a pierna pesada.' },
  grasa: { minutos: 150, pasos: 8000, nota: 'Los pasos diarios hacen la mayor parte. El cardio suma, la dieta manda.' },
  recomposicion: { minutos: 120, pasos: 8000, nota: 'Caminar diario y 2 sesiones de cardio moderado.' },
  salud: { minutos: 150, pasos: 8000, nota: 'La meta de la OMS: 150 minutos moderados por semana y pesas 2 días.' },
};

// Progresión (doble progresión).
export const PROGRESION = {
  subirPct: [0.025, 0.05], // sube 2.5–5 % cuando completas el tope del rango
  bajarPct: 0.1, // baja ~10 % si no llegas al mínimo dos veces seguidas
  saltoMinimoKg: { peso_libre: 2.5, selectorizada: 2.5, discos: 2.5, poleas: 2.5, mancuerna: 1 },
  semanasDescarga: 6, // descarga opcional cada ~6 semanas o si el rendimiento cae
};

// Tiempo aproximado por serie contando el descanso (segundos de trabajo).
export const SEG_POR_SERIE_TRABAJO = 40;
export const MIN_CALENTAMIENTO = 8;

// ---------- Nutrición ----------
export const ACTIVIDAD = {
  // Rangos de la FAO/OMS/UNU 2001 (Nutricion.md, tema 1): ligero 1.40–1.69, activo 1.70–1.99, muy activo 2.00–2.40.
  // Se arranca en la parte baja de cada rango (el motor suma aparte las pesas) y el ajuste de 14 días corrige.
  sedentario: { nombre: 'Sentado casi todo el día', f: 1.4 },
  ligero: { nombre: 'Camino algo, de pie a ratos', f: 1.5 },
  moderado: { nombre: 'De pie o caminando buena parte del día', f: 1.7 },
  alto: { nombre: 'Trabajo físico pesado', f: 1.9 },
};

// Ajuste de calorías sobre el mantenimiento.
export const ENERGIA = {
  grasa: { ajuste: -0.2, ritmoSemanal: [-0.01, -0.005] }, // −20 %; bajar 0.5–1 % del peso por semana
  recomposicion: { ajuste: -0.1, ritmoSemanal: [-0.005, 0] },
  salud: { ajuste: 0, ritmoSemanal: [-0.0025, 0.0025] },
  fuerza: { ajuste: 0.05, ritmoSemanal: [0, 0.0025] },
  // Glúteo y pierna: superávit chico. Iraki 2019: ~10–20 % y «más conservador» al avanzar; Helms 2023: 15 % contra 5 % no dio más músculo, sólo más grasa. Por eso 10/7/5 %.
  gluteo: { ajuste: { principiante: 0.1, intermedio: 0.07, avanzado: 0.05 }, ritmoSemanal: [0.0025, 0.005] },
  musculo: { ajuste: { principiante: 0.12, intermedio: 0.1, avanzado: 0.05 }, ritmoSemanal: [0.0025, 0.005] } // +10–20 %; avanzado +5–10 % (Iraki 2019, Slater 2019),
};
export const DEFICIT_MAX_KCAL = 500; // déficit de 500 kcal o menos para conservar músculo
export const KCAL_MINIMAS = { hombre: 1500, mujer: 1200 };

// Proteína en g por kg de peso (o de peso de referencia si hay obesidad).
export const PROTEINA = { gluteo: 1.8, musculo: 1.8, fuerza: 1.8, salud: 1.4, recomposicion: 2.2, grasa: 2.2 };
export const PROTEINA_POR_COMIDA = 0.4; // g/kg por comida, 3–5 comidas
export const GRASA_MIN_GKG = 0.6;
export const GRASA_PCT = 0.27;
export const FIBRA_POR_1000 = 14;
export const FIBRA_MIN = 25; // OMS 2023: 25 g al día o más
export const AJUSTE_ADAPTATIVO_KCAL = 125; // cuánto mover si el peso no sigue el ritmo en 2 semanas

// GLP-1 (tirzepatida, semaglutida, liraglutida). Aviso conjunto ACLM/ASN/OMA/TOS 2025 (Mozaffarian y cols., Am J Lifestyle Med / AJCN / Obesity), leído completo.
export const GLP1 = {
  protGkg: 1.4, // se proponen 1.2–1.6 g/kg al bajar de peso; ≥2 g/kg por mucho tiempo no se aconseja
  protRango: [1.2, 1.6],
  kcalRiesgo: { mujer: 1200, hombre: 1800 }, // por debajo hay riesgo de que falten vitaminas y minerales
};

export const AVISOS = {
  medico:
    'Esta app da orientación general y no sustituye a un médico, nutriólogo o entrenador. Si tienes una enfermedad, lesión, embarazo o tomas medicamentos, consulta antes de empezar.',
};
