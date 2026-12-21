// Pantalla encendida y sonido del descanso mientras entrenas. Si el teléfono no lo permite, la app sigue igual.
import { get } from './store.js';

let candado = null;
let quiero = false;
async function pedir() {
  if (!quiero || candado || document.visibilityState !== 'visible') return;
  try {
    candado = await navigator.wakeLock?.request('screen') || null;
    candado?.addEventListener('release', () => { candado = null; });
    if (!quiero) candado?.release();
  } catch { candado = null; }
}
export function pantallaEncendida(si) {
  quiero = si;
  if (si) pedir(); else candado?.release();
}
document.addEventListener('visibilitychange', pedir); // al volver a la app se pide otra vez

// iPhone sólo deja sonar si el audio se abrió con un toque: se llama al marcar la serie.
let audio = null;
export function abrirSonido() {
  if (get().sonido === false) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state !== 'running') audio.resume();
  } catch { audio = null; }
}
export function sonar(tipo = 'fin') {
  if (tipo !== 'tic') navigator.vibrate?.(tipo === 'record' ? [80, 60, 80, 60, 200] : [180, 90, 180]);
  if (!audio || get().sonido === false) return;
  const notas = { tic: [[660, 0, 0.07]], fin: [[660, 0, 0.14], [880, 0.16, 0.14], [1320, 0.32, 0.3]], record: [[784, 0, 0.12], [988, 0.12, 0.12], [1175, 0.24, 0.12], [1568, 0.36, 0.4]] }[tipo];
  notas.forEach(([hz, en, dura]) => {
    const t = audio.currentTime + en;
    const o = audio.createOscillator();
    const v = audio.createGain();
    o.frequency.value = hz;
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(tipo === 'tic' ? 0.12 : 0.3, t + 0.015);
    v.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    o.connect(v).connect(audio.destination);
    o.start(t);
    o.stop(t + dura + 0.02);
  });
}
