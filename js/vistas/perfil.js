// Tu perfil: resumen de tus respuestas, respaldo de datos y la evidencia detrás del plan.
import { esc, en, ICONO, hoja, cerrarHoja, aviso, num } from '../ui.js';
import { exportar, importar, borrarTodo, hoy } from '../store.js';
import { dietaActual, textoDescanso } from '../plan.js';
import {
  APP, OBJETIVOS, NIVELES, AVISOS, VOLUMEN, PRESCRIPCION, PROGRESION, ENERGIA, PROTEINA, CARDIO,
} from '../reglas.js';

const NOMBRE_LUGAR = { gimnasio: 'Gimnasio', casa_mancuernas: 'Casa con mancuernas', sin_equipo: 'Sin equipo' };
const PCT = (x) => `${Math.round(x * 1000) / 10}`;

function resumen(p) {
  return `
    <div class="tarjeta">
      <p class="sec">Tu perfil</p>
      <h2 class="titulo">${esc(OBJETIVOS[p.objetivo]?.nombre || p.objetivo || '')}</h2>
      <div class="rejilla">
        <div class="dato"><span>Nivel</span><b>${esc(NIVELES[p.nivel]?.nombre || p.nivel || '—')}</b></div>
        <div class="dato"><span>Días por semana</span><b>${esc(p.dias ?? '—')}<i> días</i></b></div>
        <div class="dato"><span>Tiempo por sesión</span><b>${esc(p.minutos ?? '—')}<i> min</i></b></div>
        <div class="dato"><span>Lugar</span><b>${esc(NOMBRE_LUGAR[p.lugar] || p.lugar || '—')}</b></div>
        <div class="dato"><span>Peso</span><b>${esc(p.peso ?? '—')}<i> kg</i></b></div>
        <div class="dato"><span>Estatura</span><b>${esc(p.estatura ?? '—')}<i> cm</i></b></div>
        <div class="dato"><span>Edad</span><b>${esc(p.edad ?? '—')}<i> años</i></b></div>
        <div class="dato"><span>Equipo del gimnasio</span><b>${p.lugar === 'gimnasio' ? (Array.isArray(p.equipo) ? p.equipo.length : 'Todo') : '—'}<i>${Array.isArray(p.equipo) && p.lugar === 'gimnasio' ? ' marcados' : ''}</i></b></div>
        <div class="dato"><span>No como</span><b>${(p.noCome || []).length}<i> cosas</i></b></div>
      </div>
      <a class="btn sec" href="#/cuestionario">Cambiar mis respuestas</a>
    </div>
    <p class="sec">Opciones</p>
    <div class="lista">
      <a href="#/perfil/evidencia"><div class="crece"><b>La evidencia detrás de tu plan</b><small>Por qué el plan hace lo que hace</small></div><span class="fin">${ICONO.flecha}</span></a>
      <button data-a="respaldar"><div class="crece"><b>Respaldar mis datos</b><small>Descarga un archivo con todo</small></div><span class="fin">${ICONO.flecha}</span></button>
      <button data-a="restaurar"><div class="crece"><b>Restaurar un respaldo</b><small>Carga un archivo descargado antes</small></div><span class="fin">${ICONO.flecha}</span></button>
      <a href="#/tratamiento"><div class="crece"><b>Mi tratamiento</b><small>Si tomas un medicamento con receta: dosis, síntomas y resumen para tu médico</small></div><span class="fin">${ICONO.flecha}</span></a>
      <button data-a="borrar"><div class="crece"><b>Borrar todo</b><small>Elimina tus datos de este teléfono</small></div><span class="fin">${ICONO.flecha}</span></button>
    </div>
    <input type="file" accept="application/json,.json" data-archivo hidden>
    <p class="nota">Tus datos viven sólo en este teléfono. Las fotos que tomes se mandan a un servicio de IA sólo para leerlas y no se guardan en la app.</p>
    <p class="nota">${esc(AVISOS.medico)}</p>
    <p class="nota" style="text-align:center">${esc(APP.nombre)} · versión ${esc(APP.version)}</p>`;
}

// Los números se leen de reglas.js y del plan real del usuario, nunca escritos a mano.
function evidencia(ctx) {
  const p = ctx.estado.perfil;
  if (!p) return '<p class="vacio">Aún no tienes perfil.</p>';
  const rutina = ctx.estado.rutina;
  const vol = rutina?.rangoVolumen || VOLUMEN[p.objetivo]?.[p.nivel] || [6, 9, 12];
  const pres = PRESCRIPCION[p.objetivo] || PRESCRIPCION.musculo;
  const extra = p.nivel === 'principiante' ? 1 : 0;
  const dieta = dietaActual(ctx.estado);
  const energia = ENERGIA[dieta.objetivo] || ENERGIA.salud;
  const ajuste = typeof energia.ajuste === 'object' ? (energia.ajuste[p.nivel] ?? 0) : energia.ajuste;
  const cardio = CARDIO[p.objetivo] || CARDIO.salud;
  const bloque = (titulo, cuerpo, fuente) => `
    <div class="tarjeta"><h3>${esc(titulo)}</h3><p class="nota">${cuerpo}</p>${fuente ? `<p class="nota" style="font-size:12px">Fuente: ${esc(fuente)}</p>` : ''}</div>`;

  return `
    <h2 class="titulo">La evidencia detrás de tu plan</h2>
    <p class="sub">Esto es lo que dicen los estudios detrás de cada número que usa tu plan, explicado sin tecnicismos.</p>
    ${bloque('Cuántas series por semana',
      `Tu plan te deja entre <b>${vol[0]} y ${vol[2]} series duras por semana</b> en cada músculo, buscando la meta de ${vol[1]}. «Duras» significa cerca del fallo, no series sueltas de calentamiento. Más series ayudan hasta un punto; después lo que manda es recuperarte bien. Con tus ${p.minutos || 60} minutos por sesión van ${(p.minutos||60) <= 30 ? "3 o 4 ejercicios de 2 series" : (p.minutos||60) <= 45 ? "5 o 6 ejercicios de 2 a 3 series" : "6 a 8 ejercicios de 3 a 4 series"}: pocos ejercicios bien hechos rinden más que muchos a medias.`,
      'Schoenfeld, Ogborn y Krieger 2017 (J Sports Sci); Pelland y cols. 2026 (Sports Med); ACSM 2026; Iversen y cols. 2021 (tiempo por sesión)')}
    ${bloque('Repeticiones y «guardarse repeticiones»',
      `En ejercicios compuestos buscas <b>${pres.compuesto.reps[0]}–${pres.compuesto.reps[1]} repeticiones</b> y en aislamientos <b>${pres.aislamiento.reps[0]}–${pres.aislamiento.reps[1]}</b>. «Guarda ${pres.compuesto.rir + extra}» quiere decir terminar la serie cuando sientes que te quedaban ${pres.compuesto.rir + extra} repeticiones bien hechas${extra ? ' (una más que los avanzados, porque al principio manda la técnica)' : ''}. No hace falta llegar al fallo para progresar.`,
      'Schoenfeld y cols. 2021 (Sports); Robinson y cols. 2024 (Sports Med)')}
    ${bloque('Descansos',
      `Descansas <b>${textoDescanso(pres.compuesto.descanso)}</b> en los básicos y <b>${textoDescanso(pres.aislamiento.descanso)}</b> en aislamientos. Descansar lo suficiente deja que el músculo vuelva a dar casi todo en la siguiente serie; cortarlo de más baja el rendimiento.`,
      'Singer y cols. 2024 (Front Sports Act Living)')}
    ${bloque('Cómo sube el peso (doble progresión)',
      `Primero subes repeticiones con el mismo peso hasta llegar al tope del rango; cuando completas el tope en tus series, subes el peso <b>${PCT(PROGRESION.subirPct[0])}–${PCT(PROGRESION.subirPct[1])} %</b> (lo más cercano posible al salto mínimo de la máquina) y vuelves a empezar abajo. Si dos sesiones seguidas no llegas al mínimo, bajas <b>~${PCT(PROGRESION.bajarPct)} %</b> y reconstruyes con buena técnica.`,
      'ACSM 2009, Progression Models in Resistance Training')}
    ${bloque('Calorías',
      `Tus calorías salen de la fórmula de <b>Mifflin-St Jeor</b>: calcula lo que tu cuerpo gasta en reposo (${num(dieta.tmb)} kcal) según tu peso, estatura, edad y sexo, se multiplica por tu actividad diaria y por lo que aportan tus entrenamientos, y da un mantenimiento de ~${num(dieta.mantenimiento)} kcal. A eso se le suma el ajuste de tu objetivo (<b>${ajuste === 0 ? 'mantenimiento' : `${ajuste > 0 ? '+' : '−'}${PCT(Math.abs(ajuste))} %`}</b>), con un piso mínimo de seguridad. Tu meta actual: <b>${num(dieta.kcal)} kcal al día</b>.`,
      'Mifflin y cols. 1990 (Am J Clin Nutr); Frankenfield y cols. 2005')}
    ${bloque('Proteína',
      `Tu plan marca <b>${num(dieta.prot)} g de proteína al día</b>: ${PCT(PROTEINA[dieta.objetivo])} g por kilo de peso, repartidas en ${dieta.comidas} comidas de ~${num(dieta.protPorComida)} g. Con eso le das al músculo lo que necesita para recuperarse, sobre todo cuando comes con déficit.`,
      'Morton y cols. 2018 (Br J Sports Med); ISSN 2017')}
    ${bloque('Pérdida de grasa sin pasarte',
      `Para bajar grasa el déficit es moderado (<b>~${PCT(Math.abs(ENERGIA.grasa.ajuste))} %</b> bajo tu mantenimiento) y el ritmo buscado es de <b>${PCT(Math.abs(ENERGIA.grasa.ritmoSemanal[1]))}–${PCT(Math.abs(ENERGIA.grasa.ritmoSemanal[0]))} % de tu peso por semana</b>. Bajar más rápido suele costar músculo y es más difícil de sostener.`,
      'Helms y cols. 2014 (JISSN); Murphy y Koehler 2022')}
    ${bloque('Cardio y salud',
      `Además de las pesas, tu plan pide <b>${cardio.minutos} minutos de cardio moderado a la semana</b> y caminar hacia <b>${num(cardio.pasos)} pasos al día</b>. La referencia general de salud son 150 minutos semanales de actividad moderada más pesas al menos 2 días.`,
      'OMS 2020, directrices de actividad física')}
    ${bloque('La foto de tu comida',
      'Cuando tomas foto a un plato, la IA adivina qué hay en él y cuánto pesa. Es una <b>estimación</b>: la misma receta cambia mucho según cocinero y porción. Por eso la app te muestra lo que detectó para que lo confirmes o corrijas antes de guardarlo.')}
    <p class="nota">${esc(AVISOS.medico)}</p>`;
}

export default {
  pestana: 'hoy',
  cabecera: (ctx) => (ctx.params[0] === 'evidencia' ? { titulo: 'La evidencia detrás de tu plan', atras: 'perfil' } : { titulo: 'Tu perfil' }),
  render(ctx) {
    if (ctx.params[0] === 'evidencia') return evidencia(ctx);
    const p = ctx.estado.perfil;
    if (!p) return '<p class="vacio">Aún no tienes perfil.</p>';
    return resumen(p);
  },
  montar(el, ctx) {
    en(el, 'click', '[data-a="respaldar"]', () => {
      const blob = new Blob([exportar()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `forja-respaldo-${hoy()}.json`;
      document.body.append(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      aviso('Respaldo descargado');
    });
    en(el, 'click', '[data-a="restaurar"]', () => {
      const entrada = el.querySelector('[data-archivo]');
      if (entrada) entrada.click();
    });
    en(el, 'change', '[data-archivo]', (e, entrada) => {
      const archivo = entrada.files && entrada.files[0];
      if (!archivo) return;
      const lector = new FileReader();
      lector.onload = () => {
        try {
          importar(String(lector.result));
          aviso('Respaldo restaurado');
          location.reload();
        } catch (error) {
          aviso(error.message || 'No se pudo leer el respaldo');
        }
      };
      lector.onerror = () => aviso('No se pudo leer el archivo');
      lector.readAsText(archivo);
    });
    en(el, 'click', '[data-a="borrar"]', () => {
      const c = hoja('Borrar todo', `
        <p class="nota">Se borran de este teléfono tu perfil, tu rutina, tu historial, tus pesos y tu diario. No se puede deshacer.</p>
        <button class="btn peligro" data-ok>Borrar mis datos</button>
        <button class="btn sec" data-cerrar>Cancelar</button>`);
      en(c, 'click', '[data-ok]', () => {
        borrarTodo();
        cerrarHoja();
        location.hash = '#/cuestionario';
        location.reload();
      });
    });
  },
};
