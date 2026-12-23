// Mi tratamiento: registro para quien YA toma un medicamento con receta (GLP-1 u otro).
// La app no sugiere nada: sólo guarda lo que indicó el médico y lo que vive la persona,
// y arma un resumen para llevárselo a su médico.
import { esc, en, $, $$, aviso, fecha, num } from '../ui.js';
import { hoy } from '../store.js';
import { cuidar, anotarPeso } from '../plan.js';
import { graficaPeso } from './progreso.js';
import { guardarArchivo, leerArchivo, borrarArchivo } from '../archivos.js';

const MEDS = ['Mounjaro (tirzepatida)', 'Ozempic (semaglutida)', 'Wegovy (semaglutida)', 'Saxenda (liraglutida)', 'Rybelsus (semaglutida oral)', 'Zepbound (tirzepatida)', 'Otro'];
const SINTOMAS = ['Náusea', 'Vómito', 'Diarrea', 'Estreñimiento', 'Agruras o reflujo', 'Dolor de estómago', 'Inflamación o gases', 'Poco apetito', 'Cansancio', 'Mareo', 'Dolor de cabeza', 'Molestia donde me inyecto'];
const INT = ['', 'leve', 'moderado', 'fuerte'];
const AVISO = 'Esta sección sólo registra. La app no sugiere dosis, cambios ni tratamientos: escribe lo que te indicó tu médico y cualquier duda pregúntasela a él. Si tienes un síntoma fuerte o que no se quita, busca atención médica.';

const T = (estado) => estado.trat || {};
const hace = (dias) => { const d = new Date(`${hoy()}T12:00:00`); d.setDate(d.getDate() - dias); return d.toISOString().slice(0, 10); };
const valor = (el, sel) => ($(sel, el)?.value || '').trim();
const numero = (el, sel) => { const n = Number(String(valor(el, sel)).replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };
const dosisTxt = (m) => (m && m.dosis ? `${m.dosis} ${m.unidad || 'mg'}` : '—');
const nombreMed = (m) => (m ? (m.nombre === 'Otro' ? m.otro || 'Otro medicamento' : m.nombre) : '');

// ---------- Panel ----------
function panel(ctx) {
  const t = T(ctx.estado);
  const m = t.med || {};
  const apps = [...(t.aplicaciones || [])].reverse();
  const med = t.medidas || [];
  const ult = med[med.length - 1] || {};
  const sh = (t.sintomas || {})[hoy()] || { lista: {}, nota: '' };
  const labs = [...(t.labs || [])].reverse();
  const archivos = [...(t.archivos || [])].reverse();
  return `
    <div><h2 class="titulo">Mi tratamiento</h2><p class="sub">Lleva tu control día con día y manda el resumen a tu médico.</p></div>
    <p class="nota"><span class="etq ojo">Importante</span> ${esc(AVISO)}</p>
    <a class="btn" href="#/tratamiento/reporte">Ver resumen para mi médico</a>

    <div class="tarjeta"><h3>Mi médico</h3>
      <label class="campo"><span>Nombre</span><input data-m-nombre value="${esc(t.medico?.nombre || '')}" placeholder="Dra. / Dr."></label>
      <label class="campo"><span>Teléfono o correo (opcional)</span><input data-m-contacto value="${esc(t.medico?.contacto || '')}" placeholder="Para mandarle tu resumen"></label>
      <button class="btn sec fino" data-a="medico">Guardar</button></div>

    <div class="tarjeta"><h3>Mi medicamento</h3>
      <p class="nota">Escribe exactamente lo que dice tu receta.</p>
      <label class="campo"><span>Medicamento</span><select data-med>${MEDS.map((x) => `<option ${m.nombre === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
      <label class="campo" data-otro ${m.nombre === 'Otro' ? '' : 'hidden'}><span>¿Cuál?</span><input data-med-otro value="${esc(m.otro || '')}"></label>
      <div class="rejilla"><label class="campo"><span>Dosis actual</span><input inputmode="decimal" data-dosis value="${esc(m.dosis || '')}" placeholder="Ej.: 2.5"></label>
        <label class="campo"><span>Unidad</span><select data-unidad>${['mg', 'mL', 'UI', 'unidades', 'tabletas'].map((u) => `<option ${(m.unidad || 'mg') === u ? 'selected' : ''}>${u}</option>`).join('')}</select></label></div>
      <label class="campo"><span>¿Cada cuánto?</span><select data-frec>${['Una vez por semana', 'Diario', 'Otra'].map((f) => `<option ${m.frec === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
      <label class="campo"><span>Empecé el</span><input type="date" data-inicio value="${esc(m.inicio || '')}"></label>
      <label class="campo"><span>Lo que me indicó mi médico (opcional)</span><input data-indic value="${esc(m.indicacion || '')}" placeholder="Ej.: subir a 5 mg en 4 semanas si lo tolero"></label>
      <button class="btn sec fino" data-a="med">Guardar mi medicamento</button>
      ${(t.cambiosDosis || []).length ? `<p class="nota">Cambios de dosis: ${(t.cambiosDosis || []).map((c) => `${fecha(c.fecha)} → ${esc(c.dosis)} ${esc(c.unidad)}`).join(' · ')}</p>` : ''}</div>

    <div class="tarjeta"><h3>Registrar mi aplicación o toma</h3>
      <div class="rejilla"><label class="campo"><span>Fecha</span><input type="date" data-ap-fecha value="${hoy()}"></label>
        <label class="campo"><span>Dosis</span><input inputmode="decimal" data-ap-dosis value="${esc(m.dosis || '')}"></label></div>
      <label class="campo"><span>Nota (opcional)</span><input data-ap-nota placeholder="Ej.: abdomen lado izquierdo"></label>
      <button class="btn sec fino" data-a="aplicacion">Anotar</button>
      ${apps.length ? `<div class="lista">${apps.slice(0, 6).map((a) => `<div><div class="crece"><b>${fecha(a.fecha)}</b><small>${esc(a.dosis)} ${esc(a.unidad || '')}${a.nota ? ` · ${esc(a.nota)}` : ''}</small></div></div>`).join('')}</div>` : ''}</div>

    <div class="tarjeta"><h3>Síntomas de hoy</h3>
      <p class="nota">Toca un síntoma para marcar qué tan fuerte fue: leve → moderado → fuerte → quitar.</p>
      <div class="chips" style="flex-wrap:wrap;overflow:visible">${SINTOMAS.map((s) => { const i = sh.lista?.[s] || 0; return `<button class="chip sint-${i}" data-sint="${esc(s)}" aria-pressed="${i > 0}">${esc(s)}${i ? ` · ${INT[i]}` : ''}</button>`; }).join('')}</div>
      <label class="campo"><span>Otro síntoma o nota del día</span><input data-sint-nota value="${esc(sh.nota || '')}" placeholder="Ej.: me llené muy rápido en la comida"></label>
      <div class="botones"><button class="btn sec fino" data-a="sin-sintomas">Hoy sin síntomas</button><button class="btn sec fino" data-a="sint-guardar">Guardar nota</button></div></div>

    ${cuidar(ctx.estado.perfil) ? '' : `<div class="tarjeta"><h3>Peso, medidas y talla</h3>
      <div class="rejilla"><label class="campo"><span>Peso (kg)</span><input inputmode="decimal" data-me="peso" placeholder="${esc(ctx.estado.pesos.at(-1)?.kg || '')}"></label>
        <label class="campo"><span>Cintura (cm)</span><input inputmode="decimal" data-me="cintura" placeholder="${esc(ult.cintura || '')}"></label></div>
      <div class="rejilla"><label class="campo"><span>Cadera (cm)</span><input inputmode="decimal" data-me="cadera" placeholder="${esc(ult.cadera || '')}"></label>
        <label class="campo"><span>Brazo (cm)</span><input inputmode="decimal" data-me="brazo" placeholder="${esc(ult.brazo || '')}"></label></div>
      <div class="rejilla"><label class="campo"><span>Muslo (cm)</span><input inputmode="decimal" data-me="muslo" placeholder="${esc(ult.muslo || '')}"></label>
        <label class="campo"><span>Talla de ropa</span><input data-me-talla placeholder="${esc(ult.talla || 'Ej.: M o 32')}"></label></div>
      <button class="btn sec fino" data-a="medidas">Guardar medidas</button>
      ${graficaPeso(ctx.estado.pesos || [])}
      ${med.length ? `<table class="tabla-simple"><thead><tr><th>Fecha</th><th class="num">Cintura</th><th class="num">Cadera</th><th class="num">Talla</th></tr></thead><tbody>${[...med].reverse().slice(0, 5).map((x) => `<tr><td>${fecha(x.fecha)}</td><td class="num">${x.cintura ?? '—'}</td><td class="num">${x.cadera ?? '—'}</td><td class="num">${esc(x.talla || '—')}</td></tr>`).join('')}</tbody></table>` : ''}</div>`}

    <div class="tarjeta"><h3>Mis estudios de laboratorio</h3>
      <p class="nota">Sube la foto o el PDF de tus resultados y, si quieres, anota los valores. Tú marcas si salió alto, normal o bajo según lo que dice tu hoja de resultados.</p>
      <label class="btn sec">Subir foto o PDF<input type="file" accept="image/*,application/pdf" data-lab-archivo hidden></label>
      ${archivos.length ? `<div class="lista">${archivos.map((a) => `<div><div class="crece"><b>${esc(a.nombre)}</b><small>${fecha(a.fecha)}</small></div><button class="btn sec fino" data-ver-archivo="${esc(a.id)}">Ver</button><button class="btn sec fino" data-borrar-archivo="${esc(a.id)}">Quitar</button></div>`).join('')}</div>` : ''}
      <p class="sec">Anotar un valor</p>
      <div class="rejilla"><label class="campo"><span>Estudio</span><input data-lab-estudio placeholder="Ej.: Glucosa"></label>
        <label class="campo"><span>Fecha</span><input type="date" data-lab-fecha value="${hoy()}"></label></div>
      <div class="rejilla"><label class="campo"><span>Resultado</span><input data-lab-valor placeholder="Ej.: 112"></label>
        <label class="campo"><span>Unidad</span><input data-lab-unidad placeholder="mg/dL"></label></div>
      <label class="campo"><span>Rango de referencia (de tu hoja)</span><input data-lab-rango placeholder="Ej.: 70–100"></label>
      <div class="chips" style="flex-wrap:wrap;overflow:visible">${[['alto', 'Alto'], ['normal', 'Normal'], ['bajo', 'Bajo']].map(([v, n]) => `<button class="chip" data-lab-estado="${v}" aria-pressed="false">${n}</button>`).join('')}</div>
      <button class="btn sec fino" data-a="lab">Guardar valor</button>
      ${labs.length ? `<table class="tabla-simple"><thead><tr><th>Estudio</th><th class="num">Resultado</th><th class="num"></th></tr></thead><tbody>${labs.slice(0, 12).map((l, i) => `<tr><td>${esc(l.estudio)}<br><small>${fecha(l.fecha)}${l.rango ? ` · ref. ${esc(l.rango)}` : ''}</small></td><td class="num">${esc(l.valor)} ${esc(l.unidad || '')}</td><td class="num">${l.estado && l.estado !== 'normal' ? `<span class="etq ojo">${l.estado === 'alto' ? 'Alto' : 'Bajo'}</span>` : l.estado ? '<span class="etq bien">Normal</span>' : ''}<button class="icono" data-borrar-lab="${labs.length - 1 - i}" aria-label="Quitar">×</button></td></tr>`).join('')}</tbody></table>` : ''}</div>
    <a class="btn" href="#/tratamiento/reporte">Ver resumen para mi médico</a>`;
}

// ---------- Resumen para el médico ----------
function resumenSintomas(t, desde) {
  const cuenta = {};
  let diasCon = 0;
  let diasSin = 0;
  const notas = [];
  Object.entries(t.sintomas || {}).filter(([f]) => f >= desde).sort().forEach(([f, d]) => {
    const l = Object.entries(d.lista || {}).filter(([, i]) => i > 0);
    if (l.length) diasCon += 1; else if (d.sin) diasSin += 1;
    l.forEach(([s, i]) => { const c = cuenta[s] || { dias: 0, max: 0 }; c.dias += 1; c.max = Math.max(c.max, i); cuenta[s] = c; });
    if (d.nota) notas.push(`${fecha(f)}: ${d.nota}`);
  });
  return { cuenta: Object.entries(cuenta).sort((a, b) => b[1].dias - a[1].dias), diasCon, diasSin, notas };
}

function datosReporte(ctx) {
  const e = ctx.estado;
  const t = T(e);
  const desde = hace(6);
  const pesos = e.pesos || [];
  const pSemana = pesos.filter((p) => p.fecha >= desde);
  const ini = t.med?.inicio ? pesos.filter((p) => p.fecha <= t.med.inicio).at(-1) || pesos[0] : pesos[0];
  return { e, t, desde, pesos, pSemana, ini, act: pesos.at(-1), s: resumenSintomas(t, desde), apps: (t.aplicaciones || []).filter((a) => a.fecha >= desde), med: t.medidas || [] };
}

function textoReporte(ctx) {
  const { e, t, desde, ini, act, s, apps, med } = datosReporte(ctx);
  const m = t.med || {};
  const l = [];
  l.push(`Resumen de mi tratamiento · ${fecha(desde)} al ${fecha(hoy())}`);
  if (t.medico?.nombre) l.push(`Para: ${t.medico.nombre}`);
  l.push(`Paciente: ${e.perfil?.nombre || ''} ${e.perfil?.edad ? `${e.perfil.edad} años` : ''}`.trim());
  l.push(`Medicamento: ${nombreMed(m) || '—'} · dosis actual ${dosisTxt(m)} · ${m.frec || ''}${m.inicio ? ` · desde ${fecha(m.inicio)}` : ''}`);
  if (m.indicacion) l.push(`Indicación del médico: ${m.indicacion}`);
  l.push(`Aplicaciones esta semana: ${apps.length ? apps.map((a) => `${fecha(a.fecha)} ${a.dosis} ${a.unidad || ''}`).join(', ') : 'ninguna anotada'}`);
  const suave = cuidar(e.perfil); // sin peso ni medidas
  if (act && !suave) l.push(`Peso: ${num(act.kg, 1)} kg (${fecha(act.fecha)})${ini && ini !== act ? ` · al inicio ${num(ini.kg, 1)} kg · cambio ${num(act.kg - ini.kg, 1)} kg` : ''}`);
  const um = med.at(-1);
  if (um && !suave) l.push(`Medidas (${fecha(um.fecha)}): ${['cintura', 'cadera', 'brazo', 'muslo'].filter((k) => um[k]).map((k) => `${k} ${um[k]} cm`).join(', ')}${um.talla ? `, talla ${um.talla}` : ''}`);
  l.push(`Síntomas en 7 días: ${s.cuenta.length ? s.cuenta.map(([n, c]) => `${n} ${c.dias} día(s), máx. ${INT[c.max]}`).join('; ') : 'ninguno anotado'}`);
  s.notas.forEach((n) => l.push(`  · ${n}`));
  const fuera = (t.labs || []).filter((x) => x.estado === 'alto' || x.estado === 'bajo');
  if (fuera.length) l.push(`Laboratorio fuera de rango (marcado por mí): ${fuera.map((x) => `${x.estudio} ${x.valor} ${x.unidad || ''} (${x.estado}, ${fecha(x.fecha)})`).join('; ')}`);
  if (t.preguntas) l.push(`Mis preguntas: ${t.preguntas}`);
  l.push('Registrado por mí en Doble L Fit. No es un documento médico.');
  return l.join('\n');
}

function reporte(ctx) {
  const { t, desde, pesos, ini, act, s, apps, med } = datosReporte(ctx);
  const suave = cuidar(ctx.estado.perfil);
  const m = t.med || {};
  const labs = [...(t.labs || [])].reverse();
  return `
    <div class="reporte">
      <div class="entre"><h2 class="titulo">Resumen para mi médico</h2></div>
      <p class="sub">Semana del ${fecha(desde)} al ${fecha(hoy())}${t.medico?.nombre ? ` · Para: <b>${esc(t.medico.nombre)}</b>` : ''}</p>
      <div class="botones no-imprimir"><button class="btn" data-a="compartir">Mandar</button><button class="btn sec" data-a="imprimir">Guardar PDF o imprimir</button></div>
      ${!t.medico?.nombre ? '<p class="nota no-imprimir">Tip: escribe el nombre de tu médico en «Mi tratamiento» para que salga en el resumen.</p>' : ''}
      <div class="tarjeta"><h3>Medicamento</h3>
        <p><b>${esc(nombreMed(m) || 'Sin registrar')}</b> · dosis actual ${esc(dosisTxt(m))} · ${esc(m.frec || '')}${m.inicio ? ` · desde ${fecha(m.inicio)}` : ''}</p>
        ${m.indicacion ? `<p class="nota">Indicación del médico: ${esc(m.indicacion)}</p>` : ''}
        ${(t.cambiosDosis || []).length ? `<p class="nota">Cambios de dosis: ${(t.cambiosDosis || []).map((c) => `${fecha(c.fecha)} → ${esc(c.dosis)} ${esc(c.unidad)}`).join(' · ')}</p>` : ''}
        <p class="nota">Aplicaciones o tomas esta semana: ${apps.length ? apps.map((a) => `${fecha(a.fecha)} (${esc(a.dosis)} ${esc(a.unidad || '')})`).join(', ') : 'ninguna anotada'}</p></div>
      ${suave ? '' : `<div class="tarjeta"><h3>Peso</h3>
        ${act ? `<p><b>${num(act.kg, 1)} kg</b> el ${fecha(act.fecha)}${ini && ini !== act ? ` · al iniciar ${num(ini.kg, 1)} kg · <b>${act.kg - ini.kg <= 0 ? '' : '+'}${num(act.kg - ini.kg, 1)} kg</b>` : ''}</p>` : '<p class="nota">Sin pesos anotados.</p>'}
        ${graficaPeso(pesos)}</div>`}
      ${med.length && !suave ? `<div class="tarjeta"><h3>Medidas y talla</h3><table class="tabla-simple"><thead><tr><th>Fecha</th><th class="num">Cintura</th><th class="num">Cadera</th><th class="num">Brazo</th><th class="num">Muslo</th><th class="num">Talla</th></tr></thead><tbody>
        ${[...med].reverse().slice(0, 8).map((x) => `<tr><td>${fecha(x.fecha)}</td>${['cintura', 'cadera', 'brazo', 'muslo'].map((k) => `<td class="num">${x[k] ?? '—'}</td>`).join('')}<td class="num">${esc(x.talla || '—')}</td></tr>`).join('')}</tbody></table></div>` : ''}
      <div class="tarjeta"><h3>Síntomas de la semana</h3>
        <p class="nota">${s.diasCon} día(s) con síntomas · ${s.diasSin} día(s) marcados sin síntomas.</p>
        ${s.cuenta.length ? `<table class="tabla-simple"><thead><tr><th>Síntoma</th><th class="num">Días</th><th class="num">Lo más fuerte</th></tr></thead><tbody>${s.cuenta.map(([n, c]) => `<tr><td>${esc(n)}</td><td class="num">${c.dias}</td><td class="num">${INT[c.max]}</td></tr>`).join('')}</tbody></table>` : '<p class="nota">Ninguno anotado.</p>'}
        ${s.notas.length ? `<ul class="pasos">${s.notas.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</div>
      <div class="tarjeta"><h3>Laboratorio</h3>
        ${labs.length ? `<table class="tabla-simple"><thead><tr><th>Estudio</th><th class="num">Resultado</th><th class="num">Ref.</th><th class="num"></th></tr></thead><tbody>${labs.map((l) => `<tr><td>${esc(l.estudio)}<br><small>${fecha(l.fecha)}</small></td><td class="num">${esc(l.valor)} ${esc(l.unidad || '')}</td><td class="num">${esc(l.rango || '')}</td><td class="num">${l.estado === 'alto' ? '<b>Alto</b>' : l.estado === 'bajo' ? '<b>Bajo</b>' : l.estado === 'normal' ? 'Normal' : ''}</td></tr>`).join('')}</tbody></table><p class="nota">«Alto» y «Bajo» los marcó el paciente según su hoja de resultados.</p>` : '<p class="nota">Sin valores anotados.</p>'}
        <div data-archivos-rep></div></div>
      <div class="tarjeta"><h3>Mis preguntas para la consulta</h3>
        <textarea class="entrada" data-preguntas rows="3" placeholder="Ej.: ¿cuándo me toca subir la dosis?">${esc(t.preguntas || '')}</textarea>
        <button class="btn sec fino no-imprimir" data-a="preguntas">Guardar</button></div>
      <p class="nota">Registrado por el paciente en Doble L Fit. No es un documento médico ni sustituye la consulta.</p>
    </div>`;
}

function guardarT(ctx, fn) { ctx.guardar((s) => { s.trat = s.trat || {}; fn(s.trat, s); }); }

export default {
  cabecera: (ctx) => ({ titulo: ctx.params[0] === 'reporte' ? 'Resumen para mi médico' : 'Mi tratamiento', atras: ctx.params[0] === 'reporte' ? 'tratamiento' : 'progreso' }),
  pestana: 'progreso',
  render(ctx) { return ctx.params[0] === 'reporte' ? reporte(ctx) : panel(ctx); },
  montar(el, ctx) {
    if (ctx.params[0] === 'reporte') {
      en(el, 'click', '[data-a="imprimir"]', () => window.print());
      en(el, 'click', '[data-a="compartir"]', async () => {
        const texto = textoReporte(ctx);
        try {
          if (navigator.share) await navigator.share({ title: 'Resumen de mi tratamiento', text: texto });
          else { await navigator.clipboard.writeText(texto); aviso('Resumen copiado: pégalo en WhatsApp o correo'); }
        } catch { /* canceló */ }
      });
      en(el, 'click', '[data-a="preguntas"]', () => { guardarT(ctx, (t) => { t.preguntas = valor(el, '[data-preguntas]'); }); aviso('Guardado'); });
      // Fotos de laboratorio dentro del resumen (para imprimir o guardar como PDF).
      (async () => {
        const caja = $('[data-archivos-rep]', el);
        for (const a of (T(ctx.estado).archivos || [])) {
          const blob = await leerArchivo(a.id).catch(() => null);
          if (!blob || !caja) continue;
          const url = URL.createObjectURL(blob);
          caja.insertAdjacentHTML('beforeend', a.tipo.startsWith('image/') ? `<figure><img src="${url}" alt="${esc(a.nombre)}" style="width:100%;border-radius:12px;margin-top:8px"><figcaption class="nota">${esc(a.nombre)} · ${fecha(a.fecha)}</figcaption></figure>` : `<p class="nota"><a href="${url}" target="_blank" rel="noopener">${esc(a.nombre)} (PDF, ${fecha(a.fecha)})</a></p>`);
        }
      })();
      return;
    }
    en(el, 'change', '[data-med]', (e, s) => { $('[data-otro]', el).hidden = s.value !== 'Otro'; });
    en(el, 'click', '[data-a="medico"]', () => { guardarT(ctx, (t) => { t.medico = { nombre: valor(el, '[data-m-nombre]'), contacto: valor(el, '[data-m-contacto]') }; }); aviso('Médico guardado'); });
    en(el, 'click', '[data-a="med"]', () => {
      const nuevo = { nombre: valor(el, '[data-med]'), otro: valor(el, '[data-med-otro]'), dosis: valor(el, '[data-dosis]'), unidad: valor(el, '[data-unidad]'), frec: valor(el, '[data-frec]'), inicio: valor(el, '[data-inicio]'), indicacion: valor(el, '[data-indic]') };
      if (!nuevo.dosis) return aviso('Escribe la dosis de tu receta');
      guardarT(ctx, (t) => {
        if (!t.med || t.med.dosis !== nuevo.dosis || t.med.unidad !== nuevo.unidad) (t.cambiosDosis ||= []).push({ fecha: hoy(), dosis: nuevo.dosis, unidad: nuevo.unidad });
        t.med = nuevo;
      });
      aviso('Medicamento guardado'); ctx.refrescar();
    });
    en(el, 'click', '[data-a="aplicacion"]', () => {
      const d = valor(el, '[data-ap-dosis]');
      if (!d) return aviso('Escribe la dosis que te aplicaste');
      guardarT(ctx, (t) => { (t.aplicaciones ||= []).push({ fecha: valor(el, '[data-ap-fecha]') || hoy(), dosis: d, unidad: t.med?.unidad || 'mg', nota: valor(el, '[data-ap-nota]') }); t.aplicaciones.sort((a, b) => a.fecha.localeCompare(b.fecha)); });
      aviso('Aplicación anotada'); ctx.refrescar();
    });
    // Síntomas: cada toque sube la intensidad; después de «fuerte», se quita.
    en(el, 'click', '[data-sint]', (e, b) => {
      let i = 0;
      guardarT(ctx, (t) => { const d = ((t.sintomas ||= {})[hoy()] ||= { lista: {}, nota: '' }); i = ((d.lista[b.dataset.sint] || 0) + 1) % 4; d.lista[b.dataset.sint] = i; d.sin = false; });
      b.className = `chip sint-${i}`; b.setAttribute('aria-pressed', i > 0); b.textContent = `${b.dataset.sint}${i ? ` · ${INT[i]}` : ''}`;
    });
    en(el, 'click', '[data-a="sin-sintomas"]', () => { guardarT(ctx, (t) => { (t.sintomas ||= {})[hoy()] = { lista: {}, nota: valor(el, '[data-sint-nota]'), sin: true }; }); aviso('Anotado: hoy sin síntomas'); ctx.refrescar(); });
    en(el, 'click', '[data-a="sint-guardar"]', () => { guardarT(ctx, (t) => { const d = ((t.sintomas ||= {})[hoy()] ||= { lista: {}, nota: '' }); d.nota = valor(el, '[data-sint-nota]'); }); aviso('Nota guardada'); });
    en(el, 'click', '[data-a="medidas"]', () => {
      const x = { fecha: hoy() };
      ['cintura', 'cadera', 'brazo', 'muslo'].forEach((k) => { const n = numero(el, `[data-me="${k}"]`); if (n) x[k] = n; });
      const talla = valor(el, '[data-me-talla]'); if (talla) x.talla = talla;
      const kg = numero(el, '[data-me="peso"]');
      if (kg && (kg < 30 || kg > 300)) return aviso('Revisa el peso en kilos');
      if (!kg && Object.keys(x).length === 1) return aviso('Escribe al menos un dato');
      ctx.guardar((s) => {
        if (kg) anotarPeso(s, kg);
        if (Object.keys(x).length > 1) { s.trat = s.trat || {}; s.trat.medidas = (s.trat.medidas || []).filter((m) => m.fecha !== hoy()); s.trat.medidas.push(x); }
      });
      aviso('Guardado'); ctx.refrescar();
    });
    en(el, 'click', '[data-lab-estado]', (e, b) => { $$('[data-lab-estado]', el).forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    en(el, 'click', '[data-a="lab"]', () => {
      const estudio = valor(el, '[data-lab-estudio]'); const v = valor(el, '[data-lab-valor]');
      if (!estudio || !v) return aviso('Escribe el estudio y su resultado');
      const est = el.querySelector('[data-lab-estado][aria-pressed="true"]')?.dataset.labEstado || '';
      guardarT(ctx, (t) => { (t.labs ||= []).push({ fecha: valor(el, '[data-lab-fecha]') || hoy(), estudio, valor: v, unidad: valor(el, '[data-lab-unidad]'), rango: valor(el, '[data-lab-rango]'), estado: est }); });
      aviso('Valor guardado'); ctx.refrescar();
    });
    en(el, 'click', '[data-borrar-lab]', (e, b) => { guardarT(ctx, (t) => { t.labs.splice(Number(b.dataset.borrarLab), 1); }); ctx.refrescar(); });
    en(el, 'change', '[data-lab-archivo]', async (e, inp) => {
      const f = inp.files?.[0]; if (!f) return;
      if (f.size > 15 * 1024 * 1024) return aviso('El archivo pesa más de 15 MB');
      const id = `lab-${Date.now()}`;
      try { await guardarArchivo(id, f); } catch { return aviso('No se pudo guardar el archivo en este teléfono'); }
      guardarT(ctx, (t) => { (t.archivos ||= []).push({ id, nombre: f.name, tipo: f.type || 'application/octet-stream', fecha: hoy() }); });
      aviso('Archivo guardado'); ctx.refrescar();
    });
    en(el, 'click', '[data-ver-archivo]', async (e, b) => { const blob = await leerArchivo(b.dataset.verArchivo).catch(() => null); if (blob) window.open(URL.createObjectURL(blob), '_blank'); else aviso('No se encontró el archivo'); });
    en(el, 'click', '[data-borrar-archivo]', async (e, b) => { await borrarArchivo(b.dataset.borrarArchivo).catch(() => {}); guardarT(ctx, (t) => { t.archivos = (t.archivos || []).filter((a) => a.id !== b.dataset.borrarArchivo); }); ctx.refrescar(); });
  },
};
