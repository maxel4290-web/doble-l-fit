// Pantalla de inicio: qué toca hoy en el gimnasio y en la comida.
import { esc, ICONO, barra, num, demo } from '../ui.js';
import { siguienteDia, entrenoHoy, dietaActual, totalDia, sesionesSemana, ejercicioDe, textoPlan } from '../plan.js';
import { tocaDescarga } from '../motor-rutina.js';
import { OBJETIVOS } from '../reglas.js';

const saludo = () => { const h = new Date().getHours(); return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'; };

export default {
  titulo: '',
  render(ctx) {
    const { estado, datos } = ctx;
    const { rutina, perfil } = estado;
    const d = dietaActual(estado);
    const t = totalDia(estado);
    const hecho = entrenoHoy(estado);
    const idx = estado.enCurso ? estado.enCurso.diaIdx : siguienteDia(estado);
    const dia = rutina.dias[idx];
    const semana = sesionesSemana(estado);
    const semanasPlan = Math.floor(estado.sesiones.filter((s) => s.rutina === rutina.creada).length / Math.max(1, perfil.dias));
    const fecha = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });

    let entreno;
    if (estado.enCurso) {
      entreno = `<div class="tarjeta realce"><span class="etq acento">En curso</span><h2>${esc(dia.nombre)}</h2>
        <a class="btn" href="#/sesion/${idx}">Continuar entrenamiento</a></div>`;
    } else if (hecho) {
      entreno = `<div class="tarjeta"><span class="etq bien">Hecho hoy</span><h2>${esc(hecho.nombre)}</h2>
        <p class="nota">${hecho.ejercicios.reduce((n, e) => n + e.series.length, 0)} series en ${hecho.minutos} min. Hoy toca comer bien y dormir: ahí se construye.</p>
        <a class="btn sec fino" href="#/entreno/${idx}">Ver lo que sigue: ${esc(dia.nombre)}</a></div>`;
    } else {
      entreno = `<div class="tarjeta realce"><div class="entre"><span class="etq acento">Hoy toca</span><span class="nota">~${dia.minutos} min</span></div>
        <h2>${esc(dia.nombre)}</h2>
        <div class="fila" style="gap:6px;overflow:hidden">${dia.ejercicios.slice(0, 5).map((_, i) => demo(ejercicioDe(estado, datos, dia, i), 'mini')).join('')}</div>
        <p class="nota">${dia.ejercicios.slice(0, 3).map((x, i) => `${esc(ejercicioDe(estado, datos, dia, i).nombre)} ${textoPlan(x)}`).join(' · ')}${dia.ejercicios.length > 3 ? ` y ${dia.ejercicios.length - 3} más` : ''}</p>
        <a class="btn" href="#/sesion/${idx}">Empezar entrenamiento</a>
        <a class="btn sec fino" href="#/entreno/${idx}">Ver el día completo</a></div>`;
    }

    return `
      <div><p class="sec">${esc(fecha)}</p><h2 class="titulo">${saludo()}.</h2>
      <p class="sub">Objetivo: ${esc(OBJETIVOS[perfil.objetivo]?.nombre.toLowerCase() || '')}.</p></div>
      ${entreno}
      ${tocaDescarga(semanasPlan) && !hecho ? '<p class="nota"><span class="etq ojo">Semana ligera</span> Llevas varias semanas seguidas. Si te sientes cansado o estancado, esta semana haz la mitad de las series con el mismo peso; si te sientes bien, sigue normal.</p>' : ''}
      <div class="rejilla tres">
        <div class="dato"><span>Esta semana</span><b>${semana}<i> / ${perfil.dias}</i></b></div>
        <div class="dato"><span>Calorías</span><b>${num(t.kcal)}<i> / ${num(d.kcal)}</i></b></div>
        <div class="dato"><span>Proteína</span><b>${num(t.prot)}<i> / ${d.prot} g</i></b></div>
      </div>
      <div class="tarjeta"><div class="entre"><h3>Tu comida de hoy</h3><a class="btn sec fino" href="#/comida">Abrir</a></div>
        ${barra(t.kcal, d.kcal, 'Calorías', 'kcal')}${barra(t.prot, d.prot, 'Proteína', 'g')}</div>
      <p class="sec">Atajos</p>
      <div class="lista">
        <a href="#/guia"><span style="color:var(--acento)">${ICONO.camara}</span><div class="crece"><b>¿Cómo se usa esta máquina?</b><small>Tómale foto o búscala</small></div><span class="fin">${ICONO.flecha}</span></a>
        <a href="#/comida/alacena"><span style="color:var(--acento)">${ICONO.comida}</span><div class="crece"><b>Menú con lo que tengo</b><small>Arma tu día con tu alacena</small></div><span class="fin">${ICONO.flecha}</span></a>
        <a href="#/comida/fuera"><span style="color:var(--acento)">${ICONO.buscar}</span><div class="crece"><b>Voy a comer fuera</b><small>Qué pedir sin salirte</small></div><span class="fin">${ICONO.flecha}</span></a>
      </div>
      <p class="nota">Pasos de hoy: meta ${rutina.cardio.pasos.toLocaleString('es-MX')}. ${esc(rutina.cardio.nota)}</p>`;
  },
};
