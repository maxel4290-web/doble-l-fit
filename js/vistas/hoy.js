// Pantalla de inicio: qué toca hoy, tu semana, tu reto y tu comida.
import { esc, en, $, ICONO, barra, fotoGrande, aro, aviso, hoja, cerrarHoja } from '../ui.js';
import { cuidar, siguienteDia, entrenoHoy, dietaActual, dietaLista, totalDia, ejercicioDe } from '../plan.js';
import { tocaDescarga, nombreDia } from '../motor-rutina.js';
import { semanaActual, racha, reto, metaSemana, SEMANAS_RETO, resumenMes, mesAnterior, nombreMes } from '../logros.js';
import { hoy } from '../store.js';
import { instalada, pasosInstalar } from './cuestionario.js';
import { abrirCorto } from './entreno.js';

const saludo = () => { const h = new Date().getHours(); return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'; };

export function tiraSemana(estado) {
  const dias = semanaActual(estado);
  const r = racha(estado);
  return `<div class="semana"><div class="semana-dias">${dias.map((d) => `<span class="${d.hecho ? 'hecho' : ''} ${d.hoy ? 'es-hoy' : ''}">${d.hecho ? ICONO.check : d.letra}</span>`).join('')}</div>
    ${cuidar(estado.perfil) ? '' : `<p class="nota"><b>${dias.filter((d) => d.hecho).length} de ${metaSemana(estado)}</b> esta semana${r > 1 ? ` · <span class="racha">${ICONO.fuego}${r} semanas seguidas</span>` : ''}</p>`}</div>`;
}

export function tarjetaReto(estado) {
  if (cuidar(estado.perfil)) return '';
  const r = reto(estado);
  if (!r.activo) {
    return estado.sinReto ? '' : `<div class="tarjeta reto"><div class="entre"><h3>Reto de arranque</h3><button class="icono" data-a="no-reto" aria-label="Ahora no">${ICONO.cerrar}</button></div>
      <p class="nota">${r.meta} entrenos en ${SEMANAS_RETO} semanas: los ${metaSemana(estado)} días que ya elegiste.</p><button class="btn sec" data-a="reto">Acepto el reto</button></div>`;
  }
  const texto = r.logrado ? 'Reto cumplido. Presúmelo o empieza otro.' : r.vencido ? 'Se acabó el tiempo, pero lo que entrenaste ya es tuyo.' : `Te ${r.quedan === 1 ? 'queda 1 día' : `quedan ${r.quedan} días`}.`;
  return `<div class="tarjeta reto"><div class="fila">${aro(r.hechos / r.meta, `<b>${r.hechos}</b><small>de ${r.meta}</small>`)}
    <div class="crece"><h3>Tu reto de ${SEMANAS_RETO} semanas</h3><p class="nota">${texto}</p>
    <div class="botones"><a class="btn sec fino" href="#/logro/reto">${ICONO.compartir} Compartir</a>${r.logrado || r.vencido ? '<button class="btn sec fino" data-a="reto">Otro reto</button>' : ''}</div></div></div></div>`;
}
export function montarReto(el, ctx) {
  en(el, 'click', '[data-a="reto"]', () => {
    const otro = ctx.estado.reto && entrenoHoy(ctx.estado); // el entreno de hoy ya contó en el reto anterior
    const manana = new Date(Date.now() + (otro ? 864e5 : 0));
    ctx.guardar((s) => { if (reto(s).logrado) s.retosLogrados = (s.retosLogrados || 0) + 1; s.reto = { inicio: hoy(manana), meta: metaSemana(s) * SEMANAS_RETO }; });
    aviso(`Reto aceptado. Empieza ${otro ? 'mañana' : 'hoy'}.`);
    ctx.refrescar();
  });
  en(el, 'click', '[data-a="no-reto"]', () => { ctx.guardar({ sinReto: true }); ctx.refrescar(); });
}

const tarjetaCon = (href, icono, titulo, texto) => `<a class="tarjeta fila" href="${href}"><span class="redondo">${icono}</span><div class="crece"><h3>${titulo}</h3><p class="nota">${texto}</p></div><span class="fin">${ICONO.flecha}</span></a>`;

export default {
  titulo: '',
  render(ctx) {
    const { estado, datos } = ctx;
    const { rutina, perfil } = estado;
    const hecho = entrenoHoy(estado);
    const idx = estado.enCurso ? estado.enCurso.diaIdx : siguienteDia(estado);
    const dia = rutina.dias[idx];
    const semanasPlan = Math.floor(estado.sesiones.filter((s) => s.rutina === rutina.creada).length / Math.max(1, perfil.dias));
    const fecha = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
    const nuevo = !estado.sesiones.length;

    // Portada: la foto del entreno llena la pantalla y lo demás queda abajo, al deslizar.
    const quien = cuidar(perfil) || nuevo ? `${saludo()}${perfil.nombre ? `, ${esc(perfil.nombre)}` : ''}` : `${semanaActual(estado).filter((d) => d.hecho).length} de ${metaSemana(estado)} esta semana`;
    const portada = (i, etq, titulo, texto, botones) => `<section class="portada">${fotoGrande(ejercicioDe(estado, datos, rutina.dias[i], 0))}<div class="velo"></div>
      <div class="capa"><p class="paso-n">${etq}</p><h2 class="${titulo.length > 24 ? 'largo' : ''}">${esc(titulo)}</h2><p class="linea">${texto}</p>${botones}
      <button class="mas-abajo" data-a="abajo">Tu semana y tu comida ${ICONO.bajar}</button></div></section>`;
    let entreno;
    if (hecho && !estado.enCurso) {
      entreno = portada(Math.min(hecho.diaIdx ?? idx, rutina.dias.length - 1), `<span class="palomita">${ICONO.check}</span> Hecho hoy`, hecho.nombre, `${hecho.ejercicios.reduce((n, e) => n + e.series.length, 0)} series en ${hecho.minutos} min. Ahora toca comer bien y descansar.`,
        `<a class="btn blanco" href="#/logro/${estado.sesiones.indexOf(hecho)}">${ICONO.compartir} Compartir</a><div class="dos-enlaces"><a class="enlace" href="#/entreno/${idx}">Ver lo que sigue</a></div>`);
    } else {
      entreno = portada(idx, estado.enCurso ? 'Lo dejaste a medias' : quien, nombreDia(dia), `${estado.enCurso ? estado.enCurso.ejercicios.length : dia.ejercicios.length} ejercicios, unos ${estado.enCurso?.corta || dia.minutos} minutos`,
        `<a class="btn blanco" href="#/sesion/${idx}">${estado.enCurso ? 'Continuar' : 'Empezar'}</a>
        <div class="dos-enlaces"><a class="enlace" href="#/entreno/${idx}">Ver los ejercicios</a>${!estado.enCurso && dia.minutos > 32 ? '<button class="enlace" data-a="corto">Tengo poco tiempo</button>' : ''}</div>`);
    }

    let comida;
    if (!dietaLista(perfil)) {
      comida = tarjetaCon('#/cuestionario/comida', ICONO.comida, 'Arma tu plan de comida', 'En 4 pasos, con comida mexicana y tu presupuesto.');
    } else if (cuidar(perfil)) {
      comida = tarjetaCon('#/comida', ICONO.comida, 'Tu comida de hoy', 'Ideas de platillos y tu lista del súper.');
    } else {
      const d = dietaActual(estado);
      const t = totalDia(estado);
      comida = `<a class="tarjeta" href="#/comida"><div class="entre"><h3>Tu comida de hoy</h3><span class="fin">${ICONO.flecha}</span></div>${barra(t.kcal, d.kcal, 'Calorías', 'kcal')}${barra(t.prot, d.prot, 'Proteína', 'g')}</a>`;
    }

    // Los datos viven sólo en el teléfono: se recuerda guardar una copia cada 30 días.
    const viejo = !estado.respaldo || (Date.now() - new Date(estado.respaldo).getTime()) / 864e5 > 30;
    const copia = estado.sesiones.length >= 5 && viejo ? tarjetaCon('#/perfil', ICONO.candado, 'Guarda una copia', 'Tu historial vive sólo en este teléfono. En Perfil toca «Respaldar mis datos».') : '';
    const comoApp = !instalada() && !estado.sinInstalar && !nuevo ? `<div class="tarjeta fila"><button class="crece izq" data-a="instalar"><h3>Ponla como app</h3><p class="nota">Se abre desde tu pantalla de inicio.</p></button><button class="icono" data-a="no-instalar" aria-label="Quitar este aviso">${ICONO.cerrar}</button></div>` : '';

    // Los primeros días del mes se ofrece el resumen del mes que acabó.
    const pasado = mesAnterior();
    const mesPasado = new Date().getDate() <= 7 && !cuidar(perfil) && resumenMes(estado, pasado, (id) => datos.porId.ejercicio[id]) ? tarjetaCon(`#/logro/mes/${pasado}`, ICONO.compartir, `Tu ${nombreMes(pasado)} en una imagen`, 'Lo que entrenaste, listo para presumir.') : '';

    return `
      ${entreno}
      <div data-abajo><p class="sec">${esc(fecha)}</p><h2 class="titulo">${saludo()}${perfil.nombre ? `, ${esc(perfil.nombre)}` : ''}.</h2></div>
      ${nuevo ? '' : tiraSemana(estado)}
      ${tocaDescarga(semanasPlan) && !hecho ? '<p class="nota"><span class="etq ojo">Semana ligera</span> Llevas varias semanas seguidas. Si te sientes cansado o estancado, esta semana haz la mitad de las series con el mismo peso; si te sientes bien, sigue normal.</p>' : ''}
      ${nuevo && perfil.lugar === 'gimnasio' && perfil.nivel === 'principiante' ? tarjetaCon('#/primer', ICONO.info, 'Tu primer día en el gimnasio', 'Qué llevar, qué hacer al llegar y qué decir.') : ''}
      ${mesPasado}
      ${tarjetaReto(estado)}
      ${comida}${copia}${comoApp}
      <div class="lista">
        <a href="#/guia"><span class="redondo">${ICONO.buscar}</span><div class="crece"><b>¿Cómo se usa esta máquina?</b><small>${datos.ia ? 'Tómale foto o búscala' : 'Encuéntrala en las fotos o por su nombre'}</small></div><span class="fin">${ICONO.flecha}</span></a>
        <a href="#/comida/fuera"><span class="redondo">${ICONO.comida}</span><div class="crece"><b>Voy a comer fuera</b><small>Taquería, fonda, sushi… qué pedir</small></div><span class="fin">${ICONO.flecha}</span></a>
      </div>`;
  },
  montar(el, ctx) {
    montarReto(el, ctx);
    en(el, 'click', '[data-a="abajo"]', () => $('[data-abajo]', el).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }));
    en(el, 'click', '[data-a="corto"]', () => abrirCorto(ctx, siguienteDia(ctx.estado)));
    en(el, 'click', '[data-a="instalar"]', () => hoja('Ponla en tu pantalla de inicio', `<p class="nota">Primero, en Perfil toca «Respaldar mis datos»: en iPhone lo que anotaste en Safari no se pasa solo. Al abrirla como app usa «Restaurar un respaldo».</p>${pasosInstalar()}<a class="btn" href="#/perfil">Ir a Perfil</a>`));
    en(el, 'click', '[data-a="no-instalar"]', () => { ctx.guardar({ sinInstalar: true }); cerrarHoja(); ctx.refrescar(); });
  },
};
