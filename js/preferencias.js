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

// Qué evita cada opción de «Algo que no comas», con las mismas palabras que usa `contiene` en los datos.
const EVITA = { res: ['res'], cerdo: ['cerdo'], pollo: ['pollo'], pescado: ['pescado', 'mariscos'], huevo: ['huevo'], lacteos: ['leche'], leguminosas: ['leguminosas'], carne: ['res', 'cerdo', 'pollo', 'pescado', 'mariscos'] };

// Lo que la gente escribe a mano, llevado a esas mismas palabras. Si es alergia, se toma en grande: «camarón» quita todos los mariscos.
const EN_ALERGIA = [
  [/gluten|trigo|celiac|^harina$|^pan$/, ['trigo']], [/leche|lact|queso|caseina|suero|yogur/, ['leche']], [/cacahuat|cacahuet|\bmani\b/, ['cacahuate']],
  [/frutos? secos?/, ['nueces', 'cacahuate']], [/nuez|nueces|almendra|pistache|avellana|oleaginosa/, ['nueces']],
  [/marisc|camaron|crustace|molusc|pulpo|ostion|langost|jaiba|almeja|calamar|cangrejo|mejillon/, ['mariscos']], [/pescad|atun|salmon|tilapia|sardina|bacalao|trucha/, ['pescado']],
  [/huevo|clara|yema|albumina/, ['huevo']], [/soya|soja|tofu|edamame/, ['soya']], [/ajonjoli|sesamo|tahini/, ['ajonjoli']],
  [/^res$|carnes? (de res|rojas?)/, ['res']], [/cerdo|puerco/, ['cerdo']], [/^pollo$|^pavo$|^aves?$/, ['pollo']], [/legumin/, ['leguminosas']],
];
const EN_GUSTO = [
  [/^mariscos?$/, ['mariscos']], [/^pescados?$/, ['pescado']], [/^lacteos?$/, ['leche']], [/^carnes?$/, ['res', 'cerdo']], [/^res$|carnes? (de res|rojas?)/, ['res']],
  [/^(carne de )?(cerdo|puerco)$/, ['cerdo']], [/^pollo$/, ['pollo']], [/^huevos?$/, ['huevo']], [/frutos? secos?|^nuez$|^nueces$/, ['nueces']], [/^legumin/, ['leguminosas']], [/^gluten$|^trigo$/, ['trigo']], [/^soya$/, ['soya']],
];
const RELLENO = new Set('soy somos alergico alergica alergia alergias intolerante intolerancia a al la el lo los las un una unos unas de del no ni me mi mis te da dan hace hacen dano cae caen mal muy gusta gustan gustaria como comer puedo tolero tengo quiero nada todo toda todos todas tipo cualquier que con sin tenga tengan lleve lleven contenga ninguna ninguno creo poco tambien solo'.split(' '));

// Separa lo escrito a mano: «Soy alérgica al camarón y al cacahuate.» → ['camaron', 'cacahuate'].
export function palabras(txt) {
  return sinAcentos(txt)
    .split(/[,;:.!¡¿?()"'«»/\n]+|\s+(?:y|e|o|u|ni)\s+/)
    .map((p) => {
      const t = p.trim().split(/\s+/);
      while (t.length && RELLENO.has(t[0])) t.shift();
      while (t.length && RELLENO.has(t[t.length - 1])) t.pop();
      return t.join(' ');
    })
    .filter((p) => p.length >= 3);
}
const traducir = (p, tabla) => { const t = p.replace(/^leche de (?=almendra|soya|soja|coco|avena)/, ''); return tabla.filter(([re]) => re.test(t)).flatMap(([, v]) => v); };

// ¿El texto (nombre del alimento o plato) contiene alguna de las palabras? Acepta plural simple.
export function coincide(texto, lista) {
  if (!lista.length) return false;
  const t = ` ${sinAcentos(texto).replace(/[^a-z0-9 ]+/g, ' ')} `;
  // Las cortas van completas: «pan» no debe quitar el queso panela.
  return lista.some((p) => (p.length > 4 ? t.includes(` ${p.replace(/(es|s)$/, '')}`) : t.includes(` ${p} `) || t.includes(` ${p}s `) || t.includes(` ${p}es `)));
}

const textoAlimento = (a) => `${a.id.replace(/_/g, ' ')} ${a.nombre} ${(a.alias || []).join(' ')}`;

// Lo que la persona escribió (no le gusta + alergias), ya separado y traducido. Se guarda en caché por texto.
let cache = { k: null, v: null };
function escritas(perfil) {
  const k = `${perfil?.noGustaTxt || ''}|${perfil?.alergiaTxt || ''}`;
  if (cache.k !== k) {
    const gusto = palabras(perfil?.noGustaTxt);
    const alergia = palabras(perfil?.alergiaTxt);
    cache = { k, v: { lista: [...gusto, ...alergia], alergenos: alergia.flatMap((p) => traducir(p, EN_ALERGIA)), evita: gusto.flatMap((p) => traducir(p, EN_GUSTO)) } };
  }
  return cache.v;
}
// Palabras escritas que la app no sabe a qué corresponden: hay que decírselo a la persona, no callarlo.
export function sinReconocer(txt, alimentos, esAlergia) {
  return palabras(txt).filter((p) => !traducir(p, esAlergia ? EN_ALERGIA : EN_GUSTO).length && !alimentos.some((a) => coincide(textoAlimento(a), [p])));
}

// `contiene` viene en los datos: 'huevo' se nota en el plato, '~huevo' suele ir escondido y ['res', 'pollo'] es para elegir uno.
// Alergia: bloquea aunque vaya escondido o sea sólo una de las opciones. Gusto o costumbre: sólo lo que se nota.
function choca(contiene, perfil) {
  const { alergenos, evita } = escritas(perfil);
  const todo = new Set(contiene.flat().map((x) => x.replace('~', '')));
  if ([...((perfil && perfil.alergias) || []), ...alergenos].some((k) => todo.has(k))) return true;
  const no = new Set([...((perfil && perfil.noCome) || []).flatMap((k) => EVITA[k] || []), ...evita]);
  return contiene.some((x) => (Array.isArray(x) ? x.every((y) => no.has(y)) : no.has(x)));
}
const conAlergia = (perfil) => Boolean(((perfil && perfil.alergias) || []).length || escritas(perfil).alergenos.length);

export function alimentoBloqueado(a, perfil) {
  if (coincide(textoAlimento(a), escritas(perfil).lista)) return true;
  if (a.contiene) return choca(a.contiene, perfil);
  return ((perfil && perfil.alergias) || []).some((k) => ALERGIAS[k] && ALERGIAS[k].re.test(a.id));
}
// plato: { nombre, contiene }. Si no sabemos qué lleva y la persona tiene alergias, no se recomienda.
export function platoBloqueado(plato, perfil) {
  if (coincide(plato.nombre, escritas(perfil).lista)) return true;
  return plato.contiene ? choca(plato.contiene, perfil) : conAlergia(perfil);
}
// Para consejos en texto libre: ¿menciona algo que la persona no puede o no quiere comer?
export function textoBloqueado(texto, perfil) {
  const t = sinAcentos(texto);
  const { lista, alergenos } = escritas(perfil);
  return [...((perfil && perfil.alergias) || []), ...alergenos].some((k) => ALERGIAS[k] && ALERGIAS[k].txt.test(t)) || coincide(texto, lista);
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
