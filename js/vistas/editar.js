// Arma tu día a tu gusto: agregar, quitar, ordenar y elegir cuántas series. Cada cambio se guarda solo.
import { esc, en, $, ICONO, demo, hoja, cerrarHoja, aviso, sinAcentos, NOMBRE_MUSCULO } from '../ui.js';
import { ejercicioDe } from '../plan.js';
import { disponible, nombreDia, huecoPara, recalcular, esTiempo, RANGO_TIEMPO } from '../motor-rutina.js';


const MAX_EJ = 12;
const MAX_DIAS = 7;
let musculo = '';
let busca = '';

// Los cambios de máquina que ya habías hecho se vuelven parte del día, y el día deja de depender de la plantilla.
function hacerMio(s, datos, idx) {
  const dia = s.rutina.dias[idx];
  if (dia.mio) return dia;
  dia.ejercicios.forEach((x, i) => {
    const ej = ejercicioDe(s, datos, dia, i);
    if (ej.id !== x.id) { x.id = ej.id; x.slot = { patron: ej.patron, musculo: ej.musculo, tipo: ej.compuesto ? 'compuesto' : 'aislamiento' }; }
  });
  dia.nombre = nombreDia(dia);
  const vieja = dia.llave || dia.clave;
  dia.clave = `mio-${Date.now()}`;
  dia.llave = dia.clave;
  dia.mio = true;
  Object.keys(s.cambios).filter((k) => k.startsWith(`${vieja}:`)).forEach((k) => { delete s.cambios[k]; });
  return dia;
}

const abierta = (ctx, idx) => ctx.estado.enCurso?.diaIdx === idx;

export function diaNuevo(ctx) {
  if (ctx.estado.rutina.dias.length >= MAX_DIAS) return aviso('Ya tienes 7 días. Edita uno de ellos.');
  ctx.guardar((s) => { s.rutina.dias.push({ clave: `mio-${Date.now()}`, nombre: `Día ${s.rutina.dias.length + 1}`, mio: true, ejercicios: [], minutos: 0 }); recalcular(s.rutina); });
  ctx.ir(`editar/${ctx.estado.rutina.dias.length - 1}`);
}

function resultados(ctx, idx) {
  const puestos = new Set(ctx.estado.rutina.dias[idx].ejercicios.map((x) => x.id));
  const q = sinAcentos(busca.trim());
  const l = ctx.datos.ejercicios.filter((e) => e.patron !== 'cardio' && !puestos.has(e.id) && (!musculo || e.musculo === musculo) && (!q || sinAcentos(e.nombre).includes(q)) && disponible(e, ctx.estado.perfil));
  return l.length ? `<div class="lista">${l.slice(0, 40).map((e) => `<button data-agrega="${esc(e.id)}">${demo(e, 'mini')}<div class="crece"><b>${esc(e.nombre)}</b><small>${esc(NOMBRE_MUSCULO[e.musculo] || '')}</small></div><span class="fin">${ICONO.mas}</span></button>`).join('')}</div>${l.length > 40 ? '<p class="nota centro">Hay más: elige un músculo o escribe el nombre.</p>' : ''}`
    : '<p class="vacio">No encontré ejercicios así con tu equipo, tu nivel y lo que cuidamos por ti.</p>';
}

export default {
  sinNav: true,
  cabecera: (ctx) => ({ titulo: 'Editar entrenamiento', atras: `entreno/${Number(ctx.params[0]) || 0}`, sinPerfil: true }),
  render(ctx) {
    const idx = Number(ctx.params[0]);
    const dia = ctx.estado.rutina?.dias[idx];
    if (!dia) return '<p class="vacio">Ese día no existe.</p><a class="btn" href="#/entreno">Ver mi rutina</a>';
    if (abierta(ctx, idx)) return `<div class="tarjeta realce"><h2>Lo tienes abierto</h2><p class="nota">Termina o descarta este entrenamiento y luego lo editas.</p><a class="btn" href="#/sesion/${idx}">Volver al entrenamiento</a></div>`;
    const n = dia.ejercicios.length;
    return `<label class="campo"><span>Nombre del día</span><input data-nombre maxlength="32" value="${esc(nombreDia(dia))}"></label>
      ${n ? `<div class="editar">${dia.ejercicios.map((x, i) => {
        const ej = ejercicioDe(ctx.estado, ctx.datos, dia, i);
        const r = esTiempo(ej.id) ? RANGO_TIEMPO : x.reps;
        return `<div class="tarjeta" data-i="${i}"><div class="fila">${demo(ej, 'mini')}<div class="crece"><b>${esc(ej.nombre)}</b><small>${r[0]} a ${r[1]} ${esTiempo(ej.id) ? 'segundos' : 'repeticiones'}</small></div>
          <button class="icono" data-quita aria-label="Quitar ${esc(ej.nombre)}">${ICONO.basura}</button></div>
          <div class="entre"><div class="pasito"><button data-series="-1" aria-label="Una serie menos" ${x.series <= 1 ? 'disabled' : ''}>${ICONO.menos}</button><b>${x.series} ${x.series === 1 ? 'serie' : 'series'}</b><button data-series="1" aria-label="Una serie más" ${x.series >= 8 ? 'disabled' : ''}>${ICONO.mas}</button></div>
          <div class="fila orden"><button class="icono" data-mueve="-1" aria-label="Subir" ${i ? '' : 'disabled'}>${ICONO.subir}</button><button class="icono" data-mueve="1" aria-label="Bajar" ${i < n - 1 ? '' : 'disabled'}>${ICONO.bajar}</button></div></div></div>`;
      }).join('')}</div>` : '<p class="vacio">Este día está vacío. Agrega tu primer ejercicio.</p>'}
      <button class="btn sec" data-a="agregar" ${n >= MAX_EJ ? 'disabled' : ''}>${ICONO.mas} Agregar ejercicio</button>
      ${n ? `<p class="nota centro">${n} ${n === 1 ? 'ejercicio' : 'ejercicios'} · unos ${dia.minutos} min. Pon primero lo más pesado.</p>` : ''}
      ${ctx.estado.rutina.dias.length > 1 ? '<button class="enlace" data-a="borrar-dia">Quitar este día de mi semana</button>' : ''}
      <div class="pie-fijo"><a class="btn" href="#/entreno/${idx}">Listo</a></div>`;
  },
  conservaScroll: true,
  montar(el, ctx) {
    const idx = Number(ctx.params[0]);
    if (!ctx.estado.rutina?.dias[idx] || abierta(ctx, idx)) return;
    const cambiar = (fn) => { ctx.guardar((s) => { fn(hacerMio(s, ctx.datos, idx)); recalcular(s.rutina); }); ctx.refrescar(); };
    const de = (b) => Number(b.closest('[data-i]').dataset.i);
    en(el, 'change', '[data-nombre]', (e, inp) => { const v = inp.value.trim(); if (v) ctx.guardar((s) => { hacerMio(s, ctx.datos, idx).nombre = v; }); });
    en(el, 'click', '[data-series]', (e, b) => { const i = de(b); cambiar((d) => { d.ejercicios[i].series = Math.min(8, Math.max(1, d.ejercicios[i].series + Number(b.dataset.series))); }); });
    en(el, 'click', '[data-mueve]', (e, b) => { const i = de(b); const j = i + Number(b.dataset.mueve); cambiar((d) => { const l = d.ejercicios; if (l[j]) [l[i], l[j]] = [l[j], l[i]]; }); });
    en(el, 'click', '[data-quita]', (e, b) => { const i = de(b); cambiar((d) => { d.ejercicios.splice(i, 1); }); });
    en(el, 'click', '[data-a="borrar-dia"]', () => {
      const c = hoja('¿Quitar este día?', `<p class="nota">Tu semana queda en ${ctx.estado.rutina.dias.length - 1} días. Lo que ya entrenaste se conserva.</p><button class="btn peligro" data-ok>Quitar el día</button><button class="btn sec" data-cerrar>Dejarlo</button>`);
      en(c, 'click', '[data-ok]', () => {
        ctx.guardar((s) => { s.rutina.dias.splice(idx, 1); if (s.enCurso?.diaIdx > idx) s.enCurso.diaIdx -= 1; recalcular(s.rutina); });
        cerrarHoja(); ctx.ir('entreno');
      });
    });
    en(el, 'click', '[data-a="agregar"]', () => {
      musculo = ''; busca = '';
      const conEj = [...new Set(ctx.datos.ejercicios.filter((e) => e.patron !== 'cardio').map((e) => e.musculo))];
      const c = hoja('Agregar ejercicio', `<label class="campo buscador">${ICONO.buscar}<input data-busca placeholder="Busca un ejercicio" aria-label="Busca un ejercicio" autocomplete="off"></label>
        <div class="chips"><button class="chip" data-m="" aria-pressed="true">Todos</button>${conEj.map((m) => `<button class="chip" data-m="${m}" aria-pressed="false">${esc(NOMBRE_MUSCULO[m] || m)}</button>`).join('')}</div>
        <div data-res>${resultados(ctx, idx)}</div>`);
      const pinta = () => { $('[data-res]', c).innerHTML = resultados(ctx, idx); };
      en(c, 'input', '[data-busca]', (e, inp) => { busca = inp.value; pinta(); });
      en(c, 'click', '[data-m]', (e, b) => { musculo = b.dataset.m; c.querySelectorAll('[data-m]').forEach((x) => x.setAttribute('aria-pressed', x === b)); pinta(); });
      en(c, 'click', '[data-agrega]', (e, b) => {
        const ej = ctx.datos.porId.ejercicio[b.dataset.agrega];
        cerrarHoja();
        cambiar((d) => { d.ejercicios.push(huecoPara(ej, ctx.estado.perfil)); });
        aviso(`Agregué ${ej.nombre}`);
      });
    });
  },
};
