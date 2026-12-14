// Archivos grandes (fotos o PDF de laboratorio) en IndexedDB del teléfono. Nada se sube.
const BD = 'doblel-archivos';
const TABLA = 'archivos';

function abrir() {
  return new Promise((ok, mal) => {
    const r = indexedDB.open(BD, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(TABLA);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
}

async function op(modo, fn) {
  const bd = await abrir();
  return new Promise((ok, mal) => {
    const tx = bd.transaction(TABLA, modo);
    const req = fn(tx.objectStore(TABLA));
    tx.oncomplete = () => ok(req?.result);
    tx.onerror = () => mal(tx.error);
  });
}

export const guardarArchivo = (id, blob) => op('readwrite', (t) => t.put(blob, id));
export const leerArchivo = (id) => op('readonly', (t) => t.get(id));
export const borrarArchivo = (id) => op('readwrite', (t) => t.delete(id));
