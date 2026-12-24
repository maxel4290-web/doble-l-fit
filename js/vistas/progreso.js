// Tu progreso: calendario, medallas, fuerza por ejercicio, peso, fotos e historial.
import { esc, en, $, ICONO, hoja, cerrarHoja, aviso, fecha, num, demo, ayuda, leerFoto, NOMBRE_MUSCULO } from '../ui.js';
import { cuidar, dietaActual, dietaLista, avanceDe, anotarPeso } from '../plan.js';
import { ajusteAdaptativo } from '../motor-dieta.js';
import { e1rm, esAsistido, esTiempo } from '../motor-rutina.js';
import { hoy, historialDe, diaSemana } from '../store.js';
import { peso, mostrar } from '../unidades.js';
import { medallas, metaSemana, seriesPorMusculo, ultimasSemanas, resumenMes, mesDe, nombreMes } from '../logros.js';
import { cuerpo } from '../cuerpo.js';
import { guardarArchivo, leerArchivo, borrarArchivo } from '../archivos.js';
import { tiraSemana, tarjetaReto, montarReto } from './hoy.js';

let mes = 0; // meses hacia atrás en el calendario

// Gráfica de línea (SVG). puntos: [{ fecha, v }]
function grafica(puntos, nombre) {
  const datos = puntos.slice(-60);
  const vs = datos.map((p) => p.v);
  const min = Math.min(...vs);
  const max = Math.max(...vs);
  const A = 320, H = 150, arriba = 14, abajo = 24, izq = 44, der = 12;
  const x = (i) => izq + (i / (datos.length - 1)) * (A - izq - der);
  const y = (k) => (max > min ? arriba + (1 - (k - min) / (max - min)) * (H - arriba - abajo) : H / 2);
  const linea = `M${datos.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' L')}`;
  const fin = datos.length - 1;
  return `<svg class="grafica" viewBox="0 0 ${A} ${H}" role="img" aria-label="${esc(nombre)}: de ${num(vs[0], 1)} a ${num(vs[fin], 1)}">
    <path class="area" d="${linea} L${x(fin).toFixed(1)},${H - abajo} L${x(0).toFixed(1)},${H - abajo} Z"></path>
    <path class="linea" d="${linea}"></path>
    <circle cx="${x(fin).toFixed(1)}" cy="${y(vs[fin]).toFixed(1)}" r="3.5"></circle>
    <text x="4" y="${(y(max) + 3).toFixed(1)}">${num(max, 1)}</text>
    ${max > min ? `<text x="4" y="${(y(min) + 3).toFixed(1)}">${num(min, 1)}</text>` : ''}
    <text x="${x(0).toFixed(1)}" y="${H - 7}">${fecha(datos[0].fecha)}</text>
    <text x="${x(fin).toFixed(1)}" y="${H - 7}" text-anchor="end">${fecha(datos[fin].fecha)}</text>
  </svg>`;
}
export function graficaPeso(pesos) {
  if (pesos.length < 2) return '<p class="nota">Con dos registros aparece tu gráfica. Lo mejor es pesarte 2 veces por semana, a la misma hora.</p>';
  return grafica(pesos.map((p) => ({ fecha: p.fecha, v: p.kg })), 'Tu peso corporal');
}

// Línea chica del avance de un ejercicio.
function chispa(vs) {
  if (vs.length < 2) return '';
  const min = Math.min(...vs);
  const max = Math.max(...vs);
  const p = vs.map((v, i) => `${((i / (vs.length - 1)) * 60 + 2).toFixed(1)},${(max > min ? 22 - ((v - min) / (max - min)) * 18 : 13).toFixed(1)}`);
  return `<svg class="chispa" viewBox="0 0 64 26" aria-hidden="true"><path d="M${p.join(' L')}"/></svg>`;
}
// Mejor fuerza estimada de cada sesión; en la asistida, los kilos de ayuda.
const serieDe = (ej, h) => h.map((s) => ({ fecha: s.fecha, v: mostrar(esAsistido(ej) ? Math.min(...s.series.map((x) => x.kg)) : Math.max(0, ...s.series.filter((x) => x.reps <= 12).map((x) => e1rm(x.kg, x.reps)))) })).filter((p) => p.v > 0);

function calendario(estado) {
  const base = new Date();
  const d = new Date(base.getFullYear(), base.getMonth() - mes, 1);
  const dias = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const hechos = new Set(estado.sesiones.map((s) => s.fecha));
  const iso = (n) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
  const celdas = Array.from({ length: dias }, (_, i) => { const f = iso(i + 1); return `<span class="${hechos.has(f) ? 'hecho' : ''} ${f === hoy() ? 'es-hoy' : ''}">${i + 1}</span>`; });
  const n = Array.from({ length: dias }, (_, i) => iso(i + 1)).filter((f) => hechos.has(f)).length;
  return `<div class="tarjeta" data-cal><div class="entre"><button class="icono" data-mes="1" aria-label="Mes anterior">${ICONO.atras}</button><h3>${esc(d.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }))}</h3><button class="icono" data-mes="-1" aria-label="Mes siguiente" ${mes ? '' : 'disabled'}>${ICONO.flecha}</button></div>
    <div class="cal"><i>L</i><i>M</i><i>M</i><i>J</i><i>V</i><i>S</i><i>D</i>${'<span class="hueco"></span>'.repeat(diaSemana(d))}${celdas.join('')}</div>
    ${cuidar(estado.perfil) ? '' : `<p class="nota centro"><b>${n}</b> ${n === 1 ? 'día entrenado' : 'días entrenados'} este mes</p>`}</div>`;
}

// Series de los últimos 7 días por músculo.
function volumen(ctx) {
  const limite = new Date(`${hoy()}T00:00:00`).getTime() - 6 * 864e5;
  const v = seriesPorMusculo(ctx.estado.sesiones.filter((s) => new Date(`${s.fecha}T12:00:00`).getTime() >= limite), (id) => ctx.datos.porId.ejercicio[id]);
  const l = Object.entries(v).sort((a, b) => b[1] - a[1]);
  const meta = ctx.estado.rutina?.rangoVolumen?.[0] || 6;
  const mapa = cuerpo(Object.fromEntries(l.map(([m, n]) => [m, n / meta])));
  if (!l.length) return `<div class="tarjeta mapa"><h3>Tus músculos, últimos 7 días</h3>${mapa}<p class="nota centro">Nada todavía esta semana. Entrena y se van encendiendo.</p></div>`;
  const mapaTxt = '<div class="leyenda"><span class="n1"></span>poco<span class="n2"></span>medio<span class="n3"></span>bien trabajado</div>';
  if (cuidar(ctx.estado.perfil)) return `<div class="tarjeta mapa"><h3>Tus músculos, últimos 7 días</h3>${mapa}${mapaTxt}</div>`;
  return `<div class="tarjeta mapa"><h3>Tus músculos, últimos 7 días</h3>${mapa}${mapaTxt}
    <details class="abre"><summary>Ver series por músculo</summary><p class="nota">Cuenta una serie si es el músculo principal y media si sólo ayuda. «Bien trabajado» es llegar cerca del mínimo semanal de tu plan (${meta} series).</p>${l.map(([m, n]) => `<div class="barra"><div class="barra-txt"><span>${esc(NOMBRE_MUSCULO[m] || m)}</span><b>${num(n, 1)}<i> series</i></b></div><div class="barra-via"><div class="barra-lleno" style="width:${(n / l[0][1]) * 100}%"></div></div></div>`).join('')}</details></div>`;
}

// Días entrenados por semana, contra los días que tú elegiste.
function semanas(estado) {
  const meta = metaSemana(estado);
  const l = ultimasSemanas(estado);
  const max = Math.max(meta, ...l.map((s) => s.dias));
  return `<div class="tarjeta"><div class="entre"><h3>Tus últimas 8 semanas</h3><span class="nota">meta: ${meta} ${meta === 1 ? 'día' : 'días'}</span></div>
    <div class="columnas" style="--meta:${meta / max}" role="img" aria-label="Días entrenados por semana: ${l.map((s) => s.dias).join(', ')}">${l.map((s, i) => `<div class="${s.dias >= s.meta ? 'llena' : ''}"><i style="height:${(s.dias / max) * 100}%"></i><b>${s.dias || ''}</b><small>${i === l.length - 1 ? 'Esta' : new Date(`${s.fecha}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }).replace('.', '')}</small></div>`).join('')}</div></div>`;
}

function fotos(estado) {
  const l = estado.fotos || [];
  return `<p class="sec">Antes y ahora</p><div class="tarjeta" data-fotos>
    ${l.length ? `<div class="fotos">${(l.length > 1 ? [l[0], l[l.length - 1]] : l).map((f) => `<button data-foto-id="${f.id}" aria-label="Foto del ${fecha(f.fecha)}"><img alt="" data-img="${f.id}"><span>${fecha(f.fecha)}</span></button>`).join('')}</div>` : '<p class="nota">Tómate una foto hoy y otra en 4 semanas, con la misma luz y la misma postura. Se guardan sólo en este teléfono y no van en el respaldo.</p>'}
    <button class="btn sec fino" data-a="foto">${ICONO.camara} ${l.length ? 'Agregar foto de hoy' : 'Mi primera foto'}</button><input type="file" accept="image/*" data-archivo-foto hidden></div>`;
}

const deSerie = (s, id) => (esTiempo(id) ? `${s.reps} s` : s.kg ? `${peso(s.kg)} × ${s.reps}` : `${s.reps} reps`);
// Una lista larga enseña los primeros y guarda el resto en «ver más».
const enPartes = (l, n, mas) => `<div class="lista">${l.slice(0, n).join('')}</div>${l.length > n ? `<details class="abre"><summary>${mas}</summary><div class="lista">${l.slice(n).join('')}</div></details>` : ''}`;
const totalSeries = (s) => s.ejercicios.reduce((t, e) => t + e.series.length, 0);

export default {
  pestana: 'progreso',
  cabecera: () => ({ titulo: 'Tu progreso' }),
  render(ctx) {
    const { estado } = ctx;
    const { sesiones, pesos } = estado;
    const perfil = estado.perfil || {};
    const ajuste = dietaLista(perfil) ? ajusteAdaptativo(perfil, dietaActual(estado), pesos, { hoy: hoy(), ultimo: estado.ajusteFecha }) : null;
    const conHist = ctx.datos.ejercicios.map((ej) => ({ ej, h: historialDe(ej.id) })).filter((x) => x.h.length).sort((a, b) => b.h.length - a.h.length).slice(0, 12);
    const lista = medallas(estado, (id) => ctx.datos.porId.ejercicio[id]);
    const ganadas = lista.filter((m) => m.ganada).length;
    const delMes = resumenMes(estado, mesDe(), (id) => ctx.datos.porId.ejercicio[id]);
    const suave = cuidar(perfil); // sin medallas, fotos del cuerpo ni empujón a pesarse

    return `
    <h2 class="titulo">Tu progreso</h2>
    ${sesiones.length ? tiraSemana(estado) : `<div class="tarjeta realce"><h2>Aquí vas a ver tu avance</h2><p class="nota">Termina tu primer entrenamiento y aquí aparecen ${suave ? '' : 'tu primera medalla, '}tus días y los pesos que levantas.</p><a class="btn blanco" href="#/hoy">Ver qué toca hoy</a></div>`}
    ${sesiones.length ? volumen(ctx) : ''}
    ${!suave && delMes ? `<a class="tarjeta fila realce" href="#/logro/mes/${mesDe()}"><span class="redondo">${ICONO.compartir}</span><div class="crece"><h3>Tu ${esc(nombreMes(mesDe()))} en una imagen</h3><p class="nota">${delMes.entrenos} ${delMes.entrenos === 1 ? 'entreno' : 'entrenos'}. Lista para tus historias.</p></div><span class="fin">${ICONO.flecha}</span></a>` : ''}
    ${sesiones.length ? tarjetaReto(estado) : ''}
    ${!suave && sesiones.length ? semanas(estado) : ''}
    ${calendario(estado)}
    ${suave ? '' : `<div class="entre"><p class="sec">Medallas</p><span class="nota">${ganadas} de ${lista.length}</span></div>
    <div class="medallas">${lista.map((m) => `<button data-medalla="${m.id}" aria-label="${esc(m.nombre)}${m.ganada ? ', ganada' : ''}"><span class="medalla ${m.ganada ? 'ganada' : ''}">${m.icono}</span><small>${esc(m.nombre)}</small></button>`).join('')}</div>`}
    ${conHist.length ? `<div class="entre"><p class="sec">Tu fuerza</p>${ayuda('fuerza', '¿Qué es esto?')}</div>${enPartes(conHist.map(({ ej, h }) => {
      const a = avanceDe(ej, h);
      return `<button data-ej="${esc(ej.id)}">${demo(ej, 'mini')}<div class="crece"><b>${esc(ej.nombre)}</b><small>${a.etiqueta} ${a.valor}</small></div>
        <span class="fin">${a.avance ? `<span class="etq bien">${a.avance}</span>` : ''}${chispa(serieDe(ej, h).map((p) => p.v))}</span></button>`;
    }), 5, 'Ver más ejercicios')}` : ''}
    ${['glp1', 'otro'].includes(perfil.medicamento) || estado.trat ? '<a class="tarjeta realce" href="#/tratamiento"><div class="entre"><h3>Mi tratamiento</h3><span class="etq acento">Para tu médico</span></div><p class="nota">Dosis, síntomas del día, medidas y laboratorio. Arma tu resumen semanal para mandarlo a tu médico.</p></a>' : ''}
    ${suave ? '' : `<p class="sec">Peso corporal</p>
    <div class="tarjeta">
      <div class="botones">
        <label class="campo" style="flex:1"><input inputmode="decimal" data-peso placeholder="Tu peso hoy (kg)" aria-label="Peso de hoy en kilogramos"></label>
        <button class="btn" data-a="anotar">Anotar</button>
      </div>
      ${graficaPeso(pesos)}
      ${ajuste && pesos.length > 1 ? `<p class="nota">${esc(ajuste.motivo)}</p>` : ''}
      ${ajuste && ajuste.cambio !== 0 ? `<button class="btn" data-a="ajustar" data-cambio="${ajuste.cambio}">Aplicar ajuste (${ajuste.cambio > 0 ? '+' : ''}${ajuste.cambio} kcal)</button>` : ''}
    </div>
    ${fotos(estado)}`}
    ${sesiones.length ? `<p class="sec">Historial</p>${enPartes([...sesiones].reverse().slice(0, 30).map((s) => `<button data-sesion="${sesiones.indexOf(s)}"><div class="crece"><b>${esc(s.nombre)}</b><small>${fecha(s.fecha)} · ${s.minutos} min</small></div><span class="fin">${totalSeries(s)} series</span></button>`), 5, 'Ver más entrenamientos')}` : ''}`;
  },
  montar(el, ctx) {
    montarReto(el, ctx);
    const direcciones = [];
    const pintarFotos = () => el.querySelectorAll('[data-img]').forEach(async (img) => {
      const blob = await leerArchivo(`foto-${img.dataset.img}`).catch(() => null);
      if (!blob) { img.parentNode.hidden = true; return; }
      const url = URL.createObjectURL(blob);
      direcciones.push(url);
      img.src = url;
      img.onload = () => URL.revokeObjectURL(url);
    });
    pintarFotos();
    en(el, 'click', '[data-mes]', (e, b) => { mes = Math.max(0, mes + Number(b.dataset.mes)); $('[data-cal]', el).outerHTML = calendario(ctx.estado); });
    en(el, 'click', '[data-medalla]', (e, b) => {
      const m = medallas(ctx.estado, (id) => ctx.datos.porId.ejercicio[id]).find((x) => x.id === b.dataset.medalla);
      hoja(m.nombre, `<div class="medalla-nueva"><span class="medalla ${m.ganada ? 'ganada' : ''}">${m.icono}</span><div><b>${m.ganada ? 'Ya es tuya' : 'Todavía no'}</b><p class="nota">${esc(m.pide)}.</p></div></div>`);
    });
    en(el, 'click', '[data-ej]', (e, b) => {
      const ej = ctx.datos.porId.ejercicio[b.dataset.ej];
      const h = historialDe(ej.id);
      const puntos = serieDe(ej, h);
      hoja(ej.nombre, `${puntos.length > 1 ? grafica(puntos, esAsistido(ej) ? 'Kilos de ayuda' : 'Fuerza estimada') : `<p class="nota">${h.length > 1 ? 'La gráfica usa series con peso de hasta 12 repeticiones. Aquí está lo que has hecho.' : 'Con dos entrenamientos aparece tu gráfica.'}</p>`}
        <div class="lista">${[...h].reverse().slice(0, 10).map((s) => `<div><div class="crece"><b>${fecha(s.fecha)}</b><small>${s.series.map((x) => deSerie(x, ej.id)).join(' · ')}</small></div></div>`).join('')}</div>
        <a class="btn sec" href="#/guia/ejercicio/${esc(ej.id)}">Ver cómo se hace</a>`);
    });
    en(el, 'click', '[data-a="anotar"]', () => {
      const kg = Number(String($('[data-peso]', el).value).replace(',', '.'));
      if (!(kg >= 30 && kg <= 300)) return aviso('Escribe un peso entre 30 y 300 kg');
      ctx.guardar((s) => anotarPeso(s, kg));
      aviso('Peso anotado');
      ctx.refrescar();
    });
    en(el, 'click', '[data-a="ajustar"]', (e, b) => {
      ctx.guardar((s) => { s.ajusteKcal = (s.ajusteKcal || 0) + (Number(b.dataset.cambio) || 0); s.ajusteFecha = hoy(); });
      aviso('Ajuste aplicado a tus calorías');
      ctx.refrescar();
    });
    // Fotos de avance: se reducen y se guardan en este teléfono.
    en(el, 'click', '[data-a="foto"]', () => $('[data-archivo-foto]', el).click());
    en(el, 'change', '[data-archivo-foto]', async (e, inp) => {
      const f = inp.files?.[0];
      if (!f) return;
      try {
        const blob = await (await fetch(await leerFoto(f, 1280))).blob();
        const id = Date.now();
        await guardarArchivo(`foto-${id}`, blob);
        ctx.guardar((s) => { s.fotos = [...(s.fotos || []), { id, fecha: hoy() }]; });
        aviso('Foto guardada en tu teléfono');
        ctx.refrescar();
      } catch { aviso('No se pudo guardar la foto'); }
    });
    en(el, 'click', '[data-foto-id]', (e, b) => {
      const src = b.querySelector('img').src;
      const c = hoja('Tu foto', `<img class="foto-grande" src="" alt="Foto de avance"><button class="btn peligro" data-borrar>Borrar esta foto</button>`);
      leerArchivo(`foto-${b.dataset.fotoId}`).then((blob) => { if (blob) $('img', c).src = URL.createObjectURL(blob); }).catch(() => { $('img', c).src = src; });
      en(c, 'click', '[data-borrar]', async (ev, btn) => {
        if (!btn.dataset.confirma) { btn.dataset.confirma = '1'; btn.textContent = 'Toca otra vez para borrarla'; return; }
        await borrarArchivo(`foto-${b.dataset.fotoId}`).catch(() => {});
        ctx.guardar((s) => { s.fotos = s.fotos.filter((x) => String(x.id) !== b.dataset.fotoId); });
        cerrarHoja();
        ctx.refrescar();
      });
    });
    en(el, 'click', '[data-sesion]', (e, b) => {
      const i = Number(b.dataset.sesion);
      const s = ctx.estado.sesiones[i];
      if (!s) return;
      const c = hoja(s.nombre, `
        <p class="nota">${fecha(s.fecha)} · ${s.minutos} min · ${totalSeries(s)} series</p>
        ${s.ejercicios.map((x) => `<p class="sec">${esc(ctx.datos.porId.ejercicio[x.id]?.nombre || x.id)}</p><p class="nota">${x.series.map((y) => deSerie(y, x.id)).join(' · ')}</p>`).join('')}
        <a class="btn" href="#/logro/${i}">${ICONO.compartir} Ver mi tarjeta</a>
        <button class="btn peligro" data-borrar>Borrar esta sesión</button>`);
      en(c, 'click', '[data-borrar]', (ev, btn) => {
        if (!btn.dataset.confirma) { btn.dataset.confirma = '1'; btn.textContent = 'Toca otra vez para confirmar'; return; }
        ctx.guardar((st) => { st.sesiones.splice(i, 1); });
        cerrarHoja();
        aviso('Sesión borrada');
        ctx.refrescar();
      });
    });
  },
};
