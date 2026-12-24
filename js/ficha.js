// Ficha de un ejercicio, la misma en la guía y en la hoja del entrenamiento: movimiento, dónde se siente y pestañas cortas.
import { esc, visor, demo, ICONO, NOMBRE_MUSCULO, NOMBRE_CATEGORIA } from './ui.js';
import { cuerpo, musculosDe } from './cuerpo.js';
import { sustitutosDe } from './motor-rutina.js';

const lista = (x) => (Array.isArray(x) ? x : x ? [x] : []);
const NOMBRE_VARIANTE = { mas_facil: 'Más fácil', mas_dificil: 'Más difícil', otro_equipo: 'Otro equipo' };
const puntosDe = (textos, clase = '') => `<ul class="pasos ${clase}">${textos.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
const minus = (m) => (NOMBRE_MUSCULO[m] || m).toLowerCase();
const juntar = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}` : l[0] || '');

export function dondeSeSiente(ej) {
  if (ej.musculo === 'cardio') return '';
  const ayudan = (ej.secundarios || []).filter((m) => m !== ej.musculo).map(minus);
  return `<div class="tarjeta siente">${cuerpo(musculosDe(ej))}
    <div class="crece"><p class="nota">Debes sentirlo en</p><h3>${esc(NOMBRE_MUSCULO[ej.musculo] || ej.musculo)}</h3>
    ${ayudan.length ? `<p class="nota">También ${ayudan.length > 1 ? 'ayudan' : 'ayuda'}: ${esc(juntar(ayudan))}.</p>` : ''}</div></div>`;
}

function hazlo(ej, f) {
  const claves = lista(f.claves).slice(0, 3);
  return `<ol class="pasos grandes">${lista(ej.tecnica).map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
    ${claves.length ? `<div class="tarjeta realce"><h3>Recuerda</h3>${puntosDe(claves)}</div>` : ''}
    ${f.respiracion ? `<p class="nota"><b>Respira así:</b> ${esc(f.respiracion)}</p>` : ''}
    ${lista(f.recorrido).length ? `<details class="abre"><summary>El movimiento con más detalle</summary>${puntosDe(lista(f.recorrido))}</details>` : ''}`;
}

function acomodate(f) {
  const partes = [['El equipo', f.ajuste], ['Tus manos', f.agarre], ['Tu cuerpo', f.postura]].filter(([, x]) => lista(x).length);
  return partes.map(([t, x]) => `<p class="sec">${t}</p>${puntosDe(lista(x))}`).join('');
}

function evita(ej, f) {
  return `${lista(ej.errores).length ? puntosDe(lista(ej.errores), 'no') : ''}${lista(f.seguridad).length ? `<p class="sec">Cuida esto</p>${puntosDe(lista(f.seguridad))}` : ''}
    <p class="nota">Si sientes un dolor agudo (no cansancio), detente y cambia de ejercicio.</p>`;
}

// Otras opciones: variantes de la ficha, sustitutos con tu equipo y las máquinas donde se hace.
function cambia(ej, datos, perfil) {
  const flecha = `<span class="fin">${ICONO.flecha}</span>`;
  const sustitutos = sustitutosDe(ej, datos.ejercicios || [], perfil || {});
  const equipos = lista(ej.equipo).map((id) => datos.porId.equipo[id]).filter(Boolean);
  return `${sustitutos.length ? `<div class="lista">${sustitutos.map((s) => `<a href="#/guia/ejercicio/${esc(s.id)}">${demo(s, 'mini')}<div class="crece"><b>${esc(s.nombre)}</b><small>${esc(NOMBRE_MUSCULO[s.musculo] || s.musculo)}</small></div>${flecha}</a>`).join('')}</div>` : '<p class="nota">No hay otra opción con tu equipo y nivel.</p>'}
    ${lista(ej.variantes).length ? `<p class="sec">Para hacerlo distinto</p><div class="lista">${ej.variantes.map((v) => {
      const dentro = `<div class="crece"><small>${esc(NOMBRE_VARIANTE[v.tipo] || v.tipo)}</small><b>${esc(v.texto)}</b></div>${v.id ? flecha : ''}`;
      return v.id ? `<a href="#/guia/ejercicio/${esc(v.id)}">${dentro}</a>` : `<div>${dentro}</div>`;
    }).join('')}</div>` : ''}
    ${equipos.length ? `<p class="sec">Equipo que usa</p><div class="lista">${equipos.map((m) => `<a href="#/guia/maquina/${esc(m.id)}"><div class="crece"><b>${esc(m.nombre)}</b><small>${esc(NOMBRE_CATEGORIA[m.categoria] || m.categoria || '')}</small></div>${flecha}</a>`).join('')}</div>` : ''}`;
}

export function ficha(ej, datos, perfil, { cambios = true, titulo = '' } = {}) {
  const f = datos.fina?.[ej.id] || {};
  const tabs = [['hazlo', 'Hazlo', hazlo(ej, f)], ['acomoda', 'Acomódate', acomodate(f)], ['evita', 'Evita', evita(ej, f)], ...(cambios ? [['cambia', 'Cámbialo', cambia(ej, datos, perfil)]] : [])].filter((x) => x[2]);
  const fuentes = lista(f.fuentes).filter((x) => x && x.cita);
  return `${visor(ej, titulo)}
    ${dondeSeSiente(ej)}
    <div class="pestanas"><div class="seg" role="group" aria-label="Partes de la ficha">${tabs.map(([id, t], i) => `<button data-pest="${id}" aria-pressed="${!i}">${t}</button>`).join('')}</div>
      ${tabs.map(([id, , html], i) => `<div class="panel-pest" data-panel-de="${id}" ${i ? 'hidden' : ''}>${html}</div>`).join('')}</div>
    ${fuentes.length ? `<details class="abre"><summary>De dónde sale esto</summary><ul class="nota fuentes">${fuentes.map((x) => `<li>${/^https?:\/\//.test(x.url || '') ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.cita)}</a>` : esc(x.cita)}</li>`).join('')}</ul></details>` : ''}`;
}
