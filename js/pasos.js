// «Cómo se hace» como historias: un paso por pantalla, con la foto en grande y el mapa del cuerpo.
import { esc, en, $, ICONO, hoja, cerrarHoja, fotoGrande, NOMBRE_MUSCULO } from './ui.js';
import { cuerpo, musculosDe } from './cuerpo.js';
import { ficha } from './ficha.js';

export function abrirPasos(ej, datos, perfil) {
  const pasos = [...(ej.tecnica || []).map((t) => ({ t })), ...(ej.errores?.length ? [{ evita: ej.errores.slice(0, 3) }] : [])];
  const completa = () => hoja(ej.nombre, ficha(ej, datos, perfil, { cambios: false }));
  if (!pasos.length) return completa();
  let i = 0;
  const c = hoja(ej.nombre, '');
  const caja = c.closest('.hoja');
  caja.classList.add('historia-pasos');
  c.innerHTML = `${fotoGrande(ej)}<div class="velo"></div>
    <div class="tramos">${pasos.map(() => '<span><i></i></span>').join('')}</div>
    <button class="lado-atras" data-mueve="-1" aria-label="Paso anterior"></button><button class="lado-sigue" data-mueve="1" aria-label="Paso siguiente"></button>
    <div class="capa"><div data-paso-texto aria-live="polite"></div>
      <div class="siente-chico">${ej.musculo === 'cardio' ? '' : cuerpo(musculosDe(ej), { clase: 'chico' })}<p>${esc(ej.nombre)}${ej.musculo === 'cardio' ? '' : `<br>Lo sientes en <b>${esc((NOMBRE_MUSCULO[ej.musculo] || ej.musculo).toLowerCase())}</b>`}</p></div>
      <button class="btn blanco" data-mueve="1"></button><button class="enlace" data-completa>Ver la ficha completa</button></div>`;
  const pinta = () => {
    const p = pasos[i];
    const largo = p.t ? (p.t.length > 80 ? 'largo' : p.t.length > 46 ? 'medio' : '') : '';
    $('[data-paso-texto]', c).innerHTML = p.evita
      ? `<p class="paso-n">Evita esto</p><ul class="pasos no">${p.evita.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
      : `<p class="paso-n">Paso ${i + 1} de ${ej.tecnica.length}</p><h2 class="${largo}">${esc(p.t)}</h2>`;
    c.querySelectorAll('.tramos i').forEach((x, k) => { x.style.width = k <= i ? '100%' : '0'; });
    $('.foto-grande-c', c).dataset.fase = i === 0 ? '1' : 'auto'; // el primer paso es acomodarse: la foto se queda quieta
    $('.btn.blanco', c).textContent = i === pasos.length - 1 ? 'Ya entendí' : 'Siguiente';
  };
  en(c, 'click', '[data-mueve]', (e, b) => {
    const k = i + Number(b.dataset.mueve);
    if (k >= pasos.length) { if (b.classList.contains('btn')) cerrarHoja(); return; }
    i = Math.max(0, k);
    pinta();
  });
  en(c, 'click', '[data-completa]', completa);
  pinta();
}
