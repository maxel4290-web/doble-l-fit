// Cómo se ve una comida del menú: como platillo (nombre, cómo hacerlo e ingredientes)
// o sólo porciones y gramos. Lo usa «Con lo que tengo» y «Mi semana».
import { esc, num } from '../ui.js';

const kcalTxt = (m) => `${num(m.kcal)} kcal · ${num(m.prot)} g prot`;

export function selectorVista(modo) {
  return `<div class="seg" role="group" aria-label="Cómo ver el menú">
    <button data-vista-menu="platillo" aria-pressed="${modo !== 'porciones'}">Platillos</button>
    <button data-vista-menu="porciones" aria-pressed="${modo === 'porciones'}">Porciones y gramos</button></div>`;
}

const ingrediente = (it) => `<li><b>${num(it.g)} g</b> de ${esc(it.alimento.nombre.toLowerCase())}${it.alimento.porcion ? ` <span class="nota">(≈ ${num(it.g / it.alimento.porcion.g, 1)} × ${esc(it.alimento.porcion.nombre.replace(/^1\s+/, ''))})</span>` : ''}</li>`;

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
