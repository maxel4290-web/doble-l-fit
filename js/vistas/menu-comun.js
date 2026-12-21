// Cómo se ve una comida del menú: como platillo (nombre, cómo hacerlo e ingredientes)
// o sólo porciones y gramos. Lo usa «Con lo que tengo» y «Mi semana».
import { esc, num } from '../ui.js';

const kcalTxt = (m) => `<span class="num-k">${num(m.kcal)} kcal · ${num(m.prot)} g prot</span>`;

export function selectorVista(modo) {
  return `<div class="seg" role="group" aria-label="Cómo ver el menú">
    <button data-vista-menu="platillo" aria-pressed="${modo !== 'porciones'}">Platillos</button>
    <button data-vista-menu="porciones" aria-pressed="${modo === 'porciones'}">Porciones y gramos</button></div>`;
}

// «1.9 × 1/2 taza» se lee mejor como «1 taza»: se redondea a cuartos y se pone en singular o plural.
const PARTE = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
const enPlural = (w) => (/[aeiou]$/.test(w) ? `${w}s` : /ón$/.test(w) ? w.replace(/ón$/, 'ones') : w);
export function medida(g, porcion) {
  const m = porcion.nombre.match(/^(\d+)(?:\/(\d+))? (?:de )?(.+)$/);
  if (!m) return '';
  const base = Number(m[1]) / Number(m[2] || 1);
  const crudo = (g / porcion.g) * base;
  const n = Math.max(0.25, crudo >= 3 ? Math.round(crudo) : Math.round(crudo * 4) / 4);
  const palabras = m[3].split(' ');
  const corte = palabras.findIndex((w) => /^(en|sin|de|con|o|cake|\()|^\(/.test(w));
  const nombre = palabras.map((w, i) => { if (corte >= 0 && i >= corte) return w; const uno = base > 1 ? w.replace(/s$/, '') : w; return n > 1 ? enPlural(uno) : uno; }).join(' ');
  const entero = Math.floor(n);
  return `${entero || ''}${entero && n % 1 ? '\u00a0' : ''}${PARTE[n % 1] || ''}\u00a0${nombre}`;
}

const ingrediente = (it) => `<li><b>${num(it.g)} g</b> de ${esc(it.alimento.nombre.toLowerCase())}${it.alimento.porcion ? ` <span class="nota">(≈ ${esc(medida(it.g, it.alimento.porcion))})</span>` : ''}</li>`;

export const ingredientes = (c) => `<ul class="pasos">${c.items.map(ingrediente).join('')}</ul>`;

export function pintarComida(c, modo, extra = '') {
  const cab = `<div class="entre"><h3>${esc(c.tipo)}</h3><span class="etq">${kcalTxt(c.total)}</span></div>`;
  if (!c.items.length) return `<div class="tarjeta">${cab}<p class="nota">Con lo marcado no alcanza para esta comida.</p></div>`;
  if (modo === 'porciones') return `<div class="tarjeta">${cab}<ul class="pasos">${c.items.map(ingrediente).join('')}</ul>${extra}</div>`;
  const p = c.platillo || { nombre: c.tipo, como: '' };
  return `<div class="tarjeta">${cab}
    <p class="platillo">${esc(p.nombre)}</p>
    ${p.como ? `<p class="platillo-como">${esc(p.como)}</p>` : ''}
    <ul class="pasos">${c.items.map(ingrediente).join('')}</ul>${extra}</div>`;
}
