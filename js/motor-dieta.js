// Motor de dieta: calorías, macros, ajuste con el peso real y armado de platos.
import { alimentoBloqueado, platoBloqueado, textoBloqueado, claveGusto } from './preferencias.js';
import { nombrarPlato } from './platillos.js';
import {
  ACTIVIDAD, ENERGIA, KCAL_MINIMAS, PROTEINA, PROTEINA_POR_COMIDA, GRASA_MIN_GKG, GRASA_PCT,
  FIBRA_POR_1000, FIBRA_MIN, AJUSTE_ADAPTATIVO_KCAL, DEFICIT_MAX_KCAL, GLP1,
} from './reglas.js';

const r5 = (n) => Math.round(n / 5) * 5;
export const imc = (p) => p.peso / Math.pow(p.estatura / 100, 2);

// Mifflin-St Jeor
export function basal(p) {
  const base = 10 * p.peso + 6.25 * p.estatura - 5 * p.edad;
  return p.sexo === 'mujer' ? base - 161 : base + 5;
}

// Peso de referencia para la proteína cuando el IMC es alto (peso a IMC 25).
function pesoReferencia(p) {
  const i = imc(p);
  if (i <= 30) return p.peso;
  return 25 * Math.pow(p.estatura / 100, 2) * 1.1;
}

export function calcularDieta(p, ajusteExtra = 0) {
  const avisos = [];
  const tmb = basal(p);
  const entreno = Math.min(0.15, (p.dias || 0) * 0.025); // las pesas suman poco
  const mantenimiento = tmb * ((ACTIVIDAD[p.actividad] || ACTIVIDAD.ligero).f + entreno);

  let objetivo = p.objetivo;
  const i = imc(p);
  if (p.edad < 18 && (objetivo === 'grasa' || objetivo === 'recomposicion')) {
    objetivo = 'salud';
    avisos.push('Eres menor de edad: la app no da dietas con déficit. Te dejamos en mantenimiento; para bajar de peso ve con un profesional de salud.');
  }
  if (i < 18.5 && (objetivo === 'grasa' || objetivo === 'recomposicion')) {
    objetivo = 'salud';
    avisos.push('Tu peso ya está bajo para tu estatura: no te damos déficit. Si te preocupa tu peso, consulta a un profesional.');
  }
  // Nutricion.md: con embarazo, lactancia o antecedente de trastorno alimentario la app no da déficit.
  if ((objetivo === 'grasa' || objetivo === 'recomposicion') && (p.condiciones || []).some((c) => c === 'embarazo' || c === 'tca')) {
    objetivo = 'salud';
    avisos.push('Por lo que marcaste en tu salud, no te damos una dieta para bajar de peso: te dejamos en mantenimiento. Tu alimentación llévala con tu médico o nutriólogo.');
  }
  if (p.condiciones && p.condiciones.length) {
    avisos.push(p.condiciones.includes('tca') ? 'Marcaste una condición de salud: estas ideas son sólo orientación, coméntalas con tu médico o nutriólogo.' : 'Marcaste una condición de salud: usa estos números sólo como referencia y revísalos con tu médico o nutriólogo.');
  }

  // Tampoco sigue un recorte que se había aplicado antes de marcar la condición.
  if ((p.condiciones || []).some((c) => c === 'embarazo' || c === 'tca') || p.edad < 18 || i < 18.5) ajusteExtra = Math.max(0, ajusteExtra);

  const e = ENERGIA[objetivo];
  const ajuste = typeof e.ajuste === 'object' ? e.ajuste[p.nivel] ?? 0.08 : e.ajuste;
  let kcal = Math.max(mantenimiento * (1 + ajuste), mantenimiento - DEFICIT_MAX_KCAL) + ajusteExtra;
  const glp = p.medicamento === 'glp1';
  const piso = Math.max(glp ? GLP1.kcalRiesgo[p.sexo === 'mujer' ? 'mujer' : 'hombre'] : KCAL_MINIMAS[p.sexo === 'mujer' ? 'mujer' : 'hombre'], tmb * 0.9);
  if (glp) avisos.push('Estás en tratamiento con GLP-1: el medicamento ya baja tu apetito. Tu meta de calorías es una referencia; lo que más importa es llegar a tu proteína y no quedarte muy por debajo. Revisa tu plan con tu médico.');
  const enPiso = kcal <= piso;
  if (kcal < piso) {
    kcal = piso;
    avisos.push('Ajustamos tus calorías al mínimo seguro. Bajar más rápido no conviene: se pierde músculo y cuesta sostenerlo.');
  }

  const ref = pesoReferencia(p);
  const prot = (glp ? GLP1.protGkg : PROTEINA[objetivo]) * ref;
  const grasa = Math.max(GRASA_MIN_GKG * ref, (kcal * GRASA_PCT) / 9);
  const carb = Math.max(0, (kcal - prot * 4 - grasa * 9) / 4);
  const comidas = p.comidas || 4;

  return {
    objetivo,
    tmb: Math.round(tmb),
    mantenimiento: r5(mantenimiento),
    kcal: r5(kcal),
    prot: Math.round(prot),
    grasa: Math.round(grasa),
    carb: Math.round(carb),
    fibra: Math.max(FIBRA_MIN, Math.round((kcal / 1000) * FIBRA_POR_1000)),
    aguaL: Math.round((p.peso * 0.033) * 10) / 10,
    comidas,
    protPorComida: Math.round(Math.max(PROTEINA_POR_COMIDA * ref, prot / comidas)),
    ritmoSemanalKg: e.ritmoSemanal.map((x) => Math.round(x * p.peso * 100) / 100),
    avisos,
    enPiso,
  };
}

// Promedio de peso por semana para no asustarse con un día suelto.
export function tendenciaPeso(registros) {
  // registros: [{fecha:'YYYY-MM-DD', kg}]
  const orden = [...registros].sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (orden.length < 4) return null;
  const hoy = new Date(orden[orden.length - 1].fecha);
  const dias = (f) => (hoy - new Date(f)) / 864e5;
  const prom = (arr) => arr.reduce((s, x) => s + x.kg, 0) / arr.length;
  const semana1 = orden.filter((x) => dias(x.fecha) < 7);
  const semana3 = orden.filter((x) => dias(x.fecha) >= 14 && dias(x.fecha) < 21);
  const semana2 = orden.filter((x) => dias(x.fecha) >= 7 && dias(x.fecha) < 14);
  const previa = semana3.length >= 2 ? { datos: semana3, semanas: 2 } : semana2.length >= 2 ? { datos: semana2, semanas: 1 } : null;
  if (!previa || semana1.length < 2) return null;
  return { actual: prom(semana1), cambioSemanal: (prom(semana1) - prom(previa.datos)) / previa.semanas, semanas: previa.semanas };
}

// Calorías adaptativas: compara el cambio real con el esperado y propone mover las calorías.
// cuando: { hoy, ultimo } = fecha de hoy y del último ajuste aplicado ('YYYY-MM-DD').
export function ajusteAdaptativo(p, dieta, registros, cuando = null) {
  if ((p.condiciones || []).some((c) => c === 'embarazo' || c === 'tca')) return { cambio: 0, motivo: 'Por lo que marcaste en tu salud, la app no ajusta calorías según tu peso. Revísalo con tu médico o nutriólogo.' };
  const t = tendenciaPeso(registros);
  if (!t || t.semanas < 2) return { cambio: 0, motivo: 'Registra tu peso al menos 2 veces por semana durante 3 semanas para ajustar con tus datos reales.' };
  if (cuando) {
    const dias = (f) => Math.round((new Date(`${cuando.hoy}T12:00:00`) - new Date(`${f}T12:00:00`)) / 864e5);
    const ult = registros.map((x) => x.fecha).sort().pop();
    if (dias(ult) > 7) return { cambio: 0, motivo: 'Tu último peso ya tiene más de una semana. Pésate unos días y te digo si conviene ajustar.' };
    if (cuando.ultimo && dias(cuando.ultimo) < 14) return { cambio: 0, motivo: `Ya ajustaste tus calorías hace poco. Dale 2 semanas a tu cuerpo: lo revisamos en ${14 - dias(cuando.ultimo)} ${14 - dias(cuando.ultimo) === 1 ? 'día' : 'días'}.` };
  }
  const [min, max] = ENERGIA[dieta.objetivo].ritmoSemanal.map((x) => x * p.peso);
  const c = t.cambioSemanal;
  const txt = `${c >= 0 ? '+' : ''}${c.toFixed(2)} kg por semana`;
  if (c < min - 0.1) return { cambio: AJUSTE_ADAPTATIVO_KCAL, motivo: `Tu peso va ${txt}: más rápido hacia abajo de lo planeado. Sube ${AJUSTE_ADAPTATIVO_KCAL} kcal.` };
  if (c > max + 0.1 && (p.edad < 18 || imc(p) < 18.5)) return { cambio: 0, motivo: `Tu peso va ${txt}. No bajamos tus calorías: tu peso está bajo para tu estatura.` };
  if (c > max + 0.1 && dieta.enPiso) return { cambio: 0, motivo: `Tu peso va ${txt}, pero ya estás en el mínimo seguro de calorías. No conviene bajar más: camina un poco más o platícalo con un nutriólogo.` };
  if (c > max + 0.1) return { cambio: -AJUSTE_ADAPTATIVO_KCAL, motivo: `Tu peso va ${txt}: por arriba de lo planeado. Baja ${AJUSTE_ADAPTATIVO_KCAL} kcal.` };
  return { cambio: 0, motivo: `Tu peso va ${txt}: dentro de lo planeado. No cambies nada.` };
}

// ---------- Alimentos y platos ----------
export function macrosDe(alimento, gramos) {
  const f = gramos / 100;
  const a = alimento.por100;
  return { kcal: a.kcal * f, prot: a.prot * f, carb: a.carb * f, grasa: a.grasa * f, fibra: (a.fibra || 0) * f };
}
export function sumar(lista) {
  return lista.reduce(
    (s, m) => ({ kcal: s.kcal + m.kcal, prot: s.prot + m.prot, carb: s.carb + m.carb, grasa: s.grasa + m.grasa, fibra: s.fibra + (m.fibra || 0) }),
    { kcal: 0, prot: 0, carb: 0, grasa: 0, fibra: 0 },
  );
}

// Reparto del día entre comidas.
// Lo que la persona no come (por gusto, costumbre o alergia). `re` busca en el id del alimento; `txt`, en nombres libres (platos de restaurante).
export const NO_COME = {
  res: { nombre: 'Res', re: /res_|bistec|arrachera|ribeye|hamburguesa|burrito/, txt: /\bres\b|bistec|arrachera|hamburguesa|sirloin|asada|alambre/ },
  cerdo: { nombre: 'Cerdo', re: /cerdo|tocino|chorizo|chicharron|pepperoni/, txt: /cerdo|pastor|tocino|chorizo|carnitas|jamon|pepperoni|costilla|longaniza|chicharron/ },
  pollo: { nombre: 'Pollo y pavo', re: /pollo|pavo/, txt: /pollo|pavo|nugget/ },
  pescado: { nombre: 'Pescado y mariscos', re: /tilapia|atun|salmon|sardina|camaron/, txt: /pescado|atun|salmon|camaron|marisco|sushi|sardina/ },
  huevo: { nombre: 'Huevo', re: /huevo|hot_cakes/, txt: /huevo|omelet/ },
  lacteos: { nombre: 'Lácteos (leche, queso, yogur)', grupo: 'lacteo', re: /queso|leche|proteina_suero|pizza|nachos|requeson|yogur/, txt: /queso|leche|yogur|crema|latte|malteada|pizza/ },
  leguminosas: { nombre: 'Frijoles, lentejas y garbanzos', grupo: 'leguminosa', re: /frijol/, txt: /frijol|lenteja|garbanzo/ },
  carne: { nombre: 'Ninguna carne ni pescado (vegetariano)', re: /pollo|pavo|res_|bistec|arrachera|ribeye|cerdo|tocino|chorizo|chicharron|tilapia|atun|salmon|sardina|camaron|jamon|salchicha|hamburguesa|burrito|pepperoni|nuggets|taco_res/, txt: /pollo|pavo|\bres\b|bistec|arrachera|cerdo|pastor|tocino|chorizo|carnitas|jamon|pescado|atun|salmon|camaron|hamburguesa|asada|costilla|alambre|nugget/ },
};
// Lo que más le gusta: sale primero en los menús.
export const GUSTOS = {
  pollo: ['Pollo', /pollo/], res: ['Res', /res_|bistec|arrachera/], huevo: ['Huevo', /huevo|clara/], atun: ['Atún y pescado', /atun|tilapia|salmon|sardina/],
  yogur: ['Yogur', /yogur/], queso: ['Queso', /queso|requeson/], frijol: ['Frijoles', /frijol/], arroz: ['Arroz', /arroz/], tortilla: ['Tortilla', /tortilla|tostadas/],
  avena: ['Avena', /avena/], pan: ['Pan', /pan_|bolillo/], pasta: ['Pasta', /pasta/], papa: ['Papa y camote', /papa_|camote/], platano: ['Plátano', /platano/],
  manzana: ['Manzana', /manzana/], aguacate: ['Aguacate', /aguacate/], nueces: ['Nueces y cacahuates', /nuez|almendra|cacahuate/],
};
export function permitido(a, perfil) {
  if (alimentoBloqueado(a, perfil)) return false; // ya cuenta alergias y lo que no come, por lo que lleva cada alimento
  // Lo que marcó en «Marca lo que no te gustaría en tu dieta».
  if (((perfil && perfil.noQuiere) || []).includes(claveGusto(a))) return false;
  return !((perfil && perfil.noCome) || []).some((k) => { const r = NO_COME[k]; return r && (r.grupo === a.grupo || r.re.test(a.id)); });
}
export const platoPermitido = (plato, perfil) => !platoBloqueado(plato, perfil);
export const textoPermitido = (texto, perfil) => {
  const t = String(texto).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return !textoBloqueado(texto, perfil) && !((perfil && perfil.noCome) || []).some((k) => NO_COME[k] && NO_COME[k].txt.test(t));
};
// Gustos nuevos: clave por nombre base (g:...). Los viejos (pollo, res...) siguen sirviendo.
export const favorito = (a, perfil) => { const c = claveGusto(a); return ((perfil && perfil.gustos) || []).some((k) => k === c || (GUSTOS[k] && GUSTOS[k][1].test(a.id))); };

// Ordena platos de una cadena para una comida: primero que quepa en las calorías de esa comida,
// luego que buena parte de sus calorías venga de proteína y que se acerque a la proteína de esa comida.
export function rankearPlatos(opciones, meta, perfil) {
  const glp = perfil && perfil.medicamento === 'glp1';
  const magro = /pollo|pechuga|pavo|pescado|salm[oó]n|at[uú]n|camar[oó]n|huevo|clara|tilapia|teriyaki/i;
  const puntos = (o) => {
    const kcal = o.kcal || 0;
    const cabe = kcal <= meta.kcal ? 1 : Math.max(0, 1 - (kcal - meta.kcal) / meta.kcal);
    // Sin proteína publicada: se ordena por calorías y por si la base es pollo, pescado o huevo.
    if (o.prot == null) return 0.8 * cabe + (magro.test(o.nombre) ? 0.2 : 0);
    const prot = Math.min(1, o.prot / meta.prot);
    const dens = kcal ? Math.min(1, (o.prot * 4) / kcal / 0.4) : 0;
    // En GLP-1 pesa más la proteína por bocado: se llenan rápido.
    return glp ? 0.3 * cabe + 0.5 * dens + 0.2 * prot : 0.35 * cabe + 0.45 * dens + 0.2 * prot;
  };
  const todos = opciones
    .filter((o) => o.kcal > 0 && platoPermitido(o, perfil))
    .map((o) => ({ ...o, puntos: puntos(o) }))
    .sort((a, b) => b.puntos - a.puntos);
  // Del 1 (mejor) al 10 (peor): las 7 mejores y las 3 peores, para ver también qué evitar.
  return todos.length <= 10 ? todos : [...todos.slice(0, 7), ...todos.slice(-3)];
}

export const REPARTO = {
  3: [['Desayuno', 0.3], ['Comida', 0.4], ['Cena', 0.3]],
  4: [['Desayuno', 0.25], ['Comida', 0.35], ['Colación', 0.12], ['Cena', 0.28]],
  5: [['Desayuno', 0.22], ['Colación 1', 0.1], ['Comida', 0.33], ['Colación 2', 0.1], ['Cena', 0.25]],
};

// Qué alimentos van bien en cada momento (por id o alias; se completa con el grupo).
const DESAYUNO_OK = /huevo|clara|avena|yogur|leche|pan|tortilla|frijol|queso|jamon|platano|fruta|cereal|granola|requeson|cottage|proteina/;
const COLACION_OK = /yogur|fruta|nuez|almendra|cacahuate|queso|proteina|barra|leche|atun|jamon|cottage|galleta|manzana|platano|gelatina/;

const redondeo = (g, a) => {
  const paso = a.porcion && a.porcion.g <= 70 ? a.porcion.g / 2 : 10;
  return Math.max(paso, Math.round(g / paso) * paso);
};

const familia = (a) => (/frijol/.test(a.id) ? 'frijol' : /huevo_entero|huevo_cocido|huevo_frito/.test(a.id) ? 'huevo' : a.id.replace(/_(crud[oa]s?|cocid[oa]s?|asad[oa])$/, ''));
const rotarTodo = (lista, n) => (lista.length ? [...lista.slice(n % lista.length), ...lista.slice(0, n % lista.length)] : lista);

// Tope razonable de un alimento en un solo plato, para que el menú se pueda comer.
function tope(a) {
  const porc = a.porcion?.g || 100;
  if (a.grupo === 'grasa') return a.por100.kcal > 700 ? 15 : Math.min(60, porc * 2);
  if (a.grupo === 'fruta') return Math.min(300, porc * 2);
  if (a.grupo === 'verdura') return 200;
  if (a.grupo === 'cereal') return a.por100.kcal > 300 ? Math.max(80, Math.min(120, porc * 2)) : porc <= 60 ? porc * 4 : 300;
  if (a.grupo === 'leguminosa') return 250;
  if (a.grupo === 'lacteo') return a.por100.kcal < 110 ? 400 : 120;
  if (a.grupo === 'suplemento') return porc * 1.5;
  if (a.grupo === 'proteina_animal' && porc <= 60) return porc * 4;
  return 280;
}

// Arma un plato con lo disponible para acercarse a los macros de esa comida.
export function armarPlato(disponibles, meta, tipo, semilla = 0, favs = null) {
  const ligero = /desayuno|colaci/i.test(tipo);
  const apto = (a) => {
    const t = `${a.id} ${(a.alias || []).join(' ')}`.toLowerCase();
    if (/desayuno/i.test(tipo)) return DESAYUNO_OK.test(t) || a.grupo === 'fruta';
    if (/colaci/i.test(tipo)) return COLACION_OK.test(t) || a.grupo === 'fruta';
    return true;
  };
  const pool = disponibles.filter(apto);
  const usar = pool.length >= 2 ? pool : disponibles;
  const g = (...grupos) => usar.filter((a) => grupos.includes(a.grupo));
  // Si le gusta algo de un grupo, se rota entre lo que le gusta; lo demás queda de reserva.
  const rotar = (lista, n) => { if (!favs) return rotarTodo(lista, n); const si = lista.filter((a) => favs.has(a.id)); return si.length ? [...rotarTodo(si, n), ...rotarTodo(lista.filter((a) => !favs.has(a.id)), n)] : rotarTodo(lista, n); };
  // La proteína en polvo va en desayuno o colación (licuado), no en la comida fuerte.
  const protes = rotar([...g('proteina_animal'), ...(ligero ? g('suplemento') : []), ...g('lacteo', 'leguminosa').filter((a) => a.por100.prot >= 7)], semilla);
  // La avena y la granola son de desayuno: en comida y cena sólo entran si no hay otra base.
  const cereales = g('cereal').filter((a) => a.por100.carb >= 10);
  const salados = ligero ? cereales : cereales.filter((a) => !/avena|granola|hot_?cake/.test(a.id));
  const base = rotar(salados.length || g('leguminosa').length ? salados : cereales, semilla);
  const legum = rotar(g('leguminosa'), semilla);
  const frutas = rotar(g('fruta'), semilla);
  const carbos = ligero ? [base[0], frutas[0], ...base.slice(1), ...frutas.slice(1)] : [base[0], legum[0], ...base.slice(1), frutas[0]];
  // Chile, cebolla, ajo y cilantro son para sazonar, no la verdura del plato.
  const verduras = rotar(g('verdura').filter((a) => !/chile|cebolla|ajo|cilantro|limon|pure_tomate|tomate_verde/.test(a.id)), semilla);
  const grasas = rotar(g('grasa'), semilla);
  const items = [];
  const total = () => sumar(items.map((i) => macrosDe(i.alimento, i.g)));
  const tiene = (a) => items.some((i) => i.alimento.id === a.id);
  const agregar = (a, gr) => { if (a && gr > 0 && !tiene(a)) items.push({ alimento: a, g: redondeo(Math.min(gr, tope(a)), a) }); };
  // Llena un macro con varias fuentes, respetando el tope de cada una.
  const llenar = (fuentes, macro, minimo, maxFuentes) => {
    let usadas = 0;
    for (const a of fuentes) {
      if (!a || tiene(a) || usadas >= maxFuentes) continue;
      // No dos versiones del mismo alimento (huevo crudo y huevo duro, frijol de la olla y refrito).
      const fam = familia(a);
      if (items.some((i) => familia(i.alimento) === fam)) continue;
      const falta = meta[macro] * (macro === 'prot' ? 0.88 : 1) - total()[macro];
      if (falta <= minimo || total().kcal > meta.kcal * 1.02) break;
      const porKcal = ((meta.kcal * 1.05 - total().kcal) * 100) / a.por100.kcal;
      agregar(a, Math.min((falta * 100) / a.por100[macro], porKcal));
      usadas += 1;
    }
  };

  llenar(protes, 'prot', meta.prot * 0.15, 2);
  // Con huevo: jitomate, cebolla o la verdura que haya, para que salga un platillo (huevos a la mexicana, con nopales…).
  const conHuevo = items.some((i) => /huevo|clara/.test(i.alimento.id));
  const verdDesayuno = disponibles.filter((a) => a.grupo === 'verdura' && /jitomate|cebolla|chile|nopal|espinaca|champinon|calabacita|pimiento/.test(a.id));
  if (/desayuno/i.test(tipo) && conHuevo && verdDesayuno.length) {
    const jit = verdDesayuno.find((a) => a.id === 'jitomate'); const ceb = verdDesayuno.find((a) => a.id === 'cebolla');
    if (jit && ceb && semilla % 2 === 0) { agregar(jit, 80); agregar(ceb, 30); } else agregar(rotar(verdDesayuno, semilla)[0], 100);
  } else if (!/colaci|desayuno/i.test(tipo) && verduras[0]) agregar(verduras[0], 120);
  // Con huevo van mejor tortilla, pan, frijoles o papa que avena.
  const vaConHuevo = (a) => /tortilla|pan_|bolillo|frijol|papa|thins|pan_/.test(a.id);
  const carbsOrden = conHuevo ? [...carbos.filter((a) => a && vaConHuevo(a)), ...carbos.filter((a) => a && !vaConHuevo(a))] : carbos.filter(Boolean);
  llenar(carbsOrden, 'carb', 8, 3);
  llenar(grasas, 'grasa', 5, 2);
  return { tipo, items, total: total(), meta, completo: items.length > 0 && protes.length > 0, platillo: nombrarPlato(items, tipo) };
}

// Menú de un día con lo que hay en la alacena.
// opciones.perfil: respeta lo que no come y pone primero lo que le gusta.
// opciones.fuera: { tipo, kcal, prot } si una comida de hoy es fuera de casa; el menú reparte el resto.
export function armarMenu(todos, dieta, semilla = 0, opciones = {}) {
  const { perfil, fuera } = opciones;
  const permitidos = todos.filter((a) => permitido(a, perfil));
  // En GLP-1: primero pescado, huevo, yogur y queso (suelen caer mejor); carne roja y carnes frías al final (aviso conjunto 2025).
  const glp = perfil && perfil.medicamento === 'glp1';
  const peso = (a) => (favorito(a, perfil) ? 0 : 2) + (glp && /tilapia|atun|salmon|sardina|camaron|huevo|clara|yogur|requeson|panela|cottage/.test(a.id) ? -1 : 0) + (glp && /res_|bistec|arrachera|cerdo|tocino|chorizo|salchicha|jamon|pepperoni/.test(a.id) ? 2 : 0);
  const favs = new Set(permitidos.filter((a) => favorito(a, perfil)).map((a) => a.id));
  const disponibles = permitidos.map((a, i) => ({ a, i })).sort((x, y) => peso(x.a) - peso(y.a) || x.i - y.i).map((x) => x.a);
  const completo = REPARTO[dieta.comidas] || REPARTO[4];
  const afuera = fuera && completo.find(([tipo]) => tipo === fuera.tipo);
  const reparto = afuera ? completo.filter(([tipo]) => tipo !== fuera.tipo) : completo;
  let meta = dieta;
  let comidaFuera = null;
  if (afuera) {
    // Sin dato del plato, se cuenta como la porción normal de esa comida.
    const kcal = fuera.kcal > 0 ? fuera.kcal : dieta.kcal * afuera[1];
    const prot = fuera.prot > 0 ? fuera.prot : dieta.prot * afuera[1];
    const resto = 1 - afuera[1];
    const kcalResto = Math.max(dieta.kcal * 0.35, dieta.kcal - kcal);
    const escala = kcalResto / (dieta.kcal * resto);
    meta = { ...dieta, kcal: kcalResto / resto, prot: Math.max(0, dieta.prot - prot) / resto, carb: dieta.carb * escala, grasa: dieta.grasa * escala };
    comidaFuera = { tipo: fuera.tipo, kcal, prot, estimado: !(fuera.kcal > 0) };
  }
  const comidas = reparto.map(([tipo, f], i) =>
    armarPlato(disponibles, { kcal: meta.kcal * f, prot: meta.prot * f, carb: meta.carb * f, grasa: meta.grasa * f }, tipo, semilla + i, favs),
  );
  const total = sumar(comidas.map((c) => c.total));
  if (comidaFuera) { total.kcal += comidaFuera.kcal; total.prot += comidaFuera.prot; }
  const quitados = todos.length - permitidos.length;
  const faltantes = [];
  const grupos = new Set(disponibles.map((a) => a.grupo));
  if (!disponibles.some((a) => ['proteina_animal', 'suplemento'].includes(a.grupo) || (a.grupo === 'leguminosa') || (a.grupo === 'lacteo' && a.por100.prot >= 7)))
    faltantes.push('Te falta una fuente de proteína (huevo, pollo, atún, frijoles, yogur griego).');
  if (!grupos.has('verdura')) faltantes.push('No hay verduras: agrega jitomate, nopales, calabacita o lo que tengas a la mano.');
  if (!grupos.has('cereal') && !grupos.has('leguminosa')) faltantes.push('No hay carbohidrato base (tortilla, arroz, avena, frijoles).');
  if (dieta.prot - total.prot > dieta.prot * 0.15) faltantes.push(`Con esto te quedas ~${Math.round(dieta.prot - total.prot)} g abajo de tu proteína. Compra una fuente más de proteína.`);
  return { comidas, total, faltantes, fuera: comidaFuera, quitados };
}

export const fmt = (n) => Math.round(n).toLocaleString('es-MX');
