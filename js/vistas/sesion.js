// Sesión en vivo: registrar series, ver la sugerencia de peso y descansar con cronómetro.
import { esc, en, $, ICONO, hoja, cerrarHoja, aviso, num } from '../ui.js';
import { ejercicioDe, textoPlan, textoDescanso } from '../plan.js';
import { sugerir, variantesSinEquipo, siguienteSerie } from '../motor-rutina.js';
import { demo, NOMBRE_MUSCULO } from '../ui.js';
import { historialDe, hoy } from '../store.js';
import { abrirCambio } from './entreno.js';

let crono = null;

function pararCrono() {
  clearInterval(crono?.t);
  crono = null;
  $('.crono')?.remove();
}
function iniciarCrono(seg) {
  pararCrono();
  const el = document.createElement('div');
  el.className = 'crono';
  el.setAttribute('role', 'timer');
  document.body.append(el);
  const fin = Date.now() + seg * 1000;
  const pinta = () => {
    const queda = Math.round((fin - Date.now()) / 1000);
    if (queda <= 0) {
      pararCrono();
      navigator.vibrate?.([180, 90, 180]);
      return aviso('Descanso terminado: siguiente serie');
    }
    el.innerHTML = `${ICONO.reloj}<span>${Math.floor(queda / 60)}:${String(queda % 60).padStart(2, '0')}</span><button data-saltar>Saltar</button>`;
  };
  el.addEventListener('click', (e) => { if (e.target.closest('[data-saltar]')) pararCrono(); });
  pinta();
  crono = { t: setInterval(pinta, 500) };
}

// Salto mínimo de peso según el equipo del ejercicio.
function saltoDe(ej, datos) {
  const cat = (ej.equipo || []).map((id) => datos.porId.equipo[id]?.categoria);
  if ((ej.equipo || []).some((id) => /mancuerna/.test(id))) return 1;
  return cat.includes('peso_libre') || cat.includes('discos') ? 2.5 : 2.5;
}

function abrir(ctx, idx) {
  const dia = ctx.estado.rutina.dias[idx];
  ctx.guardar((s) => {
    s.enCurso = {
      diaIdx: idx,
      inicio: Date.now(),
      ejercicios: dia.ejercicios.map((x, i) => {
        const ej = ejercicioDe(s, ctx.datos, dia, i);
        const sug = sugerir(historialDe(ej.id), x, saltoDe(ej, ctx.datos), s.perfil?.nivel);
        return { id: ej.id, series: Array.from({ length: x.series }, () => ({ kg: sug.kg ?? '', reps: '', hecha: false })) };
      }),
    };
  });
}

function tarjeta(ctx, dia, i) {
  const x = dia.ejercicios[i];
  const reg = ctx.estado.enCurso.ejercicios[i];
  const ej = ctx.datos.porId.ejercicio[reg.id] || ejercicioDe(ctx.estado, ctx.datos, dia, i);
  const sug = sugerir(historialDe(ej.id), x, saltoDe(ej, ctx.datos), ctx.estado.perfil?.nivel);
  const ultima = [...reg.series].reverse().find((s) => s.hecha);
  const sig = reg.series.some((s) => !s.hecha) && ultima ? siguienteSerie(Number(ultima.kg), Number(ultima.reps), x, saltoDe(ej, ctx.datos)) : null;
  const hechas = reg.series.filter((s) => s.hecha).length;
  return `<section class="tarjeta" data-ej="${i}">
    <div class="ej-cab">${demo(ej, 'mini')}<div class="crece"><h3>${esc(ej.nombre)}</h3><p class="nota">${textoPlan(x)} · guarda ${x.rir} · descanso ${textoDescanso(x.descanso)}</p></div>
      <span class="etq ${hechas === reg.series.length ? 'bien' : ''}">${hechas}/${reg.series.length}</span></div>
    <p class="nota"><span class="etq ${sug.tipo === 'subir' ? 'acento' : sug.tipo === 'bajar' ? 'ojo' : ''}">${{ subir: 'Sube', bajar: 'Baja', mantener: 'Igual', prueba: 'Nuevo' }[sug.tipo]}</span> ${esc(sug.texto)}</p>
    ${sig && sig.tipo !== 'igual' ? `<p class="nota"><span class="etq ${sig.tipo === 'subir' ? 'acento' : 'ojo'}">Siguiente</span> ${esc(sig.texto)}</p>` : ''}
    <div class="serie serie-cab"><span>#</span><span>Kilos</span><span>Reps</span><span></span></div>
    ${reg.series.map((s, n) => `<div class="serie ${s.hecha ? 'hecha' : ''}" data-serie="${n}">
      <span class="n">${n + 1}</span>
      <input inputmode="decimal" data-k="kg" value="${esc(s.kg)}" placeholder="kg" aria-label="Kilos, serie ${n + 1}">
      <input inputmode="numeric" data-k="reps" value="${esc(s.reps)}" placeholder="${sug.reps && n === 0 ? sug.reps : x.reps[0]}" aria-label="Repeticiones, serie ${n + 1}">
      <button class="ok" data-a="hecha" aria-label="Marcar serie ${n + 1}" aria-pressed="${s.hecha}">${ICONO.check}</button>
    </div>`).join('')}
    <div class="botones">
      <a class="btn sec fino" href="#/guia/ejercicio/${esc(ej.id)}" style="flex:1">${ICONO.info} Técnica</a>
      <button class="btn sec fino" data-a="ocupada" style="flex:1.4">${ICONO.cambiar} Está ocupada</button>
      <button class="btn sec fino" data-a="mas" aria-label="Agregar una serie">${ICONO.mas}</button>
    </div>
  </section>`;
}

function pintar(ctx) {
  const curso = ctx.estado.enCurso;
  const dia = ctx.estado.rutina.dias[curso.diaIdx];
  return `<div><p class="sec">En curso</p><h2 class="titulo">${esc(dia.nombre)}</h2></div>
    <div class="tarjeta"><p class="nota"><b>Calentamiento:</b> 5 minutos de cardio suave y, antes del primer ejercicio pesado, 2 o 3 series ligeras subiendo el peso (por ejemplo 50 % × 8, 70 % × 5, 85 % × 2).</p></div>
    ${dia.ejercicios.map((_, i) => tarjeta(ctx, dia, i)).join('')}
    <button class="btn peligro" data-a="descartar">Descartar sesión</button>
    <div class="pie-fijo"><button class="btn" data-a="terminar">Terminar entrenamiento</button></div>`;
}

export default {
  pestana: 'entreno',
  sinNav: true,
  conservaScroll: true,
  cabecera: () => ({ titulo: 'Entrenando', atras: 'hoy', sinPerfil: true }),
  render(ctx) {
    const idx = Number(ctx.params[0] ?? ctx.estado.enCurso?.diaIdx ?? 0);
    if (!ctx.estado.rutina?.dias[idx]) return '<p class="vacio">Ese entrenamiento no existe.</p>';
    if (!ctx.estado.enCurso || ctx.estado.enCurso.diaIdx !== idx) abrir(ctx, idx);
    return pintar(ctx);
  },
  montar(el, ctx) {
    const curso = () => ctx.estado.enCurso;
    if (!curso()) return;
    const dia = ctx.estado.rutina.dias[curso().diaIdx];
    const ubicar = (nodo) => ({ i: Number(nodo.closest('[data-ej]').dataset.ej), n: Number(nodo.closest('[data-serie]')?.dataset.serie) });
    const repintarEj = (i) => { el.querySelector(`[data-ej="${i}"]`).outerHTML = tarjeta(ctx, dia, i); };

    en(el, 'input', '.serie input', (e, inp) => {
      const { i, n } = ubicar(inp);
      const v = String(inp.value).replace(',', '.');
      ctx.guardar((s) => { s.enCurso.ejercicios[i].series[n][inp.dataset.k] = v === '' ? '' : Number(v); });
    });
    en(el, 'click', '[data-a="hecha"]', (e, b) => {
      const { i, n } = ubicar(b);
      const serie = curso().ejercicios[i].series[n];
      if (!serie.hecha && !(Number(serie.reps) > 0)) return aviso('Anota las repeticiones que hiciste');
      if (!serie.hecha && serie.kg === '') serie.kg = 0;
      ctx.guardar((s) => {
        const lista = s.enCurso.ejercicios[i].series;
        lista[n].hecha = !lista[n].hecha;
        // Pone en la siguiente serie el peso que conviene según lo que hiciste (o el mismo si estuvo en rango).
        if (lista[n].hecha && lista[n + 1] && !lista[n + 1].hecha) {
          const ej = ctx.datos.porId.ejercicio[s.enCurso.ejercicios[i].id];
          const sg = siguienteSerie(Number(lista[n].kg), Number(lista[n].reps), dia.ejercicios[i], saltoDe(ej, ctx.datos));
          if (lista[n + 1].kg === '' || sg) lista[n + 1].kg = sg ? sg.kg : lista[n].kg;
        }
      });
      repintarEj(i);
      if (curso().ejercicios[i].series[n].hecha) iniciarCrono(dia.ejercicios[i].descanso); else pararCrono();
    });
    en(el, 'click', '[data-a="mas"]', (e, b) => {
      const { i } = ubicar(b);
      ctx.guardar((s) => { const l = s.enCurso.ejercicios[i].series; l.push({ kg: l[l.length - 1]?.kg ?? '', reps: '', hecha: false }); });
      repintarEj(i);
    });
    // Máquina ocupada: otra opción para lo mismo, sólo por hoy y sin el equipo ocupado.
    en(el, 'click', '[data-a="ocupada"]', (e, b) => {
      const { i } = ubicar(b);
      const actual = ctx.datos.porId.ejercicio[curso().ejercicios[i].id];
      const opciones = variantesSinEquipo(actual, ctx.datos.ejercicios, ctx.estado.perfil);
      const equipo = (actual.equipo || []).map((id) => ctx.datos.porId.equipo[id]?.nombre).filter(Boolean).slice(0, 2).join(' y ');
      const c = hoja('¿Está ocupada?', `<p class="nota">No esperes. Estas opciones trabajan lo mismo que <b>${esc(actual.nombre)}</b>${equipo ? ` sin usar ${esc(equipo.toLowerCase())}` : ''}. El cambio es sólo por hoy.</p>
        ${opciones.length ? `<div class="lista">${opciones.map((x) => `<button data-var="${esc(x.id)}">${demo(x, 'mini')}<div class="crece"><b>${esc(x.nombre)}</b><small>${esc(NOMBRE_MUSCULO[x.musculo] || '')} · ${esc((x.equipo || []).map((id) => ctx.datos.porId.equipo[id]?.nombre).filter(Boolean)[0] || 'Sin equipo')}</small></div></button>`).join('')}</div>` : '<p class="vacio">No encontré otra opción con el equipo de tu gimnasio. Puedes adelantar el siguiente ejercicio y volver a este.</p>'}
        <button class="btn sec" data-siempre>Cambiarlo para siempre en mi rutina</button>`);
      en(c, 'click', '[data-var]', (ev, bv) => {
        ctx.guardar((s) => { s.enCurso.ejercicios[i] = { id: bv.dataset.var, series: s.enCurso.ejercicios[i].series.map(() => ({ kg: '', reps: '', hecha: false })) }; });
        cerrarHoja();
        aviso('Listo: cambiado sólo por hoy');
        repintarEj(i);
      });
      en(c, 'click', '[data-siempre]', () => { cerrarHoja(); abrirPermanente(i); });
    });
    const abrirPermanente = (i) => abrirCambio(ctx, dia, i, () => {
      const ej = ejercicioDe(ctx.estado, ctx.datos, dia, i);
      ctx.guardar((s) => { s.enCurso.ejercicios[i] = { id: ej.id, series: s.enCurso.ejercicios[i].series.map(() => ({ kg: '', reps: '', hecha: false })) }; });
      repintarEj(i);
    });
    en(el, 'click', '[data-a="cambiar"]', (e, b) => {
      const { i } = ubicar(b);
      abrirCambio(ctx, dia, i, () => {
        const ej = ejercicioDe(ctx.estado, ctx.datos, dia, i);
        ctx.guardar((s) => { s.enCurso.ejercicios[i] = { id: ej.id, series: s.enCurso.ejercicios[i].series.map(() => ({ kg: '', reps: '', hecha: false })) }; });
        repintarEj(i);
      });
    });
    en(el, 'click', '[data-a="descartar"]', () => {
      const c = hoja('¿Descartar la sesión?', '<p class="nota">Se pierde lo que anotaste hoy.</p><button class="btn peligro" data-ok>Sí, descartar</button>');
      en(c, 'click', '[data-ok]', () => { pararCrono(); ctx.guardar({ enCurso: null }); cerrarHoja(); ctx.ir('hoy'); });
    });
    en(el, 'click', '[data-a="terminar"]', () => {
      const ejercicios = curso().ejercicios
        .map((e) => ({ id: e.id, series: e.series.filter((s) => s.hecha && Number(s.reps) > 0).map((s) => ({ kg: Number(s.kg) || 0, reps: Number(s.reps) })) }))
        .filter((e) => e.series.length);
      if (!ejercicios.length) return aviso('Marca al menos una serie hecha');
      const total = ejercicios.reduce((t, e) => t + e.series.length, 0);
      const kilos = ejercicios.reduce((t, e) => t + e.series.reduce((a, s) => a + s.kg * s.reps, 0), 0);
      const minutos = Math.max(1, Math.round((Date.now() - curso().inicio) / 60000));
      pararCrono();
      ctx.guardar((s) => {
        s.sesiones.push({ fecha: hoy(), rutina: s.rutina.creada, diaIdx: s.enCurso.diaIdx, nombre: dia.nombre, minutos, ejercicios });
        s.enCurso = null;
      });
      const c = hoja('Entrenamiento guardado', `<div class="rejilla tres"><div class="dato"><span>Series</span><b>${total}</b></div><div class="dato"><span>Minutos</span><b>${minutos}</b></div><div class="dato"><span>Kilos movidos</span><b>${num(kilos)}</b></div></div>
        <p class="nota">La próxima vez la app te dirá si subes peso, repites o bajas en cada ejercicio, según lo que anotaste hoy.</p><button class="btn" data-cerrar>Listo</button>`);
      c.closest('.hoja-fondo').addEventListener('click', (e) => { if (e.target.closest('[data-cerrar]') || e.target.classList.contains('hoja-fondo')) ctx.ir('hoy'); });
    });
  },
};
