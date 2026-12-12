// Cuestionario inicial: de aquí salen la rutina y la dieta.
import { OBJETIVOS, NIVELES, ACTIVIDAD, AVISOS } from '../reglas.js';
import { generarRutina } from '../motor-rutina.js';
import { esc, en, $, aviso } from '../ui.js';
import { hoy } from '../store.js';

const PASOS = [
  { id: 'objetivo', titulo: '¿Qué quieres lograr?', sub: 'De esto depende cuánto entrenas y cuánto comes.', tipo: 'una', opciones: Object.entries(OBJETIVOS).map(([v, o]) => [v, o.nombre, AYUDA_OBJ(v)]) },
  { id: 'nivel', titulo: '¿Cuánto llevas entrenando?', sub: 'Sé honesto: empezar de más sólo retrasa.', tipo: 'una', opciones: Object.entries(NIVELES).map(([v, o]) => [v, o.nombre, o.ayuda]) },
  { id: 'dias', titulo: '¿Cuántos días a la semana puedes ir?', sub: 'Elige los que sí vas a cumplir. Con 3 bien hechos se progresa.', tipo: 'numero', opciones: [2, 3, 4, 5, 6] },
  { id: 'minutos', titulo: '¿Cuánto tiempo tienes por sesión?', sub: 'Contando el calentamiento.', tipo: 'una', opciones: [[30, '30 minutos', 'Lo esencial'], [45, '45 minutos', ''], [60, '1 hora', 'Lo más común'], [75, '1 hora 15', ''], [90, '1 hora y media', '']] },
  { id: 'lugar', titulo: '¿Dónde entrenas?', sub: '', tipo: 'una', opciones: [['gimnasio', 'Gimnasio', 'Máquinas, barras y mancuernas'], ['casa_mancuernas', 'Casa con mancuernas', 'Mancuernas y, si hay, un banco'], ['sin_equipo', 'Sin equipo', 'Sólo tu cuerpo']] },
  { id: 'molestias', titulo: '¿Alguna zona te molesta?', sub: 'Evitamos ejercicios que suelen cargarla. Puedes dejarlo vacío.', tipo: 'varias', opciones: [['hombro', 'Hombro'], ['rodilla', 'Rodilla'], ['espalda_baja', 'Espalda baja'], ['codo', 'Codo'], ['muneca', 'Muñeca']] },
  { id: 'cuerpo', titulo: 'Tus datos', sub: 'Para calcular tus calorías y tu proteína. Se quedan en tu teléfono.', tipo: 'datos' },
  { id: 'actividad', titulo: 'Fuera del gimnasio, ¿cómo es tu día?', sub: '', tipo: 'una', opciones: Object.entries(ACTIVIDAD).map(([v, o]) => [v, o.nombre, '']) },
  { id: 'condiciones', titulo: 'Tu salud', sub: 'Marca lo que aplique. Si marcas algo, la app te da referencias y te pide revisarlas con tu médico.', tipo: 'varias', opciones: [['corazon', 'Problema del corazón o presión alta'], ['diabetes', 'Diabetes'], ['embarazo', 'Embarazo o lactancia'], ['lesion', 'Lesión u operación reciente'], ['tca', 'Antecedente de trastorno alimentario'], ['otro', 'Otra condición o tomo medicamentos']] },
];

function AYUDA_OBJ(v) {
  return {
    musculo: 'Más volumen de entrenamiento y comer un poco arriba de tu gasto',
    grasa: 'Déficit moderado, proteína alta y pesas para conservar el músculo',
    fuerza: 'Pocas repeticiones pesadas en los básicos, descansos largos',
    recomposicion: 'Déficit pequeño con proteína alta: verte más marcado sin perder fuerza',
    salud: 'Lo que recomienda la OMS: pesas y cardio en dosis razonables',
  }[v];
}

let paso = 0;
let r = null;

function pintar(ctx) {
  const p = PASOS[paso];
  const v = r[p.id];
  let cuerpo = '';
  if (p.tipo === 'una') {
    cuerpo = `<div class="opciones">${p.opciones.map(([val, nom, ayuda]) => `<button class="opcion" data-val="${esc(val)}" aria-pressed="${String(v) === String(val)}"><b>${esc(nom)}</b>${ayuda ? `<small>${esc(ayuda)}</small>` : ''}</button>`).join('')}</div>`;
  } else if (p.tipo === 'numero') {
    cuerpo = `<div class="opciones fila7">${p.opciones.map((n) => `<button class="opcion" data-val="${n}" aria-pressed="${v === n}">${n}</button>`).join('')}</div>`;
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
  const ultimo = paso === PASOS.length - 1;
  return `<div class="avance"><div style="width:${((paso + 1) / PASOS.length) * 100}%"></div></div>
    <p class="sec">Paso ${paso + 1} de ${PASOS.length}</p>
    <h2 class="titulo">${esc(p.titulo)}</h2>
    ${p.sub ? `<p class="sub">${esc(p.sub)}</p>` : ''}
    ${cuerpo}
    ${ultimo ? `<p class="nota">${esc(AVISOS.medico)}</p>` : ''}
    <div class="pie-fijo"><div class="botones">
      ${paso > 0 ? '<button class="btn sec" data-a="atras" style="flex:0 0 34%">Atrás</button>' : ''}
      <button class="btn" data-a="sigue">${ultimo ? 'Armar mi plan' : 'Continuar'}</button>
    </div></div>`;
}

function valido() {
  const p = PASOS[paso];
  if (p.tipo === 'varias') return true;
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
    if (!r) { r = { molestias: [], condiciones: [], comidas: 4, ...(ctx.estado.perfil || {}) }; paso = 0; }
    return pintar(ctx);
  },
  montar(el, ctx) {
    const repintar = () => { el.innerHTML = pintar(ctx); window.scrollTo(0, 0); };
    en(el, 'click', '[data-val]', (e, b) => {
      const p = PASOS[paso];
      const val = b.dataset.val;
      r[p.id] = p.tipo === 'numero' || p.id === 'minutos' ? Number(val) : val;
      repintar();
    });
    en(el, 'click', '[data-multi]', (e, b) => {
      const id = PASOS[paso].id;
      const set = new Set(r[id] || []);
      set.has(b.dataset.multi) ? set.delete(b.dataset.multi) : set.add(b.dataset.multi);
      r[id] = [...set];
      b.setAttribute('aria-pressed', set.has(b.dataset.multi));
    });
    en(el, 'click', '[data-sexo]', (e, b) => { r.sexo = b.dataset.sexo; el.querySelectorAll('[data-sexo]').forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    en(el, 'input', '[data-campo]', (e, inp) => { r[inp.dataset.campo] = Number(String(inp.value).replace(',', '.')) || null; });
    en(el, 'click', '[data-a="atras"]', () => { paso -= 1; repintar(); });
    en(el, 'click', '[data-a="sigue"]', () => {
      const ok = valido();
      if (ok !== true) return aviso(ok);
      if (paso < PASOS.length - 1) { paso += 1; return repintar(); }
      const perfil = { ...r };
      const rutina = generarRutina(perfil, ctx.datos.ejercicios, ctx.datos.equipo);
      ctx.guardar((s) => {
        const cambioPlan = !s.perfil || ['objetivo', 'nivel', 'dias', 'minutos', 'lugar'].some((k) => s.perfil[k] !== perfil[k]) || String(s.perfil.molestias) !== String(perfil.molestias);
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
