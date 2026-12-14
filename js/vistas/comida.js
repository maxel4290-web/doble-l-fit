// Comida: diario del día, foto del plato, menú con lo que hay en casa y opciones para comer fuera.
import { esc, en, $, ICONO, hoja, cerrarHoja, aviso, barra, num, sinAcentos } from '../ui.js';
import { dietaActual, totalDia } from '../plan.js';
import { macrosDe, armarMenu, sumar, permitido, platoPermitido, REPARTO, rankearPlatos } from '../motor-dieta.js';
import { hoy } from '../store.js';
import { analizarFoto, pedirFoto } from '../ia.js';
import { guiaNutricion } from './guia-nutricion.js';
import { vistaSemana, montarSemana } from './semana.js';
import { vistaSuplementos, montarSuplementos } from './suplementos.js';
import { selectorVista, pintarComida } from './menu-comun.js';

const GRUPOS = { proteina_animal: 'Carnes, huevo y pescado', lacteo: 'Lácteos', leguminosa: 'Leguminosas', cereal: 'Cereales y tortillas', fruta: 'Frutas', verdura: 'Verduras', grasa: 'Grasas y semillas', azucar: 'Dulces', bebida: 'Bebidas', preparado: 'Preparados', suplemento: 'Suplementos' };
const MOMENTOS = ['Desayuno', 'Comida', 'Cena', 'Colación'];
let semilla = 0;
let menu = null;
let lugarFuera = null; // a dónde va a comer (cadena o tipo de lugar)
const NIVEL = (pts) => (pts >= 0.72 ? ['bien', 'Mejor'] : pts >= 0.5 ? ['', 'Con medida'] : ['ojo', 'Mejor evitar']);
const TIER = { mejor: ['bien', 'Mejor'], medida: ['', 'Con medida'], evitar: ['ojo', 'Mejor evitar'] };

function adonde(ctx, d, tipo) {
  const cadenas = (ctx.datos.fuera?.cadenas || []);
  const lugares = ctx.datos.lugares || [];
  const p = ctx.estado.perfil;
  const reparto = REPARTO[d.comidas] || REPARTO[4];
  const frac = reparto.find(([t]) => t === tipo)?.[1] || 0.3;
  const meta = { kcal: d.kcal * frac, prot: d.protPorComida };
  let lista = '';
  const cad = cadenas.find((c) => c.nombre === lugarFuera);
  const lug = lugares.find((l) => l.lugar === lugarFuera);
  if (cad) {
    const top = rankearPlatos(cad.opciones, meta, p);
    lista = `<p class="nota">Para tu ${esc(tipo.toLowerCase())} buscas unas <b>${num(meta.kcal)} kcal</b> y <b>${num(meta.prot)} g de proteína</b>. Del 1 (mejor para ti) al ${top.length}:</p>
      <ol class="rank">${top.map((o, i) => { const [c, t] = NIVEL(o.puntos); return `<li><span class="rank-n">${i + 1}</span><div class="crece"><b>${esc(o.nombre)}</b><small>${num(o.kcal)} kcal${o.prot != null ? ` · ${num(o.prot)} g proteína` : ''}${o.nota ? ` · ${esc(o.nota)}` : ''}</small></div><span class="etq ${c}">${t}</span><button class="btn sec fino" data-usar="${o.kcal}|${o.prot ?? ''}">Usar</button></li>`; }).join('')}</ol>
      ${top.length < 10 ? `<p class="nota">Sólo hay ${top.length} platillos con datos oficiales de ${esc(cad.nombre)}${(p.noCome || []).length ? ' que sí comes' : ''}.</p>` : ''}
      ${top.some((o) => o.prot == null) ? '<p class="nota">Esta cadena no publica la proteína: el orden va por calorías y por si el plato es de pollo, pescado o huevo.</p>' : ''}${cad.confianza === 'baja' ? '<p class="nota"><span class="etq ojo">Ojo</span> Los datos de esta cadena tienen errores visibles; tómalos como aproximados.</p>' : ''}
      <p class="nota" style="font-size:12px">Fuente: ${esc(cad.fuente || '')}</p>`;
  } else if (lug) {
    const ops = lug.opciones.filter(([, n]) => platoPermitido(n, p)).slice(0, 10);
    lista = `<p class="nota">Aquí no hay calorías oficiales: el orden va por cómo se prepara (asado o a la plancha antes que frito, empanizado o con queso). Del 1 (mejor) al ${ops.length}:</p>
      <ol class="rank">${ops.map(([nivel, n, nota], i) => { const [c, t] = TIER[nivel]; return `<li><span class="rank-n">${i + 1}</span><div class="crece"><b>${esc(n)}</b>${nota ? `<small>${esc(nota)}</small>` : ''}</div><span class="etq ${c}">${t}</span></li>`; }).join('')}</ol>`;
  }
  return `<div class="tarjeta realce" data-adonde><h3>¿A dónde vas a comer?</h3>
    <p class="nota">Elige el lugar y te digo qué pedir, de la mejor opción a la peor para tu plan.</p>
    <p class="sec">Cadenas con datos oficiales</p>
    <div class="chips" style="flex-wrap:wrap;overflow:visible">${cadenas.map((c) => `<button class="chip" data-lugar="${esc(c.nombre)}" aria-pressed="${c.nombre === lugarFuera}">${esc(c.nombre)}</button>`).join('')}</div>
    <p class="sec">Tipo de lugar</p>
    <div class="chips" style="flex-wrap:wrap;overflow:visible">${lugares.map((l) => `<button class="chip" data-lugar="${esc(l.lugar)}" aria-pressed="${l.lugar === lugarFuera}">${esc(l.lugar.replace(/ \(.*\)/, ''))}</button>`).join('')}</div>
    ${lista}</div>`;
}

// Comida de hoy fuera de casa (si la hay).
const fueraHoy = (estado) => (estado.fuera && estado.fuera.fecha === hoy() ? estado.fuera : null);

const momentoAhora = () => { const h = new Date().getHours(); return h < 11 ? 'Desayuno' : h < 17 ? 'Comida' : h < 19 ? 'Colación' : 'Cena'; };
const macrosTxt = (m) => `${num(m.kcal)} kcal · ${num(m.prot)} g proteína`;

function buscar(alimentos, q) {
  const t = sinAcentos(q).trim();
  if (!t) return [];
  const pal = t.split(/\s+/);
  return alimentos
    .map((a) => ({ a, txt: sinAcentos(`${a.nombre} ${(a.alias || []).join(' ')}`) }))
    .filter((x) => pal.every((p) => x.txt.includes(p)))
    .sort((x, y) => x.txt.indexOf(pal[0]) - y.txt.indexOf(pal[0]) || x.a.nombre.length - y.a.nombre.length)
    .slice(0, 25)
    .map((x) => x.a);
}

function anotar(ctx, items, comida) {
  ctx.guardar((s) => {
    const dia = (s.diario[hoy()] ||= []);
    items.forEach(({ alimento, g }) => {
      const m = macrosDe(alimento, g);
      dia.push({ id: alimento.id, nombre: alimento.nombre, g, comida, kcal: Math.round(m.kcal), prot: +m.prot.toFixed(1), carb: +m.carb.toFixed(1), grasa: +m.grasa.toFixed(1), fibra: +m.fibra.toFixed(1) });
    });
  });
}

// ---------- Diario ----------
function diario(ctx) {
  const d = dietaActual(ctx.estado);
  const t = totalDia(ctx.estado);
  const lista = ctx.estado.diario[hoy()] || [];
  const resta = d.kcal - t.kcal;
  return `
    <div><p class="sec">Hoy</p><h2 class="titulo">${resta >= 0 ? `Te quedan ${num(resta)} kcal` : `Vas ${num(-resta)} kcal arriba`}</h2>
    <p class="sub">Meta: ${num(d.kcal)} kcal y ${d.prot} g de proteína. La proteína es la que más importa cumplir. <a href="#/comida/guia"><b>¿Cómo se calcula?</b></a></p></div>
    <div class="tarjeta">
      ${barra(t.kcal, d.kcal, 'Calorías', 'kcal')}${barra(t.prot, d.prot, 'Proteína', 'g')}
      ${barra(t.carb, d.carb, 'Carbohidratos', 'g')}${barra(t.grasa, d.grasa, 'Grasa', 'g')}
    </div>
    ${d.avisos.map((a) => `<p class="nota"><span class="etq ojo">Ojo</span> ${esc(a)}</p>`).join('')}
    <div class="botones"><button class="btn" data-a="foto">${ICONO.camara} Foto de mi comida</button></div>
    <div class="botones"><button class="btn sec" data-a="buscar">${ICONO.buscar} Buscar alimento</button></div>
    <div class="lista">
      <a href="#/comida/semana"><div class="crece"><b>Mi semana y lista del súper</b><small>7 días de platillos con lo que te gusta y cuánto cuesta</small></div><span class="fin">${ICONO.flecha}</span></a>
      <a href="#/comida/alacena"><div class="crece"><b>Menú con lo que tengo en casa</b><small>Foto de tu alacena o refri, o márcalo a mano</small></div><span class="fin">${ICONO.flecha}</span></a>
      <a href="#/comida/guia"><div class="crece"><b>Tu guía de nutrición</b><small>De dónde sale tu número y cómo se ajusta</small></div><span class="fin">${ICONO.flecha}</span></a>
      <a href="#/comida/fuera"><div class="crece"><b>Voy a comer fuera</b><small>Qué pedir sin salirte de tu plan</small></div><span class="fin">${ICONO.flecha}</span></a>
      <a href="#/comida/suplementos"><div class="crece"><b>Suplementos y proteína</b><small>${(ctx.estado.perfil.suplementos || []).length ? 'Cómo tomar los tuyos y cuál conviene por precio' : 'Cuál conviene por precio y sabor'}</small></div><span class="fin">${ICONO.flecha}</span></a>
    </div>
    ${MOMENTOS.map((mo) => {
      const items = lista.map((x, i) => ({ x, i })).filter(({ x }) => x.comida === mo);
      if (!items.length) return '';
      return `<p class="sec">${mo} · ${num(sumar(items.map(({ x }) => x)).kcal)} kcal</p>
        <div class="lista">${items.map(({ x, i }) => `<div><div class="crece"><b>${esc(x.nombre)}</b><small>${num(x.g)} g · ${macrosTxt(x)}</small></div>
          <button class="icono" data-borrar="${i}" aria-label="Quitar ${esc(x.nombre)}">${ICONO.basura}</button></div>`).join('')}</div>`;
    }).join('')}
    ${lista.length ? '' : '<p class="vacio">Aún no anotas nada hoy. Con una foto o una búsqueda basta.</p>'}
    <p class="nota">Agua: alrededor de ${d.aguaL} L al día, más si sudas mucho. Fibra: unos ${d.fibra} g.</p>`;
}

// Hoja para elegir gramos de un alimento y anotarlo.
function hojaPorcion(ctx, a) {
  const g0 = a.porcion?.g || 100;
  const c = hoja(a.nombre, `
    <p class="nota">Por 100 g: ${num(a.por100.kcal)} kcal · ${num(a.por100.prot, 1)} g proteína · ${num(a.por100.carb, 1)} g carbohidratos · ${num(a.por100.grasa, 1)} g grasa${a.estado ? ` · ${esc(a.estado)}` : ''}</p>
    ${a.nota ? `<p class="nota"><span class="etq ojo">Aproximado</span> ${esc(a.nota)}</p>` : ''}
    <div class="rejilla">
      <label class="campo"><span>Gramos</span><input inputmode="decimal" data-g value="${g0}"></label>
      <label class="campo"><span>Comida</span><select data-mo>${MOMENTOS.map((m) => `<option ${m === momentoAhora() ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
    </div>
    ${a.porcion ? `<div class="chips">${[0.5, 1, 1.5, 2].map((f) => `<button class="chip" data-f="${f}">${f === 1 ? '' : `${f} × `}${esc(a.porcion.nombre)}</button>`).join('')}</div>` : ''}
    <div class="dato"><span>Esto aporta</span><b data-res></b></div>
    <button class="btn" data-ok>Anotar</button>`);
  const inp = $('[data-g]', c);
  const pinta = () => { $('[data-res]', c).textContent = macrosTxt(macrosDe(a, Number(inp.value) || 0)); };
  pinta();
  inp.addEventListener('input', pinta);
  en(c, 'click', '[data-f]', (e, b) => { inp.value = Math.round(g0 * Number(b.dataset.f)); pinta(); });
  en(c, 'click', '[data-ok]', () => {
    const g = Number(String(inp.value).replace(',', '.'));
    if (!(g > 0 && g < 3000)) return aviso('Revisa los gramos');
    anotar(ctx, [{ alimento: a, g }], $('[data-mo]', c).value);
    cerrarHoja();
    aviso('Anotado');
    ctx.refrescar();
  });
}

function hojaBuscar(ctx) {
  const recientes = [...new Set(Object.values(ctx.estado.diario).flat().reverse().map((x) => x.id))].slice(0, 8).map((id) => ctx.datos.porId.alimento[id]).filter(Boolean);
  const fila = (a) => `<button data-id="${esc(a.id)}"><div class="crece"><b>${esc(a.nombre)}</b><small>${num(a.por100.kcal)} kcal y ${num(a.por100.prot, 1)} g proteína por 100 g</small></div></button>`;
  const c = hoja('Buscar alimento', `<div class="buscador">${ICONO.buscar}<input class="entrada" type="search" placeholder="Huevo, tortilla, pollo…" autocomplete="off"></div>
    <div data-res>${recientes.length ? `<p class="sec">Recientes</p><div class="lista">${recientes.map(fila).join('')}</div>` : '<p class="vacio">Escribe lo que comiste.</p>'}</div>`);
  const inp = $('input', c);
  inp.focus();
  inp.addEventListener('input', () => {
    const r = buscar(ctx.datos.alimentos, inp.value);
    $('[data-res]', c).innerHTML = r.length ? `<div class="lista">${r.map(fila).join('')}</div>` : '<p class="vacio">No lo encuentro. Prueba con otra palabra o con el ingrediente principal.</p>';
  });
  en(c, 'click', '[data-id]', (e, b) => hojaPorcion(ctx, ctx.datos.porId.alimento[b.dataset.id]));
}

// Confirmación de lo que vio la IA en el plato: el usuario corrige gramos antes de anotar.
function hojaFoto(ctx, r) {
  const items = (r.items || []).map((i) => ({ a: ctx.datos.porId.alimento[i.id], g: Math.round(i.g), seguro: i.seguro })).filter((i) => i.a && i.g > 0);
  if (!items.length) return aviso('No reconocí comida en la foto. Búscala a mano.');
  const c = hoja(r.platillo || 'Tu plato', `
    <p class="nota"><span class="etq ojo">Estimado</span> La foto da una idea, no una medida. Corrige los gramos si sabes cuánto era.</p>
    ${items.map((i, n) => `<label class="campo"><span>${esc(i.a.nombre)}${i.seguro === false ? ' (no estoy seguro)' : ''}</span><input inputmode="decimal" data-n="${n}" value="${i.g}"></label>`).join('')}
    ${(r.otros || []).length ? `<p class="nota">Puede llevar además: ${esc(r.otros.join(', '))}. Si lo lleva, agrégalo con «Buscar alimento» (el aceite y las salsas suman mucho).</p>` : ''}
    ${r.duda ? `<p class="nota">${esc(r.duda)}</p>` : ''}
    <label class="campo"><span>Comida</span><select data-mo>${MOMENTOS.map((m) => `<option ${m === momentoAhora() ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
    <div class="dato"><span>Total estimado</span><b data-res></b></div>
    <button class="btn" data-ok>Anotar</button>`);
  const leer = () => items.map((i, n) => ({ alimento: i.a, g: Number($(`[data-n="${n}"]`, c).value) || 0 }));
  const pinta = () => { $('[data-res]', c).textContent = macrosTxt(sumar(leer().map((x) => macrosDe(x.alimento, x.g)))); };
  pinta();
  c.addEventListener('input', pinta);
  en(c, 'click', '[data-ok]', () => {
    anotar(ctx, leer().filter((x) => x.g > 0), $('[data-mo]', c).value);
    cerrarHoja();
    aviso('Anotado');
    ctx.refrescar();
  });
}

async function conFoto(boton, tarea, alTener) {
  const archivo = await pedirFoto();
  if (!archivo) return;
  const antes = boton.innerHTML;
  boton.innerHTML = '<span class="cargando"></span> Analizando…';
  boton.disabled = true;
  try {
    alTener(await analizarFoto(tarea, archivo));
  } catch (e) {
    aviso(e.message);
  } finally {
    boton.innerHTML = antes;
    boton.disabled = false;
  }
}

// ---------- Alacena ----------
function alacena(ctx) {
  const tengo = new Set(ctx.estado.alacena);
  const porGrupo = {};
  ctx.datos.alimentos.forEach((a) => { if (!['preparado', 'azucar', 'bebida'].includes(a.grupo) && permitido(a, ctx.estado.perfil)) (porGrupo[a.grupo] ||= []).push(a); });
  const fh = fueraHoy(ctx.estado);
  return `
    <div><h2 class="titulo">¿Qué tienes en casa?</h2><p class="sub">Marca lo que hay y te armo el día para cumplir tus ${num(dietaActual(ctx.estado).kcal)} kcal.</p></div>
    ${fh ? `<p class="nota"><span class="etq acento">Hoy comes fuera</span> ${esc(fh.tipo)}: el menú cubre sólo las otras comidas. <a href="#/comida/fuera"><b>Cambiar</b></a></p>` : ''}
    ${(ctx.estado.perfil.noCome || []).length ? '<p class="nota">No aparece lo que dijiste que no comes. Se cambia en tu perfil.</p>' : ''}
    <button class="btn sec" data-a="foto-alacena">${ICONO.camara} Foto de mi alacena o refri</button>
    <button class="btn" data-a="armar" ${tengo.size ? '' : 'disabled'}>Armar mi menú (${tengo.size})</button>
    <div data-menu>${menu ? pintarMenu(ctx) : ''}</div>
    <div class="buscador">${ICONO.buscar}<input class="entrada" type="search" data-filtro placeholder="Filtrar alimentos" autocomplete="off"></div>
    <div data-grupos>${Object.entries(porGrupo).map(([g, lista]) => `<div data-grupo><p class="sec">${esc(GRUPOS[g] || g)}</p>
      <div class="chips" style="flex-wrap:wrap;overflow:visible">${lista.map((a) => `<button class="chip" data-al="${esc(a.id)}" data-txt="${esc(sinAcentos(`${a.nombre} ${(a.alias || []).join(' ')}`))}" aria-pressed="${tengo.has(a.id)}">${esc(a.nombre)}</button>`).join('')}</div></div>`).join('')}</div>`;
}

function pintarMenu(ctx) {
  return `<p class="sec">Tu menú de hoy · ${macrosTxt(menu.total)}</p>
    ${menu.fuera ? `<div class="tarjeta realce"><div class="entre"><h3>${esc(menu.fuera.tipo)} · fuera de casa</h3><span class="etq acento">${macrosTxt(menu.fuera)}</span></div><p class="nota">${menu.fuera.estimado ? 'Sin dato del plato: se cuenta como tu porción normal de esa comida.' : 'Con el dato que anotaste.'} Lo demás está repartido en las otras comidas.</p></div>` : ''}
    ${menu.faltantes.map((f) => `<p class="nota"><span class="etq ojo">Falta</span> ${esc(f)}</p>`).join('')}
    ${selectorVista(ctx.estado.verMenu)}
    ${menu.comidas.map((c, i) => pintarComida(c, ctx.estado.verMenu, `<button class="btn sec fino" data-comer="${i}">Anotar que lo comí</button>`)).join('')}
    <button class="btn sec" data-a="otra">Dame otra combinación</button>
    <p class="nota">Los gramos son del alimento como está en la lista (crudo o cocido). Guísalo como quieras: plancha, hervido, al horno; si usas aceite, cuéntalo.</p>`;
}

// ---------- Comer fuera ----------
function fuera(ctx) {
  const d = dietaActual(ctx.estado);
  const resta = Math.max(0, d.kcal - totalDia(ctx.estado).kcal);
  const tope = Math.max(350, Math.min(resta, d.kcal * 0.45));
  const f = ctx.datos.fuera || {};
  const cadenas = f.cadenas || [];
  const p = ctx.estado.perfil;
  const reparto = REPARTO[d.comidas] || REPARTO[4];
  const fh = fueraHoy(ctx.estado);
  const sel = fh?.tipo || (reparto.find(([t]) => t === 'Comida') || reparto[0])[0];
  const ajuste = () => {
    if (!fh) return '';
    const frac = reparto.find(([t]) => t === fh.tipo)?.[1] || 0.35;
    const kcal = fh.kcal > 0 ? fh.kcal : d.kcal * frac;
    const prot = fh.prot > 0 ? fh.prot : d.prot * frac;
    const otras = reparto.length - 1;
    const kcalResto = Math.max(0, d.kcal - kcal);
    const protResto = Math.max(0, d.prot - prot);
    return `<p class="nota"><span class="etq bien">Día ajustado</span> Para tus otras ${otras} comidas quedan <b>${num(kcalResto)} kcal</b> y <b>${num(protResto)} g de proteína</b> (unas ${num(kcalResto / otras)} kcal y ${num(protResto / otras)} g por comida).${fh.kcal > 0 ? '' : ' Como no anotaste el plato, se contó tu porción normal de esa comida.'}</p>
      ${kcal > d.kcal * 0.6 ? '<p class="nota"><span class="etq ojo">Ojo</span> Ese plato se lleva más de la mitad de tu día. No te saltes las otras comidas: hazlas ligeras y con proteína.</p>' : ''}
      <a class="btn" href="#/comida/alacena">Armar el resto con lo que tengo</a>
      <button class="btn sec fino" data-a="fuera-quitar">Ya no voy a comer fuera</button>`;
  };
  const visible = (o) => platoPermitido(o.nombre, p);
  return adonde(ctx, d, sel) + `
    <div class="tarjeta realce" data-fuera><h3>Hoy como fuera: ajusta mi día</h3>
      <p class="nota">Dime en cuál comida y, si lo sabes, cuánto trae el plato. Reparto lo demás en tus otras comidas.</p>
      <div class="chips" style="flex-wrap:wrap;overflow:visible">${reparto.map(([t]) => `<button class="chip" data-fuera-tipo="${esc(t)}" aria-pressed="${t === sel}">${esc(t)}</button>`).join('')}</div>
      <div class="rejilla"><label class="campo"><span>Calorías del plato (opcional)</span><input inputmode="numeric" data-fuera-kcal value="${fh?.kcal || ''}" placeholder="kcal"></label>
        <label class="campo"><span>Proteína (opcional)</span><input inputmode="numeric" data-fuera-prot value="${fh?.prot || ''}" placeholder="g"></label></div>
      <button class="btn ${fh ? 'sec' : ''}" data-a="fuera-ajustar">${fh ? 'Volver a ajustar' : 'Ajustar mi día'}</button>
      ${ajuste()}</div>
  ` + `
    <div><h2 class="titulo">Comer fuera sin salirte</h2><p class="sub">Te quedan ${num(resta)} kcal hoy. Busca platos de hasta ~${num(tope)} kcal con al menos ${d.protPorComida} g de proteína.</p></div>
    <div class="tarjeta"><h3>Regla rápida en cualquier lugar</h3><ol class="pasos">
      <li>Primero la proteína: pollo, res, pescado, huevo o frijoles como base del plato.</li>
      <li>Asado, a la plancha o al carbón en vez de frito o empanizado.</li>
      <li>Bebida sin calorías: agua, agua mineral, café o refresco sin azúcar.</li>
      <li>Salsas, aderezos y queso extra aparte: tú decides cuánto.</li>
      <li>Si el plato es grande, come despacio y guarda la mitad.</li></ol></div>
    ${(f.reglas || []).map((r) => `<div class="tarjeta"><h3>${esc(r.lugar)}</h3><ul class="pasos">${r.consejos.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></div>`).join('')}
    ${cadenas.length ? `<p class="sec">Cadenas</p>${cadenas.map((c) => `<div class="tarjeta"><div class="entre"><h3>${esc(c.nombre)}</h3>${c.oficial ? '<span class="etq bien">Dato oficial</span>' : '<span class="etq">Regla general</span>'}</div>
      ${(c.opciones || []).length ? `<div class="lista">${c.opciones.filter(visible).map((o) => `<div><div class="crece"><b style="white-space:normal">${esc(o.nombre)}</b><small>${o.kcal ? `${num(o.kcal)} kcal` : ''}${o.prot ? ` · ${num(o.prot)} g proteína` : ''}${o.nota ? ` · ${esc(o.nota)}` : ''}</small></div>${o.kcal && o.kcal <= tope ? '<span class="etq bien">Cabe</span>' : ''}${o.kcal ? `<button class="btn sec fino" data-usar="${o.kcal}|${o.prot || ''}">Usar</button>` : ''}</div>`).join('')}</div>` : ''}
      ${(c.consejos || []).length ? `<ul class="pasos">${c.consejos.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${c.fuente ? `<p class="nota">Fuente: ${esc(c.fuente)}</p>` : ''}</div>`).join('')}` : ''}
    <p class="nota">Los menús cambian: confirma en la sucursal o en la página de la cadena. Los datos son por pieza o porción estándar.</p>`;
}

export default {
  pestana: 'comida',
  cabecera: (ctx) => ({ titulo: { alacena: 'Con lo que tengo', fuera: 'Comer fuera', guia: 'Guía de nutrición', semana: 'Mi semana', suplementos: 'Suplementos' }[ctx.params[0]] || 'Comida', atras: ctx.params[0] ? 'comida' : null }),
  render(ctx) {
    if (ctx.params[0] === 'alacena') return alacena(ctx);
    if (ctx.params[0] === 'fuera') return fuera(ctx);
    if (ctx.params[0] === 'guia') return guiaNutricion(ctx);
    if (ctx.params[0] === 'semana') return vistaSemana(ctx);
    if (ctx.params[0] === 'suplementos') return vistaSuplementos(ctx);
    return diario(ctx);
  },
  montar(el, ctx) {
    if (ctx.params[0] === 'semana') return montarSemana(el, ctx);
    if (ctx.params[0] === 'suplementos') return montarSuplementos(el, ctx);
    en(el, 'click', '[data-vista-menu]', (e, b) => { ctx.guardar({ verMenu: b.dataset.vistaMenu }); if (menu) $('[data-menu]', el).innerHTML = pintarMenu(ctx); });
    en(el, 'click', '[data-a="buscar"]', () => hojaBuscar(ctx));
    en(el, 'click', '[data-a="foto"]', (e, b) => conFoto(b, 'comida', (r) => hojaFoto(ctx, r)));
    en(el, 'click', '[data-borrar]', (e, b) => { ctx.guardar((s) => { s.diario[hoy()].splice(Number(b.dataset.borrar), 1); }); ctx.refrescar(); });

    // Comer fuera: a dónde va
    en(el, 'click', '[data-lugar]', (e, b) => { lugarFuera = lugarFuera === b.dataset.lugar ? null : b.dataset.lugar; ctx.refrescar(); setTimeout(() => $('[data-adonde] .rank', el)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50); });
    // Comer fuera: ajustar el día
    en(el, 'click', '[data-fuera-tipo]', (e, b) => { el.querySelectorAll('[data-fuera-tipo]').forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    en(el, 'click', '[data-usar]', (e, b) => {
      const [k, pr] = b.dataset.usar.split('|');
      $('[data-fuera-kcal]', el).value = k; $('[data-fuera-prot]', el).value = pr;
      $('[data-fuera]', el).scrollIntoView({ behavior: 'smooth', block: 'start' });
      aviso('Plato puesto: toca «Ajustar mi día»');
    });
    en(el, 'click', '[data-a="fuera-ajustar"]', () => {
      const tipo = el.querySelector('[data-fuera-tipo][aria-pressed="true"]')?.dataset.fueraTipo;
      const n = (s) => Math.max(0, Number(String($(s, el).value).replace(',', '.')) || 0);
      const kcal = n('[data-fuera-kcal]');
      if (kcal && (kcal < 50 || kcal > 4000)) return aviso('Revisa las calorías del plato');
      ctx.guardar({ fuera: { fecha: hoy(), tipo, kcal, prot: Math.min(300, n('[data-fuera-prot]')) } });
      menu = null;
      ctx.refrescar();
    });
    en(el, 'click', '[data-a="fuera-quitar"]', () => { ctx.guardar({ fuera: null }); menu = null; ctx.refrescar(); });

    // Alacena
    const armar = () => {
      const disp = ctx.estado.alacena.map((id) => ctx.datos.porId.alimento[id]).filter(Boolean);
      menu = armarMenu(disp, dietaActual(ctx.estado), semilla, { perfil: ctx.estado.perfil, fuera: fueraHoy(ctx.estado) });
      $('[data-menu]', el).innerHTML = pintarMenu(ctx);
    };
    en(el, 'click', '[data-al]', (e, b) => {
      const id = b.dataset.al;
      ctx.guardar((s) => { s.alacena = s.alacena.includes(id) ? s.alacena.filter((x) => x !== id) : [...s.alacena, id]; });
      b.setAttribute('aria-pressed', ctx.estado.alacena.includes(id));
      const btn = $('[data-a="armar"]', el);
      btn.disabled = !ctx.estado.alacena.length;
      btn.textContent = `Armar mi menú (${ctx.estado.alacena.length})`;
    });
    en(el, 'input', '[data-filtro]', (e, inp) => {
      const t = sinAcentos(inp.value).trim();
      el.querySelectorAll('[data-al]').forEach((c) => { c.hidden = Boolean(t) && !c.dataset.txt.includes(t); });
      el.querySelectorAll('[data-grupo]').forEach((g) => { g.hidden = !g.querySelector('[data-al]:not([hidden])'); });
    });
    en(el, 'click', '[data-a="armar"]', () => { armar(); $('[data-menu]', el).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    en(el, 'click', '[data-a="otra"]', () => { semilla += 1; armar(); });
    en(el, 'click', '[data-comer]', (e, b) => {
      const c = menu.comidas[Number(b.dataset.comer)];
      anotar(ctx, c.items, MOMENTOS.find((m) => c.tipo.startsWith(m)) || 'Colación');
      aviso(`${c.tipo} anotado en tu día`);
      b.disabled = true;
    });
    en(el, 'click', '[data-a="foto-alacena"]', (e, b) => conFoto(b, 'alacena', (r) => {
      const ids = (r.alimentos || []).map((x) => x.id).filter((id) => ctx.datos.porId.alimento[id]);
      if (!ids.length) return aviso('No reconocí alimentos. Márcalos a mano.');
      ctx.guardar((s) => { s.alacena = [...new Set([...s.alacena, ...ids])]; });
      aviso(`Encontré ${ids.length} alimentos. Revisa que estén bien.`);
      ctx.refrescar();
    }));
  },
};
