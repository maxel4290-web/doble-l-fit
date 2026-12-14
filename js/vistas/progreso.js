// Tu progreso: peso corporal con gráfica, fuerza por ejercicio e historial de sesiones.
import { esc, en, ICONO, hoja, cerrarHoja, aviso, fecha, num } from '../ui.js';
import { sesionesSemana, dietaActual } from '../plan.js';
import { mejorMarca } from '../motor-rutina.js';
import { ajusteAdaptativo } from '../motor-dieta.js';
import { hoy, historialDe } from '../store.js';

const KG = (kg) => num(kg, Number.isInteger(kg) ? 0 : 1);

// Gráfica de línea del peso (SVG), con los últimos 60 registros.
export function graficaPeso(pesos) {
  const datos = pesos.slice(-60);
  if (datos.length < 2) return '<p class="nota">Anota tu peso al menos dos veces para ver la gráfica. Una vez por semana es suficiente.</p>';
  const kgs = datos.map((p) => p.kg);
  const min = Math.min(...kgs);
  const max = Math.max(...kgs);
  const A = 320, H = 150, arriba = 14, abajo = 24, izq = 38, der = 12;
  const x = (i) => izq + (i / (datos.length - 1)) * (A - izq - der);
  const y = (k) => (max > min ? arriba + (1 - (k - min) / (max - min)) * (H - arriba - abajo) : H / 2);
  const pts = datos.map((p, i) => `${x(i).toFixed(1)},${y(p.kg).toFixed(1)}`);
  const linea = `M${pts.join(' L')}`;
  const area = `${linea} L${x(datos.length - 1).toFixed(1)},${(H - abajo).toFixed(1)} L${x(0).toFixed(1)},${(H - abajo).toFixed(1)} Z`;
  const ult = datos[datos.length - 1];
  return `<svg class="grafica" viewBox="0 0 ${A} ${H}" role="img" aria-label="Gráfica de tu peso corporal">
    <path class="area" d="${area}"></path>
    <path class="linea" d="${linea}"></path>
    <circle cx="${x(datos.length - 1).toFixed(1)}" cy="${y(ult.kg).toFixed(1)}" r="3.5"></circle>
    <text x="4" y="${(y(max) + 3).toFixed(1)}">${num(max, 1)}</text>
    <text x="4" y="${(y(min) + 3).toFixed(1)}">${num(min, 1)}</text>
    <text x="${x(0).toFixed(1)}" y="${H - 7}">${fecha(datos[0].fecha)}</text>
    <text x="${x(datos.length - 1).toFixed(1)}" y="${H - 7}" text-anchor="end">${fecha(ult.fecha)}</text>
  </svg>`;
}

function serieTxt(s) {
  return `${s.ejercicios.reduce((t, e) => t + e.series.length, 0)}`;
}

export default {
  pestana: 'progreso',
  cabecera: () => ({ titulo: 'Tu progreso' }),
  render(ctx) {
    const { estado } = ctx;
    const sesiones = estado.sesiones || [];
    const perfil = estado.perfil || {};
    const pesos = estado.pesos || [];
    const ultPeso = pesos[pesos.length - 1];
    const dieta = dietaActual(estado);
    const ajuste = ajusteAdaptativo(perfil, dieta, pesos);

    const conHist = (ctx.datos.ejercicios || [])
      .map((ej) => ({ ej, h: historialDe(ej.id) }))
      .filter((x) => x.h.length)
      .sort((a, b) => b.h.length - a.h.length)
      .slice(0, 12);
    const recientes = [...sesiones].reverse().slice(0, 15);

    return `
    <div class="rejilla tres">
      <div class="dato"><span>Últimos 7 días</span><b>${sesionesSemana(estado)}<i> / ${esc(perfil.dias || '—')} días</i></b></div>
      <div class="dato"><span>Entrenamientos totales</span><b>${sesiones.length}</b></div>
      <div class="dato"><span>Peso actual</span><b>${ultPeso ? `${num(ultPeso.kg, 1)}<i> kg</i>` : '—'}</b></div>
    </div>
    ${['glp1', 'otro'].includes(perfil.medicamento) || estado.trat ? `<a class="tarjeta realce" href="#/tratamiento" style="display:block;text-decoration:none;color:inherit"><div class="entre"><h3>Mi tratamiento</h3><span class="etq acento">Para tu médico</span></div><p class="nota">Dosis, síntomas del día, medidas y laboratorio. Arma tu resumen semanal para mandarlo a tu médico.</p></a>` : ''}
    <p class="sec">Peso corporal</p>
    <div class="tarjeta">
      <div class="botones">
        <label class="campo" style="flex:1"><input inputmode="decimal" data-peso placeholder="Peso de hoy (kg)" aria-label="Peso de hoy en kilogramos"></label>
        <button class="btn" data-a="anotar">Anotar</button>
      </div>
      ${graficaPeso(pesos)}
      <p class="nota">${esc(ajuste.motivo)}</p>
      ${ajuste.cambio !== 0 ? `<button class="btn" data-a="ajustar" data-cambio="${ajuste.cambio}">Aplicar ajuste (${ajuste.cambio > 0 ? '+' : ''}${ajuste.cambio} kcal)</button>` : ''}
    </div>
    <p class="sec">Fuerza</p>
    ${conHist.length ? `<div class="lista">${conHist.map(({ ej, h }) => {
      const ahora = mejorMarca(h);
      const dif = ahora - mejorMarca([h[0]]);
      return `<a href="#/guia/ejercicio/${esc(ej.id)}">
        <div class="crece"><b>${esc(ej.nombre)}</b><small>1RM estimado ${num(ahora, 1)} kg</small></div>
        ${dif > 0 ? `<span class="etq bien">+${num(dif, 1)} kg</span>` : ''}
        <span class="fin">${ICONO.flecha}</span></a>`;
    }).join('')}</div>
    <p class="nota">El 1RM estimado usa la fórmula de Epley: calcula el máximo que podrías levantar una vez a partir de tus series. Sólo es fiable con series de 10 repeticiones o menos; con más repeticiones se infla.</p>` : '<p class="vacio">Aún no tienes series anotadas.</p>'}
    <p class="sec">Historial</p>
    ${recientes.length ? '' : '<p class="vacio">Cuando termines tu primer entrenamiento, aquí verás cómo avanzas.</p>'}
    <div class="lista" ${recientes.length ? '' : 'hidden'}>${recientes.map((s) => {
      const i = sesiones.indexOf(s);
      return `<button data-sesion="${i}"><div class="crece"><b>${esc(s.nombre)}</b><small>${fecha(s.fecha)} · ${s.minutos} min</small></div><span class="fin">${serieTxt(s)} series</span></button>`;
    }).join('')}</div>`;
  },
  montar(el, ctx) {
    en(el, 'click', '[data-a="anotar"]', () => {
      const entrada = el.querySelector('[data-peso]');
      const kg = Number(String(entrada.value).replace(',', '.'));
      if (!(kg >= 30 && kg <= 300)) return aviso('Escribe un peso entre 30 y 300 kg');
      ctx.guardar((s) => {
        const h = hoy();
        const i = (s.pesos || []).findIndex((p) => p.fecha === h);
        if (i >= 0) s.pesos[i] = { fecha: h, kg };
        else s.pesos.push({ fecha: h, kg });
      });
      aviso('Peso anotado');
      ctx.refrescar();
    });
    en(el, 'click', '[data-a="ajustar"]', (e, b) => {
      const cambio = Number(b.dataset.cambio) || 0;
      ctx.guardar((s) => { s.ajusteKcal = (s.ajusteKcal || 0) + cambio; });
      aviso('Ajuste aplicado a tus calorías');
      ctx.refrescar();
    });
    en(el, 'click', '[data-sesion]', (e, b) => {
      const i = Number(b.dataset.sesion);
      const s = (ctx.estado.sesiones || [])[i];
      if (!s) return;
      const detalle = s.ejercicios.map((e) => {
        const ej = ctx.datos.porId.ejercicio[e.id];
        return `<p class="sec">${esc(ej?.nombre || e.id)}</p><p class="nota">${e.series.map((x) => `${KG(x.kg)} kg × ${x.reps}`).join(' · ')}</p>`;
      }).join('');
      const c = hoja(s.nombre, `
        <p class="nota">${fecha(s.fecha)} · ${s.minutos} minutos · ${serieTxt(s)} series</p>
        ${detalle}
        <button class="btn peligro" data-borrar>Borrar esta sesión</button>`);
      en(c, 'click', '[data-borrar]', (ev, btn) => {
        if (!btn.dataset.confirma) {
          btn.dataset.confirma = '1';
          btn.textContent = 'Toca otra vez para confirmar';
          return;
        }
        ctx.guardar((st) => { st.sesiones.splice(i, 1); });
        cerrarHoja();
        aviso('Sesión borrada');
        ctx.refrescar();
      });
    });
  },
};
