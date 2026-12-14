// Cuestionario inicial: de aquí salen la rutina y la dieta.
import { OBJETIVOS, NIVELES, ACTIVIDAD, AVISOS } from '../reglas.js';
import { generarRutina, EQUIPO_SIEMPRE } from '../motor-rutina.js';
import { NO_COME } from '../motor-dieta.js';
import { ALERGIAS, seccionesGustos } from '../preferencias.js';
import { esc, en, $, aviso, ICONO } from '../ui.js';
import { hoy } from '../store.js';

const PASOS = [
  { id: 'objetivo', titulo: '¿Qué quieres lograr?', sub: 'De esto depende cuánto entrenas y cuánto comes.', tipo: 'una', opciones: Object.entries(OBJETIVOS).map(([v, o]) => [v, o.nombre, AYUDA_OBJ(v)]) },
  { id: 'nivel', titulo: '¿Cuánto llevas entrenando?', sub: 'Sé honesto: empezar de más sólo retrasa.', tipo: 'una', opciones: Object.entries(NIVELES).map(([v, o]) => [v, o.nombre, o.ayuda]) },
  { id: 'dias', titulo: '¿Cuántos días a la semana puedes ir?', sub: 'Elige los que sí vas a cumplir. Con 3 bien hechos se progresa.', tipo: 'numero', opciones: [2, 3, 4, 5, 6] },
  { id: 'minutos', titulo: '¿Cuánto tiempo tienes por sesión?', sub: 'Contando el calentamiento.', tipo: 'una', opciones: [[30, '30 minutos', 'Lo esencial'], [45, '45 minutos', ''], [60, '1 hora', 'Lo más común'], [75, '1 hora 15', ''], [90, '1 hora y media', '']] },
  { id: 'lugar', titulo: '¿Dónde entrenas?', sub: '', tipo: 'una', opciones: [['gimnasio', 'Gimnasio', 'Máquinas, barras y mancuernas'], ['casa_mancuernas', 'Casa con mancuernas', 'Mancuernas y, si hay, un banco'], ['sin_equipo', 'Sin equipo', 'Sólo tu cuerpo']] },
  { id: 'equipo', titulo: '¿Qué hay en tu gimnasio?', sub: 'Viene todo marcado. Toca la foto de lo que tu gimnasio NO tiene para quitarlo. La rutina sólo usará lo que sí hay.', tipo: 'equipo', soloSi: (x) => x.lugar === 'gimnasio' },
  { id: 'molestias', titulo: '¿Alguna zona te molesta?', sub: 'Evitamos ejercicios que suelen cargarla.', tipo: 'varias', opciones: [['ninguna', 'Ninguna'], ['hombro', 'Hombro'], ['rodilla', 'Rodilla'], ['espalda_baja', 'Espalda baja'], ['codo', 'Codo'], ['muneca', 'Muñeca']] },
  { id: 'cuerpo', titulo: 'Tus datos', sub: 'Para calcular tus calorías y tu proteína. Se quedan en tu teléfono.', tipo: 'datos' },
  { id: 'actividad', titulo: 'Fuera del gimnasio, ¿cómo es tu día?', sub: '', tipo: 'una', opciones: Object.entries(ACTIVIDAD).map(([v, o]) => [v, o.nombre, '']) },
  { id: 'comidas', titulo: '¿Cuántas veces comes al día?', sub: 'Contando colaciones. Repartimos tus calorías y tu proteína en esas comidas.', tipo: 'numero', opciones: [3, 4, 5] },
  { id: 'noCome', titulo: '¿Hay algo que no comes?', sub: 'Por gusto o costumbre. No saldrá en tus menús.', tipo: 'varias', opciones: [['ninguna', 'Como de todo'], ...Object.entries(NO_COME).map(([v, o]) => [v, o.nombre])], texto: { id: 'noGustaTxt', etiqueta: '¿Algo más que no te guste? Escríbelo', ph: 'Ej.: brócoli, hígado, champiñones' } },
  { id: 'alergias', titulo: '¿Eres alérgico a algún alimento?', sub: 'Lo quitamos de todo: menús, súper y comer fuera.', tipo: 'varias', opciones: [['ninguna', 'No tengo alergias'], ...Object.entries(ALERGIAS).map(([v, o]) => [v, o.nombre])], texto: { id: 'alergiaTxt', etiqueta: '¿Otra alergia? Escríbela', ph: 'Ej.: fresa, kiwi, mostaza' }, nota: 'La app quita los alimentos por su nombre; no puede ver ingredientes ocultos ni trazas. Revisa siempre la etiqueta y, si has tenido una reacción fuerte, sigue lo que te indicó tu médico.' },
  { id: 'noQuiere', titulo: 'Marca lo que no te gustaría en tu dieta', sub: 'Abre cada sección y marca lo que no quieres comer. Todo lo que no marques puede salir en tu plan.', tipo: 'gustos', opciones: [['ninguna', 'Me gusta todo']] },
  { id: 'medicamento', titulo: '¿Tomas algún medicamento para bajar de peso?', sub: 'Si estás en tratamiento con GLP-1, tu apetito cambia y ajustamos tus comidas y consejos.', tipo: 'una', opciones: [['no', 'No', ''], ['glp1', 'Sí, un GLP-1', 'Mounjaro, Ozempic, Wegovy, Saxenda o Rybelsus (tirzepatida, semaglutida o liraglutida)'], ['otro', 'Sí, otro medicamento', 'La dosis y los cambios los decide tu médico']] },
  { id: 'suplementos', titulo: '¿Tomas algún suplemento o vitamina?', sub: 'Lo tomamos en cuenta en tu plan y te recordamos cómo tomarlo.', tipo: 'varias', opciones: [['ninguna', 'Ninguno'], ['proteina', 'Proteína en polvo'], ['creatina', 'Creatina'], ['multi', 'Multivitamínico'], ['vitd', 'Vitamina D'], ['omega3', 'Omega-3'], ['cafeina', 'Cafeína o pre-entreno']], texto: { id: 'suplementosTxt', etiqueta: '¿Otro? Escríbelo', ph: 'Ej.: magnesio, hierro, colágeno' } },
  { id: 'presupuesto', titulo: '¿Cuánto quieres gastar a la semana en tu comida?', sub: 'Sólo lo del súper o el mercado para tu plan. Lo armamos para que te alcance.', tipo: 'presupuesto' },
  { id: 'condiciones', titulo: 'Tu salud', sub: 'Marca lo que aplique. Si marcas algo, la app te da referencias y te pide revisarlas con tu médico.', tipo: 'varias', opciones: [['ninguna', 'Ninguna'], ['corazon', 'Problema del corazón o presión alta'], ['diabetes', 'Diabetes'], ['embarazo', 'Embarazo o lactancia'], ['lesion', 'Lesión u operación reciente'], ['tca', 'Antecedente de trastorno alimentario'], ['otro', 'Otra condición o tomo medicamentos']] },
];

function AYUDA_OBJ(v) {
  return {
    musculo: 'Más volumen de entrenamiento y comer un poco arriba de tu gasto',
    grasa: 'Déficit moderado, proteína alta y pesas para conservar el músculo',
    fuerza: 'Pocas repeticiones pesadas en los básicos, descansos largos',
    recomposicion: 'Déficit pequeño con proteína alta: verte más marcado sin perder fuerza',
    salud: 'Lo que recomienda la OMS: pesas y cardio en dosis razonables',
    gluteo: 'Rutina enfocada en glúteo y piernas, con algo de tren superior. Comes un poco arriba de tu gasto',
  }[v];
}

let paso = 0;
let r = null;
const pasos = () => PASOS.filter((p) => !p.soloSi || p.soloSi(r));
const GRUPO_EQUIPO = { selectorizada: 'Máquinas de placas', discos: 'Máquinas de discos', poleas: 'Poleas', peso_libre: 'Peso libre', accesorio: 'Bancos y accesorios' };
// Foto de cada equipo: la de un ejercicio que se hace en él (posición 1). Algunos se eligen a mano porque se ve mejor el equipo.
const FOTO_EQUIPO = { smith: 'sentadilla_smith', rack: 'sentadilla_barra', barra_olimpica: 'peso_muerto', mancuernas: 'curl_mancuernas', banco_ajustable: 'press_inclinado_mancuernas', polea_ajustable: 'extension_triceps_polea', barra_dominadas: 'dominada', jalon_polea_alta: 'jalon_al_pecho' };
const fotoDe = (e, datos) => {
  const id = [FOTO_EQUIPO[e.id], ...(e.ejercicios || [])].find((x) => x && datos.porId.ejercicio[x]);
  return id ? `img/ejercicios/${id}-1.webp` : '';
};
const elegible = (datos) => datos.equipo.filter((e) => GRUPO_EQUIPO[e.categoria] && !EQUIPO_SIEMPRE.includes(e.id));

function pintar(ctx) {
  const lista = pasos();
  const p = lista[paso];
  const v = r[p.id];
  let cuerpo = '';
  if (p.tipo === 'una') {
    cuerpo = `<div class="opciones">${p.opciones.map(([val, nom, ayuda]) => `<button class="opcion" data-val="${esc(val)}" aria-pressed="${String(v) === String(val)}"><b>${esc(nom)}</b>${ayuda ? `<small>${esc(ayuda)}</small>` : ''}</button>`).join('')}</div>`;
  } else if (p.tipo === 'numero') {
    cuerpo = `<div class="opciones fila7">${p.opciones.map((n) => `<button class="opcion" data-val="${n}" aria-pressed="${v === n}">${n}</button>`).join('')}</div>`;
  } else if (p.tipo === 'equipo') {
    const todo = elegible(ctx.datos);
    const tengo = new Set(Array.isArray(r.equipo) ? r.equipo : todo.map((e) => e.id));
    cuerpo = `<div class="botones"><button class="btn sec fino" data-eq-todo="1" style="flex:1">Marcar todo</button><button class="btn sec fino" data-eq-todo="0" style="flex:1">Quitar todo</button></div>
      ${Object.entries(GRUPO_EQUIPO).map(([cat, nom]) => `<p class="sec">${nom}</p><div class="eq-rejilla">${todo.filter((e) => e.categoria === cat).map((e) => `<button class="eq" data-eq="${esc(e.id)}" aria-pressed="${tengo.has(e.id)}">${fotoDe(e, ctx.datos) ? `<img src="${fotoDe(e, ctx.datos)}" alt="" loading="lazy">` : ''}<span class="eq-ok">${ICONO.check}</span><b>${esc(e.nombre)}</b>${e.como_reconocer ? `<small>${esc(e.como_reconocer)}</small>` : ''}</button>`).join('')}</div>`).join('')}
      <p class="nota">La foto muestra un modelo común; el de tu gimnasio puede verse distinto pero se usa igual. Esta lista se cambia después en tu perfil.</p>`;
  } else if (p.tipo === 'gustos') {
    const sel = new Set(v || []);
    cuerpo = `<div class="chips" style="flex-wrap:wrap;overflow:visible"><button class="chip" data-multi="ninguna" aria-pressed="${sel.has('ninguna')}">${esc(p.opciones[0][1])}</button></div>
      ${seccionesGustos(ctx.datos.alimentos).map((s, i) => { const n = s.items.filter((x) => sel.has(x.clave)).length; return `<details class="gusto-sec" ${i === 0 ? 'open' : ''}><summary><b>${esc(s.nombre)}</b><span class="etq" data-cuenta>${n ? `${n} ✓` : s.items.length}</span></summary>
        <div class="chips" style="flex-wrap:wrap;overflow:visible">${s.items.map((x) => `<button class="chip" data-multi="${esc(x.clave)}" aria-pressed="${sel.has(x.clave)}">${esc(x.nombre)}</button>`).join('')}</div></details>`; }).join('')}`;
  } else if (p.tipo === 'presupuesto') {
    const op = [[0, 'Sin límite'], [400, '$400'], [600, '$600'], [800, '$800'], [1000, '$1,000'], [1500, '$1,500'], [2000, '$2,000']];
    cuerpo = `<div class="chips" style="flex-wrap:wrap;overflow:visible">${op.map(([n, tx]) => `<button class="chip" data-pres="${n}" aria-pressed="${v === n}">${tx}</button>`).join('')}</div>
      <label class="campo"><span>O escribe tu cantidad (pesos por semana)</span><input inputmode="numeric" data-pres-txt value="${v > 0 && !op.some(([n]) => n === v) ? v : ''}" placeholder="Ej.: 900"></label>
      <p class="nota">Con los precios que juntamos te decimos cuánto cuesta tu semana y, si no alcanza, cambiamos lo caro por opciones más baratas. Se cambia cuando quieras en Comida.</p>`;
  } else if (p.tipo === 'varias' && p.chips) {
    cuerpo = `<div class="chips" style="flex-wrap:wrap;overflow:visible">${p.opciones.map(([val, nom]) => `<button class="chip" data-multi="${esc(val)}" aria-pressed="${(v || []).includes(val)}">${esc(nom)}</button>`).join('')}</div>`;
  } else if (p.tipo === 'varias') {
    cuerpo = `<div class="opciones">${p.opciones.map(([val, nom]) => `<button class="opcion" data-multi="${esc(val)}" aria-pressed="${(v || []).includes(val)}"><b>${esc(nom)}</b></button>`).join('')}</div>`;
  } else {
    cuerpo = `<div class="opciones dos">${[['hombre', 'Hombre'], ['mujer', 'Mujer']].map(([val, nom]) => `<button class="opcion" data-sexo="${val}" aria-pressed="${r.sexo === val}"><b>${nom}</b></button>`).join('')}</div>
      <div class="rejilla tres">
        <label class="campo"><span>Edad</span><input inputmode="numeric" data-campo="edad" value="${r.edad ?? ''}" placeholder="años"></label>
        <label class="campo"><span>Estatura</span><input inputmode="numeric" data-campo="estatura" value="${r.estatura ?? ''}" placeholder="cm"></label>
        <label class="campo"><span>Peso</span><input inputmode="decimal" data-campo="peso" value="${r.peso ?? ''}" placeholder="kg"></label>
      </div>
      <p class="nota">Para las calorías se usa una fórmula distinta según el sexo.</p>`;
  }
  const ultimo = paso === lista.length - 1;
  return `<div class="avance"><div style="width:${((paso + 1) / lista.length) * 100}%"></div></div>
    <p class="sec">Paso ${paso + 1} de ${lista.length}</p>
    <h2 class="titulo">${esc(p.titulo)}</h2>
    ${p.sub ? `<p class="sub">${esc(p.sub)}</p>` : ''}
    ${cuerpo}
    ${p.texto ? `<label class="campo"><span>${esc(p.texto.etiqueta)}</span><input data-texto="${p.texto.id}" value="${esc(r[p.texto.id] || '')}" placeholder="${esc(p.texto.ph)}" autocomplete="off"></label>` : ''}
    ${p.nota ? `<p class="nota">${esc(p.nota)}</p>` : ''}
    ${ultimo ? `<p class="nota">${esc(AVISOS.medico)}</p>` : ''}
    <div class="pie-fijo"><div class="botones">
      ${paso > 0 ? '<button class="btn sec" data-a="atras" style="flex:0 0 34%">Atrás</button>' : ''}
      <button class="btn" data-a="sigue">${ultimo ? 'Armar mi plan' : 'Continuar'}</button>
    </div></div>`;
}

function valido() {
  const p = pasos()[paso];
  if (p.tipo === 'varias' || p.tipo === 'gustos') return (r[p.id] || []).length || (p.texto && String(r[p.texto.id] || '').trim()) ? true : 'Elige al menos una opción (o «' + p.opciones[0][1] + '»).';
  if (p.tipo === 'presupuesto') {
    if (r.presupuesto == null) return 'Elige una cantidad o «Sin límite».';
    return r.presupuesto > 0 && r.presupuesto < 150 ? 'Revisa la cantidad: es por semana, en pesos.' : true;
  }
  if (p.tipo === 'equipo') return (r.equipo || [1]).length ? true : 'Marca al menos un equipo.';
  if (p.tipo === 'datos') {
    const { edad, estatura, peso, sexo } = r;
    if (!sexo) return 'Elige una opción.';
    if (!(edad >= 14 && edad <= 90)) return 'Revisa la edad (de 14 a 90 años).';
    if (!(estatura >= 120 && estatura <= 230)) return 'Revisa la estatura en centímetros.';
    if (!(peso >= 35 && peso <= 300)) return 'Revisa el peso en kilos.';
    return true;
  }
  return r[p.id] != null ? true : 'Elige una opción para seguir.';
}

export default {
  sinNav: true,
  cabecera: (ctx) => ({ titulo: ctx.estado.perfil ? 'Editar mi plan' : 'Empecemos', sinPerfil: true, atras: ctx.estado.perfil ? 'perfil' : null }),
  render(ctx) {
    if (!r) {
      const previo = ctx.estado.perfil;
      r = { molestias: [], condiciones: [], noCome: [], alergias: [], gustos: [], noQuiere: [], suplementos: [], comidas: 4, ...(previo || {}) };
      // Quien ya contestó y dejó vacío, lo ve como «Ninguna».
      const TXT = { noCome: 'noGustaTxt', alergias: 'alergiaTxt', suplementos: 'suplementosTxt' };
      if (previo) ['molestias', 'noCome', 'alergias', 'gustos', 'noQuiere', 'suplementos', 'condiciones'].forEach((k) => { if (Array.isArray(previo[k]) && !previo[k].length && !String(previo[TXT[k]] || '').trim() && (k !== 'noCome' && k !== 'gustos' || previo.comidas)) r[k] = ['ninguna']; });
      paso = 0;
    }
    return pintar(ctx);
  },
  montar(el, ctx) {
    const repintar = () => { el.innerHTML = pintar(ctx); window.scrollTo(0, 0); };
    en(el, 'click', '[data-val]', (e, b) => {
      const p = pasos()[paso];
      const val = b.dataset.val;
      r[p.id] = p.tipo === 'numero' || p.id === 'minutos' ? Number(val) : val;
      repintar();
    });
    en(el, 'click', '[data-multi]', (e, b) => {
      const id = pasos()[paso].id;
      const val = b.dataset.multi;
      let set = new Set(r[id] || []);
      if (set.has(val)) set.delete(val);
      else if (val === 'ninguna') set = new Set(['ninguna']); // «Ninguna» quita lo demás
      else { set.delete('ninguna'); set.add(val); }
      r[id] = [...set];
      el.querySelectorAll('[data-multi]').forEach((x) => x.setAttribute('aria-pressed', set.has(x.dataset.multi)));
      el.querySelectorAll('details.gusto-sec').forEach((d) => { const n = d.querySelectorAll('[aria-pressed="true"]').length; d.querySelector('[data-cuenta]').textContent = n ? `${n} ✓` : d.querySelectorAll('[data-multi]').length; });
    });
    en(el, 'input', '[data-texto]', (e, inp) => {
      r[inp.dataset.texto] = inp.value;
      const id = pasos()[paso].id;
      if (inp.value.trim() && (r[id] || []).includes('ninguna')) { r[id] = r[id].filter((x) => x !== 'ninguna'); el.querySelectorAll('[data-multi="ninguna"]').forEach((x) => x.setAttribute('aria-pressed', false)); }
    });
    en(el, 'click', '[data-pres]', (e, b) => { r.presupuesto = Number(b.dataset.pres); const tx = el.querySelector('[data-pres-txt]'); if (tx) tx.value = ''; el.querySelectorAll('[data-pres]').forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    en(el, 'input', '[data-pres-txt]', (e, inp) => {
      const n = Number(String(inp.value).replace(/[^0-9]/g, ''));
      r.presupuesto = n || null;
      el.querySelectorAll('[data-pres]').forEach((x) => x.setAttribute('aria-pressed', false));
    });
    en(el, 'click', '[data-eq]', (e, b) => {
      const set = new Set(Array.isArray(r.equipo) ? r.equipo : elegible(ctx.datos).map((x) => x.id));
      set.has(b.dataset.eq) ? set.delete(b.dataset.eq) : set.add(b.dataset.eq);
      r.equipo = [...set];
      b.setAttribute('aria-pressed', set.has(b.dataset.eq));
    });
    en(el, 'click', '[data-eq-todo]', (e, b) => { r.equipo = b.dataset.eqTodo === '1' ? elegible(ctx.datos).map((x) => x.id) : []; repintar(); });
    en(el, 'click', '[data-sexo]', (e, b) => { r.sexo = b.dataset.sexo; el.querySelectorAll('[data-sexo]').forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    en(el, 'input', '[data-campo]', (e, inp) => { r[inp.dataset.campo] = Number(String(inp.value).replace(',', '.')) || null; });
    en(el, 'click', '[data-a="atras"]', () => { paso -= 1; repintar(); });
    en(el, 'click', '[data-a="sigue"]', () => {
      const ok = valido();
      if (ok !== true) return aviso(ok);
      if (paso < pasos().length - 1) { paso += 1; return repintar(); }
      const perfil = { ...r };
      ['molestias', 'noCome', 'alergias', 'gustos', 'noQuiere', 'suplementos', 'condiciones'].forEach((k) => { perfil[k] = (perfil[k] || []).filter((x) => x !== 'ninguna'); });
      ['noGustaTxt', 'alergiaTxt', 'suplementosTxt'].forEach((k) => { perfil[k] = String(perfil[k] || '').trim(); });
      if (perfil.lugar !== 'gimnasio') delete perfil.equipo;
      const rutina = generarRutina(perfil, ctx.datos.ejercicios, ctx.datos.equipo);
      ctx.guardar((s) => {
        const cambioPlan = !s.perfil || ['objetivo', 'nivel', 'dias', 'minutos', 'lugar'].some((k) => s.perfil[k] !== perfil[k]) || String(s.perfil.molestias) !== String(perfil.molestias) || String([...(s.perfil.equipo || ['todo'])].sort()) !== String([...(perfil.equipo || ['todo'])].sort());
        s.perfil = perfil;
        if (cambioPlan || !s.rutina) { s.rutina = rutina; s.cambios = {}; s.ajusteKcal = 0; }
        if (!s.pesos.length || s.pesos[s.pesos.length - 1].kg !== perfil.peso) s.pesos.push({ fecha: hoy(), kg: perfil.peso });
      });
      r = null;
      $('#aviso')?.classList.remove('ver');
      ctx.ir('hoy');
    });
  },
};
