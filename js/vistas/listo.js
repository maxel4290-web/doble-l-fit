// Tu rutina recién armada: qué días, qué músculos y qué cuidamos por ti.
import { esc, ICONO, fotoEn, fotoGrande } from '../ui.js';
import { ejercicioDe, musculosDia } from '../plan.js';
import { disponible, nombreDia } from '../motor-rutina.js';

const ZONA = { hombro: 'tu hombro', rodilla: 'tu rodilla', espalda_baja: 'tu espalda baja', codo: 'tu codo', muneca: 'tu muñeca' };
export function cuidados(ctx) {
  const p = ctx.estado.perfil;
  const zonas = (p.molestias || []).filter((z) => ZONA[z]);
  if (!zonas.length) return '';
  const sin = { ...p, molestias: [] };
  const fuera = ctx.datos.ejercicios.filter((e) => (e.evitar_si || []).some((z) => zonas.includes(z)) && disponible(e, sin)).length;
  return `<p class="cuidado">${ICONO.check}<span><b>Cuidamos ${zonas.map((z) => ZONA[z]).join(' y ')}.</b> Dejamos fuera ${fuera} ejercicios que suelen cargar esa zona. Si algo te duele, detente y cámbialo.</span></p>`;
}

export default {
  sinNav: true,
  cabecera: () => ({ titulo: '', sinPerfil: true }),
  render(ctx) {
    const { estado, datos } = ctx;
    const { rutina, perfil } = estado;
    if (!rutina) return '<p class="vacio">Aún no tienes rutina.</p>';
    return `<section class="encabezado alto">${fotoGrande(ejercicioDe(estado, datos, rutina.dias[0], 0))}<div class="velo"></div><div class="capa"><span class="palomita">${ICONO.check}</span>
        <h2>${perfil.nombre ? `${esc(perfil.nombre)}, tu` : 'Tu'} rutina está lista.</h2>
        <p class="linea">${rutina.dias.length} días por semana, de unos ${Math.ceil(Math.max(...rutina.dias.map((d) => d.minutos)) / 5) * 5} minutos.</p></div></section>
      ${cuidados(ctx)}
      ${(perfil.condiciones || []).length ? `<p class="cuidado ojo">${ICONO.info}<span><b>Antes de empezar, pregúntale a tu médico.</b> Marcaste una condición de salud: enséñale tu rutina y sigue lo que te diga.</span></p>` : ''}
      <div class="dias-listos">${rutina.dias.map((d, i) => `<div style="--n:${i}"><i>${fotoEn(ejercicioDe(estado, datos, d, 0).id, 1)}</i><div class="crece"><small>Día ${i + 1}</small><b>${esc(nombreDia(d))}</b><span>${musculosDia(estado, datos, d).map(esc).join(' · ')}</span></div></div>`).join('')}</div>
      ${perfil.dias > rutina.dias.length ? `<p class="nota">${esc(rutina.notas[0] || '')}</p>` : ''}
      <div class="pie-fijo"><a class="btn blanco" href="#/hoy">Empezar</a></div>`;
  },
};
