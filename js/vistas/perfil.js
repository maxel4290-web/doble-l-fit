// Tu perfil: resumen de tus respuestas, respaldo de datos y la evidencia detrás del plan.
import { esc, en, ICONO, hoja, cerrarHoja, aviso, num, fecha } from '../ui.js';
import { exportar, borrarTodo, hoy } from '../store.js';
import { dietaActual, dietaLista, textoDescanso, cuidar } from '../plan.js';
import { invitar } from './entreno.js';
import { escucharRespaldo } from './cuestionario.js';
import { esTiempo } from '../motor-rutina.js';
import { mostrar, unidad } from '../unidades.js';
import {
  APP, OBJETIVOS, NIVELES, AVISOS, VOLUMEN, PRESCRIPCION, PROGRESION, ENERGIA, PROTEINA, CARDIO, GLP1,
} from '../reglas.js';

const NOMBRE_LUGAR = { gimnasio: 'Gimnasio', casa_mancuernas: 'Casa con mancuernas', sin_equipo: 'Sin equipo' };
const PCT = (x) => `${Math.round(x * 1000) / 10}`;

function resumen(p, estado, ia) {
  const fila = (href, titulo, texto) => `<a href="${href}"><div class="crece"><b>${titulo}</b><small>${texto}</small></div><span class="fin">${ICONO.flecha}</span></a>`;
  const boton = (a, titulo, texto) => `<button data-a="${a}"><div class="crece"><b>${titulo}</b><small>${texto}</small></div><span class="fin">${ICONO.flecha}</span></button>`;
  const seg = (campo, opciones, actual) => `<div class="seg chico" role="group">${opciones.map(([v, t]) => `<button data-poner="${campo}" data-valor="${v}" aria-pressed="${v === actual}">${t}</button>`).join('')}</div>`;
  return `
    <div><h2 class="titulo">${esc(p.nombre || 'Tu perfil')}</h2><p class="sub">${esc(OBJETIVOS[p.objetivo]?.nombre || '')} · ${esc(NIVELES[p.nivel]?.nombre || '')}</p></div>
    <p class="sec">Mis respuestas</p>
    <div class="lista">
      ${fila('#/cuestionario/entreno', 'Mi entrenamiento', `${esc(p.dias)} días · ${esc(p.minutos)} min · ${esc(NOMBRE_LUGAR[p.lugar] || '')}`)}
      ${p.lugar === 'gimnasio' ? fila('#/cuestionario/equipo', 'Lo que hay en mi gimnasio', Array.isArray(p.equipo) ? `${p.equipo.length} equipos marcados` : 'Todo marcado. Quita lo que no haya') : ''}
      ${fila('#/cuestionario/comida', 'Mi comida', dietaLista(p) ? `${cuidar(p) ? '' : `${esc(p.peso)} kg · ${esc(p.estatura)} cm · `}${esc(p.comidas)} comidas al día` : 'Contéstalo para armar tu plan de comida')}
    </div>
    <p class="sec">Ajustes</p>
    <div class="lista">
      <div><div class="crece"><b>Peso de las pesas</b><small>Como venga en tu gimnasio</small></div>${seg('unidad', [['kg', 'Kilos'], ['lb', 'Libras']], estado.unidad || 'kg')}</div>
      <div><div class="crece"><b>Sonido del descanso</b><small>Avisa cuando toca la otra serie</small></div>${seg('sonido', [['si', 'Sí'], ['no', 'No']], estado.sonido === false ? 'no' : 'si')}</div>
    </div>
    <p class="sec">Compartir</p>
    <div class="lista">${boton('invitar', 'Invitar a alguien con mi plan', 'Manda un link; no lleva tus datos')}</div>
    <p class="sec">Mis datos</p>
    <div class="lista">
      ${boton('respaldar', 'Respaldar mis datos', estado.respaldo ? `Última copia: ${fecha(estado.respaldo)}` : 'Guarda un archivo con todo tu historial')}
      ${boton('csv', 'Bajar mi historial para Excel', 'Todas tus series con fecha, peso y repeticiones')}
      ${boton('restaurar', 'Restaurar un respaldo', 'Carga un archivo guardado antes')}
      ${boton('borrar', 'Borrar todo', 'Elimina tus datos de este teléfono')}
    </div>
    <input type="file" accept="application/json,.json" data-archivo hidden>
    <p class="cuidado">${ICONO.candado}<span><b>Tus datos viven sólo en este teléfono.</b> No hay cuenta y no los vemos.${ia ? ' Sólo las fotos de comida, alacena o máquina que tomes se mandan a un servicio de inteligencia artificial para reconocerlas.' : ''} Si lo pierdes o borras el navegador se van: guarda una copia de vez en cuando.</span></p>
    <p class="sec">Más</p>
    <div class="lista">
      ${fila('#/perfil/evidencia', 'La evidencia detrás de tu plan', 'De qué estudios sale cada número')}
      ${fila('#/privacidad', 'Privacidad y uso', 'Qué se guarda, dónde y para quién es la app')}
      ${fila('#/tratamiento', 'Mi tratamiento', 'Si tomas un medicamento con receta: dosis, síntomas y resumen para tu médico')}
    </div>
    <p class="nota">${esc(AVISOS.medico)}</p>
    <p class="nota centro">${esc(APP.nombre)} · versión ${esc(APP.version)}</p>`;
}

// Los números se leen de reglas.js y del plan real del usuario, nunca escritos a mano.
function evidencia(ctx) {
  const p = ctx.estado.perfil;
  if (!p) return '<p class="vacio">Aún no tienes perfil.</p>';
  const rutina = ctx.estado.rutina;
  const vol = rutina?.rangoVolumen || VOLUMEN[p.objetivo]?.[p.nivel] || [6, 9, 12];
  const pres = PRESCRIPCION[p.objetivo] || PRESCRIPCION.musculo;
  const extra = p.nivel === 'principiante' ? 1 : 0;
  const conDieta = dietaLista(p) && !cuidar(p); // a quien marcó trastorno alimentario no se le enseñan calorías ni metas de peso
  const dieta = conDieta ? dietaActual(ctx.estado) : { objetivo: p.objetivo };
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
    ${!conDieta ? '' : bloque('Calorías',
      `Tus calorías salen de la fórmula de <b>Mifflin-St Jeor</b>: calcula lo que tu cuerpo gasta en reposo (${num(dieta.tmb)} kcal) según tu peso, estatura, edad y sexo, se multiplica por tu actividad diaria y por lo que aportan tus entrenamientos, y da un mantenimiento de ~${num(dieta.mantenimiento)} kcal. A eso se le suma el ajuste de tu objetivo (<b>${ajuste === 0 ? 'mantenimiento' : `${ajuste > 0 ? '+' : '−'}${PCT(Math.abs(ajuste))} %`}</b>), con un piso mínimo de seguridad. Tu meta actual: <b>${num(dieta.kcal)} kcal al día</b>.`,
      'Mifflin y cols. 1990 (Am J Clin Nutr); Frankenfield y cols. 2005')}
    ${!conDieta ? '' : bloque('Proteína',
      `Tu plan marca <b>${num(dieta.prot)} g de proteína al día</b>: ${p.medicamento === 'glp1' ? GLP1.protGkg : PROTEINA[dieta.objetivo]} g por kilo de peso, repartidas en ${dieta.comidas} comidas de ~${num(dieta.protPorComida)} g. Con eso le das al músculo lo que necesita para recuperarse, sobre todo cuando comes con déficit.`,
      'Morton y cols. 2018 (Br J Sports Med); ISSN 2017')}
    ${cuidar(p) ? '' : bloque('Pérdida de grasa sin pasarte',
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
  pestana: 'ninguna',
  cabecera: (ctx) => (ctx.params[0] === 'evidencia' ? { titulo: 'La evidencia detrás de tu plan', atras: 'perfil' } : { titulo: '', atras: 'hoy', sinPerfil: true }),
  render(ctx) {
    if (ctx.params[0] === 'evidencia') return evidencia(ctx);
    const p = ctx.estado.perfil;
    if (!p) return '<p class="vacio">Aún no tienes perfil.</p>';
    return resumen(p, ctx.estado, ctx.datos.ia);
  },
  montar(el, ctx) {
    en(el, 'click', '[data-a="invitar"]', () => invitar(ctx.estado.perfil));
    en(el, 'click', '[data-poner]', (e, b) => { ctx.guardar({ [b.dataset.poner]: b.dataset.poner === 'sonido' ? b.dataset.valor === 'si' : b.dataset.valor }); b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    const bajar = (contenido, tipo, nombre) => {
      const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
      const a = document.createElement('a');
      a.href = url;
      a.download = nombre;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    };
    en(el, 'click', '[data-a="csv"]', () => {
      if (!ctx.estado.sesiones.length) return aviso('Todavía no tienes entrenamientos');
      const c = (v) => { const t = String(v); return `"${/^[=+\-@]/.test(t) ? "'" : ''}${t.replace(/"/g, '""')}"`; };
      const filas = ctx.estado.sesiones.flatMap((s) => s.ejercicios.flatMap((e) => e.series.map((x, i) => [s.fecha, c(s.nombre), c(ctx.datos.porId.ejercicio[e.id]?.nombre || e.id), i + 1, ...(esTiempo(e.id) ? ['', '', x.reps] : [mostrar(x.kg), x.reps, ''])].join(','))));
      bajar(`\ufeffFecha,Entrenamiento,Ejercicio,Serie,Peso (${unidad()}),Repeticiones,Segundos\r\n${filas.join('\r\n')}`, 'text/csv;charset=utf-8', `doble-l-fit-historial-${hoy()}.csv`);
      aviso('Historial guardado en tus archivos');
    });
    en(el, 'click', '[data-a="respaldar"]', () => {
      bajar(exportar(), 'application/json', `doble-l-fit-respaldo-${hoy()}.json`);
      ctx.guardar({ respaldo: hoy() });
      aviso('Copia guardada en tus archivos');
    });
    escucharRespaldo(el);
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
