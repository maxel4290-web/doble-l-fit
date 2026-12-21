// Sesión en vivo: un ejercicio a la vez, la meta ya puesta, un toque para marcar la serie y el descanso en la misma pantalla.
import { esc, en, $, ICONO, hoja, cerrarHoja, aviso, demo, demoViva, ayuda, aro, NOMBRE_MUSCULO } from '../ui.js';
import { ejercicioDe, textoDescanso, completo, pendiente, actualDe, acabarDescanso } from '../plan.js';
import { medallas } from '../logros.js';
import { sugerir, variantesSinEquipo, siguienteSerie, esAsistido, mejorMarca, nombreDia } from '../motor-rutina.js';
import { historialDe, hoy } from '../store.js';
import { unidad, mostrar, aKilos, peso, limpio, saltoDe, saltoVisible } from '../unidades.js';
import { pantallaEncendida, abrirSonido, sonar } from '../sensores.js';
import { abrirCambio } from './entreno.js';

let reloj = null; // actualiza el descanso mientras esta pantalla está abierta

// ¿Lleva peso? Lo que se hace sólo con el cuerpo no pide kilos (pero deja ponerlos).
const llevaPeso = (ej, datos) => (ej.equipo || []).some((id) => ['selectorizada', 'discos', 'poleas', 'peso_libre'].includes(datos.porId.equipo[id]?.categoria) && !/barra_dominadas|paralelas/.test(id));

function nuevoRegistro(ej, x, nivel) {
  const sug = sugerir(historialDe(ej.id), x, saltoDe(ej), nivel, esAsistido(ej));
  return { id: ej.id, series: Array.from({ length: x.series }, () => ({ kg: sug.kg == null ? '' : limpio(sug.kg), reps: sug.tipo === 'prueba' ? x.reps[1] : sug.reps, hecha: false })) };
}

function abrir(ctx, idx) {
  const dia = ctx.estado.rutina.dias[idx];
  ctx.guardar((s) => {
    s.enCurso = { diaIdx: idx, inicio: Date.now(), actual: 0, ejercicios: dia.ejercicios.map((x, i) => nuevoRegistro(ejercicioDe(s, ctx.datos, dia, i), x, s.perfil?.nivel)) };
  });
}

const textoSerie = (s) => (s.kg ? `${peso(s.kg)} × ${s.reps}` : `${s.reps} reps`);

function control(k, etiqueta, valor, vacio) {
  return `<div class="control" data-control="${k}"><span>${etiqueta}</span><div>
    <button data-paso="-1" aria-label="Menos ${etiqueta.toLowerCase()}">${ICONO.menos}</button>
    <input inputmode="${k === 'kg' ? 'decimal' : 'numeric'}" data-k="${k}" value="${esc(valor)}" placeholder="${vacio}" aria-label="${etiqueta}">
    <button data-paso="1" aria-label="Más ${etiqueta.toLowerCase()}">${ICONO.mas}</button></div></div>`;
}

function ejDe(ctx, dia, i) {
  return ctx.datos.porId.ejercicio[ctx.estado.enCurso.ejercicios[i].id] || ejercicioDe(ctx.estado, ctx.datos, dia, i);
}

// Panel central: controles de la serie que toca, descanso o ejercicio terminado.
function panel(ctx, dia, i) {
  const curso = ctx.estado.enCurso;
  const x = dia.ejercicios[i];
  const reg = curso.ejercicios[i];
  const ej = ejDe(ctx, dia, i);
  const asis = esAsistido(ej);
  const n = reg.series.findIndex((s) => !s.hecha);
  const historial = historialDe(ej.id);

  if (curso.descanso) {
    const otro = n < 0 ? pendiente(curso, i) : -1;
    const sig = otro >= 0 ? ejDe(ctx, dia, otro) : null;
    const s = reg.series[n];
    const hecha = [...reg.series].reverse().find((y) => y.hecha);
    const cambio = s && hecha && siguienteSerie(Number(hecha.kg), Number(hecha.reps), x, saltoDe(ej), asis);
    return `<section class="tarjeta descanso" data-descanso role="timer">
      ${aro(1, '<b data-reloj>0:00</b><small>descansa</small>', 'grande')}
      <div class="crece"><p class="sec">Sigue</p>
        ${sig ? `<h3>${esc(sig.nombre)}</h3><p class="nota">Ejercicio ${otro + 1} de ${curso.ejercicios.length}</p>` : `<h3>Serie ${n + 1} de ${reg.series.length}</h3><p class="nota"><b>${textoSerie(s)}</b>${cambio && cambio.tipo !== 'igual' ? `<br>${esc(cambio.texto)}` : ''}</p>`}
        <div class="botones"><button class="chip" data-mas-tiempo="-15">−15 s</button><button class="chip" data-mas-tiempo="15">+15 s</button></div></div></section>`;
  }
  if (n < 0) {
    return `<section class="tarjeta listo"><span class="palomita">${ICONO.check}</span><div class="crece"><h3>Ejercicio terminado</h3><p class="nota">${reg.series.length} series. ${pendiente(curso, i) >= 0 ? 'Vamos por el que sigue.' : 'Era el último.'}</p></div></section>`;
  }
  const s = reg.series[n];
  const con = llevaPeso(ej, ctx.datos) || asis;
  const ult = historial[historial.length - 1];
  const sug = sugerir(historial, x, saltoDe(ej), ctx.estado.perfil?.nivel, asis);
  const hayHecha = reg.series.some((y) => y.hecha);
  const etq = { subir: ['acento', asis ? 'Menos ayuda' : 'Hoy subes'], bajar: ['ojo', asis ? 'Más ayuda' : 'Hoy bajas'], mantener: ['', 'Igual'], prueba: ['acento', 'Primera vez'] }[sug.tipo];
  return `<section class="tarjeta" data-serie="${n}">
    <div class="entre"><h3>Serie ${n + 1} de ${reg.series.length}</h3><span class="nota">meta: ${x.reps[0]} a ${x.reps[1]} reps</span></div>
    ${hayHecha ? '' : `<p class="nota"><span class="etq ${etq[0]}">${etq[1]}</span> ${!con && sug.tipo === 'prueba' ? `Hazla sólo con tu cuerpo y cuida la técnica. Si no llegas a ${x.reps[0]}, haz las que salgan bien.` : esc(sug.texto.replace(/^Primera vez: (.)/, (_, l) => l.toUpperCase()))}</p>`}
    <div class="controles">${control('kg', asis ? `Ayuda (${unidad()})` : con ? (unidad() === 'lb' ? 'Libras' : 'Kilos') : `Peso extra (${unidad()})`, s.kg === '' ? '' : mostrar(s.kg), con ? `¿${unidad()}?` : '0')}${control('reps', 'Repeticiones', s.reps, x.reps[0])}</div>
    <div class="entre">${ayuda('reserva', `Para cuando aún te salgan ${x.rir} más`)}${asis ? ayuda('ayuda', 'Kilos de ayuda') : ult ? `<span class="nota">Última vez: <b>${esc(ult.series.slice(0, 1).map(textoSerie)[0])}</b></span>` : ''}</div>
  </section>`;
}

function pie(ctx, i) {
  const curso = ctx.estado.enCurso;
  const reg = curso.ejercicios[i];
  const hecho = completo(reg);
  if (pendiente(curso, i) < 0 && hecho) return '<button class="btn" data-a="terminar">Terminar entrenamiento</button>';
  if (curso.descanso) return `<button class="btn sec" data-a="saltar">Ya descansé, seguir</button>`;
  if (hecho) return '<button class="btn" data-a="siguiente">Siguiente ejercicio</button>';
  return `<button class="btn enorme" data-a="hecha">${ICONO.check} Serie lista</button>`;
}

function cuerpo(ctx) {
  const curso = ctx.estado.enCurso;
  const dia = ctx.estado.rutina.dias[curso.diaIdx];
  const i = actualDe(curso);
  const x = dia.ejercicios[i];
  const reg = curso.ejercicios[i];
  const ej = ejDe(ctx, dia, i);
  const primero = !curso.ejercicios.some((e) => e.series.some((s) => s.hecha));
  return `
    <div class="tramos" role="group" aria-label="Ejercicios de hoy">${curso.ejercicios.map((e, k) => { const h = e.series.filter((s) => s.hecha).length / e.series.length; return `<button data-ir="${k}" aria-label="Ejercicio ${k + 1}" ${k === i ? 'aria-current="step"' : ''}><i style="width:${h * 100}%"></i></button>`; }).join('')}</div>
    ${demoViva(ej, `<div class="crece"><span class="etq">${esc(NOMBRE_MUSCULO[ej.musculo] || '')} · ${i + 1} de ${curso.ejercicios.length}</span><h2>${esc(ej.nombre)}</h2></div><button class="btn sec fino" data-a="tecnica">¿Cómo se hace?</button>`)}
    ${primero ? `<div>${ayuda('calentar', 'Primero calienta 5 minutos')}</div>` : ''}
    <div data-panel data-ej="${i}">${panel(ctx, dia, i)}</div>
    ${reg.series.some((s) => s.hecha) ? `<div class="hechas">${reg.series.map((s, n) => (s.hecha ? `<button data-editar="${n}" aria-label="Corregir serie ${n + 1}"><small>${n + 1}</small>${esc(textoSerie(s))}${s.record ? ' <em>récord</em>' : ''}</button>` : '')).join('')}</div>` : ''}
    <div class="botones">
      <button class="btn sec fino" data-a="ocupada" style="flex:1" ${reg.series.every((s) => s.hecha) ? 'hidden' : ''}>${ICONO.cambiar} Está ocupada o no la hay</button>
      ${reg.series.length > x.series && !reg.series[reg.series.length - 1].hecha ? `<button class="btn sec fino" data-a="menos" aria-label="Quitar la serie que agregaste">${ICONO.menos} Serie</button>` : ''}
      <button class="btn sec fino" data-a="mas" aria-label="Agregar una serie">${ICONO.mas} Serie</button>
    </div>
    <p class="nota centro">Descanso: ${textoDescanso(x.descanso)} · La pantalla no se apaga mientras entrenas.</p>
    <button class="enlace" data-a="antes">Terminar antes o descartar</button>
    <div class="pie-fijo" data-pie>${pie(ctx, i)}</div>`;
}

// Hay otra sesión con series anotadas: no se pisa sin preguntar.
const otraAbierta = (ctx, idx) => ctx.estado.enCurso && ctx.estado.enCurso.diaIdx !== idx && ctx.estado.enCurso.ejercicios.some((e) => e.series.some((s) => s.hecha));
function pintarOtra(ctx, idx) {
  const { dias } = ctx.estado.rutina;
  const abierto = dias[ctx.estado.enCurso.diaIdx];
  return `<div class="tarjeta realce" data-otra><span class="etq ojo">Sin terminar</span><h2>${esc(abierto ? nombreDia(abierto) : 'Otro entrenamiento')}</h2>
      <p class="nota">Tienes series anotadas en ese entrenamiento. Termínalo primero para no perderlas.</p>
      <a class="btn" href="#/sesion/${ctx.estado.enCurso.diaIdx}">Seguir con ese</a>
      <button class="btn peligro" data-a="pisar">Descartarlo y empezar ${esc(nombreDia(dias[idx]))}</button></div>`;
}

export function resumenTecnica(ctx, ej) {
  const fina = ctx.datos.fina?.[ej.id];
  const claves = [].concat(fina?.claves || []).slice(0, 3);
  return `${demo(ej)}
    <ol class="pasos grandes">${(ej.tecnica || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
    ${claves.length ? `<div class="tarjeta realce"><h3>Recuerda</h3><ul class="pasos">${claves.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
    ${(ej.errores || []).length ? `<p class="sec">Evita</p><ul class="pasos no">${ej.errores.slice(0, 3).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    <a class="btn sec" href="#/guia/ejercicio/${esc(ej.id)}">Ver la guía completa</a>`;
}

export default {
  pestana: 'entreno',
  sinNav: true,
  cabecera: (ctx) => { const d = ctx.estado.rutina?.dias[Number(ctx.params[0] ?? ctx.estado.enCurso?.diaIdx ?? 0)]; return { titulo: d ? nombreDia(d) : 'Entrenando', atras: 'hoy', sinPerfil: true }; },
  render(ctx) {
    const idx = Number(ctx.params[0] ?? ctx.estado.enCurso?.diaIdx ?? 0);
    if (!ctx.estado.rutina?.dias[idx]) return '<p class="vacio">Ese entrenamiento no existe.</p>';
    if (otraAbierta(ctx, idx)) return pintarOtra(ctx, idx);
    if (!ctx.estado.enCurso || ctx.estado.enCurso.diaIdx !== idx) abrir(ctx, idx);
    return cuerpo(ctx);
  },
  montar(el, ctx) {
    const curso = () => ctx.estado.enCurso;
    if (!curso()) return;
    if (el.querySelector('[data-otra]')) {
      en(el, 'click', '[data-a="pisar"]', () => { ctx.guardar({ enCurso: null }); ctx.refrescar(); });
      return;
    }
    const dia = ctx.estado.rutina.dias[curso().diaIdx];
    const yo = () => actualDe(curso());
    const reg = () => curso().ejercicios[yo()];
    const ahora = () => reg().series.findIndex((s) => !s.hecha);

    // ---- Descanso ----
    const pintarReloj = () => {
      if (!el.isConnected) { clearInterval(reloj); reloj = null; pantallaEncendida(false); return; }
      const d = curso()?.descanso;
      if (!d) return;
      const queda = Math.ceil((d.fin - Date.now()) / 1000);
      if (queda <= 0) { terminarDescanso(); sonar('fin'); return; }
      const t = $('[data-reloj]', el);
      const texto = `${Math.floor(queda / 60)}:${String(queda % 60).padStart(2, '0')}`;
      if (t && t.textContent !== texto) {
        t.textContent = texto;
        if (queda <= 3) sonar('tic');
        $('[data-descanso] .lleno', el)?.setAttribute('stroke-dasharray', `${Math.min(100, ((d.fin - Date.now()) / 1000 / d.total) * 100)} 100`);
      }
    };
    const repintar = (arriba) => { el.innerHTML = cuerpo(ctx); pintarReloj(); if (arriba) window.scrollTo(0, 0); };
    const terminarDescanso = () => {
      ctx.guardar(acabarDescanso);
      repintar(true);
    };
    clearInterval(reloj);
    reloj = setInterval(pintarReloj, 250);
    pantallaEncendida(true);
    pintarReloj();

    // ---- Kilos y repeticiones ----
    const poner = (k, v) => ctx.guardar((s) => { const y = s.enCurso.ejercicios[actualDe(s.enCurso)].series[ahora()]; if (y) y[k] = v; });
    en(el, 'input', '[data-panel] input', (e, inp) => {
      const v = String(inp.value).replace(',', '.').trim();
      const numero = Number(v);
      if (v !== '' && !(numero >= 0)) return;
      poner(inp.dataset.k, v === '' ? '' : inp.dataset.k === 'kg' ? aKilos(numero) : Math.round(numero));
    });
    en(el, 'focusin', '[data-panel] input', (e, inp) => inp.select());
    en(el, 'click', '[data-paso]', (e, b) => {
      const inp = b.parentNode.querySelector('input');
      const esKg = inp.dataset.k === 'kg';
      const paso = esKg ? saltoVisible(ctx.datos.porId.ejercicio[reg().id]) : 1;
      const base = Number(String(inp.value).replace(',', '.')) || (esKg ? 0 : dia.ejercicios[yo()].reps[0]);
      const v = Math.max(esKg ? 0 : 1, Math.round((base + Number(b.dataset.paso) * paso) * 100) / 100);
      inp.value = v;
      poner(inp.dataset.k, esKg ? aKilos(v) : v);
    });

    // ---- Marcar la serie ----
    en(el, 'click', '[data-a="hecha"]', () => {
      const i = yo();
      const n = ahora();
      const x = dia.ejercicios[i];
      const ej = ejDe(ctx, dia, i);
      const s0 = reg().series[n];
      if (!(Number(s0.reps) > 0 && Number(s0.reps) <= 100)) return aviso('Pon cuántas repeticiones hiciste');
      if (Number(s0.kg) > 600) return aviso('Revisa el peso: es demasiado');
      if (s0.kg === '' && llevaPeso(ej, ctx.datos)) { $('[data-control="kg"]', el)?.classList.add('falta'); return aviso('Pon con cuánto peso la hiciste'); }
      abrirSonido();
      const previa = esAsistido(ej) ? 0 : mejorMarca(historialDe(ej.id));
      const deHoy = mejorMarca([{ series: reg().series.filter((s) => s.hecha).map((s) => ({ kg: Number(s.kg), reps: Number(s.reps) })) }]);
      const marca = mejorMarca([{ series: [{ kg: Number(s0.kg) || 0, reps: Number(s0.reps) }] }]);
      const record = previa > 0 && marca > Math.max(previa, deHoy) + 0.05;
      ctx.guardar((s) => {
        const lista = s.enCurso.ejercicios[i].series;
        lista[n].kg = Number(lista[n].kg) || 0;
        lista[n].hecha = true;
        if (record) { lista.forEach((y) => { delete y.record; }); lista[n].record = true; }
        s.enCurso.ultima = Date.now();
        // La siguiente serie ya trae el peso que conviene según lo que hiciste (o el mismo si estuvo en rango).
        const sig = lista[n + 1];
        if (sig && !sig.hecha) {
          const sg = siguienteSerie(lista[n].kg, lista[n].reps, x, saltoDe(ej), esAsistido(ej));
          sig.kg = sg ? limpio(sg.kg) : lista[n].kg;
          sig.reps = Math.min(x.reps[1], Math.max(x.reps[0], lista[n].reps));
        }
        const falta = lista.some((y) => !y.hecha) || pendiente(s.enCurso, i) >= 0;
        s.enCurso.descanso = falta ? { fin: Date.now() + x.descanso * 1000, total: x.descanso } : null;
      });
      repintar(true);
      if (record) { sonar('record'); aviso(`¡Récord en ${ej.nombre}!`); }
    });
    en(el, 'click', '[data-a="saltar"]', () => { abrirSonido(); terminarDescanso(); });
    en(el, 'click', '[data-a="siguiente"]', terminarDescanso);
    en(el, 'click', '[data-mas-tiempo]', (e, b) => {
      const mas = Number(b.dataset.masTiempo);
      ctx.guardar((s) => { const d = s.enCurso.descanso; if (d) { d.fin += mas * 1000; d.total = Math.max(d.total + mas, 1); } });
      pintarReloj();
    });
    en(el, 'click', '[data-ir]', (e, b) => { ctx.guardar((s) => { s.enCurso.actual = Number(b.dataset.ir); s.enCurso.descanso = null; }); repintar(true); });

    // Corregir una serie ya marcada.
    en(el, 'click', '[data-editar]', (e, b) => {
      const n = Number(b.dataset.editar);
      const i = yo(); // fijo: si el descanso acaba con la hoja abierta, el ejercicio actual cambia
      const s = reg().series[n];
      const c = hoja(`Corregir serie ${n + 1}`, `<div class="rejilla"><label class="campo"><span>Peso (${unidad()})</span><input inputmode="decimal" data-kg value="${mostrar(s.kg)}"></label>
        <label class="campo"><span>Repeticiones</span><input inputmode="numeric" data-reps value="${s.reps}"></label></div>
        <button class="btn" data-ok>Guardar</button><button class="btn sec" data-quitar>No la hice</button>`);
      en(c, 'click', '[data-ok]', () => {
        const kg = Number(String($('[data-kg]', c).value).replace(',', '.'));
        const reps = Math.round(Number($('[data-reps]', c).value));
        if (!(kg >= 0 && aKilos(kg) <= 600 && reps > 0 && reps <= 100)) return aviso('Revisa los números');
        ctx.guardar((st) => { const y = st.enCurso.ejercicios[i].series[n]; y.kg = aKilos(kg); y.reps = reps; delete y.record; });
        cerrarHoja(); repintar();
      });
      en(c, 'click', '[data-quitar]', () => {
        ctx.guardar((st) => { const l = st.enCurso.ejercicios[i].series; const [y] = l.splice(n, 1); y.hecha = false; delete y.record; l.push(y); st.enCurso.descanso = null; });
        cerrarHoja(); repintar();
      });
    });
    en(el, 'click', '[data-a="mas"]', () => {
      ctx.guardar((s) => { const l = s.enCurso.ejercicios[yo()].series; const u = l[l.length - 1]; l.push({ kg: u?.kg ?? '', reps: u?.reps ?? '', hecha: false }); });
      aviso('Agregué una serie');
      repintar();
    });
    en(el, 'click', '[data-a="menos"]', () => { ctx.guardar((s) => { const l = s.enCurso.ejercicios[yo()].series; if (!l[l.length - 1].hecha) l.pop(); }); repintar(); });
    en(el, 'click', '[data-a="tecnica"]', () => { const ej = ejDe(ctx, dia, yo()); hoja(ej.nombre, resumenTecnica(ctx, ej)); });

    // Máquina ocupada: otra opción para lo mismo, sólo por hoy y sin el equipo ocupado.
    // Lo que ya hiciste del anterior no se pierde: se guarda aparte y cuenta al terminar.
    const cambiarA = (i, ej) => ctx.guardar((s) => {
      const viejo = s.enCurso.ejercicios[i];
      const hechas = viejo.series.filter((y) => y.hecha);
      if (viejo.id === ej.id) return;
      const nuevo = nuevoRegistro(ej, dia.ejercicios[i], s.perfil?.nivel);
      if (hechas.length) {
        (s.enCurso.aparte ||= []).push({ id: viejo.id, series: hechas });
        nuevo.series = nuevo.series.slice(0, Math.max(1, nuevo.series.length - hechas.length));
      }
      s.enCurso.ejercicios[i] = nuevo;
      s.enCurso.descanso = null;
    });
    en(el, 'click', '[data-a="ocupada"]', () => {
      const i = yo();
      const actual = ejDe(ctx, dia, i);
      const opciones = variantesSinEquipo(actual, ctx.datos.ejercicios, ctx.estado.perfil);
      const luego = pendiente(curso(), i);
      const c = hoja('Haz esto en su lugar', `<p class="nota">Trabajan lo mismo que <b>${esc(actual.nombre)}</b> con otro equipo. El cambio es sólo por hoy.</p>
        ${opciones.length ? `<div class="lista">${opciones.map((x) => `<button data-var="${esc(x.id)}">${demo(x, 'mini')}<div class="crece"><b>${esc(x.nombre)}</b><small>${esc(NOMBRE_MUSCULO[x.musculo] || '')} · ${esc((x.equipo || []).map((id) => ctx.datos.porId.equipo[id]?.nombre).filter(Boolean)[0] || 'Sin equipo')}</small></div></button>`).join('')}</div>` : '<p class="vacio">No encontré otra opción con el equipo de tu gimnasio.</p>'}
        ${luego >= 0 && luego !== i ? '<button class="btn sec" data-luego>Dejarlo para después</button>' : ''}
        <button class="btn sec" data-siempre>Cambiarlo para siempre en mi rutina</button>`);
      en(c, 'click', '[data-var]', (ev, bv) => { cambiarA(i, ctx.datos.porId.ejercicio[bv.dataset.var]); cerrarHoja(); aviso('Cambiado sólo por hoy'); repintar(true); });
      en(c, 'click', '[data-luego]', () => { ctx.guardar((s) => { s.enCurso.actual = luego; s.enCurso.descanso = null; }); cerrarHoja(); repintar(true); });
      en(c, 'click', '[data-siempre]', () => { cerrarHoja(); abrirCambio(ctx, dia, i, () => { cambiarA(i, ejercicioDe(ctx.estado, ctx.datos, dia, i)); repintar(true); }); });
    });

    // ---- Cerrar ----
    const terminar = () => {
      const juntas = new Map();
      [...(curso().aparte || []), ...curso().ejercicios].forEach((e) => {
        const series = e.series.filter((s) => s.hecha && Number(s.reps) > 0).map((s) => ({ kg: Number(s.kg) || 0, reps: Number(s.reps) }));
        if (series.length) juntas.set(e.id, [...(juntas.get(e.id) || []), ...series]);
      });
      const ejercicios = [...juntas].map(([id, series]) => ({ id, series }));
      if (!ejercicios.length) return aviso('Marca al menos una serie hecha');
      // Si se quedó abierta de otro día, cuenta el día en que marcaste la última serie y el tiempo del plan.
      const ultima = new Date(curso().ultima || Date.now());
      const corrido = Math.round((ultima - curso().inicio) / 60000);
      const minutos = corrido > 240 ? dia.minutos : Math.max(1, corrido);
      const fecha = hoy(ultima);
      const ganadas = (s) => medallas(s, (id) => ctx.datos.porId.ejercicio[id]).filter((m) => m.ganada).map((m) => m.id);
      ctx.guardar((s) => {
        s.medallasAntes = ganadas(s);
        s.sesiones.push({ fecha, rutina: s.rutina.creada, diaIdx: s.enCurso.diaIdx, nombre: nombreDia(dia), minutos, ejercicios });
        s.medallas = ganadas(s); // una medalla ganada ya no se pierde
        s.enCurso = null;
      });
      sonar('record');
      cerrarHoja();
      ctx.ir(`logro/${ctx.estado.sesiones.length - 1}`);
    };
    en(el, 'click', '[data-a="terminar"]', terminar);
    en(el, 'click', '[data-a="antes"]', () => {
      const todas = curso().ejercicios.flatMap((e) => e.series);
      const hechas = todas.filter((s) => s.hecha).length;
      const c = hoja('¿Hasta aquí por hoy?', `<p class="nota">${hechas ? `Llevas ${hechas} de ${todas.length} series. Lo que hiciste cuenta: guárdalo.` : 'Todavía no marcas ninguna serie.'}</p>
        ${hechas ? '<button class="btn" data-ok>Guardar lo que hice</button>' : ''}<button class="btn sec" data-cerrar>Seguir entrenando</button><button class="btn peligro" data-tirar>Descartar sin guardar</button>`);
      en(c, 'click', '[data-ok]', terminar);
      en(c, 'click', '[data-tirar]', () => { ctx.guardar({ enCurso: null }); cerrarHoja(); ctx.ir('hoy'); });
    });
  },
};
