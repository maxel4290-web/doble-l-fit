// Guía: busca máquinas y ejercicios, fichas de cada uno y lectura de máquina por foto.
import { esc, en, ICONO, demo, hoja, cerrarHoja, aviso, fecha, sinAcentos, NOMBRE_MUSCULO, NOMBRE_CATEGORIA, AVISO_IA } from '../ui.js';
import { historialDe } from '../store.js';
import { sustitutosDe } from '../motor-rutina.js';
import { avanceDe } from '../plan.js';
import { NIVELES } from '../reglas.js';
import { pedirFoto, analizarFoto } from '../ia.js';
import { peso } from '../unidades.js';
import { fotoDe } from './cuestionario.js';

// La elección del selector se recuerda mientras dura la sesión.
let modo = 'equipo'; // 'equipo' | 'ejercicio'
let busqueda = '';
let filtro = '';

// Detalles de coach: cómo dejar el equipo, las manos, el cuerpo y por dónde va el movimiento.
const SECCIONES_FINA = [['ajuste', 'Antes de empezar: ajusta el equipo'], ['agarre', 'Manos y agarre'], ['postura', 'Cómo te acomodas'], ['recorrido', 'Por dónde va el movimiento'], ['seguridad', 'Cuida esto']];
function finaDe(f) {
  if (!f) return '';
  const lista = (x) => (Array.isArray(x) ? x : x ? [x] : []);
  const claves = lista(f.claves);
  const fuentes = lista(f.fuentes).filter((x) => x && x.cita);
  return `
    ${claves.length ? `<div class="tarjeta realce"><h3>Recuerda</h3><ul class="pasos">${claves.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    ${SECCIONES_FINA.map(([k, t]) => (lista(f[k]).length ? `<p class="sec">${t}</p><ul class="pasos">${lista(f[k]).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '')).join('')}
    ${f.respiracion ? `<p class="sec">Respiración</p><p class="nota">${esc(f.respiracion)}</p>` : ''}
    ${fuentes.length ? `<details class="nota"><summary>De dónde sale esto</summary><ul>${fuentes.map((x) => `<li>${/^https?:\/\//.test(x.url || '') ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.cita)}</a>` : esc(x.cita)}</li>`).join('')}</ul></details>` : ''}`;
}

const NOMBRE_VARIANTE = { mas_facil: 'Más fácil', mas_dificil: 'Más difícil', otro_equipo: 'Otro equipo' };

// ---------- Portada: foto, selector, buscador y resultados ----------
function chipsFiltro(ctx) {
  const todos = `<button class="chip" data-filtro="" aria-pressed="${!filtro}">Todos</button>`;
  if (modo === 'equipo') {
    const cats = [...new Set((ctx.datos.equipo || []).map((m) => m.categoria).filter(Boolean))];
    return todos + cats.map((c) => `<button class="chip" data-filtro="${esc(c)}" aria-pressed="${filtro === c}">${esc(NOMBRE_CATEGORIA[c] || c)}</button>`).join('');
  }
  const musculos = [...new Set((ctx.datos.ejercicios || []).map((e) => e.musculo).filter(Boolean))];
  return todos + musculos.map((m) => `<button class="chip" data-filtro="${esc(m)}" aria-pressed="${filtro === m}">${esc(NOMBRE_MUSCULO[m] || m)}</button>`).join('');
}

function coincide(item, q) {
  const campos = [item.nombre, item.nombre_en, ...(item.apodos || [])].filter(Boolean).map(sinAcentos);
  return campos.some((t) => t.includes(q));
}

function resultados(ctx) {
  const q = sinAcentos(busqueda.trim());
  let html = '';
  if (modo === 'equipo') {
    const items = (ctx.datos.equipo || []).filter((m) => (!filtro || m.categoria === filtro) && (!q || coincide(m, q)));
    if (items.length) return `<div class="eq-rejilla">${items.map((m) => `<a class="eq" href="#/guia/maquina/${esc(m.id)}">${fotoDe(m, ctx.datos) ? `<img src="${fotoDe(m, ctx.datos)}" alt="" loading="lazy">` : ''}<b>${esc(m.nombre)}</b><small>${(m.musculos || []).length ? m.musculos.slice(0, 2).map((x) => esc(NOMBRE_MUSCULO[x] || x)).join(', ') : esc(NOMBRE_CATEGORIA[m.categoria] || '')}</small></a>`).join('')}</div>`;
  } else {
    const items = (ctx.datos.ejercicios || []).filter((ej) => (!filtro || ej.musculo === filtro) && (!q || coincide(ej, q)));
    html = items.map((ej) => `<a href="#/guia/ejercicio/${esc(ej.id)}">
      ${demo(ej, 'mini')}
      <div class="crece"><b>${esc(ej.nombre)}</b><small>${esc(NOMBRE_MUSCULO[ej.musculo] || ej.musculo)} · ${esc(NIVELES[ej.nivel]?.nombre || ej.nivel || '')}</small></div>
      <span class="fin">${ICONO.flecha}</span></a>`).join('');
  }
  return html ? `<div class="lista">${html}</div>` : '<p class="vacio">Sin resultados. Prueba con otra palabra o quita el filtro.</p>';
}

function portada(ctx) {
  return `
    ${ctx.datos.ia ? '' : '<div><h2 class="titulo">¿Cómo se usa?</h2><p class="sub">Encuentra la máquina en las fotos o escribe su nombre.</p></div>'}
    <div class="tarjeta realce" ${ctx.datos.ia ? '' : 'hidden'}>
      <h2>Tómale foto a la máquina</h2>
      <p class="nota">Te digo cuál es, cómo ajustarla y con qué cambiarla si está ocupada.</p>
      <button class="btn" data-foto>${ICONO.camara} Tomar foto</button>${AVISO_IA}
    </div>
    <div class="chips">
      <button class="chip" data-modo="equipo" aria-pressed="${modo === 'equipo'}">Máquinas y equipo</button>
      <button class="chip" data-modo="ejercicio" aria-pressed="${modo === 'ejercicio'}">Ejercicios</button>
    </div>
    <div class="buscador">${ICONO.buscar}<input class="entrada" data-buscar value="${esc(busqueda)}" placeholder="${modo === 'equipo' ? 'Busca por nombre o apodo' : 'Busca un ejercicio'}" aria-label="Buscar"></div>
    <div class="chips" id="filtros-guia">${chipsFiltro(ctx)}</div>
    <div id="resultados-guia">${resultados(ctx)}</div>`;
}

// ---------- Foto: manda a la IA y decide qué mostrar ----------
function conResultadoFoto(r, ctx) {
  const principal = r.id && ctx.datos.porId.equipo[r.id] ? ctx.datos.porId.equipo[r.id] : null;
  if (principal) {
    const dudosos = r.confianza != null && r.confianza < 0.6;
    const otras = (r.otras || []).filter((o) => o && o.id !== r.id && ctx.datos.porId.equipo[o.id]);
    if (!dudosos && !otras.length) return ctx.ir(`guia/maquina/${r.id}`);
    const opcion = (id) => {
      const m = ctx.datos.porId.equipo[id];
      return `<a href="#/guia/maquina/${esc(id)}"><div class="crece"><b>${esc(m.nombre)}</b><small>${esc(NOMBRE_CATEGORIA[m.categoria] || m.categoria || '')}</small></div><span class="fin">${ICONO.flecha}</span></a>`;
    };
    const c = hoja('¿Es esta?', `
      ${r.veo ? `<p class="nota">${esc(r.veo)}</p>` : ''}
      <div class="lista">${opcion(r.id)}${otras.map((o) => opcion(o.id)).join('')}</div>
      <p class="nota">Elige la correcta o cierra para buscarla a mano.</p>`);
    en(c, 'click', 'a', () => cerrarHoja());
    return undefined;
  }
  return hoja('No la encontré', `
    ${r.veo ? `<p class="nota">${esc(r.veo)}</p>` : ''}
    ${r.nombre_libre ? `<p class="nota">Me suena a «${esc(r.nombre_libre)}», pero no la tengo en el catálogo.</p>` : ''}
    <p class="nota">No la tengo en el catálogo. Búscala por nombre o dime qué músculo quieres trabajar.</p>`);
}

// ---------- Ficha de máquina ----------
function maquina(ctx, id) {
  const m = ctx.datos.porId.equipo[id];
  if (!m) return '<p class="vacio">No encontré esa máquina en el catálogo.</p>';
  const ejercicios = (m.ejercicios || []).map((eid) => ctx.datos.porId.ejercicio[eid]).filter(Boolean);
  return `
    <h2 class="titulo">${esc(m.nombre)}</h2>
    ${(m.apodos || []).length ? `<p class="sub">También le dicen: ${m.apodos.map((a) => esc(a)).join(', ')}</p>` : ''}
    <div class="chips">${m.categoria ? `<span class="etq">${esc(NOMBRE_CATEGORIA[m.categoria] || m.categoria)}</span>` : ''}${(m.musculos || []).map((x) => `<span class="etq">${esc(NOMBRE_MUSCULO[x] || x)}</span>`).join('')}</div>
    ${m.como_reconocer ? `<p class="sec">Cómo reconocerla</p><p class="sub">${esc(m.como_reconocer)}</p>` : ''}
    ${(m.ajustes || []).length ? `<p class="sec">Ajústala a tu cuerpo</p><ul class="pasos">${m.ajustes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${(m.uso || []).length ? `<p class="sec">Cómo se usa</p><ol class="pasos">${m.uso.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
    ${(m.errores || []).length ? `<p class="sec">Evita</p><ul class="pasos no">${m.errores.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    <p class="sec">Si está ocupada</p>
    ${(m.sustitutos || []).length ? `<div class="lista">${m.sustitutos.map((s) => {
      const href = s.ejercicio_id ? `#/guia/ejercicio/${esc(s.ejercicio_id)}` : s.equipo_id ? `#/guia/maquina/${esc(s.equipo_id)}` : null;
      const inner = `<div class="crece"><b>${esc(s.texto)}</b><small>${esc(s.porque || '')}</small></div>${href ? `<span class="fin">${ICONO.flecha}</span>` : ''}`;
      return href ? `<a href="${href}">${inner}</a>` : `<div>${inner}</div>`;
    }).join('')}</div>` : '<p class="nota">No tengo un sustituto anotado para esta.</p>'}
    ${ejercicios.length ? `<p class="sec">Ejercicios en este equipo</p><div class="lista">${ejercicios.map((ej) => `<a href="#/guia/ejercicio/${esc(ej.id)}">${demo(ej, 'mini')}<div class="crece"><b>${esc(ej.nombre)}</b><small>${esc(NOMBRE_MUSCULO[ej.musculo] || ej.musculo)}</small></div><span class="fin">${ICONO.flecha}</span></a>`).join('')}</div>` : ''}
    <p class="nota">Primera vez en esta máquina: empieza con poco peso, haz 10 repeticiones lentas y sube hasta que te cueste terminar con buena técnica.</p>
    ${m.fuente ? `<details class="nota"><summary>De dónde sale esto</summary><p>${esc(m.fuente)}</p></details>` : ''}`;
}

// ---------- Ficha de ejercicio ----------
function textoSerie(s) {
  return `${peso(s.kg)} × ${s.reps}`;
}

function ejercicio(ctx, id) {
  const ej = ctx.datos.porId.ejercicio[id];
  if (!ej) return '<p class="vacio">No encontré ese ejercicio en el catálogo.</p>';
  const historial = historialDe(id);
  const sustitutos = sustitutosDe(ej, ctx.datos.ejercicios || [], ctx.estado.perfil || {});
  const equipos = (ej.equipo || []).map((eid) => ctx.datos.porId.equipo[eid]).filter(Boolean);
  const marca = historial.length ? avanceDe(ej, historial) : null;
  return `
    ${demo(ej)}
    <h2 class="titulo">${esc(ej.nombre)}</h2>
    <div class="chips">
      <span class="etq acento">${esc(NOMBRE_MUSCULO[ej.musculo] || ej.musculo)}</span>
      ${(ej.secundarios || []).map((x) => `<span class="etq">${esc(NOMBRE_MUSCULO[x] || x)}</span>`).join('')}
      ${ej.nivel ? `<span class="etq">${esc(NIVELES[ej.nivel]?.nombre || ej.nivel)}</span>` : ''}
    </div>
    ${(ej.tecnica || []).length ? `<p class="sec">Técnica</p><ol class="pasos">${ej.tecnica.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
    ${finaDe(ctx.datos.fina?.[ej.id])}
    ${(ej.errores || []).length ? `<p class="sec">Errores comunes</p><ul class="pasos no">${ej.errores.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${(ej.variantes || []).length ? `<p class="sec">Variantes</p><div class="lista">${ej.variantes.map((v) => {
      const inner = `<div class="crece"><b>${esc(v.texto)}</b><small><span class="etq">${esc(NOMBRE_VARIANTE[v.tipo] || v.tipo)}</span></small></div>${v.id ? `<span class="fin">${ICONO.flecha}</span>` : ''}`;
      return v.id ? `<a href="#/guia/ejercicio/${esc(v.id)}">${inner}</a>` : `<div>${inner}</div>`;
    }).join('')}</div>` : ''}
    <p class="sec">Si no puedes hacerlo</p>
    ${sustitutos.length ? `<div class="lista">${sustitutos.map((s) => `<a href="#/guia/ejercicio/${esc(s.id)}">${demo(s, 'mini')}<div class="crece"><b>${esc(s.nombre)}</b><small>${esc(NOMBRE_MUSCULO[s.musculo] || s.musculo)}</small></div><span class="fin">${ICONO.flecha}</span></a>`).join('')}</div>` : '<p class="nota">No hay otra opción disponible con tu equipo y nivel.</p>'}
    ${equipos.length ? `<p class="sec">Equipo</p><div class="lista">${equipos.map((m) => `<a href="#/guia/maquina/${esc(m.id)}"><div class="crece"><b>${esc(m.nombre)}</b><small>${esc(NOMBRE_CATEGORIA[m.categoria] || m.categoria || '')}</small></div><span class="fin">${ICONO.flecha}</span></a>`).join('')}</div>` : ''}
    ${historial.length ? `<div class="tarjeta"><h3>Tu historial</h3>
      <div class="dato"><span>${marca.etiqueta}</span><b>${marca.valor}</b></div>
      <div class="lista">${historial.slice(-3).reverse().map((h) => `<div><div class="crece"><b>${fecha(h.fecha)}</b><small>${h.series.map(textoSerie).join(' · ')}</small></div></div>`).join('')}</div>
    </div>` : ''}`;
}

export default {
  pestana: 'guia',
  cabecera: (ctx) => ({ titulo: 'Guía', atras: ctx.params[0] ? 'guia' : null }),
  render(ctx) {
    const [tipo, id] = ctx.params;
    if (tipo === 'maquina') return maquina(ctx, id);
    if (tipo === 'ejercicio') return ejercicio(ctx, id);
    return portada(ctx);
  },
  montar(el, ctx) {
    const pintarLista = () => { const caja = el.querySelector('#resultados-guia'); if (caja) caja.innerHTML = resultados(ctx); };
    en(el, 'click', '[data-modo]', (e, b) => {
      modo = b.dataset.modo;
      filtro = '';
      el.querySelectorAll('[data-modo]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const filtros = el.querySelector('#filtros-guia');
      if (filtros) filtros.innerHTML = chipsFiltro(ctx);
      const entrada = el.querySelector('[data-buscar]');
      if (entrada) entrada.placeholder = modo === 'equipo' ? 'Busca por nombre o apodo' : 'Busca un ejercicio';
      pintarLista();
    });
    en(el, 'input', '[data-buscar]', (e, entrada) => { busqueda = entrada.value; pintarLista(); });
    en(el, 'click', '[data-filtro]', (e, b) => {
      filtro = b.dataset.filtro;
      el.querySelectorAll('[data-filtro]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      pintarLista();
    });
    en(el, 'click', '[data-foto]', async (e, b) => {
      const archivo = await pedirFoto();
      if (!archivo) return;
      const original = b.innerHTML;
      b.disabled = true;
      b.innerHTML = '<span class="cargando"></span> Analizando…';
      try {
        const r = await analizarFoto('maquina', archivo);
        conResultadoFoto(r || {}, ctx);
      } catch (error) {
        aviso(error.message || 'No se pudo leer la foto.');
      } finally {
        b.disabled = false;
        b.innerHTML = original;
      }
    });
  },
};
