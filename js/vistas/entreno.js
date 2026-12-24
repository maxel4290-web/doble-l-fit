// Plan de la semana y detalle de cada día.
import { esc, en, ICONO, demo, fotoEn, fotoGrande, hoja, cerrarHoja, NOMBRE_MUSCULO, aviso, ayuda } from '../ui.js';
import { ejercicioDe, siguienteDia, textoPlan, textoDescanso, musculosDia, cuidar, hechasDe } from '../plan.js';
import { sustitutosDe, generarRutina, nombreDia, versionCorta, minutosDe, esTiempo, RANGO_TIEMPO } from '../motor-rutina.js';
import { OBJETIVOS } from '../reglas.js';
import { cuidados } from './listo.js';
import { cuerpo } from '../cuerpo.js';
import { diaNuevo } from './editar.js';
import { textoInvitacion } from './cuestionario.js';

function semana(ctx) {
  const { rutina } = ctx.estado;
  const toca = siguienteDia(ctx.estado);
  const suave = cuidar(ctx.estado.perfil); // sin báscula, medidas ni fotos del cuerpo
  const notas = suave ? rutina.notas.map((n) => n.replace(/ Mide tu cadera[^]*$/, '')) : rutina.notas;
  const vol = Object.entries(rutina.volumen).sort((a, b) => b[1] - a[1]);
  return `
    <div><p class="sec">${esc(OBJETIVOS[rutina.objetivo]?.corto || '')}</p>
    <h2 class="titulo">Tu semana: ${rutina.dias.length} días</h2></div>
    <div class="franjas">${rutina.dias.map((d, i) => `
      <a class="franja ${i === toca ? 'sigue' : ''}" href="#/entreno/${i}">
        ${d.ejercicios.length ? fotoEn(ejercicioDe(ctx.estado, ctx.datos, d, 0).id, i === toca ? 1.15 : 1.75) : `<span class="sin-foto-c">${ICONO.mas}</span>`}
        <div><p>${i === toca ? '<span class="etq blanca">Sigue</span>' : `Día ${i + 1}`}</p><h3>${esc(nombreDia(d))}</h3><small>${musculosDia(ctx.estado, ctx.datos, d).map(esc).join(' · ')}<br>${d.ejercicios.length ? `${d.ejercicios.length} ejercicios · unos ${d.minutos} min` : 'Vacío: toca para agregar ejercicios'}</small></div>
      </a>`).join('')}</div>
    ${rutina.dias.length < 7 ? `<button class="btn sec" data-a="dia-nuevo">${ICONO.mas} Agregar un día mío</button>` : ''}
    ${cuidados(ctx)}
    ${notas.length ? `<details class="tarjeta"><summary><b>Consejos para tu plan</b></summary>${notas.map((n) => `<p class="nota">${esc(n)}</p>`).join('')}</details>` : ''}
    ${rutina.objetivo === 'gluteo' && !suave ? `<details class="tarjeta"><summary><b>¿En cuánto tiempo se nota?</b></summary>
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
    <details class="tarjeta"><summary><b>Por qué este plan</b></summary>
      ${rutina.objetivo === 'gluteo'
        ? `<p class="nota">Series duras por semana en cada músculo. Para el glúteo, a tu nivel, la evidencia apunta a <b>${rutina.rangoVolumen[0]}–${rutina.rangoVolumen[2]}</b>. Al glúteo le sumamos la sentadilla, la búlgara y la abducción, y media serie de la prensa y del peso muerto rumano, porque también lo trabajan (Pelland 2026).</p>`
        : `<p class="nota">Series duras por semana en cada músculo. Para tu objetivo y nivel la evidencia apunta a <b>${rutina.rangoVolumen[0]}–${rutina.rangoVolumen[2]}</b>; brazos, hombro y glúteo llevan menos series directas porque ya trabajan en los ejercicios compuestos.</p>`}
      ${vol.map(([m, n]) => `<div class="barra"><div class="barra-txt"><span>${esc(NOMBRE_MUSCULO[m] || m)}</span><b>${n}<i> series</i></b></div><div class="barra-via"><div class="barra-lleno" style="width:${Math.min(100, (n / rutina.rangoVolumen[2]) * 100)}%"></div></div></div>`).join('')}
      <a class="btn sec fino" href="#/perfil/evidencia">Ver la evidencia</a>
    </details>
    <button class="btn sec" data-a="invitar">${ICONO.compartir} Invitar a alguien con mi plan</button>
    <button class="btn sec" data-a="rehacer">Volver a armar la rutina</button>`;
}

// Qué tanto trabaja cada músculo ese día (media serie cuando sólo ayuda, como cuenta Pelland 2026).
function musculosDeDia(ctx, dia) {
  const v = {};
  dia.ejercicios.forEach((x, i) => {
    const ej = ejercicioDe(ctx.estado, ctx.datos, dia, i);
    v[ej.musculo] = (v[ej.musculo] || 0) + x.series;
    (ej.secundarios || []).forEach((m) => { v[m] = (v[m] || 0) + x.series / 2; });
  });
  const max = Math.max(1, ...Object.values(v));
  return Object.fromEntries(Object.entries(v).map(([m, n]) => [m, n / max]));
}

// Versión corta de hoy: menos ejercicios y menos series, sin tocar tu rutina.
export function abrirCorto(ctx, idx) {
  const dia = ctx.estado.rutina.dias[idx];
  const op = [20, 30, 45].filter((m) => m < dia.minutos - 4).map((m) => {
    const l = versionCorta(dia, m);
    return `<a href="#/sesion/${idx}/${m}"><div class="crece"><b>Tengo ${m} minutos</b><small>${l.length} ejercicios: ${l.map((n, i) => `${esc(ejercicioDe(ctx.estado, ctx.datos, dia, i).nombre)}`).join(', ')}</small></div><span class="fin">${minutosDe({ ejercicios: l.map((series, i) => ({ ...dia.ejercicios[i], series })) })} min</span></a>`;
  });
  hoja('Hoy tengo poco tiempo', `<p class="nota">Se quedan los ejercicios que más rinden, con menos series. Es sólo por hoy y también cuenta.</p><div class="lista">${op.join('')}</div>`);
}

function fichaDia(ctx, idx) {
  const dia = ctx.estado.rutina.dias[idx];
  if (!dia) return '<p class="vacio">Ese día no existe.</p>';
  if (!dia.ejercicios.length) return `<div><p class="sec">Día ${idx + 1}</p><h2 class="titulo">${esc(nombreDia(dia))}</h2></div><p class="vacio">Este día está vacío.</p><a class="btn" href="#/editar/${idx}">Agregar ejercicios</a>`;
  return `
    <section class="encabezado">${fotoGrande(ejercicioDe(ctx.estado, ctx.datos, dia, 0))}<div class="velo"></div>
      <div class="capa fila"><div class="crece"><p class="paso-n">Día ${idx + 1} · unos ${dia.minutos} min</p><h2 class="${nombreDia(dia).length > 24 ? 'largo' : ''}">${esc(nombreDia(dia))}</h2></div>
      ${cuerpo(musculosDeDia(ctx, dia), { clase: 'chico' })}</div></section>
    <div class="botones suelto">${ayuda('series', 'Series y repeticiones')}${ayuda('reserva', '¿Cuándo paro?')}<a class="btn sec fino" href="#/editar/${idx}">${ICONO.editar} Editar</a></div>
    <div class="lista ejercicios">${dia.ejercicios.map((x, i) => {
      const ej = ejercicioDe(ctx.estado, ctx.datos, dia, i);
      return `<div>
        ${demo(ej, 'mini')}
        <a class="crece" href="#/guia/ejercicio/${esc(ej.id)}"><b>${esc(ej.nombre)}</b><small>${textoPlan(esTiempo(ej.id) ? { ...x, reps: RANGO_TIEMPO } : x)}${esTiempo(ej.id) ? ' segundos' : ''}<br>Descansa ${textoDescanso(x.descanso)}</small></a>
        <button class="icono" data-cambiar="${i}" aria-label="Cambiar ${esc(ej.nombre)}">${ICONO.cambiar}</button>
      </div>`;
    }).join('')}</div>
    <p class="nota">¿Una no te acomoda? Toca las flechas y te doy otras que trabajan lo mismo.</p>
    ${dia.minutos > 32 && !ctx.estado.enCurso ? `<button class="btn sec" data-a="corto">${ICONO.reloj} Hoy tengo poco tiempo</button>` : ''}
    <div class="pie-fijo"><a class="btn blanco" href="#/sesion/${idx}">Empezar este entrenamiento</a></div>`;
}

// Manda un link con el mismo plan (objetivo, nivel, días, minutos y lugar). No lleva nombre ni datos personales.
export async function invitar(perfil) {
  const url = `${location.origin}${location.pathname}#/con/${textoInvitacion(perfil)}`;
  const texto = `Voy a entrenar ${perfil.dias} días por semana. ¿Le entras con el mismo plan?`;
  try {
    if (navigator.share) await navigator.share({ title: 'Doble L Fit', text: texto, url });
    else { await navigator.clipboard.writeText(`${texto} ${url}`); aviso('Link copiado: pégalo en un mensaje'); }
  } catch (e) { if (e.name !== 'AbortError') aviso('No se pudo compartir el link'); }
}

export function abrirCambio(ctx, dia, i, alCambiar) {
  const actual = ejercicioDe(ctx.estado, ctx.datos, dia, i);
  const opciones = sustitutosDe(actual, ctx.datos.ejercicios, ctx.estado.perfil);
  const cuerpo = hoja('Cambiar ejercicio', `
    <p class="nota">Opciones que trabajan lo mismo que <b>${esc(actual.nombre)}</b>. Sirve si la máquina está ocupada o algo te molesta.</p>
    ${opciones.length ? `<div class="lista">${opciones.map((e) => `<button data-id="${esc(e.id)}">${demo(e, 'mini')}<div class="crece"><b>${esc(e.nombre)}</b><small>${esc(NOMBRE_MUSCULO[e.musculo] || '')} · ${esc(e.nivel || '')}</small></div></button>`).join('')}</div>` : '<p class="vacio">No hay otra opción con tu equipo.</p>'}
    ${ctx.estado.cambios[`${dia.llave || dia.clave}:${i}`] ? '<button class="btn sec" data-id="">Volver al original</button>' : ''}`);
  en(cuerpo, 'click', '[data-id]', (e, b) => {
    ctx.guardar((s) => { if (b.dataset.id) s.cambios[`${dia.llave || dia.clave}:${i}`] = b.dataset.id; else delete s.cambios[`${dia.llave || dia.clave}:${i}`]; });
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
    en(el, 'click', '[data-a="corto"]', () => abrirCorto(ctx, Number(ctx.params[0])));
    en(el, 'click', '[data-a="dia-nuevo"]', () => diaNuevo(ctx));
    en(el, 'click', '[data-a="invitar"]', () => invitar(ctx.estado.perfil));
    en(el, 'click', '[data-a="rehacer"]', () => {
      const c = hoja('Volver a armar', `<p class="nota">Se arma una rutina nueva con tus respuestas actuales y se borran los cambios y los días que tú editaste. Tu historial de pesos se conserva.${ctx.estado.enCurso ? ' <b>Se descarta el entrenamiento que tienes abierto.</b>' : ''}</p><button class="btn" data-ok>Armar de nuevo</button><a class="btn sec" href="#/cuestionario" data-cerrar>Cambiar mis respuestas</a>`);
      en(c, 'click', '[data-ok]', () => {
        ctx.guardar((s) => { s.rutina = generarRutina(s.perfil, ctx.datos.ejercicios, ctx.datos.equipo); s.cambios = {}; s.enCurso = null; });
        cerrarHoja();
        ctx.refrescar();
      });
    });
  },
};
