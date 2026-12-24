// Sesión en vivo a pantalla completa: cada ejercicio es una lámina y se desliza al siguiente. La meta ya viene puesta,
// un toque marca la serie y el descanso sale en la misma pantalla.
import { esc, en, $, ICONO, hoja, cerrarHoja, aviso, demo, fotoGrande, ayuda, GLOSARIO, NOMBRE_MUSCULO } from '../ui.js';
import { abrirPasos } from '../pasos.js';
import { ejercicioDe, textoDescanso, completo, pendiente, actualDe, acabarDescanso, hechasDe } from '../plan.js';
import { medallas, metaSemana } from '../logros.js';
import { sugerir, variantesSinEquipo, siguienteSerie, esAsistido, esTiempo, RANGO_TIEMPO, mejorMarca, nombreDia, versionCorta, calentamiento, discosPorLado, DISCOS_KG, DISCOS_LB } from '../motor-rutina.js';
import { historialDe, hoy } from '../store.js';
import { unidad, enLibras, mostrar, aKilos, peso, limpio, saltoDe, saltoVisible } from '../unidades.js';
import { pantallaEncendida, abrirSonido, sonar } from '../sensores.js';
import { abrirCambio } from './entreno.js';

let conteo = null; // { desde, i }: segundos que llevas aguantando
let reloj = null; // actualiza el descanso mientras esta pantalla está abierta

// ¿Lleva peso? Lo que se hace sólo con el cuerpo no pide kilos (pero deja ponerlos).
const llevaPeso = (ej, datos) => (ej.equipo || []).some((id) => ['selectorizada', 'discos', 'poleas', 'peso_libre'].includes(datos.porId.equipo[id]?.categoria) && !/barra_dominadas|paralelas/.test(id));

// Los que se aguantan (plancha) se cuentan en segundos, no en repeticiones.
const planDe = (ej, x) => (esTiempo(ej.id) ? { ...x, reps: RANGO_TIEMPO } : x);

function nuevoRegistro(ej, x, nivel, cuantas = x.series) {
  if (esTiempo(ej.id)) {
    const ult = historialDe(ej.id).pop();
    const seg = ult ? Math.min(120, Math.max(...ult.series.map((s) => s.reps))) : RANGO_TIEMPO[0];
    return { id: ej.id, series: Array.from({ length: cuantas }, () => ({ kg: 0, reps: seg, hecha: false })) };
  }
  const sug = sugerir(historialDe(ej.id), x, saltoDe(ej), nivel, esAsistido(ej));
  return { id: ej.id, series: Array.from({ length: cuantas }, () => ({ kg: sug.kg == null ? '' : limpio(sug.kg), reps: sug.tipo === 'prueba' ? x.reps[1] : sug.reps, hecha: false })) };
}

// minutos: si pediste la versión corta, entran menos ejercicios y menos series.
export function abrir(ctx, idx, minutos = 0) {
  const dia = ctx.estado.rutina.dias[idx];
  const corta = minutos ? versionCorta(dia, minutos) : null;
  ctx.guardar((s) => {
    s.enCurso = { diaIdx: idx, inicio: Date.now(), actual: 0, ...(corta ? { corta: minutos } : {}), ejercicios: dia.ejercicios.slice(0, corta ? corta.length : undefined).map((x, i) => nuevoRegistro(ejercicioDe(s, ctx.datos, dia, i), x, s.perfil?.nivel, corta ? corta[i] : x.series)) };
  });
}

// Si cambiaste tu rutina con el entrenamiento abierto, lo que aún no empiezas toma el ejercicio nuevo.
// Lo que cambiaste «sólo por hoy» se respeta.
function alCorriente(ctx, dia) {
  const { enCurso } = ctx.estado;
  const viejos = enCurso.ejercicios.map((r, i) => i).filter((i) => { const r = enCurso.ejercicios[i]; return !r.hoy && !r.series.some((s) => s.hecha) && r.id !== ejercicioDe(ctx.estado, ctx.datos, dia, i).id; });
  if (!viejos.length) return;
  ctx.guardar((s) => viejos.forEach((i) => { s.enCurso.ejercicios[i] = nuevoRegistro(ejercicioDe(s, ctx.datos, dia, i), dia.ejercicios[i], s.perfil?.nivel, s.enCurso.ejercicios[i].series.length); }));
}

const textoSerie = (s, id) => (esTiempo(id) ? `${s.reps} s` : s.kg ? `${peso(s.kg)} × ${s.reps}` : `${s.reps} reps`);

function control(k, etiqueta, valor, vacio) {
  return `<div class="control" data-control="${k}"><span aria-hidden="true">${etiqueta}</span><div>
    <button data-paso="-1" aria-label="Menos ${etiqueta.toLowerCase()}">${ICONO.menos}</button>
    <input inputmode="${k === 'kg' ? 'decimal' : 'numeric'}" data-k="${k}" value="${esc(valor)}" placeholder="${vacio}" aria-label="${etiqueta}">
    <button data-paso="1" aria-label="Más ${etiqueta.toLowerCase()}">${ICONO.mas}</button></div></div>`;
}

function ejDe(ctx, dia, i) {
  return ctx.datos.porId.ejercicio[ctx.estado.enCurso.ejercicios[i].id] || ejercicioDe(ctx.estado, ctx.datos, dia, i);
}

// Panel: controles de la serie que toca, descanso o ejercicio terminado. vivo = es la lámina que se está viendo.
function panel(ctx, dia, i, vivo = true) {
  const curso = ctx.estado.enCurso;
  const reg = curso.ejercicios[i];
  const ej = ejDe(ctx, dia, i);
  const x = planDe(ej, dia.ejercicios[i]);
  const seg = esTiempo(ej.id);
  const asis = esAsistido(ej);
  const n = reg.series.findIndex((s) => !s.hecha);
  const historial = historialDe(ej.id);

  if (curso.descanso && vivo) {
    const otro = n < 0 ? pendiente(curso, i) : -1;
    const sig = otro >= 0 ? ejDe(ctx, dia, otro) : null;
    const s = reg.series[n];
    const hecha = [...reg.series].reverse().find((y) => y.hecha);
    const cambio = s && hecha && !seg && siguienteSerie(Number(hecha.kg), Number(hecha.reps), x, saltoDe(ej), asis);
    return `<section class="descansa" data-descanso><p>Descansa</p><b data-reloj role="timer">0:00</b><div class="via"><i></i></div>
      <p class="linea">${sig ? `Sigue <b>${esc(sig.nombre)}</b>` : `Sigue la serie ${n + 1} de ${reg.series.length}: <b>${textoSerie(s, ej.id)}</b>${cambio && cambio.tipo !== 'igual' ? `<br>${esc(cambio.texto)}` : ''}`}</p>
      <div class="botones"><button class="chip" data-mas-tiempo="-15">−15 s</button><button class="chip" data-mas-tiempo="15">+15 s</button></div></section>`;
  }
  if (n < 0) return `<p class="linea"><span class="palomita">${ICONO.check}</span> <b>Ejercicio terminado.</b> ${pendiente(curso, i) >= 0 ? 'Vamos por el que sigue.' : 'Era el último.'}</p>`;
  const s = reg.series[n];
  const cual = `<p class="linea"><b>Serie ${n + 1} de ${reg.series.length}</b> · ${x.reps[0]} a ${x.reps[1]} ${seg ? 'segundos' : 'reps'}${antes(historial, n, ej.id)}</p>`;
  if (seg) {
    const contando = conteo?.i === i;
    return `<section data-serie="${n}">${cual}
      <div class="aguanta"><b data-conteo>${contando ? '0' : s.reps}</b><small>segundos</small></div>
      <div class="datos-serie">${ayuda('segundos', '¿Cómo se cuenta?')}${contando ? '' : '<button class="enlace" data-a="hecha">Ya la hice: anotar</button>'}</div></section>`;
  }
  const con = llevaPeso(ej, ctx.datos) || asis;
  const sug = sugerir(historial, x, saltoDe(ej), ctx.estado.perfil?.nivel, asis);
  const hayHecha = reg.series.some((y) => y.hecha);
  const texto = !con && sug.tipo === 'prueba' ? `Hazla sólo con tu cuerpo y cuida la técnica. Si no llegas a ${x.reps[0]}, haz las que salgan bien.` : esc(sug.texto.replace(/^Primera vez: (.)/, (_, l) => l.toUpperCase()));
  return `<section data-serie="${n}">${cual}
    ${hayHecha || sug.tipo === 'mantener' ? '' : `<p class="consejo">${texto}</p>`}
    <div class="controles">${control('kg', asis ? `${unidad()} de ayuda` : con ? (unidad() === 'lb' ? 'libras' : 'kilos') : `${unidad()} extra`, s.kg === '' ? '' : mostrar(s.kg), con ? `¿${unidad()}?` : '0')}${control('reps', 'repeticiones', s.reps, x.reps[0])}</div>
    <div class="datos-serie">${ayuda('reserva', `Para cuando te salgan ${x.rir} más`)}${asis ? ayuda('ayuda', 'Ayuda') : ''}${barraDe(ej) != null && Number(s.kg) > 0 ? `<button class="ayuda" data-a="discos">${ICONO.disco} ${esc(textoDiscos(ctx, ej, Number(s.kg)))}</button>` : ''}</div>
  </section>`;
}

// Lo que hiciste la vez pasada en esta misma serie (o en la última, si hiciste menos).
function antes(historial, n, id) {
  const ult = historial[historial.length - 1];
  if (!ult) return '';
  return `<br>La vez pasada: ${esc(textoSerie(ult.series[Math.min(n, ult.series.length - 1)], id))}`;
}

// ---- Discos ----
// Qué se carga con discos y cuánto pesa la barra. En máquinas de discos no se cuenta el peso del carro: cambia con cada marca.
const DE_DISCOS = ['prensa_45', 'hack', 'press_pecho_discos', 'press_inclinado_discos', 'press_hombro_discos', 'jalon_discos', 'remo_discos', 'hip_thrust_maquina'];
function barraDe(ej) {
  const eq = ej.equipo || [];
  if (eq.includes('barra_olimpica')) return 'barra';
  return eq.some((id) => DE_DISCOS.includes(id)) ? 'maquina' : null;
}
const BARRAS = () => (enLibras() ? [45, 35] : [20, 15]);
const pesoBarra = (ctx, ej) => (barraDe(ej) === 'maquina' ? 0 : BARRAS()[ctx.estado.barraChica ? 1 : 0]);
function textoDiscos(ctx, ej, kg) {
  const r = discosPorLado(mostrar(kg), pesoBarra(ctx, ej), enLibras() ? DISCOS_LB : DISCOS_KG);
  if (r.menos) return `Pesa menos que la barra (${pesoBarra(ctx, ej)} ${unidad()})`;
  if (!r.discos.length) return 'Sólo la barra, sin discos';
  return `Cada lado: ${r.discos.join(' + ')}${r.falta ? ' (aprox.)' : ''}`;
}
function hojaDiscos(ctx, ej, kg, alCambiar) {
  const b = pesoBarra(ctx, ej);
  const r = discosPorLado(mostrar(kg), b, enLibras() ? DISCOS_LB : DISCOS_KG);
  const alto = (d) => 44 + 76 * Math.sqrt(d / (enLibras() ? 45 : 25));
  const c = hoja('Qué discos poner', `<div class="barra-discos" role="img" aria-label="${esc(textoDiscos(ctx, ej, kg))}"><i class="manga"></i>${r.discos.map((d) => `<span style="height:${alto(d).toFixed(0)}px" data-d="${d}">${d}</span>`).join('')}<i class="punta"></i></div>
    <p class="sub centro"><b>${mostrar(kg)} ${unidad()} en total</b><br>${esc(textoDiscos(ctx, ej, kg))}${b ? ` · la barra pesa ${b}` : ''}</p>
    ${r.falta ? `<p class="nota centro">Con discos normales te faltan ${r.falta} ${unidad()}: redondea hacia abajo.</p>` : ''}
    ${b ? `<div class="seg" role="group" aria-label="Peso de la barra">${BARRAS().map((n, i) => `<button data-barra="${i}" aria-pressed="${n === b}">Barra de ${n} ${unidad()}</button>`).join('')}</div>` : '<p class="nota">No contamos lo que pesa la máquina vacía: cambia con cada marca. Lo importante es usar siempre la misma cuenta.</p>'}
    <p class="nota">Pon los mismos discos en los dos lados y usa seguros.</p>`);
  en(c, 'click', '[data-barra]', (e, x) => { ctx.guardar({ barraChica: x.dataset.barra === '1' }); hojaDiscos(ctx, ej, kg, alCambiar); alCambiar(); });
}

// ---- Calentamiento del primer ejercicio pesado ----
function calienta(ctx, ej, reg) {
  const kg = Number(reg.series.find((s) => !s.hecha)?.kg) || 0;
  return llevaPeso(ej, ctx.datos) && !esAsistido(ej) ? calentamiento(kg, saltoDe(ej)) : [];
}
function hojaCalienta(ctx, ej, reg) {
  const pasos = calienta(ctx, ej, reg);
  const ya = ctx.estado.enCurso.calento || [];
  const c = hoja('Primero calienta', `<p class="sub">${GLOSARIO.calentar[1]}</p>
    ${pasos.length ? `<p class="sec">Para ${esc(ej.nombre)}, hoy</p><div class="chips suelto">${pasos.map((p, i) => `<button class="chip" data-calento="${i}" aria-pressed="${ya.includes(i)}">${peso(limpio(p.kg))} × ${p.reps}</button>`).join('')}</div>` : ''}
    <button class="btn" data-cerrar>Ya calenté</button>`);
  en(c, 'click', '[data-calento]', (e, b) => {
    const i = Number(b.dataset.calento);
    ctx.guardar((s) => { const l = new Set(s.enCurso.calento || []); if (!l.delete(i)) l.add(i); s.enCurso.calento = [...l]; });
    b.setAttribute('aria-pressed', ctx.estado.enCurso.calento.includes(i));
  });
}

function pie(ctx, i, vivo = true) {
  const curso = ctx.estado.enCurso;
  const reg = curso.ejercicios[i];
  const hecho = completo(reg);
  if (pendiente(curso, i) < 0 && hecho) return '<button class="btn" data-a="terminar">Terminar entrenamiento</button>';
  if (curso.descanso && vivo) return '<button class="btn blanco" data-a="saltar">Ya descansé, seguir</button>';
  if (hecho) return '<button class="btn" data-a="siguiente">Siguiente ejercicio</button>';
  if (esTiempo(reg.id)) return conteo?.i === i ? `<button class="btn enorme" data-a="parar">${ICONO.check} Ya bajé</button>` : '<button class="btn enorme" data-a="contar">Empezar a contar</button>';
  return `<button class="btn enorme" data-a="hecha">${ICONO.check} Serie lista</button>`;
}

// Lo que va sobre la foto. Sólo la lámina que se ve responde a los toques; las vecinas son una copia quieta (sin data-*).
function capa(ctx, dia, i, vivo) {
  const curso = ctx.estado.enCurso;
  const reg = curso.ejercicios[i];
  const ej = ejDe(ctx, dia, i);
  const nota = ctx.estado.notas?.[ej.id];
  const nadie = !curso.ejercicios.some((e) => e.series.some((s) => s.hecha));
  const largo = ej.nombre.length > 34 ? 'largo' : ej.nombre.length > 20 ? 'medio' : '';
  const boton = (a, icono, texto, extra = '') => `<button data-a="${a}" ${extra}><i>${icono}</i><span>${texto}</span></button>`;
  const html = `<div class="lado">${boton('tecnica', ICONO.ver, 'Cómo')}${completo(reg) ? '' : boton('ocupada', ICONO.cambiar, 'Cambiar', 'aria-label="Está ocupada: cambiar ejercicio"')}${boton('nota', ICONO.nota, 'Nota', `class="b-nota ${nota ? 'con' : ''}"`)}${boton('opciones', ICONO.puntos, 'Más')}</div>
    <h2 class="${largo}">${esc(ej.nombre)}</h2>
    ${nota && !(curso.descanso && vivo) ? `<p class="mi-nota-c">${ICONO.nota}<span>${esc(nota)}</span></p>` : ''}
    ${reg.series.some((s) => s.hecha) ? `<div class="hechas">${reg.series.map((s, n) => (s.hecha ? `<button data-editar="${n}" aria-label="Corregir serie ${n + 1}">${ICONO.check}${esc(textoSerie(s, ej.id))}${s.record ? ' <em>récord</em>' : ''}</button>` : '')).join('')}</div>` : ''}
    <div data-panel data-ej="${i}">${panel(ctx, dia, i, vivo)}</div>
    <div class="pie-c" data-pie>${pie(ctx, i, vivo)}</div>
    ${nadie ? '<button class="enlace" data-a="calentar">Primero calienta 5 minutos</button>' : `<p class="pista">${conteo ? '' : i < curso.ejercicios.length - 1 ? 'Desliza para ver el que sigue' : 'Es el último de hoy'}</p>`}`;
  return vivo ? html : html.replace(/ data-/g, ' x-').replace(/<(button|input)/g, '<$1 tabindex="-1"');
}

const tramos = (curso, i) => curso.ejercicios.map((e, k) => `<button data-ir="${k}" aria-label="Ejercicio ${k + 1}" ${k === i ? 'aria-current="step"' : ''}><i style="width:${(e.series.filter((s) => s.hecha).length / e.series.length) * 100}%"></i></button>`).join('');

function cuerpo(ctx) {
  const curso = ctx.estado.enCurso;
  const dia = ctx.estado.rutina.dias[curso.diaIdx];
  const i = actualDe(curso);
  return `<div class="tramos fijo" role="group" aria-label="Ejercicios de hoy">${tramos(curso, i)}</div>
    <div class="reel"><div class="cinta">${curso.ejercicios.map((e, k) => `<section class="lamina" data-k="${k}" data-id="${esc(e.id)}">${fotoGrande(ejDe(ctx, dia, k))}<div class="velo"></div><div class="capa"></div></section>`).join('')}</div></div>`;
}

// Hay otra sesión con series anotadas: no se pisa sin preguntar.
const otraAbierta = (ctx, idx) => ctx.estado.enCurso && ctx.estado.enCurso.diaIdx !== idx && hechasDe(ctx.estado.enCurso) > 0;
function pintarOtra(ctx, idx) {
  const { dias } = ctx.estado.rutina;
  const abierto = dias[ctx.estado.enCurso.diaIdx];
  return `<div class="tarjeta realce" data-otra><span class="etq ojo">Sin terminar</span><h2>${esc(abierto ? nombreDia(abierto) : 'Otro entrenamiento')}</h2>
      <p class="nota">Tienes series anotadas en ese entrenamiento. Termínalo primero para no perderlas.</p>
      <a class="btn" href="#/sesion/${ctx.estado.enCurso.diaIdx}">Seguir con ese</a>
      <button class="btn peligro" data-a="pisar">Descartarlo y empezar ${esc(nombreDia(dias[idx]))}</button></div>`;
}

export default {
  pestana: 'entreno',
  sinNav: true,
  cabecera: (ctx) => { const d = ctx.estado.rutina?.dias[Number(ctx.params[0] ?? ctx.estado.enCurso?.diaIdx ?? 0)]; return { titulo: d ? nombreDia(d) : 'Entrenando', atras: 'hoy', sinPerfil: true }; },
  render(ctx) {
    const idx = Number(ctx.params[0] ?? ctx.estado.enCurso?.diaIdx ?? 0);
    if (!ctx.estado.rutina?.dias[idx]) return '<p class="vacio">Ese entrenamiento no existe.</p>';
    if (!ctx.estado.rutina.dias[idx].ejercicios.length) return `<p class="vacio">Este día está vacío.</p><a class="btn" href="#/editar/${idx}">Agregar ejercicios</a>`;
    if (otraAbierta(ctx, idx)) return pintarOtra(ctx, idx);
    if (!ctx.estado.enCurso || ctx.estado.enCurso.diaIdx !== idx) abrir(ctx, idx, [20, 30, 45].includes(Number(ctx.params[1])) ? Number(ctx.params[1]) : 0);
    alCorriente(ctx, ctx.estado.rutina.dias[idx]);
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
      if (!el.isConnected) { clearInterval(reloj); reloj = null; conteo = null; pantallaEncendida(false); return; }
      if (conteo) { const c = $('[data-conteo]', el); const v = String(Math.floor((Date.now() - conteo.desde) / 1000)); if (c && c.textContent !== v) c.textContent = v; }
      const d = curso()?.descanso;
      if (!d) return;
      const queda = Math.ceil((d.fin - Date.now()) / 1000);
      if (queda <= 0) { if (!dedo) { terminarDescanso(); sonar('fin'); } return; }
      const t = $('[data-reloj]', el);
      const texto = `${Math.floor(queda / 60)}:${String(queda % 60).padStart(2, '0')}`;
      if (t && t.textContent !== texto) {
        t.textContent = texto;
        if (queda <= 3) sonar('tic');
        const via = $('[data-descanso] .via i', el);
        if (via) via.style.width = `${Math.min(100, ((d.fin - Date.now()) / 1000 / d.total) * 100)}%`;
      }
    };
    // ---- Láminas ----
    const reel = $('.reel', el);
    const cinta = $('.cinta', el);
    const laminas = [...cinta.children];
    let dedo = null; // { x, y, eje, puntos }: mientras se arrastra
    const mover = (dy = 0, animar = true) => {
      cinta.style.transition = animar ? '' : 'none';
      cinta.style.transform = `translate3d(0, calc(${yo() * -100}% + ${dy}px), 0)`;
    };
    const repintar = () => {
      const i = yo();
      $('.tramos', el).innerHTML = tramos(curso(), i);
      laminas.forEach((l, k) => {
        const { id } = curso().ejercicios[k];
        if (l.dataset.id !== id) { l.dataset.id = id; $('.foto-grande-c', l).outerHTML = fotoGrande(ejDe(ctx, dia, k)); }
        const vivo = k === i;
        l.inert = !vivo;
        l.classList.toggle('viendo', vivo);
        l.classList.toggle('lejos', Math.abs(k - i) > 1);
        l.classList.toggle('en-descanso', vivo && Boolean(curso().descanso));
        $('.capa', l).innerHTML = capa(ctx, dia, k, vivo);
      });
      pintarReloj();
      mover();
    };
    const terminarDescanso = () => {
      ctx.guardar(acabarDescanso);
      repintar();
    };
    // Deslizar como en TikTok. Lo decide la app (distancia o velocidad) y no el navegador, para que sea igual en todos los teléfonos.
    // El descanso sigue corriendo al cambiar de ejercicio.
    const irA = (k) => { if (k !== yo()) ctx.guardar((s) => { s.enCurso.actual = k; }); repintar(); };
    const vecina = (dy) => { const k = yo() + (dy < 0 ? 1 : -1); return k >= 0 && k < laminas.length ? k : -1; };
    reel.addEventListener('touchstart', (e) => { dedo = e.touches.length === 1 && !conteo ? { x: e.touches[0].clientX, y: e.touches[0].clientY, eje: '', puntos: [] } : null; }, { passive: true });
    reel.addEventListener('touchmove', (e) => {
      if (!dedo) return;
      const { clientX: x, clientY: y } = e.touches[0];
      const dy = y - dedo.y;
      if (!dedo.eje) {
        if (Math.max(Math.abs(dy), Math.abs(x - dedo.x)) < 8) return;
        dedo.eje = Math.abs(dy) > Math.abs(x - dedo.x) ? 'y' : 'x';
        if (dedo.eje === 'y' && document.activeElement?.matches('input')) document.activeElement.blur();
      }
      if (dedo.eje !== 'y') return;
      if (e.cancelable) e.preventDefault();
      dedo.puntos = [...dedo.puntos.filter((p) => e.timeStamp - p.t < 90), { y, t: e.timeStamp }];
      mover(vecina(dy) < 0 ? dy * 0.25 : dy, false);
    }, { passive: false });
    const soltar = (e) => {
      const d = dedo;
      dedo = null;
      if (d?.eje !== 'y' || !curso()) return;
      const [p, u] = [d.puntos[0], d.puntos[d.puntos.length - 1]];
      const dy = u.y - d.y;
      const v = u.t > p.t ? (u.y - p.y) / (u.t - p.t) : 0; // px por milisegundo
      const pasa = e.type === 'touchend' && (Math.abs(dy) > reel.clientHeight * 0.2 || (Math.abs(dy) > 24 && Math.abs(v) > 0.3 && v * dy > 0));
      const k = pasa ? vecina(dy) : -1;
      if (k >= 0) irA(k); else mover();
    };
    reel.addEventListener('touchend', soltar);
    reel.addEventListener('touchcancel', soltar);
    let rueda = 0;
    reel.addEventListener('wheel', (e) => { // en computadora, con la rueda
      if (Math.abs(e.deltaY) < 12 || conteo || Date.now() - rueda < 600) return;
      rueda = Date.now();
      const k = vecina(-e.deltaY);
      if (k >= 0) irA(k);
    }, { passive: true });
    reel.addEventListener('scroll', () => { reel.scrollTop = 0; }); // el navegador a veces la recorre al enfocar un campo
    // El teclado del teléfono tapa lo de abajo: los controles suben con él. 
    const vv = window.visualViewport;
    const acomoda = () => {
      if (!el.isConnected) { vv?.removeEventListener('resize', acomoda); vv?.removeEventListener('scroll', acomoda); return; }
      const tapado = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
      reel.style.setProperty('--tapado', `${tapado > 80 ? tapado : 0}px`);
      reel.classList.toggle('tecleando', tapado > 80);
    };
    vv?.addEventListener('resize', acomoda); vv?.addEventListener('scroll', acomoda);
    clearInterval(reloj);
    reloj = setInterval(pintarReloj, 250);
    pantallaEncendida(true);
    repintar();

    // ---- Kilos y repeticiones ----
    // Al cambiar el peso se actualizan los discos y el calentamiento, sin tocar los campos.
    const repintarAyudas = () => {
      const ej = ejDe(ctx, dia, yo());
      const kg = Number(reg().series[ahora()]?.kg) || 0;
      const b = $('[data-a="discos"]', el);
      if (b && kg > 0) b.innerHTML = `${ICONO.disco} ${esc(textoDiscos(ctx, ej, kg))}`;
    };
    const poner = (k, v) => ctx.guardar((s) => { const y = s.enCurso.ejercicios[actualDe(s.enCurso)].series[ahora()]; if (y) y[k] = v; });
    en(el, 'input', '[data-panel] input', (e, inp) => {
      const v = String(inp.value).replace(',', '.').trim();
      const numero = Number(v);
      if (v !== '' && !(numero >= 0)) return;
      poner(inp.dataset.k, v === '' ? '' : inp.dataset.k === 'kg' ? aKilos(numero) : Math.round(numero));
    });
    en(el, 'click', '[data-a="contar"]', () => { abrirSonido(); conteo = { desde: Date.now(), i: yo() }; repintar(); });
    const parar = () => {
      const seg = conteo ? Math.round((Date.now() - conteo.desde) / 1000) : 0;
      conteo = null;
      if (seg < 1) return repintar();
      poner('reps', Math.min(seg, 600));
      marcar();
    };
    en(el, 'click', '[data-a="parar"]', parar);
    en(el, 'click', '[data-a="discos"]', () => { const ej = ejDe(ctx, dia, yo()); hojaDiscos(ctx, ej, Number(reg().series[ahora()]?.kg) || 0, () => { $('[data-panel]', el).innerHTML = panel(ctx, dia, yo()); }); });
    en(el, 'click', '[data-a="calentar"]', () => hojaCalienta(ctx, ejDe(ctx, dia, yo()), reg()));
    const abrirNota = () => {
      const ej = ejDe(ctx, dia, yo());
      const c = hoja('Tu nota', `<p class="nota">Para acordarte la próxima vez en <b>${esc(ej.nombre)}</b>: la altura del asiento, el agarre, lo que sentiste.</p>
        <label class="campo"><input data-nota maxlength="120" value="${esc(ctx.estado.notas?.[ej.id] || '')}" placeholder="Ej.: asiento en el 4" aria-label="Tu nota"></label><button class="btn" data-ok>Guardar</button>`);
      en(c, 'click', '[data-ok]', () => {
        const v = $('[data-nota]', c).value.trim();
        ctx.guardar((s) => { s.notas = { ...(s.notas || {}) }; if (v) s.notas[ej.id] = v; else delete s.notas[ej.id]; });
        cerrarHoja(); repintar();
      });
    };
    en(el, 'click', '[data-a="nota"]', abrirNota);
    en(el, 'focusin', '[data-panel] input', (e, inp) => inp.select());
    en(el, 'click', '[data-paso]', (e, b) => {
      const inp = b.parentNode.querySelector('input');
      const esKg = inp.dataset.k === 'kg';
      const paso = esKg ? saltoVisible(ctx.datos.porId.ejercicio[reg().id]) : 1;
      const base = Number(String(inp.value).replace(',', '.')) || (esKg ? 0 : dia.ejercicios[yo()].reps[0]);
      const v = Math.max(esKg ? 0 : 1, Math.round((base + Number(b.dataset.paso) * paso) * 100) / 100);
      inp.value = v;
      poner(inp.dataset.k, esKg ? aKilos(v) : v);
      if (esKg) repintarAyudas();
    });

    // ---- Marcar la serie ----
    const marcar = () => {
      const i = yo();
      const n = ahora();
      const x = dia.ejercicios[i];
      const ej = ejDe(ctx, dia, i);
      const s0 = reg().series[n];
      // Lo que se ve en pantalla manda: si no es un número, se avisa en vez de guardar el valor de antes.
      const mal = [...el.querySelectorAll('[data-panel] input')].find((x) => x.value.trim() !== '' && !(Number(x.value.replace(',', '.')) >= 0));
      if (mal) { mal.closest('[data-control]')?.classList.add('falta'); return aviso(mal.dataset.k === 'kg' ? 'Revisa el peso: sólo números' : 'Revisa las repeticiones: sólo números'); }
      if (!(Number(s0.reps) > 0 && Number(s0.reps) <= (esTiempo(ej.id) ? 600 : 100))) return aviso(esTiempo(ej.id) ? 'Pon cuántos segundos aguantaste' : 'Pon cuántas repeticiones hiciste');
      conteo = null;
      if (Number(s0.kg) > 600) return aviso('Revisa el peso: es demasiado');
      if (s0.kg === '' && !esTiempo(ej.id) && llevaPeso(ej, ctx.datos)) { $('[data-control="kg"]', el)?.classList.add('falta'); return aviso('Pon con cuánto peso la hiciste'); }
      abrirSonido();
      const previa = esAsistido(ej) ? 0 : mejorMarca(historialDe(ej.id));
      const deHoy = mejorMarca([{ series: reg().series.filter((s) => s.hecha).map((s) => ({ kg: Number(s.kg), reps: Number(s.reps) })) }]);
      const marca = mejorMarca([{ series: [{ kg: Number(s0.kg) || 0, reps: Number(s0.reps) }] }]);
      const record = previa > 0 && marca > Math.max(previa, deHoy) + 0.05;
      ctx.guardar((s) => {
        const lista = s.enCurso.ejercicios[i].series;
        // El tiempo cuenta desde que empiezas (con unos minutos de calentamiento), no desde que abres la pantalla.
        if (!hechasDe(s.enCurso)) s.enCurso.inicio = Math.max(s.enCurso.inicio, Date.now() - 5 * 60000);
        lista[n].kg = Number(lista[n].kg) || 0;
        lista[n].hecha = true;
        if (record) { lista.forEach((y) => { delete y.record; }); lista[n].record = true; }
        s.enCurso.ultima = Date.now();
        // La siguiente serie ya trae el peso que conviene según lo que hiciste (o el mismo si estuvo en rango).
        const sig = lista[n + 1];
        if (sig && !sig.hecha && !esTiempo(ej.id)) {
          const sg = siguienteSerie(lista[n].kg, lista[n].reps, x, saltoDe(ej), esAsistido(ej));
          sig.kg = sg ? limpio(sg.kg) : lista[n].kg;
          sig.reps = Math.min(x.reps[1], Math.max(x.reps[0], lista[n].reps));
        }
        const falta = lista.some((y) => !y.hecha) || pendiente(s.enCurso, i) >= 0;
        s.enCurso.descanso = falta ? { fin: Date.now() + x.descanso * 1000, total: x.descanso } : null;
      });
      repintar();
      if (record) { sonar('record'); aviso(`¡Récord en ${ej.nombre}!`); }
    };
    en(el, 'click', '[data-a="hecha"]', () => (conteo ? parar() : marcar()));
    en(el, 'click', '[data-a="saltar"]', () => { abrirSonido(); terminarDescanso(); });
    en(el, 'click', '[data-a="siguiente"]', terminarDescanso);
    en(el, 'click', '[data-mas-tiempo]', (e, b) => {
      const mas = Number(b.dataset.masTiempo);
      ctx.guardar((s) => { const d = s.enCurso.descanso; if (d) { d.fin += mas * 1000; d.total = Math.max(d.total + mas, 1); } });
      pintarReloj();
    });
    en(el, 'click', '[data-ir]', (e, b) => { if (!conteo) irA(Number(b.dataset.ir)); });

    // Corregir una serie ya marcada.
    en(el, 'click', '[data-editar]', (e, b) => {
      const n = Number(b.dataset.editar);
      const i = yo(); // fijo: si el descanso acaba con la hoja abierta, el ejercicio actual cambia
      const s = reg().series[n];
      const seg = esTiempo(reg().id);
      const c = hoja(`Corregir serie ${n + 1}`, `<div class="rejilla"><label class="campo" ${seg ? 'hidden' : ''}><span>Peso (${unidad()})</span><input inputmode="decimal" data-kg value="${mostrar(s.kg)}"></label>
        <label class="campo"><span>${seg ? 'Segundos' : 'Repeticiones'}</span><input inputmode="numeric" data-reps value="${s.reps}"></label></div>
        <button class="btn" data-ok>Guardar</button><button class="btn sec" data-quitar>No la hice</button>`);
      en(c, 'click', '[data-ok]', () => {
        const escrito = $('[data-kg]', c).value.trim();
        if (!escrito && !seg && llevaPeso(ejDe(ctx, dia, i), ctx.datos)) return aviso('Pon con cuánto peso la hiciste');
        const kg = Number(escrito.replace(',', '.'));
        const reps = Math.round(Number($('[data-reps]', c).value));
        if (!(kg >= 0 && aKilos(kg) <= 600 && reps > 0 && reps <= (seg ? 600 : 100))) return aviso('Revisa los números');
        ctx.guardar((st) => { const y = st.enCurso.ejercicios[i].series[n]; y.kg = aKilos(kg); y.reps = reps; delete y.record; });
        cerrarHoja(); repintar();
      });
      en(c, 'click', '[data-quitar]', () => {
        ctx.guardar((st) => { const l = st.enCurso.ejercicios[i].series; const [y] = l.splice(n, 1); y.hecha = false; delete y.record; l.push(y); st.enCurso.descanso = null; });
        cerrarHoja(); repintar();
      });
    });
    en(el, 'click', '[data-a="tecnica"]', () => abrirPasos(ejDe(ctx, dia, yo()), ctx.datos, ctx.estado.perfil));
    en(el, 'click', '[data-a="opciones"]', () => {
      const i = yo();
      const x = dia.ejercicios[i];
      const sobra = reg().series.length > x.series && !reg().series[reg().series.length - 1].hecha;
      const fila = (a, icono, t, d = '') => `<button data-a="${a}"><span class="redondo">${icono}</span><div class="crece"><b>${t}</b>${d ? `<small>${d}</small>` : ''}</div></button>`;
      const c = hoja('Más opciones', `<div class="lista">${fila('mas', ICONO.mas, 'Agregar una serie')}${sobra ? fila('menos', ICONO.menos, 'Quitar la serie que agregaste') : ''}${fila('nota', ICONO.nota, 'Mi nota', 'Altura del asiento, agarre…')}${fila('calentar', ICONO.fuego, 'Cómo calentar')}${fila('antes', ICONO.check, 'Terminar antes', 'Guardar lo que llevas o descartarlo')}</div>
        <p class="nota">Descanso de este ejercicio: ${textoDescanso(x.descanso)}. La pantalla no se apaga mientras entrenas.</p>`);
      en(c, 'click', '[data-a="mas"]', () => {
        ctx.guardar((s) => { const l = s.enCurso.ejercicios[i].series; const u = l[l.length - 1]; l.push({ kg: u?.kg ?? '', reps: u?.reps ?? '', hecha: false }); });
        cerrarHoja(); aviso('Agregué una serie'); repintar();
      });
      en(c, 'click', '[data-a="menos"]', () => { ctx.guardar((s) => { const l = s.enCurso.ejercicios[i].series; if (!l[l.length - 1].hecha) l.pop(); }); cerrarHoja(); repintar(); });
      en(c, 'click', '[data-a="nota"]', abrirNota);
      en(c, 'click', '[data-a="calentar"]', () => hojaCalienta(ctx, ejDe(ctx, dia, i), reg()));
      en(c, 'click', '[data-a="antes"]', terminarAntes);
    });

    // Máquina ocupada: otra opción para lo mismo, sólo por hoy y sin el equipo ocupado.
    // Lo que ya hiciste del anterior no se pierde: se guarda aparte y cuenta al terminar.
    const cambiarA = (i, ej, soloHoy = true) => ctx.guardar((s) => {
      const viejo = s.enCurso.ejercicios[i];
      const hechas = viejo.series.filter((y) => y.hecha);
      if (viejo.id === ej.id) return;
      const nuevo = nuevoRegistro(ej, dia.ejercicios[i], s.perfil?.nivel);
      if (soloHoy) nuevo.hoy = true;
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
      en(c, 'click', '[data-var]', (ev, bv) => { cambiarA(i, ctx.datos.porId.ejercicio[bv.dataset.var]); cerrarHoja(); aviso('Cambiado sólo por hoy'); repintar(); });
      en(c, 'click', '[data-luego]', () => { ctx.guardar((s) => { s.enCurso.actual = luego; s.enCurso.descanso = null; }); cerrarHoja(); repintar(); });
      en(c, 'click', '[data-siempre]', () => { cerrarHoja(); abrirCambio(ctx, dia, i, () => { cambiarA(i, ejercicioDe(ctx.estado, ctx.datos, dia, i), false); repintar(); }); });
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
      const minutos = corrido > 240 ? curso().corta || dia.minutos : Math.max(1, corrido);
      const fecha = hoy(ultima);
      const ganadas = (s) => medallas(s, (id) => ctx.datos.porId.ejercicio[id]).filter((m) => m.ganada).map((m) => m.id);
      ctx.guardar((s) => {
        s.medallasAntes = ganadas(s);
        s.sesiones.push({ fecha, rutina: s.rutina.creada, diaIdx: s.enCurso.diaIdx, nombre: nombreDia(dia), minutos, ejercicios, meta: metaSemana(s) });
        s.medallas = ganadas(s); // una medalla ganada ya no se pierde
        s.enCurso = null;
      });
      sonar('record');
      cerrarHoja();
      ctx.ir(`logro/${ctx.estado.sesiones.length - 1}`);
    };
    en(el, 'click', '[data-a="terminar"]', terminar);
    const terminarAntes = () => {
      const hechas = hechasDe(curso());
      const total = hechas + curso().ejercicios.flatMap((e) => e.series).filter((s) => !s.hecha).length;
      const c = hoja('¿Hasta aquí por hoy?', `<p class="nota">${hechas ? `Llevas ${hechas} de ${total} series. Lo que hiciste cuenta: guárdalo.` : 'Todavía no marcas ninguna serie.'}</p>
        ${hechas ? '<button class="btn" data-ok>Guardar lo que hice</button>' : ''}<button class="btn sec" data-cerrar>Seguir entrenando</button><button class="btn peligro" data-tirar>Descartar sin guardar</button>`);
      en(c, 'click', '[data-ok]', terminar);
      en(c, 'click', '[data-tirar]', () => { ctx.guardar({ enCurso: null }); cerrarHoja(); ctx.ir('hoy'); });
    };
  },
};
