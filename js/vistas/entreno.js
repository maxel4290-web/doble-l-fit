// Plan de la semana y detalle de cada día.
import { esc, en, ICONO, demo, hoja, cerrarHoja, NOMBRE_MUSCULO, aviso } from '../ui.js';
import { ejercicioDe, siguienteDia, textoPlan, textoDescanso } from '../plan.js';
import { sustitutosDe, generarRutina } from '../motor-rutina.js';
import { OBJETIVOS } from '../reglas.js';

function semana(ctx) {
  const { rutina } = ctx.estado;
  const toca = siguienteDia(ctx.estado);
  const vol = Object.entries(rutina.volumen).sort((a, b) => b[1] - a[1]);
  return `
    <div><p class="sec">${esc(OBJETIVOS[rutina.objetivo]?.corto || '')} · ${esc(rutina.nivel)}</p>
    <h2 class="titulo">${esc(rutina.division)}</h2></div>
    <div class="lista">${rutina.dias.map((d, i) => `
      <a href="#/entreno/${i}">
        <div class="crece"><b>${esc(d.nombre)}</b><small>${d.ejercicios.length} ejercicios · ~${d.minutos} min</small></div>
        ${i === toca ? '<span class="etq acento">Sigue</span>' : ''}<span class="fin">${ICONO.flecha}</span>
      </a>`).join('')}</div>
    ${rutina.notas.map((n) => `<p class="nota">${esc(n)}</p>`).join('')}
    ${rutina.objetivo === 'gluteo' ? `<details class="tarjeta"><summary><b>¿En cuánto tiempo se nota?</b></summary>
      <p class="nota">Lo que midieron los estudios, entrenando y comiendo suficiente proteína. Cada cuerpo responde distinto: son promedios, no promesas.</p>
      <ul class="pasos">
        <li><b>Semanas 1–4:</b> sube sobre todo la fuerza. Si la pierna se ve más llena, parte es hinchazón del entrenamiento (Damas 2016).</li>
        <li><b>Semanas 9–10:</b> en quienes empiezan, el crecimiento ya se puede medir. En mujeres, el grosor del glúteo subió 6–9 % en 10 semanas (Kassiano 2024, con ultrasonido); con sentadilla profunda, +6.7 % en 10 semanas (Kubo 2019, en hombres).</li>
        <li><b>¿Cuándo en el espejo? ¿Y a las 16 semanas?</b> No hay estudios que lo midan. Toma fotos y mide tu cadera cada 4 semanas en Progreso.</li>
        <li><b>Si ya entrenabas,</b> el avance suele ser más lento.</li>
        <li><b>Si a la vez quieres bajar grasa,</b> se puede (Barakat 2020): la báscula puede no moverse mientras la cintura baja y la cadera crece.</li>
      </ul>
      <p class="nota">Embarazo, posparto o dolor de espalda baja: pide el visto bueno de tu médico antes de empezar.</p></details>` : ''}
    <p class="sec">Cardio y pasos</p>
    <div class="rejilla"><div class="dato"><span>Cardio moderado</span><b>${rutina.cardio.minutos} <i>min/sem</i></b></div>
      <div class="dato"><span>Pasos al día</span><b>${rutina.cardio.pasos.toLocaleString('es-MX')}</b></div></div>
    <p class="nota">${esc(rutina.cardio.nota)}</p>
    <p class="sec">Por qué este plan</p>
    <div class="tarjeta">
      ${rutina.objetivo === 'gluteo'
        ? `<p class="nota">Series duras por semana en cada músculo. Para el glúteo, a tu nivel, la evidencia apunta a <b>${rutina.rangoVolumen[0]}–${rutina.rangoVolumen[2]}</b>. Al glúteo le sumamos la sentadilla, la búlgara y la abducción, y media serie de la prensa y del peso muerto rumano, porque también lo trabajan (Pelland 2026).</p>`
        : `<p class="nota">Series duras por semana en cada músculo. Para tu objetivo y nivel la evidencia apunta a <b>${rutina.rangoVolumen[0]}–${rutina.rangoVolumen[2]}</b>; brazos, hombro y glúteo llevan menos series directas porque ya trabajan en los ejercicios compuestos.</p>`}
      ${vol.map(([m, n]) => `<div class="barra"><div class="barra-txt"><span>${esc(NOMBRE_MUSCULO[m] || m)}</span><b>${n}<i> series</i></b></div><div class="barra-via"><div class="barra-lleno" style="width:${Math.min(100, (n / rutina.rangoVolumen[2]) * 100)}%"></div></div></div>`).join('')}
      <a class="btn sec fino" href="#/perfil/evidencia">Ver la evidencia</a>
    </div>
    <button class="btn sec" data-a="rehacer">Volver a armar la rutina</button>`;
}

function fichaDia(ctx, idx) {
  const dia = ctx.estado.rutina.dias[idx];
  if (!dia) return '<p class="vacio">Ese día no existe.</p>';
  return `
    <div><p class="sec">Día ${idx + 1} · ~${dia.minutos} min</p><h2 class="titulo">${esc(dia.nombre)}</h2></div>
    <div class="lista">${dia.ejercicios.map((x, i) => {
      const ej = ejercicioDe(ctx.estado, ctx.datos, dia, i);
      return `<div>
        ${demo(ej, 'mini')}
        <a class="crece" href="#/guia/ejercicio/${esc(ej.id)}"><b>${esc(ej.nombre)}</b><small>${textoPlan(x)} · guarda ${x.rir} · descanso ${textoDescanso(x.descanso)}</small></a>
        <button class="icono" data-cambiar="${i}" aria-label="Cambiar ${esc(ej.nombre)}">${ICONO.cambiar}</button>
      </div>`;
    }).join('')}</div>
    <p class="nota"><b>«Guarda 2»</b> quiere decir terminar la serie cuando sientas que sólo te quedaban 2 repeticiones bien hechas. No hace falta llegar al fallo para crecer.</p>
    <div class="pie-fijo"><a class="btn" href="#/sesion/${idx}">Empezar este entrenamiento</a></div>`;
}

export function abrirCambio(ctx, dia, i, alCambiar) {
  const actual = ejercicioDe(ctx.estado, ctx.datos, dia, i);
  const opciones = sustitutosDe(actual, ctx.datos.ejercicios, ctx.estado.perfil);
  const cuerpo = hoja('Cambiar ejercicio', `
    <p class="nota">Opciones que trabajan lo mismo que <b>${esc(actual.nombre)}</b>. Sirve si la máquina está ocupada o algo te molesta.</p>
    ${opciones.length ? `<div class="lista">${opciones.map((e) => `<button data-id="${esc(e.id)}">${demo(e, 'mini')}<div class="crece"><b>${esc(e.nombre)}</b><small>${esc(NOMBRE_MUSCULO[e.musculo] || '')} · ${esc(e.nivel || '')}</small></div></button>`).join('')}</div>` : '<p class="vacio">No hay otra opción con tu equipo.</p>'}
    ${ctx.estado.cambios[`${dia.clave}:${i}`] ? '<button class="btn sec" data-id="">Volver al original</button>' : ''}`);
  en(cuerpo, 'click', '[data-id]', (e, b) => {
    ctx.guardar((s) => { if (b.dataset.id) s.cambios[`${dia.clave}:${i}`] = b.dataset.id; else delete s.cambios[`${dia.clave}:${i}`]; });
    cerrarHoja();
    aviso('Ejercicio cambiado');
    alCambiar();
  });
}

export default {
  pestana: 'entreno',
  cabecera: (ctx) => (ctx.params[0] != null ? { titulo: 'Entrenamiento', atras: 'entreno' } : { titulo: 'Tu rutina' }),
  render(ctx) {
    if (!ctx.estado.rutina) return '<p class="vacio">Aún no tienes rutina.</p>';
    return ctx.params[0] != null ? fichaDia(ctx, Number(ctx.params[0])) : semana(ctx);
  },
  montar(el, ctx) {
    en(el, 'click', '[data-cambiar]', (e, b) => {
      const dia = ctx.estado.rutina.dias[Number(ctx.params[0])];
      abrirCambio(ctx, dia, Number(b.dataset.cambiar), ctx.refrescar);
    });
    en(el, 'click', '[data-a="rehacer"]', () => {
      const c = hoja('Volver a armar', '<p class="nota">Se arma una rutina nueva con tus respuestas actuales y se borran los cambios de ejercicios que hiciste. Tu historial de pesos se conserva.</p><button class="btn" data-ok>Armar de nuevo</button><a class="btn sec" href="#/cuestionario" data-cerrar>Cambiar mis respuestas</a>');
      en(c, 'click', '[data-ok]', () => {
        ctx.guardar((s) => { s.rutina = generarRutina(s.perfil, ctx.datos.ejercicios, ctx.datos.equipo); s.cambios = {}; });
        cerrarHoja();
        ctx.refrescar();
      });
    });
  },
};
