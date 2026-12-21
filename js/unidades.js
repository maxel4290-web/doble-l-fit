// Kilos o libras. Por dentro todo se guarda en kilos; aquí sólo cambia lo que se ve y lo que se escribe.
import { get } from './store.js';

const KG_POR_LB = 0.45359237;
export const enLibras = () => get().unidad === 'lb';
export const unidad = () => (enLibras() ? 'lb' : 'kg');
// De kilos guardados al número que se enseña.
export const mostrar = (kg) => (enLibras() ? Math.round((kg / KG_POR_LB) * 10) / 10 : Math.round(kg * 100) / 100);
// De lo que se escribe a kilos.
export const aKilos = (v) => (enLibras() ? Math.round(v * KG_POR_LB * 1e4) / 1e4 : v);
export const peso = (kg) => `${mostrar(kg).toLocaleString('es-MX')} ${unidad()}`;
// Mismo peso, mismo número: evita que 200 lb calculadas y 200 lb escritas salgan distintas.
export const limpio = (kg) => (kg == null ? kg : aKilos(mostrar(kg)));

// Salto mínimo de peso según el equipo: mancuernas de 1 en 1 kg, lo demás de 2.5; en libras, de 5 en 5.
export const saltoVisible = (ej) => (enLibras() ? 5 : (ej?.equipo || []).some((id) => /mancuerna/.test(id)) ? 1 : 2.5);
export const saltoDe = (ej) => aKilos(saltoVisible(ej));
