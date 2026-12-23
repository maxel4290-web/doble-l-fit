// Suplementos: cómo tomar lo que la persona ya usa y comparar proteínas y creatinas por precio.
// Dosis y avisos: Investigacion/Nutricion.md §7 (Kreider 2017; Guest 2021; EFSA 2015; Endocrine Society 2024)
// y GLP-1.md (aviso conjunto 2025) para el multivitamínico.
import { esc, en, num } from '../ui.js';
import { hoy } from '../store.js';
import { dietaActual, cuidar } from '../plan.js';

const pesos = (n) => `$${num(n)}`;
const NOMBRE = { proteina: 'Proteína en polvo', creatina: 'Creatina', multi: 'Multivitamínico', vitd: 'Vitamina D', omega3: 'Omega-3', cafeina: 'Cafeína o pre-entreno' };

function tarjetaDe(id, p, d) {
  const kg = p.peso;
  const glp = p.medicamento === 'glp1';
  const suave = cuidar(p);
  if (id === 'creatina') return `<div class="tarjeta"><h3>Creatina</h3><ul class="pasos">
    <li><b>3 a 5 g al día</b>, todos los días, a la hora que quieras (también los días que no entrenas).</li>
    <li>No hace falta la fase de carga ni dejarla por temporadas. Tarda unas 4 semanas en llenar el músculo.</li>
    ${suave ? '' : '<li>Al empezar puede subir tu peso por agua: no es grasa. Tenlo en cuenta al pesarte las primeras semanas.</li>'}
    <li>Si tienes una enfermedad del riñón, consulta a tu médico antes de tomarla.</li></ul>
    <p class="nota" style="font-size:12px">Fuente: Kreider y cols. 2017, posición de la ISSN (J Int Soc Sports Nutr); Antonio y cols. 2021.</p></div>`;
  if (id === 'cafeina') return `<div class="tarjeta"><h3>Cafeína o pre-entreno</h3><ul class="pasos">
    <li>Sirve unos 60 minutos antes de entrenar. Desde unos 2 mg por kilo (${num(kg * 2)} mg para ti) ya puede ayudar.</li>
    <li><b>No pases de 200 mg por toma ni de 400 mg al día</b> sumando café, refrescos y pre-entreno. En embarazo o lactancia, máximo 200 mg al día.</li>
    <li>Revisa la etiqueta de tu pre-entreno: muchos traen 200–300 mg por porción.</li>
    <li>Cerca de la hora de dormir, aun 100 mg pueden quitarte el sueño.</li></ul>
    <p class="nota" style="font-size:12px">Fuente: Guest y cols. 2021, posición de la ISSN; EFSA 2015.</p></div>`;
  if (id === 'proteina') return `<div class="tarjeta"><h3>Proteína en polvo</h3><ul class="pasos">
    <li>Es comida práctica, no magia${suave ? ': sirve cuando no te da tiempo de cocinar' : `: te ayuda a llegar a tus ${d.prot} g de proteína al día con pocas calorías`}.</li>
    <li>Un scoop suele traer 20–25 g. Ya la metemos en tu menú de la semana; anótala cuando la tomes.</li>
    <li>Tomarla pegada al entrenamiento no da ventaja si cumples la proteína del día.</li></ul>
    <p class="nota" style="font-size:12px">Fuente: Jäger y cols. 2017 y Morton y cols. 2018; Schoenfeld y cols. 2013.</p></div>`;
  if (id === 'vitd') return `<div class="tarjeta"><h3>Vitamina D</h3><p class="nota">Para adultos sanos no se recomienda a todos ni medirla de rutina; basta lo de la dieta (600 UI al día; 800 UI después de los 70). Si tu médico te la indicó por un nivel bajo, sigue su dosis.</p>
    <p class="nota" style="font-size:12px">Fuente: Endocrine Society 2024, guía clínica.</p></div>`;
  if (id === 'multi') return `<div class="tarjeta"><h3>Multivitamínico</h3><p class="nota">${glp ? 'Con GLP-1 comes menos y es más fácil que falten vitaminas y minerales: un multivitamínico «se puede considerar». Coméntalo con tu médico.' : 'Tu plan está armado para cubrir lo que necesitas con comida. Si tu médico te lo indicó, sigue su indicación.'}</p>
    <p class="nota" style="font-size:12px">Fuente: ${glp ? 'Mozaffarian y cols. 2025, aviso conjunto sobre GLP-1; ADA 2026.' : 'la app no tiene una recomendación con fuente para tomarlo sin indicación.'}</p></div>`;
  if (id === 'omega3') return `<div class="tarjeta"><h3>Omega-3</h3><p class="nota">La app no tiene una recomendación con fuente para tomarlo como suplemento. Si tu médico te lo indicó, sigue su dosis. En tu menú, el salmón y la sardina lo aportan.</p></div>`;
  return '';
}

export function vistaSuplementos(ctx) {
  const p = ctx.estado.perfil;
  const d = dietaActual(ctx.estado);
  const mios = p.suplementos || [];
  const s = ctx.datos.suplementos || {};
  const tomados = new Set((ctx.estado.supleHoy?.fecha === hoy() && ctx.estado.supleHoy.ids) || []);
  const filtro = ctx.estado.filtroProte || { tope: 0, tipo: '' };
  const protes = (s.proteinas || []).filter((x) => x.precio_mxn && x.costo_25g_prot)
    .filter((x) => !filtro.tope || x.precio_mxn <= filtro.tope)
    .filter((x) => !filtro.tipo || (filtro.tipo === 'vegana' ? /vegan|planta|soya|chicharo|arroz/i.test(`${x.tipo} ${x.producto}`) : filtro.tipo === 'aislado' ? /aislad|isolat/i.test(`${x.tipo} ${x.producto}`) : !/vegan|planta/i.test(x.tipo)))
    .sort((a, b) => a.costo_25g_prot - b.costo_25g_prot);
  const creas = (s.creatinas || []).filter((x) => x.precio_mxn && x.costo_5g).sort((a, b) => a.costo_5g - b.costo_5g);
  return `
    <div><h2 class="titulo">Suplementos</h2><p class="sub">Son opcionales: tu plan funciona sin ellos. Aquí ves cómo tomar los que ya usas y cuál conviene por precio.</p></div>
    ${mios.length ? `<div class="tarjeta realce"><h3>Hoy ya tomé</h3><div class="chips" style="flex-wrap:wrap;overflow:visible">${mios.map((id) => `<button class="chip" data-suple="${esc(id)}" aria-pressed="${tomados.has(id)}">${esc(NOMBRE[id] || id)}</button>`).join('')}</div></div>
      ${mios.map((id) => tarjetaDe(id, p, d)).join('')}` : '<p class="nota">No marcaste suplementos. Si empiezas a tomar alguno, cámbialo en Perfil, «Mi comida».</p>'}
    ${p.suplementosTxt ? `<div class="tarjeta"><h3>${esc(p.suplementosTxt)}</h3><p class="nota">No tenemos una guía con fuente para esto. Revisa la dosis con tu médico y no pases de lo que dice la etiqueta.</p></div>` : ''}
    <p class="sec">Comparar proteínas en polvo</p>
    ${protes.length || (s.proteinas || []).length ? `
    <div class="tarjeta">
      <p class="nota">Ordenadas de la más barata a la más cara por cada 25 g de proteína (lo que trae un scoop normal).</p>
      <div class="chips" style="flex-wrap:wrap;overflow:visible">${[[0, 'Cualquier precio'], [700, 'Hasta $700'], [1000, 'Hasta $1,000'], [1500, 'Hasta $1,500']].map(([n, t]) => `<button class="chip" data-tope="${n}" aria-pressed="${filtro.tope === n}">${t}</button>`).join('')}</div>
      <div class="chips" style="flex-wrap:wrap;overflow:visible">${[['', 'Todas'], ['suero', 'De suero (whey)'], ['aislado', 'Aislada'], ['vegana', 'Vegana']].map(([v, t]) => `<button class="chip" data-tipo="${v}" aria-pressed="${filtro.tipo === v}">${t}</button>`).join('')}</div>
      ${protes.length ? `<table class="tabla-simple"><thead><tr><th>Proteína</th><th class="num">Bote</th><th class="num">25 g prot</th></tr></thead><tbody>
      ${protes.map((x, i) => `<tr><td><b>${i + 1}. ${esc(x.marca)} ${esc(x.producto)}</b><br><small>${esc(x.tipo || '')}${x.prot_g && x.porcion_g ? ` · ${x.prot_g} g prot en ${x.porcion_g} g` : ''}${x.kcal ? `<span class="num-k"> · ${x.kcal} kcal</span>` : ''}${x.certificacion ? ` · <span class="etq bien">${esc(x.certificacion)}</span>` : ''}${(x.sabores || []).length ? `<br>Sabores: ${esc(x.sabores.slice(0, 6).join(', '))}` : ''}<br>${esc(x.tienda || '')}</small></td>
        <td class="num">${pesos(x.precio_mxn)}<br><small>${num((x.bote_g || 0) / 1000, 2)} kg</small></td><td class="num"><b>${pesos(x.costo_25g_prot)}</b></td></tr>`).join('')}</tbody></table>` : '<p class="nota">Ninguna con ese filtro.</p>'}
      <p class="nota">Un sello como Informed Sport o NSF quiere decir que un laboratorio externo revisó que no traiga sustancias prohibidas. Precios en línea, consulta ${esc(s.consulta || '')}; cambian seguido.</p></div>` : '<p class="nota">La comparación de marcas todavía no está cargada.</p>'}
    ${creas.length ? `<p class="sec">Comparar creatinas</p><div class="tarjeta"><table class="tabla-simple"><thead><tr><th>Creatina</th><th class="num">Bote</th><th class="num">Dosis de 5 g</th></tr></thead><tbody>
      ${creas.map((x) => `<tr><td><b>${esc(x.marca)} ${esc(x.producto)}</b><br><small>${x.creapure ? 'Creapure · ' : ''}${x.certificacion ? `${esc(x.certificacion)} · ` : ''}${esc(x.tienda || '')}</small></td><td class="num">${pesos(x.precio_mxn)}<br><small>${x.g} g</small></td><td class="num"><b>${pesos(x.costo_5g)}</b></td></tr>`).join('')}</tbody></table>
      <p class="nota">Toda la creatina monohidrato funciona igual; cambia el precio y si tiene sello de calidad.</p></div>` : ''}`;
}

export function montarSuplementos(el, ctx) {
  en(el, 'click', '[data-suple]', (e, b) => {
    ctx.guardar((s) => {
      const ids = new Set(s.supleHoy?.fecha === hoy() ? s.supleHoy.ids : []);
      ids.has(b.dataset.suple) ? ids.delete(b.dataset.suple) : ids.add(b.dataset.suple);
      s.supleHoy = { fecha: hoy(), ids: [...ids] };
    });
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
  });
  en(el, 'click', '[data-tope]', (e, b) => { ctx.guardar((s) => { s.filtroProte = { ...(s.filtroProte || { tipo: '' }), tope: Number(b.dataset.tope) }; }); ctx.refrescar(); });
  en(el, 'click', '[data-tipo]', (e, b) => { ctx.guardar((s) => { s.filtroProte = { ...(s.filtroProte || { tope: 0 }), tipo: b.dataset.tipo }; }); ctx.refrescar(); });
}
