// Cierre del entrenamiento (o del reto): lo que lograste y una tarjeta vertical para compartir en historias.
import { cuidar } from '../plan.js';
import { esc, en, $, ICONO, aviso, num, NOMBRE_MUSCULO, SIN_FOTO } from '../ui.js';
import { mostrar, unidad } from '../unidades.js';
import { recordsDe, medallas, reto, semanaActual, racha, metaSemana, SEMANAS_RETO, seriesPorMusculo, kilosDe, comparacion, resumenMes, nombreMes, mesDe } from '../logros.js';
import { pintarCuerpo } from '../cuerpo.js';

const A = 1080;
const H = 1920;
let fondo = 'foto'; // foto | cuerpo | aurora | mia
let miFoto = null; // imagen elegida; sólo vive en memoria

const cargarImg = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const porId = (ctx) => (id) => ctx.datos.porId.ejercicio[id];

function datosSesion(ctx, i) {
  const s = ctx.estado.sesiones[i];
  if (!s) return null;
  const musc = {};
  s.ejercicios.forEach((e) => { const m = porId(ctx)(e.id)?.musculo; if (m) musc[m] = (musc[m] || 0) + e.series.length; });
  const kilos = kilosDe([s], porId(ctx));
  const records = recordsDe(ctx.estado, s, porId(ctx));
  const orden = Object.entries(musc).sort((a, b) => b[1] - a[1]).map(([m]) => m);
  return {
    semana: semanaActual(ctx.estado, s.fecha),
    aro: [semanaActual(ctx.estado, s.fecha).filter((x) => x.hecho).length, metaSemana(ctx.estado)],
    series: seriesPorMusculo([s], porId(ctx)), como: comparacion(kilos),
    titulo: s.nombre, sobre: 'Entrenamiento hecho', musculos: orden.slice(0, 3).map((m) => NOMBRE_MUSCULO[m] || m), records,
    cifras: [[String(s.ejercicios.reduce((t, e) => t + e.series.length, 0)), 'series'], [String(s.minutos), s.minutos === 1 ? 'minuto' : 'minutos'],
      kilos > 0 ? [num(mostrar(kilos)), `${unidad() === 'lb' ? 'libras' : 'kilos'} en total`] : [String(s.ejercicios.length), 'ejercicios']],
    foto: records[0]?.ej.id || s.ejercicios.map((e) => e.id).find((id) => porId(ctx)(id)?.musculo === orden[0]) || s.ejercicios[0]?.id,
  };
}

// Tu mes: lo que entrenaste, con el mapa de músculos y el calendario.
function datosMes(ctx) {
  const mes = /^\d{4}-\d{2}$/.test(ctx.params[1] || '') ? ctx.params[1] : mesDe();
  const m = resumenMes(ctx.estado, mes, porId(ctx));
  if (!m) return null;
  const nombre = nombreMes(mes);
  const orden = Object.entries(m.series).sort((a, b) => b[1] - a[1]).map(([x]) => x);
  const horas = m.minutos >= 90 ? [num(m.minutos / 60, 1), 'horas'] : [String(m.minutos), 'minutos'];
  return {
    mes: m, sobre: 'Mi mes en el gym', titulo: nombre[0].toUpperCase() + nombre.slice(1), series: m.series, como: comparacion(m.kilos),
    musculos: orden.slice(0, 3).map((x) => NOMBRE_MUSCULO[x] || x), records: m.mejor ? [m.mejor] : [], totalRecords: m.records,
    cifras: [[String(m.entrenos), m.entrenos === 1 ? 'entreno' : 'entrenos'], horas, m.kilos > 0 ? [num(mostrar(m.kilos)), `${unidad() === 'lb' ? 'libras' : 'kilos'} en total`] : [String(m.records), 'récords']],
    aro: [m.dias.size, new Date(Number(mes.slice(0, 4)), Number(mes.slice(5)), 0).getDate()], aroTxt: 'días del mes',
    foto: m.mejor?.ej.id || ctx.estado.sesiones.filter((s) => s.fecha.startsWith(mes)).flatMap((s) => s.ejercicios)[0]?.id,
  };
}

function datosReto(ctx) {
  const r = reto(ctx.estado);
  return {
    sobre: `Mi reto de ${SEMANAS_RETO} semanas`, titulo: r.logrado ? 'Reto cumplido' : `${r.hechos} de ${r.meta} entrenos`, musculos: [], records: [],
    cifras: [[String(r.hechos), 'entrenos'], [String(metaSemana(ctx.estado)), 'días por semana'], [String(r.quedan ?? 0), 'días restantes']],
    aro: [r.hechos, r.meta], avance: r.hechos / r.meta, foto: ctx.estado.rutina?.dias[0]?.ejercicios[0]?.id,
  };
}

// ---------- Dibujo ----------
function cubrir(c, img, x, y, w, h, arriba = 0.5) {
  const f = Math.max(w / img.width, h / img.height);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.drawImage(img, x + (w - img.width * f) / 2, y + (h - img.height * f) * arriba, img.width * f, img.height * f);
  c.restore();
}
// Rectángulo redondeado; iPhone con iOS 15 no trae roundRect.
function caja(c, x, y, w, h, r) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, r);
  else { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
}
function mancha(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, `${color.slice(0, 7)}00`);
  c.fillStyle = g; c.fillRect(0, 0, A, H);
}
function velo(c, y0, y1, a, b) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, a); g.addColorStop(1, b);
  c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), A, Math.abs(y1 - y0));
}
function renglones(c, texto, ancho) {
  const out = [''];
  texto.split(' ').forEach((p) => {
    const t = `${out[out.length - 1]} ${p}`.trim();
    if (c.measureText(t).width > ancho && out[out.length - 1]) out.push(p); else out[out.length - 1] = t;
  });
  return out;
}

// sigue(): si ya se pidió otro fondo mientras cargaba la foto, éste no se pinta encima.
async function dibujar(lienzo, d, ctx, sigue) {
  const c = lienzo.getContext('2d');
  await Promise.all(['500 40px Inter', '800 100px Inter'].map((f) => document.fonts.load(f)));
  const mapa = fondo === 'cuerpo' && d.series;
  const mia = fondo === 'mia' && miFoto;
  const img = mia ? miFoto : fondo === 'foto' && d.foto && !SIN_FOTO.includes(d.foto) ? await cargarImg(`img/ejercicios/${d.foto}-2.webp`) : null;
  if (!sigue()) return;
  c.fillStyle = '#0c0a12';
  c.fillRect(0, 0, A, H);
  if (mia) cubrir(c, img, 0, 0, A, H, 0.35);
  else if (img) cubrir(c, img, 0, 250, A, 860);
  if (img) {
    velo(c, 0, 250, '#0c0a12', mia ? '#0c0a1200' : '#0c0a12');
    if (!mia) velo(c, 250, 420, '#0c0a12', '#0c0a1200');
    velo(c, 700, 1112, '#0c0a1200', '#0c0a12f5');
    c.fillStyle = '#0c0a12f5'; c.fillRect(0, 1112, A, H - 1112);
  }
  if (!mia) { mancha(c, 80, 60, 640, '#a78bfa47'); mancha(c, 1060, 1320, 760, '#f472b642'); mancha(c, 40, 1840, 700, '#5b21b68c'); }
  // Logo
  c.save(); c.translate(84, 150); c.scale(2.3, 2.3);
  c.fillStyle = '#F5F5F7'; c.fill(new Path2D('M3 3h6.5v19.5H21V29H3z'));
  c.fillStyle = '#A78BFA'; c.fill(new Path2D('M29 29h-6.5V9.5H11V3h18z')); c.restore();
  c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = '700 46px Inter'; c.fillText('Doble L Fit', 178, 188);
  c.textBaseline = 'alphabetic';
  const morado = c.createLinearGradient(84, 0, 996, 0);
  morado.addColorStop(0, '#c4b0ff'); morado.addColorStop(1, '#f58cc4');
  // Sin foto, el centro lo llena un aro con lo que llevas de la semana (o del reto).
  if (!img && !mapa) {
    const [n, de] = d.aro;
    c.lineWidth = 46; c.lineCap = 'round';
    c.strokeStyle = '#ffffff1f'; c.beginPath(); c.arc(540, 610, 250, 0, 7); c.stroke();
    if (n) { const g = c.createLinearGradient(290, 360, 790, 860); g.addColorStop(0, '#a78bfa'); g.addColorStop(1, '#f472b6'); c.strokeStyle = g; c.beginPath(); c.arc(540, 610, 250, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, n / de)); c.stroke(); }
    c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '800 200px Inter'; c.fillText(String(n), 540, 660);
    c.fillStyle = '#c9c5d6'; c.font = '600 42px Inter'; c.fillText(d.aroTxt ? `de ${de} ${d.aroTxt}` : d.avance == null ? `de ${de} esta semana` : `de ${de} entrenos`, 540, 730); c.textAlign = 'left';
  }
  // El texto se arma de abajo hacia arriba para que nada choque
  let y = 1620;
  if (d.como) {
    c.font = '700 40px Inter'; c.fillStyle = '#fff'; c.textAlign = 'center';
    c.fillText(`Como cargar ${d.como}`, 540, y + 14); c.textAlign = 'left';
  } else (d.semana || semanaActual(ctx.estado)).forEach((s, i) => {
    const x = 130 + i * 136.6;
    c.beginPath(); c.arc(x, y, 44, 0, 7);
    if (s.hecho) { c.fillStyle = morado; c.fill(); } else { c.strokeStyle = '#ffffff4d'; c.lineWidth = 3; c.stroke(); }
    c.fillStyle = s.hecho ? '#17102b' : '#ffffffb3'; c.font = '700 36px Inter'; c.textAlign = 'center'; c.fillText(s.letra, x, y + 13); c.textAlign = 'left';
  });
  y -= 118;
  d.cifras.forEach(([n, t], i) => {
    const x = 84 + i * 312;
    c.fillStyle = '#fff'; c.font = `800 ${n.length > 5 ? 74 : 92}px Inter`; c.fillText(n, x, y - 46);
    c.fillStyle = '#c9c5d6'; c.font = '500 34px Inter'; c.fillText(t, x, y);
  });
  y -= 180;
  if (d.records.length) {
    c.font = '700 40px Inter';
    const { ej, serie } = d.records[0];
    if (d.totalRecords > 1) c.font = '700 38px Inter';
    let t = `Récord: ${ej.nombre} ${mostrar(serie.kg)} ${unidad()} × ${serie.reps}`;
    if (c.measureText(t).width > 850) t = `Récord: ${mostrar(serie.kg)} ${unidad()} × ${serie.reps}`;
    c.fillStyle = morado; caja(c, 84, y - 52, c.measureText(t).width + 56, 76, 38); c.fill();
    c.fillStyle = '#17102b'; c.fillText(t, 112, y); y -= 112;
  }
  if (d.avance != null) {
    c.fillStyle = '#ffffff29'; caja(c, 84, y - 24, 912, 28, 14); c.fill();
    if (d.avance > 0) { c.fillStyle = morado; caja(c, 84, y - 24, Math.max(28, 912 * Math.min(1, d.avance)), 28, 14); c.fill(); }
    y -= 90;
  }
  if (d.musculos.length) { c.fillStyle = '#e4dcff'; c.font = '600 42px Inter'; c.fillText(d.musculos.join('  ·  '), 84, y); y -= 76; }
  c.font = '800 100px Inter'; c.letterSpacing = '-3px'; c.fillStyle = '#fff';
  renglones(c, d.titulo, 912).reverse().forEach((l) => { c.fillText(l, 84, y); y -= 104; });
  c.letterSpacing = '0px';
  c.fillStyle = morado; c.font = '700 40px Inter'; c.fillText(d.sobre, 84, y + 8);
  // El mapa ocupa lo que queda entre el logo y el texto.
  if (mapa) {
    const max = Math.max(...Object.values(d.series), 1);
    const alto = Math.min(860, y - 60 - 250);
    pintarCuerpo(c, Object.fromEntries(Object.entries(d.series).map(([m, n]) => [m, n / max])), 540 - (415 * alto) / 424 / 2, 236 + (y - 60 - 250 - alto) / 2, alto);
  }
  const liga = `${location.host}${location.pathname}`.replace(/\/(index\.html)?$/, '');
  c.fillStyle = '#ffffff99'; c.font = '500 32px Inter'; c.fillText(/localhost|127\.0/.test(liga) ? 'Hecho con Doble L Fit' : liga, 84, 1748);
}

const aArchivo = (lienzo) => new Promise((ok) => { lienzo.toBlob((b) => ok(new File([b], 'doble-l-fit.jpg', { type: 'image/jpeg' })), 'image/jpeg', 0.92); });
// Con trastorno alimentario no hay reto ni resumen del mes, tampoco entrando por la dirección.
const datosDe = (ctx) => (['reto', 'mes'].includes(ctx.params[0]) && cuidar(ctx.estado.perfil) ? null : ctx.params[0] === 'reto' ? datosReto(ctx) : ctx.params[0] === 'mes' ? datosMes(ctx) : datosSesion(ctx, Number(ctx.params[0])));

export default {
  sinNav: true,
  cabecera: () => ({ titulo: '', sinPerfil: true }),
  render(ctx) {
    const { estado } = ctx;
    const esMes = ctx.params[0] === 'mes';
    const esReto = ctx.params[0] === 'reto' || esMes;
    const d = datosDe(ctx);
    if (!d) return '<p class="vacio">No hay nada que mostrar aquí.</p><a class="btn" href="#/hoy">Ir a Hoy</a>';
    // Medallas que se ganaron justo con esta sesión.
    const ultima = !esReto && Number(ctx.params[0]) === estado.sesiones.length - 1;
    const antes = ultima ? medallas({ ...estado, sesiones: estado.sesiones.slice(0, -1), medallas: estado.medallasAntes || [] }, porId(ctx)) : [];
    const nuevas = ultima && !cuidar(estado.perfil) ? medallas(estado, porId(ctx)).filter((m, i) => m.ganada && !antes[i].ganada) : [];
    const r = racha(estado);
    const nombre = estado.perfil.nombre ? `, ${esc(estado.perfil.nombre)}` : '';
    const frase = esMes ? (d.totalRecords ? `Rompiste ${d.totalRecords} ${d.totalRecords === 1 ? 'marca' : 'marcas'} este mes.` : '') : d.records.length ? `Superaste tu marca en ${d.records.length === 1 ? esc(d.records[0].ej.nombre) : `${d.records.length} ejercicios`}.` : !esReto && r > 1 && !cuidar(estado.perfil) ? `Llevas ${r} semanas seguidas cumpliendo.` : '';
    return `<div class="listo-cab"><h2 class="titulo gigante">${esMes ? `Así fue tu ${esc(d.titulo.toLowerCase())}.` : esReto ? (d.avance >= 1 ? '¡Lo lograste!' : 'Vas en camino.') : `¡Bien hecho${nombre}!`}</h2>${frase ? `<p class="sub">${frase}</p>` : ''}</div>
      ${nuevas.map((m) => `<div class="medalla-nueva"><span class="medalla ganada">${m.icono}</span><div><small>Medalla nueva</small><b>${esc(m.nombre)}</b></div></div>`).join('')}
      <canvas class="historia" width="${A}" height="${H}" role="img" aria-label="Tarjeta para compartir: ${esc(d.titulo)}"></canvas>
      <div class="seg" role="group" aria-label="Fondo de la tarjeta">
        <button data-fondo="foto">Foto</button>${d.series ? '<button data-fondo="cuerpo">Cuerpo</button>' : ''}<button data-fondo="aurora">Aro</button><button data-fondo="mia">Mi foto</button></div>
      <input type="file" accept="image/*" data-mia hidden>
      <p class="nota centro">Tu foto no sale del teléfono: sólo se usa para armar esta imagen.</p>
      <div class="pie-fijo"><div class="botones"><a class="btn sec" href="#/${esMes ? 'progreso' : 'hoy'}" style="flex:0 0 34%">Listo</a><button class="btn" data-a="compartir">${ICONO.compartir} Compartir</button></div></div>`;
  },
  montar(el, ctx) {
    const lienzo = $('canvas', el);
    if (!lienzo) return;
    const d = datosDe(ctx);
    if ((fondo === 'mia' && !miFoto) || (fondo === 'cuerpo' && !d.series)) fondo = 'foto';
    if (d.mes && fondo === 'foto') fondo = 'cuerpo';
    let archivo = null; // iPhone sólo abre «Compartir» si la imagen ya está lista al tocar
    let vez = 0;
    const pinta = async () => {
      const mia = ++vez;
      archivo = null;
      delete lienzo.dataset.lista;
      el.querySelectorAll('[data-fondo]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.fondo === fondo));
      await dibujar(lienzo, d, ctx, () => mia === vez);
      const lista = mia === vez && await aArchivo(lienzo);
      if (mia !== vez) return;
      archivo = lista;
      lienzo.dataset.lista = '1';
    };
    pinta();
    en(el, 'click', '[data-fondo]', (e, b) => {
      if (b.dataset.fondo === 'mia') return $('[data-mia]', el).click();
      fondo = b.dataset.fondo;
      pinta();
    });
    en(el, 'change', '[data-mia]', async (e, inp) => {
      const f = inp.files?.[0];
      if (!f) return;
      const url = URL.createObjectURL(f);
      const img = await cargarImg(url);
      if (!img) return aviso('No pude abrir esa foto');
      miFoto = img;
      fondo = 'mia';
      pinta();
    });
    en(el, 'click', '[data-a="compartir"]', async () => {
      if (!archivo) return aviso('Un segundo: estoy armando la imagen');
      if (navigator.canShare?.({ files: [archivo] })) {
        try { await navigator.share({ files: [archivo] }); } catch (err) { if (err.name !== 'AbortError') aviso('No se pudo compartir'); }
        return;
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(archivo);
      a.download = archivo.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      aviso('Imagen guardada en tus descargas');
    });
  },
};
