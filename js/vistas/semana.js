// Mi semana: 7 días de menú con platillos, lista del súper con precios y ajuste al presupuesto.
import { esc, en, $, num, aviso } from '../ui.js';
import { dietaActual } from '../plan.js';
import { planSemana, cantidadCompra } from '../cotizador.js';
import { selectorVista, pintarComida } from './menu-comun.js';
import { diaSemana } from '../store.js';

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
// Nombres cortos y sin repetir: «rib eye, arrachera, salmón y 12 más».
const cortos = (lista) => { const n = [...new Set(lista.map((a) => a.nombre.split(/,| \(| \d/)[0].replace(/^(yogurt?|queso) (griego )?/i, (m) => m).trim().toLowerCase()))]; return n.length > 6 ? `${n.slice(0, 6).join(', ')} y ${n.length - 6} más` : n.join(', '); };
const pesos = (n) => `$${num(n)}`;
let semilla = 0;
let cache = null;

function calcular(ctx) {
  const p = ctx.estado.perfil;
  const precios = ctx.datos.precios?.precios || {};
  const clave = JSON.stringify([p, ctx.estado.ajusteKcal, semilla, Object.keys(precios).length]);
  if (cache?.clave === clave) return cache.plan;
  const plan = planSemana(ctx.datos.alimentos, dietaActual(ctx.estado), p, precios, ctx.datos.porId.alimento, { presupuesto: p.presupuesto || 0, semilla });
  cache = { clave, plan };
  return plan;
}

// El platillo que toca hoy en tu semana para ese momento; «salto» da otros días como ideas.
export function comidaDeHoy(ctx, momento, salto = 0) {
  const plan = calcular(ctx);
  const dia = plan.dias[(diaSemana() + salto) % 7];
  return dia.comidas.find((c) => c.tipo.startsWith(momento)) || null;
}

export function vistaSemana(ctx) {
  const p = ctx.estado.perfil;
  const pr = ctx.datos.precios;
  if (!pr || !Object.keys(pr.precios || {}).length) return '<p class="vacio">Los precios todavía no están cargados. Vuelve a intentar en un momento.</p>';
  const plan = calcular(ctx);
  const modo = ctx.estado.verMenu || 'platillo';
  const pres = p.presupuesto || 0;
  const pct = pres ? Math.min(100, (plan.total / pres) * 100) : 0;
  return `
    <div><h2 class="titulo">Tu semana</h2><p class="sub">7 días de comida con tus gustos<span class="num-k">, tu meta de ${num(dietaActual(ctx.estado).kcal)} kcal</span> y lo que cuesta en el súper.</p></div>
    <div class="tarjeta realce">
      <div class="entre"><h3>Costo de la semana</h3><b style="font-size:22px">${pesos(plan.total)}</b></div>
      ${pres ? `<div class="barra-pres ${plan.alcanza ? '' : 'pasa'}"><div style="width:${pct}%"></div></div>
        <p class="nota">${plan.alcanza ? `<span class="etq bien">Te alcanza</span> Tu presupuesto es ${pesos(pres)}; te sobran ${pesos(pres - plan.total)}.` : `<span class="etq ojo">No alcanza</span> Con ${pesos(pres)} no logramos cubrir tu plan completo. Lo más barato que armamos cuesta ${pesos(plan.total)}.`}</p>
        ${plan.quitados.length ? `<p class="nota">Para bajar de ${pesos(plan.inicial)} a ${pesos(plan.total)} cambiamos por opciones más baratas: salen menos cosas caras, como ${esc(cortos(plan.quitados))}.</p>` : ''}`
      : '<p class="nota">Sin límite de presupuesto. Si quieres que lo ajustemos, pon una cantidad abajo.</p>'}
      <label class="campo"><span>Mi presupuesto por semana (pesos; 0 = sin límite)</span><input inputmode="numeric" data-presupuesto value="${pres || ''}" placeholder="Ej.: 900"></label>
      <button class="btn sec fino" data-a="guardar-pres">Ajustar a este presupuesto</button>
      <p class="nota"><span class="num-k">En promedio por día: ${num(plan.promedio.kcal)} kcal y ${num(plan.promedio.prot)} g de proteína. </span>Precios promedio de ${esc(pr.fuenteCorta || 'Profeco y tiendas en línea')}, consulta ${esc(pr.consulta || '')}; en tu tienda pueden variar.</p>
    </div>
    ${selectorVista(modo)}
    ${plan.dias.map((m, d) => `<details class="gusto-sec" ${d === diaSemana() ? 'open' : ''}><summary><b>${DIAS[d]}${d === diaSemana() ? ' · hoy' : ''}</b><span class="etq num-k">${num(m.total.kcal)} kcal · ${num(m.total.prot)} g prot</span></summary>
      ${m.comidas.map((c) => pintarComida(c, modo)).join('')}</details>`).join('')}
    <button class="btn sec" data-a="otra-semana">Dame otra semana</button>
    <p class="sec">Lista del súper</p>
    <div class="tarjeta"><table class="tabla-simple"><thead><tr><th>Alimento</th><th class="num">Cantidad</th><th class="num">Costo</th></tr></thead><tbody>
      ${plan.lista.map((x) => `<tr><td>${esc(x.alimento.nombre)}</td><td class="num">${cantidadCompra(x.alimento, x.g)}</td><td class="num">${x.costo == null ? '—' : pesos(x.costo)}</td></tr>`).join('')}
      <tr><td><b>Total</b></td><td></td><td class="num"><b>${pesos(plan.total)}</b></td></tr></tbody></table>
      ${plan.sinPrecio.length ? `<p class="nota">Sin precio (no entra en el total): ${esc(plan.sinPrecio.map((a) => a.nombre).join(', '))}.</p>` : ''}
      <p class="nota">Las cantidades son lo que comes en la semana (crudo para carnes y verduras; ya cocido para arroz, pasta y frijoles, pero el costo se calcula sobre lo que compras crudo).</p></div>`;
}

export function montarSemana(el, ctx) {
  en(el, 'click', '[data-a="guardar-pres"]', () => {
    const n = Number(String($('[data-presupuesto]', el).value).replace(/[^0-9]/g, '')) || 0;
    if (n && n < 150) return aviso('Revisa la cantidad: es por semana, en pesos.');
    ctx.guardar((s) => { s.perfil.presupuesto = n; });
    ctx.refrescar();
  });
  en(el, 'click', '[data-a="otra-semana"]', () => { semilla += 1; ctx.refrescar(); });
  en(el, 'click', '[data-vista-menu]', (e, b) => { ctx.guardar({ verMenu: b.dataset.vistaMenu }); ctx.refrescar(); });
}
