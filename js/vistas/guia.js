// Guía: busca máquinas y ejercicios, fichas de cada uno y lectura de máquina por foto.
import { esc, en, ICONO, demo, fotoEn, fotoGrande, hoja, cerrarHoja, aviso, fecha, sinAcentos, NOMBRE_MUSCULO, NOMBRE_CATEGORIA, AVISO_IA } from '../ui.js';
import { historialDe } from '../store.js';
import { ficha } from '../ficha.js';
import { esTiempo } from '../motor-rutina.js';
import { avanceDe } from '../plan.js';
import { NIVELES } from '../reglas.js';
import { pedirFoto, analizarFoto } from '../ia.js';
import { peso } from '../unidades.js';
import { idFotoDe } from './cuestionario.js';

// La elección del selector se recuerda mientras dura la sesión.
let modo = 'equipo'; // 'equipo' | 'ejercicio'
let busqueda = '';
let filtro = '';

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
    if (items.length) return `<div class="eq-rejilla">${items.map((m) => `<a class="eq" href="#/guia/maquina/${esc(m.id)}">${fotoEn(idFotoDe(m, ctx.datos), 1)}<b>${esc(m.nombre)}</b><small>${(m.musculos || []).length ? m.musculos.slice(0, 2).map((x) => esc(NOMBRE_MUSCULO[x] || x)).join(', ') : esc(NOMBRE_CATEGORIA[m.categoria] || '')}</small></a>`).join('')}</div>`;
  } else {
    const items = (ctx.datos.ejercicios || []).filter((ej) => (!filtro || ej.musculo === filtro) && (!q || coincide(ej, q)));
    html = items.map((ej) => `<a class="eq" href="#/guia/ejercicio/${esc(ej.id)}">${fotoEn(ej.id, 1)}<b>${esc(ej.nombre)}</b><small>${esc(NOMBRE_MUSCULO[ej.musculo] || ej.musculo)} · ${esc(NIVELES[ej.nivel]?.nombre || ej.nivel || '')}</small></a>`).join('');
  }
  return html ? `<div class="eq-rejilla">${html}</div>` : '<p class="vacio">Sin resultados. Prueba con otra palabra o quita el filtro.</p>';
}

function portada(ctx) {
  return `
    ${ctx.datos.ia ? '' : '<div><h2 class="titulo">¿Cómo se usa?</h2><p class="sub">Encuentra la máquina en las fotos o escribe su nombre.</p></div>'}
    <div class="tarjeta realce" ${ctx.datos.ia ? '' : 'hidden'}>
      <h2>Tómale foto a la máquina</h2>
      <p class="nota">Te digo cuál es, cómo ajustarla y con qué cambiarla si está ocupada.</p>
      <button class="btn" data-foto>${ICONO.camara} Tomar foto</button>${AVISO_IA}
    </div>
    <a class="tarjeta fila" href="#/primer"><span class="redondo">${ICONO.info}</span><div class="crece"><h3>¿Primera vez en el gimnasio?</h3><p class="nota">Qué llevar, qué hacer al llegar y qué decir.</p></div><span class="fin">${ICONO.flecha}</span></a>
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
  const foto = idFotoDe(m, ctx.datos);
  const ejercicios = (m.ejercicios || []).map((eid) => ctx.datos.porId.ejercicio[eid]).filter(Boolean);
  return `
    <section class="encabezado">${foto ? fotoGrande({ id: foto, nombre: m.nombre }) : ''}<div class="velo"></div><div class="capa"><h2 class="${m.nombre.length > 24 ? 'largo' : ''}">${esc(m.nombre)}</h2></div></section>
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
const textoSerie = (s, id) => (esTiempo(id) ? `${s.reps} s` : s.kg ? `${peso(s.kg)} × ${s.reps}` : `${s.reps} reps`);

function ejercicio(ctx, id) {
  const ej = ctx.datos.porId.ejercicio[id];
  if (!ej) return '<p class="vacio">No encontré ese ejercicio en el catálogo.</p>';
  const historial = historialDe(id);
  const marca = historial.length ? avanceDe(ej, historial) : null;
  const nota = ctx.estado.notas?.[id];
  return `
    ${ficha(ej, ctx.datos, ctx.estado.perfil, { titulo: `<div class="capa"><h2 class="${ej.nombre.length > 24 ? 'largo' : ''}">${esc(ej.nombre)}</h2><p class="linea">${esc(NOMBRE_MUSCULO[ej.musculo] || ej.musculo)}${ej.nivel ? ` · ${esc(NIVELES[ej.nivel]?.nombre || ej.nivel)}` : ''}</p></div>` })}
    ${nota ? `<p class="mi-nota">${ICONO.nota}<span>${esc(nota)}</span></p>` : ''}
    ${historial.length ? `<div class="tarjeta"><h3>Tu historial</h3>
      <div class="dato"><span>${marca.etiqueta}</span><b>${marca.valor}</b></div>
      <div class="lista">${historial.slice(-3).reverse().map((h) => `<div><div class="crece"><b>${fecha(h.fecha)}</b><small>${h.series.map((s) => textoSerie(s, id)).join(' · ')}</small></div></div>`).join('')}</div>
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
