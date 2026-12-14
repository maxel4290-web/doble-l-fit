// Plan de la semana con precios: arma 7 días de menú, suma la lista del súper y su costo,
// y si pasa del presupuesto cambia lo más caro por opciones más baratas.
import { armarMenu, permitido } from './motor-dieta.js';

// Lo que no tiene sentido en un plan de súper (o se repite en otro estado).
const FUERA = /yema|harina_maiz|manteca|margarina|condensada|evaporada|chicharron|leche_chocolate|tocino|chorizo|salchicha|costilla|pollo_rostizado|alitas|crema_acida|media_crema|queso_crema|mayonesa|cereal_azucarado|galletas_tipo_ritz|totopos|pan_hamburguesa|hot_cakes|palomitas|pasas|barra_energetica|barra_granola|haba|aceite_maiz|aceite_soya|huevo_cocido|huevo_frito|jamon_cerdo|yogur_frutas|queso_americano|corn_flakes/;
const SUPLE = /proteina_suero|proteina_soya|barra_proteina/;

// Una sola versión de cada alimento: carnes y verduras en crudo (se pesan antes de cocinar);
// cereales y leguminosas ya cocidos (se cocina la olla y se sirve).
function versionPreferida(a, todos) {
  const base = a.id.replace(/_(crud[oa]|cocid[oa])$/, '');
  if (base === a.id) return true;
  const hermanos = todos.filter((b) => b.id !== a.id && b.id.replace(/_(crud[oa]|cocid[oa])$/, '') === base);
  if (!hermanos.length) return true;
  const quiereCocido = ['cereal', 'leguminosa'].includes(a.grupo) || /espinaca|nopal/.test(a.id);
  return quiereCocido ? a.estado === 'cocido' : a.estado === 'crudo';
}

export function poolSemana(alimentos, perfil) {
  const supl = (perfil && perfil.suplementos) || [];
  return alimentos.filter((a) => {
    if (['preparado', 'azucar'].includes(a.grupo)) return false;
    if (a.grupo === 'bebida' && !/bebida_.*(soya|almendra|avena)/.test(a.id)) return false;
    if (FUERA.test(a.id)) return false;
    if (SUPLE.test(a.id)) return supl.includes('proteina') && a.id !== 'barra_proteina';
    return versionPreferida(a, alimentos) && permitido(a, perfil);
  });
}

// Precio por gramo tal como se sirve. Si sólo hay precio del crudo, se convierte con las calorías:
// 100 g de arroz cocido (130 kcal) salen de ~36 g de arroz crudo (365 kcal).
export function precioGramo(a, precios, porId) {
  const p = precios[a.id];
  // Lo cocido se paga como crudo: se convierte con las calorías en vez de usar el precio del crudo tal cual.
  const cocido = a.estado === 'cocido' && /crudo/i.test(p?.nota || '');
  if (p && p.mxn > 0 && p.g > 0 && !cocido) return p.mxn / p.g;
  const base = a.id.replace(/_(crud[oa]|cocid[oa])$/, '');
  const hermano = Object.keys(precios).find((id) => id !== a.id && id.replace(/_(crud[oa]|cocid[oa])$/, '') === base && precios[id]?.mxn > 0);
  const h = hermano && porId[hermano];
  if (!h || !h.por100.kcal) return null;
  return (precios[hermano].mxn / precios[hermano].g) * (a.por100.kcal / h.por100.kcal);
}

function semana(pool, dieta, perfil, semillaBase) {
  return Array.from({ length: 7 }, (_, d) => armarMenu(pool, dieta, semillaBase + d * 3, { perfil }));
}

function cotizar(dias, precios, porId) {
  const lista = new Map();
  dias.forEach((m) => m.comidas.forEach((c) => c.items.forEach((it) => {
    const x = lista.get(it.alimento.id) || { alimento: it.alimento, g: 0 };
    x.g += it.g;
    lista.set(it.alimento.id, x);
  })));
  let total = 0;
  // La proteína en polvo ya la tiene la persona: no entra al costo del súper.
  const items = [...lista.values()].map((x) => {
    const suple = x.alimento.grupo === 'suplemento';
    const pg = precioGramo(x.alimento, precios, porId);
    const costo = pg == null || suple ? null : pg * x.g;
    if (costo) total += costo;
    return { ...x, costo, suple };
  }).sort((a, b) => (b.costo || 0) - (a.costo || 0));
  return { items, total };
}

// opciones: { presupuesto (MXN por semana, 0 = sin límite), semilla }
export function planSemana(alimentos, dieta, perfil, precios, porId, opciones = {}) {
  const presupuesto = Number(opciones.presupuesto) || 0;
  const semillaBase = opciones.semilla || 0;
  // Con presupuesto, sólo entran alimentos con precio: si no, el total no sería confiable.
  let pool = poolSemana(alimentos, perfil).filter((a) => !presupuesto || a.grupo === 'suplemento' || precioGramo(a, precios, porId) != null);
  const quitados = [];
  let dias = semana(pool, dieta, perfil, semillaBase);
  let cot = cotizar(dias, precios, porId);
  const inicial = cot.total;
  let vueltas = 0;
  while (presupuesto && cot.total > presupuesto && vueltas < 60) {
    vueltas += 1;
    // Lo más caro por lo que aporta: proteína para las fuentes de proteína, calorías para lo demás.
    const caro = cot.items
      .filter((x) => x.costo)
      .map((x) => {
        const a = x.alimento;
        const esProt = (a.por100.prot * 4) / Math.max(1, a.por100.kcal) >= 0.25;
        const aporte = esProt ? a.por100.prot : a.por100.kcal / 10;
        const quedan = pool.filter((b) => b.grupo === a.grupo).length;
        return { x, valor: (precioGramo(a, precios, porId) * 100) / Math.max(0.1, aporte), quedan, esProt };
      })
      .filter((c) => c.quedan > (c.esProt ? 3 : 2))
      .sort((a, b) => b.valor * b.x.costo - a.valor * a.x.costo)[0];
    if (!caro) break;
    pool = pool.filter((a) => a.id !== caro.x.alimento.id);
    quitados.push(caro.x.alimento);
    dias = semana(pool, dieta, perfil, semillaBase);
    cot = cotizar(dias, precios, porId);
  }
  const prot = dias.reduce((s, m) => s + m.total.prot, 0) / 7;
  const kcal = dias.reduce((s, m) => s + m.total.kcal, 0) / 7;
  return {
    dias,
    lista: cot.items,
    total: cot.total,
    inicial,
    presupuesto,
    alcanza: !presupuesto || cot.total <= presupuesto,
    quitados,
    promedio: { kcal, prot },
    sinPrecio: cot.items.filter((x) => x.costo == null && !x.suple).map((x) => x.alimento),
  };
}

// «1.4 kg», «14 piezas», «600 g»: cómo comprarlo.
export function cantidadCompra(a, g) {
  const p = a.porcion;
  if (p && /pieza|rebanada|tortilla|bolillo/i.test(p.nombre) && p.g) {
    const n = Math.ceil(g / p.g);
    return `${n} ${/rebanada/i.test(p.nombre) ? 'rebanadas' : /tortilla/i.test(p.nombre) ? 'tortillas' : n === 1 ? 'pieza' : 'piezas'}`;
  }
  if (g >= 1000) return `${(Math.round(g / 100) / 10).toLocaleString('es-MX')} ${/leche|bebida_|aceite/.test(a.id) ? 'L' : 'kg'}`;
  return `${Math.round(g / 10) * 10} ${/leche|bebida_|aceite/.test(a.id) ? 'ml' : 'g'}`;
}
