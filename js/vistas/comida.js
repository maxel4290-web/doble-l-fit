// Comida: diario del día, foto del plato, menú con lo que hay en casa y opciones para comer fuera.
import { esc, en, $, ICONO, hoja, cerrarHoja, aviso, barra, num, sinAcentos, AVISO_IA } from '../ui.js';
import { cuidar, dietaActual, dietaLista, totalDia } from '../plan.js';
import { macrosDe, armarMenu, sumar, permitido, platoPermitido, textoPermitido, REPARTO, rankearPlatos } from '../motor-dieta.js';
import { hoy } from '../store.js';
import { analizarFoto, pedirFoto } from '../ia.js';
import { guiaNutricion } from './guia-nutricion.js';
import { vistaSemana, montarSemana, comidaDeHoy } from './semana.js';
import { vistaSuplementos, montarSuplementos } from './suplementos.js';
import { selectorVista, pintarComida, ingredientes } from './menu-comun.js';

const GRUPOS = { proteina_animal: 'Carnes, huevo y pescado', lacteo: 'Lácteos', leguminosa: 'Leguminosas', cereal: 'Cereales y tortillas', fruta: 'Frutas', verdura: 'Verduras', grasa: 'Grasas y semillas', azucar: 'Dulces', bebida: 'Bebidas', preparado: 'Preparados', suplemento: 'Suplementos' };
const MOMENTOS = ['Desayuno', 'Comida', 'Cena', 'Colación'];
let semilla = 0;
let menu = null;
let menuDe = ''; // con qué perfil se armó: si cambias alergias, metas o es otro día, ya no vale
const llaveMenu = (e) => JSON.stringify([e.perfil, e.ajusteKcal, e.fuera, hoy()]);
let salto = 0; // cuántas veces pidió «otra idea»
let lugarFuera = null; // a dónde va a comer (cadena o tipo de lugar)
const NIVEL = (pts) => (pts >= 0.72 ? ['bien', 'Mejor'] : pts >= 0.5 ? ['', 'Con medida'] : ['ojo', 'Mejor evitar']);
const TIER = { mejor: ['bien', 'Mejor'], medida: ['', 'Con medida'], evitar: ['ojo', 'Mejor evitar'] };

// Lo que conviene pedir en el lugar elegido, de mejor a peor. d es null si aún no hay plan de comida.
function quePedir(ctx, d, tipo) {
  const p = ctx.estado.perfil;
  const cad = (ctx.datos.fuera?.cadenas || []).find((c) => c.nombre === lugarFuera);
  const lug = (ctx.datos.lugares || []).find((l) => l.lugar === lugarFuera);
  const suave = cuidar(p);
  const evita = (p.alergias || []).length || p.alergiaTxt;
  const ojo = evita ? '<p class="cuidado ojo"><span><b>Avisa de tu alergia antes de pedir.</b> Quitamos lo que normalmente la lleva, pero no vemos la receta, las salsas ni si se cocina junto con otra cosa.</span></p>' : '';
  const nada = '<p class="vacio">Con lo que marcaste no encontré aquí nada que te pueda recomendar. Prueba otro lugar o pregunta directo en la cocina.</p>';
  // Con antecedente de trastorno alimentario: ideas sin números, sin orden de mejor a peor y sin etiquetas.
  if (suave && (cad || lug)) {
    const nombres = cad ? cad.opciones.filter((o) => platoPermitido(o, p)).map((o) => o.nombre) : lug.opciones.map(([n, x], i) => [n, { nombre: x, contiene: lug.contiene?.[i] }]).filter(([n, x]) => n !== 'evitar' && platoPermitido(x, p)).map(([, x]) => x.nombre);
    return `${ojo}${nombres.length ? `<ul class="pasos">${nombres.slice(0, 12).map((n) => `<li>${esc(n)}</li>`).join('')}</ul><p class="nota">Son ideas, no reglas: pide lo que se te antoje y sigue lo que llevas con tu especialista.</p>` : nada}`;
  }
  if (cad && d) {
    const frac = (REPARTO[d.comidas] || REPARTO[4]).find(([t]) => t === tipo)?.[1] || 0.3;
    const meta = { kcal: d.kcal * frac, prot: d.protPorComida };
    const top = rankearPlatos(cad.opciones, meta, p);
    if (!top.length) return ojo + nada;
    const consejos = (cad.consejos || []).filter((x) => textoPermitido(x, p));
    return `${ojo}<p class="nota num-k">Para tu ${esc(tipo.toLowerCase())} buscas unas <b>${num(meta.kcal)} kcal</b> y <b>${num(meta.prot)} g de proteína</b>.</p>
      <ol class="rank">${top.map((o, i) => { const [c, t] = NIVEL(o.puntos); return `<li><span class="rank-n">${i + 1}</span><div class="crece"><b>${esc(o.nombre)}</b><small class="num-k">${num(o.kcal)} kcal${o.prot != null ? ` · ${num(o.prot)} g proteína` : ''}${o.nota ? ` · ${esc(o.nota)}` : ''}</small><span class="etq ${c}">${t}</span></div><button class="btn sec fino" data-usar="${o.kcal}|${o.prot ?? ''}">Lo pido</button></li>`; }).join('')}</ol>
      ${consejos.length ? `<ul class="pasos">${consejos.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${top.length < 10 ? `<p class="nota">Sólo hay ${top.length} platillos con datos oficiales de ${esc(cad.nombre)}${(p.noCome || []).length ? ' que sí comes' : ''}.</p>` : ''}
      ${top.some((o) => o.prot == null) ? '<p class="nota">Esta cadena no publica la proteína: el orden va por calorías y por si el plato es de pollo, pescado o huevo.</p>' : ''}${cad.confianza === 'baja' ? '<p class="nota"><span class="etq ojo">Ojo</span> Los datos de esta cadena tienen errores visibles; tómalos como aproximados.</p>' : ''}
      <p class="nota">Los menús cambian: confirma en la sucursal. Fuente: ${esc(cad.fuente || '')}</p>`;
  }
  if (!lug) return '';
  const ops = lug.opciones.filter(([, n], i) => platoPermitido({ nombre: n, contiene: lug.contiene?.[i] }, p)).slice(0, 10);
  if (!ops.length) return ojo + nada;
  const frac = d ? (REPARTO[d.comidas] || REPARTO[4]).find(([t]) => t === tipo)?.[1] || 0.3 : 0;
  const meta = d ? d.kcal * frac : 0;
  const cuanto = (s) => cuantoPedir(s, meta, lug.opciones);
  return `${ojo}${d ? `<p class="nota num-k">Para tu ${esc(tipo.toLowerCase())} buscas unas <b>${num(meta)} kcal</b>: con eso te digo cuánto pedir.</p>` : ''}
    <ol class="rank">${ops.map(([nivel, n, nota, s], i) => { const [c, t] = TIER[nivel]; return `<li><span class="rank-n">${i + 1}</span><div class="crece"><b>${esc(n)}</b>${nota ? `<small>${esc(nota)}</small>` : ''}${s ? cuanto(s) : ''}<span class="etq ${c}">${t}</span></div></li>`; }).join('')}</ol>
    <p class="nota">Aquí no hay calorías oficiales: el orden va por cómo se prepara (asado o a la plancha antes que frito, empanizado o con queso). Las cantidades son aproximadas, con la guía de alimentos de la Secretaría de Salud.</p>`;
}

// Comida de hoy fuera de casa (si la hay).
const fueraHoy = (estado) => (estado.fuera && estado.fuera.fecha === hoy() ? estado.fuera : null);

const momentoAhora = () => { const h = new Date().getHours(); return h < 11 ? 'Desayuno' : h < 17 ? 'Comida' : h < 19 ? 'Colación' : 'Cena'; };
const macrosTxt = (m) => `<span class="num-k">${num(m.kcal)} kcal · ${num(m.prot)} g proteína</span>`; // .num-k se esconde a quien marcó trastorno alimentario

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

// Qué sigue por comer según la hora, brincando lo que ya anotaste hoy.
function siguienteComida(estado) {
  const ya = new Set((estado.diario[hoy()] || []).map((x) => x.comida));
  const orden = ['Desayuno', 'Comida', 'Cena'];
  const ahora = Math.max(0, orden.indexOf(momentoAhora() === 'Colación' ? 'Cena' : momentoAhora()));
  return orden.slice(ahora).find((m) => !ya.has(m)) || null;
}
function sugerencia(ctx) {
  const momento = siguienteComida(ctx.estado);
  const c = momento && comidaDeHoy(ctx, momento, salto);
  if (!c || !c.items.length) return '';
  return `<div class="tarjeta idea" data-idea><p class="paso-n">Idea para tu ${momento.toLowerCase()}</p>
    <h2>${esc(c.platillo?.nombre || momento)}</h2>${c.platillo?.como ? `<p class="nota">${esc(c.platillo.como)}</p>` : ''}<p class="nota num-k"><b>${macrosTxt(c.total)}</b></p>
    <details class="abre"><summary>Ingredientes y gramos</summary>${ingredientes(c)}</details>
    <div class="botones"><button class="btn fino" data-a="comi" style="flex:1">Me lo comí</button><button class="btn sec fino" data-a="otra-idea" style="flex:1">Otra idea</button></div></div>`;
}

// ---------- Diario ----------
function diario(ctx) {
  const d = dietaActual(ctx.estado);
  const t = totalDia(ctx.estado);
  const lista = ctx.estado.diario[hoy()] || [];
  const resta = d.kcal - t.kcal;
  const fila = (href, titulo, texto) => `<a href="#/comida/${href}"><div class="crece"><b>${titulo}</b><small>${texto}</small></div><span class="fin">${ICONO.flecha}</span></a>`;
  return `
    ${cuidar(ctx.estado.perfil) ? '<h2 class="titulo">Tu comida</h2>' : `<h2 class="cifra ${resta < 0 ? 'pasada' : ''}"><small>${resta >= 0 ? 'Te quedan' : 'Vas arriba'}</small> <b>${num(Math.abs(resta))}</b> <small>kcal hoy</small></h2>`}
    <div class="bloque">
      ${cuidar(ctx.estado.perfil) ? '<p class="nota">Aquí no te ponemos calorías ni metas de peso. Usa las ideas de platillos y lleva tu alimentación con tu especialista.</p>' : `${barra(t.kcal, d.kcal, 'Calorías', 'kcal')}${barra(t.prot, d.prot, 'Proteína', 'g')}
      <details class="abre"><summary>Carbohidratos, grasa, fibra y agua</summary>${barra(t.carb, d.carb, 'Carbohidratos', 'g')}${barra(t.grasa, d.grasa, 'Grasa', 'g')}
        <p class="nota">Agua: alrededor de ${d.aguaL} L al día, más si sudas mucho. Fibra: unos ${d.fibra} g.</p></details>`}
      ${ctx.datos.ia ? `<button class="btn" data-a="foto">${ICONO.camara} Foto de mi comida</button>${AVISO_IA}` : ''}
      <button class="btn ${ctx.datos.ia ? 'sec' : ''}" data-a="buscar">${ICONO.mas} Anotar lo que comí</button>
    </div>
    ${d.avisos.map((a) => `<p class="nota"><span class="etq ojo">Ojo</span> ${esc(a)}</p>`).join('')}
    ${MOMENTOS.map((mo) => {
      const items = lista.map((x, i) => ({ x, i })).filter(({ x }) => x.comida === mo);
      if (!items.length) return '';
      return `<p class="sec">${mo}<span class="num-k"> · ${num(sumar(items.map(({ x }) => x)).kcal)} kcal</span></p>
        <div class="lista">${items.map(({ x, i }) => `<div><div class="crece"><b>${esc(x.nombre.split(',')[0])}</b><small>${num(x.g)} g · ${macrosTxt(x)}</small></div>
          <button class="icono" data-borrar="${i}" aria-label="Quitar ${esc(x.nombre)}">${ICONO.basura}</button></div>`).join('')}</div>`;
    }).join('')}
    ${sugerencia(ctx)}
    <div class="lista">
      ${fila('semana', 'Mi semana y lista del súper', '7 días de platillos y cuánto cuestan')}
      ${fila('alacena', 'Cocinar con lo que tengo', ctx.datos.ia ? 'Foto de tu refri, o márcalo a mano' : 'Marca lo que hay y te armo el día')}
      ${fila('fuera', 'Voy a comer fuera', 'Qué pedir sin salirte de tu plan')}
      ${cuidar(ctx.estado.perfil) ? '' : fila('guia', 'De dónde sale mi número', 'Cómo se calcula y cómo se ajusta')}
      ${fila('suplementos', 'Suplementos y proteína', (ctx.estado.perfil.suplementos || []).length ? 'Cómo tomar los tuyos y cuál conviene' : 'Son opcionales. Cuál conviene por precio')}
    </div>`;
}

// Todavía no contesta su bloque de comida: se invita, no se le bloquea la app.
const sinPlan = () => `
  <div><h2 class="titulo">Come para tu objetivo</h2><p class="sub">Son 4 pasos y te armo platillos con comida mexicana.</p></div>
  <div class="tarjeta realce"><ul class="ventajas"><li>${ICONO.check}Cuánto comer, con tus datos</li><li>${ICONO.check}Platillos para la semana</li><li>${ICONO.check}Lista del súper con precios y tu presupuesto</li><li>${ICONO.check}Qué pedir cuando comes fuera</li></ul>
    <a class="btn blanco" href="#/cuestionario/comida">Armar mi plan</a></div>
  <div class="lista"><a href="#/comida/fuera"><div class="crece"><b>Voy a comer fuera</b><small>Qué conviene pedir en cada lugar</small></div><span class="fin">${ICONO.flecha}</span></a></div>`;

const gramos = (inp) => { const g = Number(String(inp.value).replace(',', '.')); return g > 0 && g < 3000 ? g : 0; };
// Hoja para elegir gramos de un alimento y anotarlo.
function hojaPorcion(ctx, a) {
  const g0 = a.porcion?.g || 100;
  const c = hoja(a.nombre, `
    <p class="nota num-k">Por 100 g: ${num(a.por100.kcal)} kcal · ${num(a.por100.prot, 1)} g proteína · ${num(a.por100.carb, 1)} g carbohidratos · ${num(a.por100.grasa, 1)} g grasa${a.estado ? ` · ${esc(a.estado)}` : ''}</p>
    ${a.nota ? `<p class="nota num-k"><span class="etq ojo">Aproximado</span> ${esc(a.nota)}</p>` : ''}
    <div class="rejilla">
      <label class="campo"><span>Gramos</span><input inputmode="decimal" data-g value="${g0}"></label>
      <label class="campo"><span>Comida</span><select data-mo>${MOMENTOS.map((m) => `<option ${m === momentoAhora() ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
    </div>
    ${a.porcion ? `<div class="chips">${[0.5, 1, 1.5, 2].map((f) => `<button class="chip" data-f="${f}">${f === 1 ? '' : `${f} × `}${esc(a.porcion.nombre)}</button>`).join('')}</div>` : ''}
    <div class="dato num-k"><span>Esto aporta</span><b data-res></b></div>
    <button class="btn" data-ok>Anotar</button>`);
  const inp = $('[data-g]', c);
  const pinta = () => { $('[data-res]', c).innerHTML = macrosTxt(macrosDe(a, gramos(inp))); };
  pinta();
  inp.addEventListener('input', pinta);
  en(c, 'click', '[data-f]', (e, b) => { inp.value = Math.round(g0 * Number(b.dataset.f)); pinta(); });
  en(c, 'click', '[data-ok]', () => {
    const g = gramos(inp);
    if (!g) return aviso('Revisa los gramos');
    anotar(ctx, [{ alimento: a, g }], $('[data-mo]', c).value);
    cerrarHoja();
    aviso('Anotado');
    ctx.refrescar();
  });
}

function hojaBuscar(ctx) {
  const recientes = [...new Set(Object.values(ctx.estado.diario).flat().reverse().map((x) => x.id))].slice(0, 8).map((id) => ctx.datos.porId.alimento[id]).filter(Boolean);
  const fila = (a) => `<button data-id="${esc(a.id)}"><div class="crece"><b>${esc(a.nombre)}</b><small class="num-k">${num(a.por100.kcal)} kcal y ${num(a.por100.prot, 1)} g proteína por 100 g</small></div></button>`;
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
    <div class="dato num-k"><span>Total estimado</span><b data-res></b></div>
    <button class="btn" data-ok>Anotar</button>`);
  const leer = () => items.map((i, n) => ({ alimento: i.a, g: gramos($(`[data-n="${n}"]`, c)) }));
  const pinta = () => { $('[data-res]', c).innerHTML = macrosTxt(sumar(leer().map((x) => macrosDe(x.alimento, x.g)))); };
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
// Lo que casi siempre hay en una cocina mexicana sale primero; lo demás queda doblado por grupo.
const COMUNES = ['huevo_entero_crudo', 'pechuga_pollo_cruda', 'res_molida_90_cruda', 'atun_agua', 'jamon_pavo', 'queso_panela', 'leche_semidescremada', 'yogur_griego_sin_grasa', 'frijol_negro_cocido', 'lenteja_cocida', 'tortilla_maiz', 'arroz_blanco_cocido', 'avena_cruda', 'pan_integral', 'papa_cruda', 'pasta_cocida', 'platano', 'manzana', 'papaya', 'jitomate', 'cebolla', 'nopal_cocido', 'calabacita_cruda', 'zanahoria_cruda', 'espinaca_cruda', 'lechuga_romana', 'brocoli_crudo', 'aguacate', 'aceite_oliva', 'cacahuate_tostado'];
function alacena(ctx) {
  const tengo = new Set(ctx.estado.alacena);
  if (menuDe !== llaveMenu(ctx.estado)) menu = null;
  const porGrupo = {};
  const si = ctx.datos.alimentos.filter((a) => !['preparado', 'azucar', 'bebida'].includes(a.grupo) && permitido(a, ctx.estado.perfil));
  const comunes = COMUNES.map((id) => si.find((a) => a.id === id)).filter(Boolean);
  si.forEach((a) => { if (!comunes.includes(a)) (porGrupo[a.grupo] ||= []).push(a); });
  const fh = fueraHoy(ctx.estado);
  const chip = (a, corto) => `<button class="chip" data-al="${esc(a.id)}" data-txt="${esc(sinAcentos(`${a.nombre} ${(a.alias || []).join(' ')}`))}" aria-pressed="${tengo.has(a.id)}">${esc(corto ? a.nombre.split(/,| \(/)[0] : a.nombre)}</button>`;
  return `
    <div><h2 class="titulo">¿Qué tienes en casa?</h2><p class="sub">Marca lo que hay y te armo tus comidas de hoy.</p></div>
    ${fh ? `<p class="nota"><span class="etq acento">Hoy comes fuera</span> ${esc(fh.tipo)}: el menú cubre sólo las otras comidas. <a href="#/comida/fuera"><b>Cambiar</b></a></p>` : ''}
    <button class="btn sec" data-a="foto-alacena" ${ctx.datos.ia ? '' : 'hidden'}>${ICONO.camara} Foto de mi alacena o refri</button>${ctx.datos.ia ? AVISO_IA : ''}
    <div data-menu>${menu ? pintarMenu(ctx) : ''}</div>
    <div class="buscador">${ICONO.buscar}<input class="entrada" type="search" data-filtro placeholder="Buscar otro alimento" autocomplete="off"></div>
    <div data-grupo><p class="sec">Lo de siempre</p><div class="chips suelto">${comunes.map((a) => chip(a, true)).join('')}</div></div>
    ${Object.entries(porGrupo).map(([g, lista]) => { const n = lista.filter((a) => tengo.has(a.id)).length; return `<details class="gusto-sec elige" data-grupo><summary><b>${esc(GRUPOS[g] || g)}</b><span class="etq">${n ? `${n} marcados` : lista.length}</span></summary><div class="chips suelto">${lista.map((a) => chip(a)).join('')}</div></details>`; }).join('')}
    ${(ctx.estado.perfil.noCome || []).length ? '<p class="nota">No aparece lo que dijiste que no comes. Se cambia en tu perfil.</p>' : ''}
    <div class="pie-fijo" ${tengo.size ? '' : 'hidden'}><button class="btn" data-a="armar">Armar mi menú (${tengo.size})</button></div>`;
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

// Cuánto pedir de una opción. meta = kcal de esa comida (0 si aún no hay plan de comida).
// Con antecedente de trastorno alimentario se ocultan las cuentas (clase num-k) y queda sólo la medida.
function cuantoPedir(s, meta, opciones) {
  // k puede ser un rango [pieza chica, pieza bien servida]: entonces sale «de 5 a 7».
  const ks = (x) => [].concat(x.k);
  const cuantos = (k, x) => Math.max(1, Math.min(x.tope || 8, Math.floor(meta / k)));
  const piezas = (a, b, u) => (a === b ? `${a} ${u[a === 1 ? 0 : 1]}` : `De ${a} a ${b} ${u[1]} (${a} si vienen bien servidos)`);
  let cuenta = '';
  if (s.u && meta) {
    const k = ks(s);
    cuenta = piezas(cuantos(k[k.length - 1], s), cuantos(k[0], s), s.u);
  } else if (s.u) { const k = ks(s); cuenta = k.length > 1 ? `Cada ${s.u[0]}: unas ${num(k[0])} kcal chico y ${num(k[1])} bien servido` : `Cada ${s.u[0]}: unas ${num(k[0])} kcal`; }
  else if (s.mitad != null && meta) {
    const ref = opciones[s.mitad][3], k = ks(ref);
    const n = Math.max(1, Math.floor(cuantos(k[k.length - 1], ref) / 2));
    cuenta = `${n} ${ref.u[n === 1 ? 0 : 1]} como máximo`;
  } else if (s.k && meta) cuenta = `Unas ${num(s.k)} kcal${s.k > meta * 1.15 ? ': te pasa, deja una parte' : ''}`;
  else if (s.k) cuenta = `Unas ${num(s.k)} kcal`;
  return `<span class="cuanto"><span class="num-k">${cuenta ? `<b>${esc(cuenta)}.</b> ` : ''}</span>${esc(s.d)}</span>`;
}

// ---------- Comer fuera ----------
function fuera(ctx) {
  const d = dietaLista(ctx.estado.perfil) ? dietaActual(ctx.estado) : null;
  const f = ctx.datos.fuera || {};
  const reparto = d ? REPARTO[d.comidas] || REPARTO[4] : [];
  const fh = d && fueraHoy(ctx.estado);
  const ahora = momentoAhora();
  const sel = fh?.tipo || (reparto.find(([t]) => t === ahora) || reparto.find(([t]) => t === 'Comida') || reparto[0] || ['Comida'])[0];
  // Los consejos que mencionan algo que no comes no se enseñan.
  const reglas = cuidar(ctx.estado.perfil) ? [] : (f.reglas || []).map((r) => ({ ...r, consejos: r.consejos.filter((x) => textoPermitido(x, ctx.estado.perfil)) })).filter((r) => r.consejos.length);
  const chip = (valor, texto) => `<button class="chip" data-lugar="${esc(valor)}">${esc(texto)}</button>`;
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
  return `
    <div><h2 class="titulo">${lugarFuera ? esc(lugarFuera.replace(/ \(.*\)/, '')) : '¿A dónde vas a comer?'}</h2><p class="sub">${lugarFuera ? cuidar(ctx.estado.perfil) ? 'Ideas para pedir.' : 'De lo que más te conviene a lo que menos.' : 'Elige el lugar y te digo qué pedir.'}</p></div>
    ${lugarFuera ? `<button class="btn sec" data-lugar="">Cambiar de lugar</button><div data-adonde>${quePedir(ctx, d, sel)}</div>` : `
      <p class="sec">Tipo de lugar</p><div class="chips suelto">${(ctx.datos.lugares || []).map((l) => chip(l.lugar, l.lugar.replace(/ \(.*\)/, ''))).join('')}</div>
      <p class="sec">Cadenas con datos oficiales</p>${d ? `<div class="chips suelto">${(f.cadenas || []).map((c) => chip(c.nombre, c.nombre)).join('')}</div>` : '<p class="nota">Con tu plan de comida te ordeno también los menús de las cadenas según tus calorías. <a href="#/cuestionario/comida"><b>Armar mi plan</b></a></p>'}`}
    ${d ? `<details class="tarjeta num-k" data-fuera ${fh ? 'open' : ''}><summary><b>Ajustar el resto de mi día</b></summary>
      <p class="nota">Dime en cuál comida y, si lo sabes, cuánto trae el plato. Reparto lo demás en tus otras comidas.</p>
      <div class="chips suelto">${reparto.map(([t]) => `<button class="chip" data-fuera-tipo="${esc(t)}" aria-pressed="${t === sel}">${esc(t)}</button>`).join('')}</div>
      <div class="rejilla"><label class="campo"><span>Calorías (opcional)</span><input inputmode="numeric" data-fuera-kcal value="${fh?.kcal || ''}" placeholder="kcal"></label>
        <label class="campo"><span>Proteína (opcional)</span><input inputmode="numeric" data-fuera-prot value="${fh?.prot || ''}" placeholder="g"></label></div>
      <button class="btn ${fh ? 'sec' : ''}" data-a="fuera-ajustar">${fh ? 'Volver a ajustar' : 'Ajustar mi día'}</button>
      ${ajuste()}</details>` : ''}
    ${cuidar(ctx.estado.perfil) ? '' : `<div class="tarjeta"><h3>En cualquier lugar</h3><ol class="pasos">
      <li>Primero la proteína: pollo, res, pescado, huevo o frijoles como base del plato.</li>
      <li>Asado, a la plancha o al carbón en vez de frito o empanizado.</li>
      <li>Bebida sin calorías: agua, agua mineral, café o refresco sin azúcar.</li>
      <li>Salsas, aderezos y queso extra aparte: tú decides cuánto.</li>
      <li>Si el plato es grande, come despacio y guarda la mitad.</li></ol></div>`}
    ${reglas.length ? `<details class="tarjeta"><summary><b>Más consejos por lugar</b></summary>${reglas.map((r) => `<h3>${esc(r.lugar)}</h3><ul class="pasos">${r.consejos.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>`).join('')}</details>` : ''}`;
}

export default {
  pestana: 'comida',
  cabecera: (ctx) => ({ titulo: { alacena: 'Con lo que tengo', fuera: 'Comer fuera', guia: 'De dónde sale mi número', semana: 'Mi semana', suplementos: 'Suplementos' }[ctx.params[0]] || 'Comida', atras: ctx.params[0] ? 'comida' : null }),
  render(ctx) {
    if (ctx.params[0] === 'fuera') return fuera(ctx);
    if (!dietaLista(ctx.estado.perfil)) return sinPlan();
    if (ctx.params[0] === 'alacena') return alacena(ctx);
    if (ctx.params[0] === 'guia') return cuidar(ctx.estado.perfil) ? '<p class="vacio">Aquí no te ponemos calorías ni metas de peso. Tu alimentación llévala con tu especialista.</p><a class="btn sec" href="#/comida">Volver a mi comida</a>' : guiaNutricion(ctx);
    if (ctx.params[0] === 'semana') return vistaSemana(ctx);
    if (ctx.params[0] === 'suplementos') return vistaSuplementos(ctx);
    return diario(ctx);
  },
  montar(el, ctx) {
    if (!dietaLista(ctx.estado.perfil) && ctx.params[0] !== 'fuera') return;
    if (ctx.params[0] === 'semana') return montarSemana(el, ctx);
    if (ctx.params[0] === 'suplementos') return montarSuplementos(el, ctx);
    en(el, 'click', '[data-vista-menu]', (e, b) => { ctx.guardar({ verMenu: b.dataset.vistaMenu }); if (menu) $('[data-menu]', el).innerHTML = pintarMenu(ctx); });
    en(el, 'click', '[data-a="buscar"]', () => hojaBuscar(ctx));
    en(el, 'click', '[data-a="otra-idea"]', () => { salto += 1; $('[data-idea]', el).outerHTML = sugerencia(ctx); });
    en(el, 'click', '[data-a="comi"]', () => {
      const momento = siguienteComida(ctx.estado);
      anotar(ctx, comidaDeHoy(ctx, momento, salto).items, momento);
      aviso(`${momento} anotado en tu día`.replace(/^(Comida|Cena) anotado/, '$1 anotada'));
      ctx.refrescar();
    });
    en(el, 'click', '[data-a="foto"]', (e, b) => conFoto(b, 'comida', (r) => hojaFoto(ctx, r)));
    const pintado = hoy(); // si pasa la medianoche con la pantalla abierta, se borra del día que se ve
    en(el, 'click', '[data-borrar]', (e, b) => { ctx.guardar((s) => { s.diario[pintado]?.splice(Number(b.dataset.borrar), 1); }); ctx.refrescar(); });

    // Comer fuera: a dónde va
    en(el, 'click', '[data-lugar]', (e, b) => { lugarFuera = b.dataset.lugar || null; ctx.refrescar(); });
    // Comer fuera: ajustar el día
    en(el, 'click', '[data-fuera-tipo]', (e, b) => { el.querySelectorAll('[data-fuera-tipo]').forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    en(el, 'click', '[data-usar]', (e, b) => {
      const [k, pr] = b.dataset.usar.split('|');
      $('[data-fuera-kcal]', el).value = k; $('[data-fuera-prot]', el).value = pr;
      $('[data-fuera]', el).open = true;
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
      menuDe = llaveMenu(ctx.estado);
      $('[data-menu]', el).innerHTML = pintarMenu(ctx);
    };
    en(el, 'click', '[data-al]', (e, b) => {
      const id = b.dataset.al;
      ctx.guardar((s) => { s.alacena = s.alacena.includes(id) ? s.alacena.filter((x) => x !== id) : [...s.alacena, id]; });
      b.setAttribute('aria-pressed', ctx.estado.alacena.includes(id));
      const btn = $('[data-a="armar"]', el);
      btn.parentNode.hidden = !ctx.estado.alacena.length;
      btn.textContent = `Armar mi menú (${ctx.estado.alacena.length})`;
    });
    en(el, 'input', '[data-filtro]', (e, inp) => {
      const t = sinAcentos(inp.value).trim();
      el.querySelectorAll('[data-al]').forEach((c) => { c.hidden = Boolean(t) && !c.dataset.txt.includes(t); });
      el.querySelectorAll('[data-grupo]').forEach((g) => { g.hidden = !g.querySelector('[data-al]:not([hidden])'); if (g.tagName === 'DETAILS') g.open = Boolean(t); });
    });
    en(el, 'click', '[data-a="armar"]', () => { armar(); $('[data-menu]', el).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    en(el, 'click', '[data-a="otra"]', () => { semilla += 1; armar(); });
    en(el, 'click', '[data-comer]', (e, b) => {
      const c = menu.comidas[Number(b.dataset.comer)];
      anotar(ctx, c.items, MOMENTOS.find((m) => c.tipo.startsWith(m)) || 'Colación');
      aviso('Anotado en tu día');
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
