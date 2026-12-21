// Puente con la IA de visión (pasa por el servidor; la clave nunca está aquí).
import { leerFoto } from './ui.js';

let activa = null;
export async function iaActiva() {
  if (activa !== null) return activa;
  if (/\.github\.io$/.test(location.hostname)) return (activa = false); // página fija: no hay servidor que lea fotos
  try {
    const r = await fetch('api/ia/estado');
    activa = r.ok ? Boolean((await r.json()).activa) : false;
  } catch {
    activa = false;
  }
  return activa;
}

// tarea: 'comida' | 'alacena' | 'maquina'. Devuelve el JSON de la IA o lanza un error con mensaje para el usuario.
export async function analizarFoto(tarea, archivo) {
  const imagen = await leerFoto(archivo);
  let r;
  try {
    r = await fetch('api/ia', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tarea, imagen }) });
  } catch {
    throw new Error('Sin conexión. Hazlo a mano por ahora.');
  }
  const j = await r.json().catch(() => ({}));
  if (r.status === 503) throw new Error('La lectura por foto aún no está activada. Puedes hacerlo a mano.');
  if (!r.ok) throw new Error(j.mensaje || 'No se pudo leer la foto.');
  return j.resultado;
}

// Botón de cámara reutilizable: abre la cámara o la galería y entrega el archivo.
export function pedirFoto() {
  return new Promise((ok) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.capture = 'environment';
    inp.onchange = () => ok(inp.files[0] || null);
    inp.click();
  });
}
