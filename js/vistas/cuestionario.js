// Preguntas por bloques cortos: la rutina primero (1 minuto) y la comida sólo cuando la persona entra a Comida.
import { OBJETIVOS, NIVELES, ACTIVIDAD, AVISOS } from '../reglas.js';
import { generarRutina, EQUIPO_SIEMPRE, nombreDia } from '../motor-rutina.js';
import { NO_COME } from '../motor-dieta.js';
import { ALERGIAS, seccionesGustos, sinReconocer } from '../preferencias.js';
import { esc, en, $, aviso, ICONO, hoja, cerrarHoja, fotoEn, fotoGrande } from '../ui.js';
import { hechasDe, anotarPeso } from '../plan.js';
import { importarArchivo, hayDanado } from '../store.js';

const AYUDA_OBJ = {
  musculo: 'Entrenar para crecer y comer un poco más',
  grasa: 'Bajar grasa cuidando tu músculo',
  recomposicion: 'Bajar un poco de grasa sin perder músculo',
  gluteo: 'Más trabajo de glúteo y pierna',
  fuerza: 'Levantar más en los ejercicios básicos',
  salud: 'Moverte más y tener buena condición',
};
const NOMBRE_OBJ = { recomposicion: 'Definir', salud: 'Salud y condición', gluteo: 'Glúteo y pierna' };
const LUGARES = [['gimnasio', 'En un gimnasio', 'Usamos lo normal: máquinas, poleas y mancuernas'], ['casa_mancuernas', 'En casa con mancuernas', 'Mancuernas y, si hay, un banco'], ['sin_equipo', 'En casa sin equipo', 'Sólo tu cuerpo']];
const DIAS = [2, 3, 4, 5, 6];
const MINUTOS = [[30, '30 min'], [45, '45 min'], [60, '1 hora'], [75, '1 h 15'], [90, '1 h 30']];
const EDAD = { id: 'edad', tipo: 'cifra', ph: 'años', min: 18, max: 90, error: 'Doble L Fit es para mayores de 18 años. Revisa la edad.' };

// Cada paso junta una o más partes. «solo»: una sola elección, avanza al tocarla. Lo opcional se puede dejar vacío.
const BLOQUES = {
  entreno: [
    { titulo: '¿Qué quieres lograr?', solo: true, partes: [{ id: 'objetivo', tipo: 'una', opciones: ['musculo', 'grasa', 'recomposicion', 'gluteo', 'fuerza', 'salud'].map((v) => [v, NOMBRE_OBJ[v] || OBJETIVOS[v].nombre, AYUDA_OBJ[v]]) }] },
    { titulo: '¿Cuánto llevas entrenando?', sub: 'Si es tu primera vez, empieza en la primera opción.', solo: true, partes: [{ id: 'nivel', tipo: 'una', opciones: [['principiante', 'Voy empezando', NIVELES.principiante.ayuda], ['intermedio', 'Ya le sé', NIVELES.intermedio.ayuda], ['avanzado', 'Llevo años', NIVELES.avanzado.ayuda]] }] },
    { titulo: '¿Dónde entrenas?', solo: true, partes: [{ id: 'lugar', tipo: 'una', opciones: LUGARES }] },
    { titulo: 'Tu ritmo', sub: 'Elige lo que sí vas a cumplir. Con 3 días bien hechos se progresa.', partes: [
      { id: 'dias', etiqueta: '¿Cuántos días a la semana?', tipo: 'numero', opciones: DIAS, base: 3 },
      { id: 'minutos', etiqueta: '¿Cuánto tiempo cada día?', tipo: 'chips1', opciones: MINUTOS, base: 60 }] },
    { titulo: 'Para cuidarte', sub: 'Marca sólo lo que tengas. Si no hay nada, sigue.', partes: [
      { id: 'molestias', etiqueta: '¿Te molesta alguna zona?', ayuda: 'Quitamos ejercicios que suelen cargarla.', tipo: 'chips', opciones: [['hombro', 'Hombro'], ['rodilla', 'Rodilla'], ['espalda_baja', 'Espalda baja'], ['codo', 'Codo'], ['muneca', 'Muñeca']] },
      { id: 'condiciones', etiqueta: '¿Algo de salud que debamos cuidar?', ayuda: 'Es para darte avisos y no ponerte una dieta que no te convenga. No sale de tu teléfono.', tipo: 'chips', opciones: [['corazon', 'Corazón o presión alta'], ['diabetes', 'Diabetes'], ['embarazo', 'Embarazo o lactancia'], ['lesion', 'Lesión u operación reciente'], ['tca', 'He tenido un trastorno alimentario'], ['otro', 'Otra condición o tomo medicamentos']] }],
    nota: AVISOS.medico },
    { titulo: 'Lo último', partes: [
      { id: 'nombre', etiqueta: '¿Cómo te llamas? (opcional)', tipo: 'texto', ph: 'Tu nombre', auto: 'given-name' },
      { ...EDAD, etiqueta: '¿Cuántos años tienes?', ayuda: 'Con la edad ajustamos los consejos y, si quieres, tu plan de comida.' }] },
  ],
  comida: [
    { titulo: 'Tus medidas', sub: 'Con esto calculamos cuánto te conviene comer. Se queda en tu teléfono.', partes: [
      { id: 'sexo', tipo: 'dos', opciones: [['hombre', 'Hombre'], ['mujer', 'Mujer']], ayuda: 'La fórmula de calorías cambia según el sexo.', error: 'Elige hombre o mujer: la fórmula lo necesita.' },
      { ...EDAD, etiqueta: 'Edad', junto: true },
      { id: 'estatura', etiqueta: 'Estatura', tipo: 'cifra', ph: 'cm', min: 120, max: 230, error: 'Revisa la estatura en centímetros.', junto: true },
      { id: 'peso', etiqueta: 'Peso', tipo: 'cifra', ph: 'kg', min: 35, max: 300, error: 'Revisa el peso en kilos.', junto: true }] },
    { titulo: 'Tu día', partes: [
      { id: 'actividad', etiqueta: 'Fuera del gimnasio, ¿cómo es tu día?', tipo: 'una', opciones: Object.entries(ACTIVIDAD).map(([v, o]) => [v, o.nombre, '']), error: 'Elige cómo es tu día.' },
      { id: 'comidas', etiqueta: '¿Cuántas veces comes al día?', tipo: 'numero', opciones: [3, 4, 5], base: 4 }] },
    { titulo: 'Lo que no comes', sub: 'Marca sólo lo que aplique. No saldrá en tus menús.', partes: [
      { id: 'alergias', etiqueta: '¿Alguna alergia?', tipo: 'chips', opciones: Object.entries(ALERGIAS).map(([v, o]) => [v, o.nombre]), texto: ['alergiaTxt', '¿Otra alergia? Escríbela', 'Ej.: fresa, kiwi, mostaza'] },
      { id: 'noCome', etiqueta: '¿Algo que no comas por gusto o costumbre?', tipo: 'chips', opciones: Object.entries(NO_COME).map(([v, o]) => [v, o.nombre]), texto: ['noGustaTxt', '¿Algo más? Escríbelo', 'Ej.: brócoli, hígado, champiñones'] },
      { id: 'noQuiere', tipo: 'gustos' }],
    nota: 'La app quita los alimentos por su nombre; no puede ver ingredientes ocultos ni trazas. Revisa siempre la etiqueta y, si has tenido una reacción fuerte, sigue lo que te indicó tu médico.' },
    { titulo: 'Presupuesto y suplementos', sub: 'Se cambia cuando quieras.', partes: [
      { id: 'presupuesto', etiqueta: '¿Cuánto quieres gastar a la semana en tu comida?', tipo: 'presupuesto', base: 0 },
      { id: 'suplementos', etiqueta: '¿Tomas algún suplemento?', tipo: 'chips', opciones: [['proteina', 'Proteína en polvo'], ['creatina', 'Creatina'], ['multi', 'Multivitamínico'], ['vitd', 'Vitamina D'], ['omega3', 'Omega-3'], ['cafeina', 'Cafeína o pre-entreno']], texto: ['suplementosTxt', '¿Otro? Escríbelo', 'Ej.: magnesio, hierro, colágeno'] },
      { id: 'medicamento', etiqueta: '¿Tomas un medicamento para bajar de peso?', ayuda: 'Con un GLP-1 (Mounjaro, Ozempic, Wegovy, Saxenda o Rybelsus) cambia tu apetito y ajustamos los consejos. La dosis la decide tu médico.', tipo: 'chips1', opciones: [['no', 'No'], ['glp1', 'Sí, un GLP-1'], ['otro', 'Sí, otro']], base: 'no' }] },
  ],
  equipo: [
    { titulo: '¿Qué hay en tu gimnasio?', sub: 'Viene todo marcado. Toca lo que tu gimnasio NO tiene; tu rutina se arma con lo demás.', partes: [{ id: 'equipo', tipo: 'equipo' }] },
  ],
};
const TITULO = { entreno: 'Mi entrenamiento', comida: 'Mi comida', equipo: 'Mi gimnasio' };
const BOTON = { entreno: 'Ver mi rutina', comida: 'Ver mi plan de comida', equipo: 'Guardar' };
const LISTAS = ['molestias', 'noCome', 'alergias', 'gustos', 'noQuiere', 'suplementos', 'condiciones'];

let bloque = 'entreno';
let paso = 0;
let r = null; // respuestas en curso
let portada = false;
let invitacion = null;
const pasos = () => BLOQUES[bloque];
const FONDO = { objetivo: 'dominada', nivel: 'curl_mancuernas', lugar: 'jalon_al_pecho' }; // foto detrás de las preguntas de una sola respuesta

const GRUPO_EQUIPO = { selectorizada: 'Máquinas de placas', discos: 'Máquinas de discos', poleas: 'Poleas', peso_libre: 'Peso libre', accesorio: 'Bancos y accesorios' };
// Foto de cada equipo: la de un ejercicio que se hace en él (posición 1). Algunos se eligen a mano porque se ve mejor el equipo.
const FOTO_EQUIPO = { smith: 'sentadilla_smith', rack: 'sentadilla_barra', barra_olimpica: 'peso_muerto', mancuernas: 'curl_mancuernas', banco_ajustable: 'press_inclinado_mancuernas', polea_ajustable: 'extension_triceps_polea', barra_dominadas: 'dominada', jalon_polea_alta: 'jalon_al_pecho' };
export const idFotoDe = (e, datos) => [FOTO_EQUIPO[e.id], ...(e.ejercicios || [])].find((x) => x && datos.porId.ejercicio[x]) || '';
const elegible = (datos) => datos.equipo.filter((e) => GRUPO_EQUIPO[e.categoria] && !EQUIPO_SIEMPRE.includes(e.id));

// ---------- Portada ----------
// Los links de TikTok, Instagram y Facebook se abren dentro de su app: ahí no se puede instalar y lo guardado se puede perder.
const dentroDeOtra = () => /musical_ly|bytedance|tiktok|instagram|FBAN|FBAV/i.test(navigator.userAgent);
const enIphone = () => /iPhone|iPad/.test(navigator.userAgent);
export const instalada = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
export const pasosInstalar = () => (enIphone()
  ? '<ol class="pasos"><li>Toca <b>Compartir</b> en Safari (el cuadro con la flecha hacia arriba).</li><li>Elige <b>Agregar a inicio</b>.</li><li>Ábrela desde el ícono.</li></ol>'
  : '<ol class="pasos"><li>Abre el menú del navegador.</li><li>Elige <b>Agregar a pantalla principal</b> o <b>Instalar app</b>.</li><li>Ábrela desde el ícono.</li></ol>');

// Restaurar un respaldo: lo usan la bienvenida y Perfil.
export function escucharRespaldo(el) {
  en(el, 'click', '[data-a="restaurar"]', () => $('[data-archivo]', el).click());
  en(el, 'change', '[data-archivo]', async (e, entrada) => {
    const archivo = entrada.files?.[0];
    entrada.value = '';
    if (!archivo) return;
    try { await importarArchivo(archivo); } catch (error) { aviso(error.message || 'No se pudo leer el respaldo'); return; }
    location.hash = '#/hoy';
    location.reload();
  });
}

function pintarPortada() {
  const i = invitacion;
  return `<div class="portada bienvenida">${fotoGrande({ id: 'remo_sentado_polea', nombre: 'Remo sentado en polea' })}<div class="velo"></div>
    <div class="capa">
      <h2>Tu rutina, en un minuto.</h2>
      <p class="linea">Qué hacer, cómo se hace cada ejercicio y cuándo subir de peso.</p>
      ${i ? `<div class="tarjeta realce"><span class="etq acento">Te invitaron</span><h3>Entrenen con el mismo plan</h3><p class="nota">${esc(NOMBRE_OBJ[i.objetivo] || OBJETIVOS[i.objetivo].nombre)} · ${i.dias} días por semana · ${i.minutos} min. Contesta tres cosas y listo.</p></div>` : ''}
      ${dentroDeOtra() ? `<div class="tarjeta realce"><h3>Primero ábrela en ${enIphone() ? 'Safari' : 'Chrome'}</h3><p class="nota">Aquí adentro tu rutina se puede perder. Toca los tres puntos o el ícono de compartir y elige <b>Abrir en el navegador</b>. Si no aparece, copia el link y pégalo allá.</p><button class="btn" data-a="copiar">Copiar el link</button></div>` : ''}
      ${hayDanado() ? '<p class="cuidado ojo"><span><b>No pudimos leer lo que tenías guardado.</b> Si guardaste una copia, restáurala abajo.</span></p>' : ''}
      <button class="btn ${dentroDeOtra() ? 'sec' : 'blanco'}" data-a="empezar">${dentroDeOtra() ? 'Seguir aquí de todos modos' : i ? 'Aceptar y empezar' : 'Empezar'}</button>
      <button class="enlace" data-a="restaurar">Ya la usaba: restaurar mi respaldo</button><input type="file" accept=".json,application/json" data-archivo hidden>
      <p class="promesa">${ICONO.candado}<span><b>Gratis, sin cuenta y sin correo.</b> Lo que contestas se queda en tu celular. Para mayores de 18. <a class="liga" href="#/privacidad">Privacidad</a></span></p>
      ${instalada() || dentroDeOtra() ? '' : `<details class="tarjeta"><summary><b>Ponla en tu pantalla de inicio</b></summary><p class="nota">Se abre como app. Hazlo antes de empezar: en iPhone, lo que anotes en Safari no se pasa a la app.</p>${pasosInstalar()}</details>`}
    </div></div>`;
}

// ---------- Partes ----------
function pintarParte(p, ctx) {
  const v = r[p.id];
  const cab = `${p.etiqueta && !p.junto ? `<h3 class="pregunta">${esc(p.etiqueta)}</h3>` : ''}${p.ayuda ? `<p class="nota">${esc(p.ayuda)}</p>` : ''}`;
  const boton = (clase, val, dentro, si, varias) => `<button class="${clase}" data-${varias ? 'multi' : 'uno'}="${esc(val)}" data-id="${p.id}" aria-pressed="${Boolean(si)}">${dentro}</button>`;
  const texto = p.texto ? `<label class="campo"><span>${esc(p.texto[1])}</span><input data-texto="${p.texto[0]}" value="${esc(r[p.texto[0]] || '')}" placeholder="${esc(p.texto[2])}" autocomplete="off"></label><p class="nota" data-raras="${p.texto[0]}" role="status">${raras(p.texto[0], ctx)}</p>` : '';
  if (p.tipo === 'una') return `${cab}<div class="opciones">${p.opciones.map(([val, nom, ay]) => boton('opcion', val, `<b>${esc(nom)}</b>${ay ? `<small>${esc(ay)}</small>` : ''}`, v === val)).join('')}</div>`;
  if (p.tipo === 'dos') return `${cab}<div class="opciones dos">${p.opciones.map(([val, nom]) => boton('opcion', val, `<b>${nom}</b>`, v === val)).join('')}</div>`;
  if (p.tipo === 'numero') return `${cab}<div class="opciones fila7" style="grid-template-columns:repeat(${p.opciones.length},1fr)">${p.opciones.map((n) => boton('opcion', n, n, v === n)).join('')}</div>`;
  if (p.tipo === 'chips1') return `${cab}<div class="chips suelto">${p.opciones.map(([val, nom]) => boton('chip', val, esc(nom), v === val)).join('')}</div>`;
  if (p.tipo === 'chips') return `${cab}<div class="chips suelto">${p.opciones.map(([val, nom]) => boton('chip', val, esc(nom), (v || []).includes(val), true)).join('')}</div>${texto}`;
  if (p.tipo === 'texto') return `${cab}<label class="campo"><input data-texto="${p.id}" value="${esc(v || '')}" placeholder="${esc(p.ph)}" maxlength="24" autocomplete="${p.auto || 'off'}" aria-label="${esc(p.etiqueta)}"></label>`;
  if (p.tipo === 'cifra') return `${cab}<label class="campo">${p.junto ? `<span>${esc(p.etiqueta)}</span>` : ''}<input inputmode="${p.id === 'peso' ? 'decimal' : 'numeric'}" data-cifra="${p.id}" value="${v ?? ''}" placeholder="${p.ph}" aria-label="${esc(p.etiqueta)}"></label>`;
  if (p.tipo === 'gustos') {
    const sel = new Set(v || []);
    return `<details class="gusto-sec"><summary><b>Quitar alimentos uno por uno</b><span class="etq" data-cuenta>${sel.size ? `${sel.size} fuera` : 'Opcional'}</span></summary>
      ${seccionesGustos(ctx.datos.alimentos).map((s) => `<p class="sec">${esc(s.nombre)}</p><div class="chips suelto">${s.items.map((x) => boton('chip', x.clave, esc(x.nombre), sel.has(x.clave), true)).join('')}</div>`).join('')}</details>`;
  }
  if (p.tipo === 'presupuesto') {
    const op = [[0, 'Sin límite'], [400, '$400'], [600, '$600'], [800, '$800'], [1000, '$1,000'], [1500, '$1,500'], [2000, '$2,000']];
    return `${cab}<div class="chips suelto">${op.map(([n, tx]) => boton('chip', n, tx, v === n)).join('')}</div>
      <label class="campo"><span>O escribe tu cantidad (pesos por semana)</span><input inputmode="numeric" data-pres-txt value="${v > 0 && !op.some(([n]) => n === v) ? v : ''}" placeholder="Ej.: 900"></label>`;
  }
  const todo = elegible(ctx.datos);
  const tengo = new Set(Array.isArray(r.equipo) ? r.equipo : todo.map((e) => e.id));
  return `<div class="botones"><button class="btn sec fino" data-eq-todo="1" style="flex:1">Marcar todo</button><button class="btn sec fino" data-eq-todo="0" style="flex:1">Quitar todo</button></div>
    ${Object.entries(GRUPO_EQUIPO).map(([cat, nom]) => `<p class="sec">${nom}</p><div class="eq-rejilla">${todo.filter((e) => e.categoria === cat).map((e) => `<button class="eq" data-eq="${esc(e.id)}" aria-pressed="${tengo.has(e.id)}">${fotoEn(idFotoDe(e, ctx.datos), 1)}<span class="eq-ok">${ICONO.check}</span><b>${esc(e.nombre)}</b>${e.como_reconocer ? `<small>${esc(e.como_reconocer)}</small>` : ''}</button>`).join('')}</div>`).join('')}
    <p class="nota">La foto muestra un modelo común; el de tu gimnasio puede verse distinto pero se usa igual.</p>`;
}

function pintar(ctx) {
  const n = pasos().length;
  const p = pasos()[paso];
  const juntos = p.partes.filter((x) => x.junto);
  const partes = p.partes.map((x) => {
    if (!x.junto) return `<div class="parte">${pintarParte(x, ctx)}</div>`;
    return x === juntos[0] ? `<div class="rejilla tres">${juntos.map((y) => pintarParte(y, ctx)).join('')}</div>` : '';
  }).join('');
  const conBoton = !p.solo || r[p.partes[0].id] != null;
  return `${p.solo ? `<div class="fondo-foto">${fotoEn(FONDO[p.partes[0].id], 0.46, 2)}</div>` : ''}${n > 1 ? `<div class="tramos pregunta-n" role="img" aria-label="Pregunta ${paso + 1} de ${n}">${pasos().map((_, i) => `<span class="${i <= paso ? 'va' : ''}"></span>`).join('')}</div>` : ''}
    <div><h2 class="titulo">${esc(p.titulo)}</h2>${p.sub ? `<p class="sub">${esc(p.sub)}</p>` : ''}</div>
    ${partes}
    ${p.nota ? `<p class="nota">${esc(p.nota)}</p>` : ''}
    <div class="pie-fijo"><div class="botones">
      ${paso > 0 ? '<button class="btn sec" data-a="atras" style="flex:0 0 34%">Atrás</button>' : ''}
      ${conBoton ? `<button class="btn blanco" data-a="sigue">${paso === n - 1 ? BOTON[bloque] : 'Continuar'}</button>` : ''}
    </div></div>`;
}

const pasoDe = (id) => pasos().findIndex((p) => p.partes[0].id === id);
function valido() {
  for (const p of pasos()[paso].partes) {
    const v = r[p.id];
    if (['una', 'dos', 'numero', 'chips1'].includes(p.tipo) && v == null) return p.error || 'Elige una opción para seguir.';
    if (p.tipo === 'cifra' && !(v >= p.min && v <= p.max)) return p.error;
    if (p.tipo === 'presupuesto' && v > 0 && v < 150) return 'Revisa la cantidad: es por semana, en pesos.';
    if (p.tipo === 'equipo' && Array.isArray(v) && !v.length) return 'Marca al menos un equipo.';
  }
  return true;
}

// Invitación por link: sólo lleva objetivo, nivel, días, minutos y lugar. Nada personal.
export const textoInvitacion = (p) => [p.objetivo, p.nivel, p.dias, p.minutos, p.lugar].join('.');
export function leerInvitacion(t) {
  const [objetivo, nivel, dias, minutos, lugar] = String(t || '').split('.');
  const bien = Object.hasOwn(OBJETIVOS, objetivo) && Object.hasOwn(NIVELES, nivel) && DIAS.includes(Number(dias)) && MINUTOS.some(([m]) => m === Number(minutos)) && LUGARES.some(([l]) => l === lugar);
  return bien ? { objetivo, dias: Number(dias), minutos: Number(minutos), lugar } : null;
}

// Se dice en el momento qué palabra no se reconoció: con una alergia no se puede callar.
function raras(campo, ctx) {
  if (!['alergiaTxt', 'noGustaTxt'].includes(campo)) return '';
  const l = sinReconocer(r[campo], ctx.datos.alimentos, campo === 'alergiaTxt');
  if (!l.length) return '';
  return `<span class="etq ojo">Ojo</span> No encontré ${l.map((p) => `«${esc(p)}»`).join(', ')} en nuestra lista. Revisa cómo se escribe; si está bien, la app no puede quitarlo por ti: cuídalo tú.`;
}

function terminar(ctx, seguro = false) {
  const perfil = { ...r };
  LISTAS.forEach((k) => { perfil[k] = (perfil[k] || []).filter((x) => x !== 'ninguna'); });
  ['noGustaTxt', 'alergiaTxt', 'suplementosTxt', 'nombre'].forEach((k) => { perfil[k] = String(perfil[k] || '').trim(); });
  if (perfil.lugar !== 'gimnasio') delete perfil.equipo;
  const previo = ctx.estado.perfil;
  const igual = (k) => Boolean(previo) && String([...(previo[k] || ['todo'])].sort()) === String([...(perfil[k] || ['todo'])].sort());
  const cambioPlan = !previo || !ctx.estado.rutina || ['objetivo', 'nivel', 'dias', 'minutos', 'lugar'].some((k) => previo[k] !== perfil[k]) || !igual('molestias') || !igual('equipo');
  // Cambiar el plan arma otra rutina: antes de perder un entrenamiento abierto o los días que editaste, se pregunta.
  const abiertas = hechasDe(ctx.estado.enCurso);
  const propios = (ctx.estado.rutina?.dias || []).filter((d) => d.mio).map(nombreDia);
  if (cambioPlan && !seguro && (abiertas || propios.length)) {
    const c = hoja('Se arma una rutina nueva', `${abiertas ? `<p class="nota"><b>Tienes un entrenamiento a medias con ${abiertas} ${abiertas === 1 ? 'serie' : 'series'}.</b> Si sigues, se descarta.</p>` : ''}${propios.length ? `<p class="nota"><b>Se quitan los días que tú armaste:</b> ${propios.map(esc).join(', ')}.</p>` : ''}<p class="nota">Tu historial se conserva.</p>
      ${abiertas ? `<a class="btn" href="#/sesion/${ctx.estado.enCurso.diaIdx}" data-cerrar>Terminar primero mi entrenamiento</a>` : ''}<button class="btn ${abiertas ? 'peligro' : ''}" data-ok>${abiertas ? 'Descartarlo y armar la nueva' : 'Armar la nueva'}</button><button class="btn sec" data-cerrar>Volver</button>`);
    en(c, 'click', '[data-ok]', () => { cerrarHoja(); terminar(ctx, true); });
    return;
  }
  ctx.guardar((s) => {
    s.perfil = perfil;
    if (cambioPlan) { s.rutina = generarRutina(perfil, ctx.datos.ejercicios, ctx.datos.equipo); s.cambios = {}; s.ajusteKcal = 0; s.enCurso = null; }
    if (bloque === 'comida' && s.pesos[s.pesos.length - 1]?.kg !== perfil.peso) anotarPeso(s, perfil.peso);
  });
  navigator.storage?.persist?.().catch(() => {}); // le pide al navegador no borrar los datos
  const de = bloque;
  const avisar = cambioPlan || (!igual('condiciones') && perfil.condiciones.length > 0);
  r = null;
  $('#aviso')?.classList.remove('ver');
  ctx.ir(de === 'comida' ? 'comida' : avisar ? 'listo' : 'perfil');
}

export default {
  sinNav: true,
  cabecera: (ctx) => (ctx.estado.perfil ? { titulo: TITULO[ctx.params[0]] || TITULO.entreno, sinPerfil: true, atras: ctx.params[0] === 'comida' && !ctx.estado.perfil.actividad ? 'hoy' : 'perfil' } : { titulo: '', sinPerfil: true }),
  render(ctx) {
    const pide = ctx.estado.perfil && Object.hasOwn(BLOQUES, ctx.params[0]) ? ctx.params[0] : 'entreno';
    if (!r || pide !== bloque || ctx.estado.perfil) { // con perfil siempre se empieza de lo guardado
      bloque = pide;
      paso = 0;
      r = { ...Object.fromEntries(LISTAS.map((k) => [k, []])), ...(ctx.estado.perfil || {}) };
      if (bloque === 'comida' && ctx.estado.pesos.length) r.peso = ctx.estado.pesos[ctx.estado.pesos.length - 1].kg;
      pasos().forEach((p) => p.partes.forEach((x) => { if (x.base !== undefined && r[x.id] == null) r[x.id] = x.base; }));
      portada = !ctx.estado.perfil;
      invitacion = portada ? leerInvitacion(ctx.invitado) : null;
    }
    return portada ? pintarPortada() : pintar(ctx);
  },
  montar(el, ctx) {
    const repintar = () => { el.innerHTML = pintar(ctx); window.scrollTo(0, 0); };
    if ($('[data-archivo]', el)) escucharRespaldo(el);
    en(el, 'click', '[data-a="copiar"]', async () => {
      try { await navigator.clipboard.writeText(location.href); aviso('Link copiado: pégalo en tu navegador'); } catch { hoja('Copia este link', `<label class="campo"><input readonly value="${esc(location.href)}" aria-label="Link de la app"></label><p class="nota">Déjalo presionado para copiarlo.</p>`); }
    });
    en(el, 'click', '[data-a="empezar"]', () => {
      portada = false;
      if (invitacion) { Object.assign(r, invitacion); paso = pasoDe('nivel'); }
      repintar();
    });
    en(el, 'click', '[data-uno]', (e, b) => {
      const { id, uno } = b.dataset;
      r[id] = ['dias', 'minutos', 'comidas', 'presupuesto'].includes(id) ? Number(uno) : uno;
      el.querySelectorAll(`[data-uno][data-id="${id}"]`).forEach((x) => x.setAttribute('aria-pressed', x === b));
      if (id === 'presupuesto') $('[data-pres-txt]', el).value = '';
      if (!pasos()[paso].solo) return;
      const aqui = paso;
      setTimeout(() => { if (r && paso === aqui && el.isConnected) { paso = invitacion && paso === pasoDe('nivel') ? pasoDe('molestias') : paso + 1; repintar(); } }, 160); // se alcanza a ver lo elegido
    });
    en(el, 'click', '[data-multi]', (e, b) => {
      const { id, multi } = b.dataset;
      const set = new Set(r[id] || []);
      if (!set.delete(multi)) set.add(multi);
      r[id] = [...set];
      b.setAttribute('aria-pressed', set.has(multi));
      if (id === 'noQuiere') $('[data-cuenta]', el).textContent = set.size ? `${set.size} fuera` : 'Opcional';
    });
    en(el, 'input', '[data-texto]', (e, inp) => { r[inp.dataset.texto] = inp.value; });
    en(el, 'change', '[data-texto]', (e, inp) => { const n = $(`[data-raras="${inp.dataset.texto}"]`, el); if (n) n.innerHTML = raras(inp.dataset.texto, ctx); });
    en(el, 'input', '[data-cifra]', (e, inp) => { r[inp.dataset.cifra] = Number(String(inp.value).replace(',', '.')) || null; });
    en(el, 'input', '[data-pres-txt]', (e, inp) => {
      r.presupuesto = Number(String(inp.value).replace(/[^0-9]/g, '')) || 0;
      el.querySelectorAll('[data-id="presupuesto"]').forEach((x) => x.setAttribute('aria-pressed', false));
    });
    en(el, 'click', '[data-eq]', (e, b) => {
      const set = new Set(Array.isArray(r.equipo) ? r.equipo : elegible(ctx.datos).map((x) => x.id));
      if (!set.delete(b.dataset.eq)) set.add(b.dataset.eq);
      r.equipo = [...set];
      b.setAttribute('aria-pressed', set.has(b.dataset.eq));
    });
    en(el, 'click', '[data-eq-todo]', (e, b) => { r.equipo = b.dataset.eqTodo === '1' ? elegible(ctx.datos).map((x) => x.id) : []; repintar(); });
    en(el, 'click', '[data-a="atras"]', () => { paso -= 1; repintar(); });
    en(el, 'click', '[data-a="sigue"]', () => {
      const ok = valido();
      if (ok !== true) return aviso(ok);
      if (paso < pasos().length - 1) { paso += 1; return repintar(); }
      terminar(ctx);
    });
  },
};
