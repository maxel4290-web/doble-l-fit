// Lo que la persona no come, a qué es alérgica y lo que le gusta.
// Se usa para filtrar alimentos de la base y platos de restaurante.

export const sinAcentos = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Alergias comunes. `re` busca en el id del alimento; `txt`, en nombres libres (platos de restaurante).
// La app filtra por nombre, no por ingredientes ocultos: el aviso lo dice siempre.
export const ALERGIAS = {
  huevo: { nombre: 'Huevo', re: /huevo|clara|yema|hot_cakes|mayonesa|pan_dulce|dona|pastel|galletas/, txt: /huevo|omelet|mayonesa|hot ?cake|crepa|pan dulce|dona|pastel|capeado|empanizado|rebozado/ },
  leche: { nombre: 'Leche (proteína de la leche)', re: /leche|queso|yogur|requeson|crema|mantequilla|helado|cajeta|proteina_suero|chocolate_leche|pizza|nachos|quesadilla|enchilada|hot_cakes|pan_dulce|pastel/, txt: /leche|queso|yogur|crema|latte|capuchino|malteada|frappe|pizza|quesadilla|mantequilla|helado|gratinad/ },
  cacahuate: { nombre: 'Cacahuate', re: /cacahuate/, txt: /cacahuate|mani\b|crema de cacahuate|kung pao/ },
  nueces: { nombre: 'Nueces y almendras', re: /nuez|almendra|bebida_almendra|granola/, txt: /nuez|almendra|pistache|avellana|granola|pecan/ },
  pescado: { nombre: 'Pescado', re: /tilapia|atun|salmon|sardina/, txt: /pescado|atun|salmon|tilapia|sardina|sushi|filete de pescado/ },
  mariscos: { nombre: 'Mariscos (camarón y otros)', re: /camaron/, txt: /camaron|marisco|pulpo|ostion|jaiba|langosta|calamar|ceviche/ },
  trigo: { nombre: 'Trigo o gluten', re: /pan_|bolillo|pasta|tortilla_harina|galletas|hot_cakes|granola|corn_flakes|cereal_azucarado|pizza|hamburguesa|burrito|sopa_instantanea|dona|pastel|barra_|nuggets|cerveza|salsa_soya/, txt: /pan\b|pan |bolillo|torta|pasta|espagueti|tortilla de harina|burrito|wrap|hamburguesa|pizza|galleta|empanizado|capeado|nugget|baguette|sandwich|sándwich|crepa|hot ?cake|cerveza|sub\b|subway|cookie|brownie|muffin|panque|bagel|croissant|dona|donut|pay\b|pastel|pretzel|lasagna|lasana|ravioli|fettuccine|alfredo/ },
  soya: { nombre: 'Soya', re: /soya|tofu/, txt: /soya|tofu|edamame|teriyaki/ },
  ajonjoli: { nombre: 'Ajonjolí', re: /ajonjoli/, txt: /ajonjoli|sesamo|tahini/ },
};

// Separa lo escrito a mano: «brócoli, hígado y pescado» → ['brocoli', 'higado', 'pescado'].
export function palabras(txt) {
  return sinAcentos(txt)
    .split(/[,;\n/]+|\s+y\s+|\s+o\s+/)
    .map((p) => p.trim().replace(/^(el|la|los|las|un|una|nada de|no como|no me gusta|soy alergico a|alergia a(l)?)\s+/, '').trim())
    .filter((p) => p.length >= 3);
}

// ¿El texto (nombre del alimento o plato) contiene alguna de las palabras? Acepta plural simple.
export function coincide(texto, lista) {
  if (!lista.length) return false;
  const t = ` ${sinAcentos(texto).replace(/[^a-z0-9ñ ]+/g, ' ')} `;
  return lista.some((p) => {
    const raiz = p.length > 4 ? p.replace(/(es|s)$/, '') : p;
    return t.includes(` ${raiz}`) || t.includes(` ${p}`);
  });
}

const textoAlimento = (a) => `${a.id.replace(/_/g, ' ')} ${a.nombre} ${(a.alias || []).join(' ')}`;

// Palabras que la persona escribió (no le gusta + alergias), ya separadas. Se guarda en caché por texto.
let cache = { k: null, v: [] };
function escritas(perfil) {
  const k = `${perfil?.noGustaTxt || ''}|${perfil?.alergiaTxt || ''}`;
  if (cache.k !== k) cache = { k, v: [...palabras(perfil?.noGustaTxt), ...palabras(perfil?.alergiaTxt)] };
  return cache.v;
}

export function bloqueadoPorAlergia(a, perfil) {
  return ((perfil && perfil.alergias) || []).some((k) => ALERGIAS[k] && ALERGIAS[k].re.test(a.id));
}
export function alimentoBloqueado(a, perfil) {
  return bloqueadoPorAlergia(a, perfil) || coincide(textoAlimento(a), escritas(perfil));
}
export function platoBloqueado(nombre, perfil) {
  const t = sinAcentos(nombre);
  return ((perfil && perfil.alergias) || []).some((k) => ALERGIAS[k] && ALERGIAS[k].txt.test(t)) || coincide(nombre, escritas(perfil));
}

// ---------- Gustos por secciones ----------
// Cada alimento se agrupa por su nombre base («Pechuga de pollo sin piel, cruda» → «Pechuga de pollo sin piel»),
// para que crudo y cocido cuenten como uno.
export const baseDe = (a) => a.nombre.split(',')[0].replace(/\s*\((aprox|envasad|de la olla|de lata|restaurante)[^)]*\)/i, '').trim();
export const claveGusto = (a) => `g:${sinAcentos(baseDe(a)).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`;

const FUERA_DE_GUSTOS = /yema|harina_maiz|manteca|margarina|condensada|evaporada|chicharron|sopa_instantanea|destilado|cerveza|vino|refresco|bebida_energetica|bebida_deportiva|azucar|jarabe|gomitas|catsup|mostaza|salsa_/;
const LECHES = /leche|bebida_soya|bebida_almendra/;

export const SECCIONES_GUSTOS = [
  ['carnes', 'Carnes, pollo y pescado', (a) => a.grupo === 'proteina_animal' && !/huevo|clara/.test(a.id)],
  ['huevo', 'Huevo', (a) => /huevo|clara/.test(a.id)],
  ['leches', 'Leches y bebidas vegetales', (a) => LECHES.test(a.id) && !/chocolate/.test(a.id)],
  ['lacteos', 'Quesos y yogures', (a) => a.grupo === 'lacteo' && !LECHES.test(a.id)],
  ['leguminosas', 'Frijoles, lentejas y tofu', (a) => a.grupo === 'leguminosa'],
  ['cereales', 'Tortillas, pan y cereales', (a) => a.grupo === 'cereal'],
  ['frutas', 'Frutas', (a) => a.grupo === 'fruta'],
  ['verduras', 'Verduras', (a) => a.grupo === 'verdura'],
  ['grasas', 'Aguacate, nueces y semillas', (a) => a.grupo === 'grasa'],
  ['suplementos', 'Proteína y barras', (a) => a.grupo === 'suplemento'],
  ['antojos', 'Antojos y bebidas', (a) => ['azucar', 'bebida', 'preparado'].includes(a.grupo) && !LECHES.test(a.id)],
];

// [{ id, nombre, items: [{ clave, nombre }] }] sin repetir nombres base.
export function seccionesGustos(alimentos) {
  return SECCIONES_GUSTOS.map(([id, nombre, f]) => {
    const vistos = new Map();
    alimentos.filter((a) => f(a) && !FUERA_DE_GUSTOS.test(a.id)).forEach((a) => { const c = claveGusto(a); if (!vistos.has(c)) vistos.set(c, baseDe(a)); });
    return { id, nombre, items: [...vistos].map(([clave, n]) => ({ clave, nombre: n })) };
  }).filter((s) => s.items.length);
}
