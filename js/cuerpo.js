// Mapa del cuerpo (frente y espalda) con los músculos encendidos. Dibujo propio en SVG: pesa poco y se ve sin señal.
import { esc, NOMBRE_MUSCULO } from './ui.js';

// Cada vista mide 200 × 440. Se dibuja la mitad izquierda y se refleja en x = 100.
const SILUETA = 'M101 8C88 8 81 17 81 30c0 8 2 14 5 19 1 5 1 9-1 12-6 5-15 7-24 10-13 4-20 13-22 27-2 13-3 25-7 38-4 12-9 24-12 38-3 13-6 25-9 34-3 7-5 13-3 18 2 6 7 9 11 7 4-1 5-5 6-10 1-6 3-10 6-16 6-13 11-25 15-37 3-10 6-19 10-28 2 13 4 26 4 39 0 12-3 23-6 35-4 18-6 36-4 56 2 17 6 32 7 48 1 10-1 20-2 31-1 16 3 31 6 46 1 8 2 15 0 21-3 6-9 9-9 13 0 4 6 5 13 5s12-2 13-7c1-5-1-10-1-16 0-14 5-28 7-44 1-11 0-22 1-33 1-19 6-37 8-56 1-9 1-17 2-24L101 214 101 8z';

const FRENTE = {
  trapecio: ['M86 58c-3 5-10 9-20 11 9 1 19 1 27-1l1-14z'],
  hombro: ['M64 73c-12 3-20 11-21 24-1 7-1 13 0 17 7-3 12-9 16-17 4-9 9-16 16-22-3-2-7-3-11-2z'],
  pecho: ['M98 79c-8-4-17-5-23-2-7 5-12 13-14 23 1 9 8 15 18 15 9 0 16-4 19-10z'],
  biceps: ['M59 103c-4 6-9 11-16 14-3 9-4 19-6 28 3 5 8 6 12 2 5-10 9-22 11-34z'],
  antebrazo: ['M35 149c-5 11-10 23-12 36-2 8-3 14-2 17 3 2 6 1 8-3 5-13 13-26 18-43-4 0-9-2-12-7z'],
  abdomen: ['M98 119c-5 4-10 5-14 5-1 5-1 9 0 13 4 2 9 3 14 3z', 'M98 144c-5 0-10-1-14-3 0 5 0 10 1 14 4 2 8 3 13 3z', 'M98 162c-5 0-9-1-13-3 1 6 2 11 3 15 3 2 6 2 10 2z', 'M98 180c-4 0-7 0-9-1 1 10 4 20 9 28z', 'M80 122c-7-1-13-5-16-10 1 14 2 26 2 39 5 5 11 10 18 14 0-15-3-29-4-43z'],
  abductor: ['M65 178c-4 9-7 19-8 31 4-2 8-7 12-13 1-7-1-13-4-18z'],
  aductor: ['M97 218c-6-3-11-8-16-14 3 18 8 38 13 56 2-13 3-28 3-42z'],
  cuadriceps: ['M71 200c-8 8-14 17-16 29-2 21 2 41 8 58 4 0 7-3 8-7 1-26 1-54 0-80z', 'M76 202c-1 28-1 53-1 78 2 9 7 12 12 10 4-9 5-19 5-28-6-20-11-40-16-60z'],
  pantorrilla: ['M65 312c-5 17-3 37 2 55 3 2 5 1 6-2 1-18 0-36-3-53z', 'M85 312c-3 6-6 12-7 20 0 10 1 19 2 28 4-13 8-30 5-48z'],
};
const ESPALDA = {
  trapecio: ['M98 50c-4 0-7 1-10 3-1 7-7 13-21 17 9 6 17 14 21 25 3 13 6 25 10 35z'],
  hombro: ['M64 73c-12 3-20 11-21 24-1 7-1 13 0 17 8-2 14-7 19-14 4-7 9-12 16-17-4-6-9-10-14-10z'],
  triceps: ['M60 105c-5 6-11 10-17 12-3 8-4 18-6 27 4 6 9 6 13 1 5-12 8-25 10-40z'],
  antebrazo: ['M35 149c-5 11-10 23-12 36-2 8-3 14-2 17 3 2 6 1 8-3 5-13 13-26 18-43-4 0-9-2-12-7z'],
  espalda: ['M81 86c-7 3-13 9-17 16 3 6 11 10 25 10-1-10-4-18-8-26z', 'M62 107c0 15 3 30 7 44 6 9 15 14 26 17 0-12-1-24-5-36-1-6-1-11-1-16-11 0-20-3-27-9z'],
  espalda_baja: ['M97 172c-10-2-18-6-25-12 0 9-1 15-4 21 9 1 20 5 29 12z'],
  gluteo: ['M98 197c-10-9-22-13-32-11-7 9-11 20-9 33 9 10 24 12 37 5 3-8 4-17 4-27z'],
  abductor: ['M62 188c-4 6-7 14-7 23 0-9 3-17 9-24z'],
  femoral: ['M56 228c-1 21 3 42 8 60 5 0 8-5 9-11 1-14 1-28 0-44-6 0-12-2-17-5z', 'M77 233c1 16 1 31 1 45 2 8 6 12 11 11 4-18 6-38 7-59-6 2-12 4-19 3z'],
  pantorrilla: ['M64 304c-6 17-5 36 1 50 5 2 9-1 10-7 0-15-1-29-3-42-3-2-5-2-8-1z', 'M86 304c-4-1-7 0-10 2 2 14 3 28 3 42 2 5 5 5 7 1 4-15 4-31 0-45z'],
};
// Músculos que se ven mejor de espaldas.
const ATRAS = ['espalda', 'triceps', 'gluteo', 'femoral', 'espalda_baja', 'trapecio', 'pantorrilla'];

function vista(musculos, nivel, x, titulo) {
  const mitad = Object.entries(musculos).map(([m, trazos]) => {
    const n = nivel(m);
    const clase = n >= 0.67 ? 'm3' : n >= 0.34 ? 'm2' : n > 0 ? 'm1' : 'm0';
    return `<g class="${clase}" data-m="${m}">${trazos.map((d) => `<path d="${d}"/>`).join('')}</g>`;
  }).join('');
  return `<g transform="translate(${x} 0)"><g class="silueta"><path d="${SILUETA}"/><path d="${SILUETA}" transform="matrix(-1 0 0 1 200 0)"/></g>
    ${mitad}<g transform="matrix(-1 0 0 1 200 0)">${mitad}</g><text x="100" y="434">${titulo}</text></g>`;
}

// intensidad: { musculo: 0 a 1 }. vista: 'ambas' | 'frente' | 'espalda' | 'auto' (la que mejor enseña el músculo principal).
export function cuerpo(intensidad, { ver = 'ambas', clase = '' } = {}) {
  const nivel = (m) => intensidad[m] || 0;
  const mayor = Object.entries(intensidad).sort((a, b) => b[1] - a[1])[0]?.[0];
  const cual = ver === 'auto' ? (ATRAS.includes(mayor) ? 'espalda' : 'frente') : ver;
  const nombres = Object.entries(intensidad).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([m]) => NOMBRE_MUSCULO[m] || m);
  const dos = cual === 'ambas';
  return `<svg class="cuerpo ${clase}" viewBox="0 0 ${dos ? 400 : 200} 440" role="img" aria-label="${esc(nombres.length ? `Músculos: ${nombres.join(', ')}` : 'Mapa de músculos')}">
    ${cual !== 'espalda' ? vista(FRENTE, nivel, 0, 'Frente') : ''}${cual !== 'frente' ? vista(ESPALDA, nivel, dos ? 200 : 0, 'Espalda') : ''}</svg>`;
}

// El mismo mapa pintado en un lienzo (tarjeta para compartir). x, y: esquina de arriba; alto en píxeles.
export function pintarCuerpo(c, intensidad, x, y, alto) {
  const e = alto / 424;
  [[FRENTE, 0], [ESPALDA, 215]].forEach(([musculos, dx]) => [1, -1].forEach((lado) => {
    c.save();
    c.translate(x + dx * e, y);
    c.scale(e, e);
    if (lado < 0) c.transform(-1, 0, 0, 1, 200, 0);
    c.fillStyle = '#373146';
    c.fill(new Path2D(SILUETA));
    Object.entries(musculos).forEach(([m, trazos]) => {
      const n = intensidad[m] || 0;
      c.fillStyle = n >= 0.67 ? '#ff8a3c' : n >= 0.34 ? '#d9733a' : n > 0 ? '#94573f' : '#544d6c';
      if (n >= 0.67) { c.shadowColor = '#ff7a2a'; c.shadowBlur = 22; } else c.shadowBlur = 0;
      trazos.forEach((d) => c.fill(new Path2D(d)));
    });
    c.restore();
  }));
  return 415 * e; // ancho
}

// Un ejercicio: el principal al máximo y los que ayudan a media luz.
export const musculosDe = (ej) => (ej.musculo === 'cardio' ? {} : { ...Object.fromEntries((ej.secundarios || []).map((m) => [m, 0.4])), [ej.musculo]: 1 });
