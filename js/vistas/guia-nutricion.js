// Guía de nutrición: cómo sale tu número de calorías y macros, paso a paso y con tus datos.
// Fuentes: Investigacion/Nutricion.md (sede), temas 1, 2, 3 y 5.
import { esc, num } from '../ui.js';
import { dietaActual } from '../plan.js';
import { basal, imc } from '../motor-dieta.js';
import { ACTIVIDAD, ENERGIA, PROTEINA, OBJETIVOS, AVISOS, GLP1 } from '../reglas.js';
import { bloqueGlp1 } from './glp1.js';

const PCT = (x) => Math.round(x * 100);
const fuente = (t) => `<p class="nota" style="font-size:12px">Fuente: ${esc(t)}</p>`;

export function guiaNutricion(ctx) {
  const p = ctx.estado.perfil;
  if (!p) return '<p class="vacio">Primero contesta el cuestionario.</p>';
  const d = dietaActual(ctx.estado);
  const tmb = basal(p);
  const act = ACTIVIDAD[p.actividad] || ACTIVIDAD.ligero;
  const pesas = Math.min(0.15, (p.dias || 0) * 0.025);
  const e = ENERGIA[d.objetivo] || ENERGIA.salud;
  const ajuste = typeof e.ajuste === 'object' ? e.ajuste[p.nivel] ?? 0.08 : e.ajuste;
  const extra = ctx.estado.ajusteKcal || 0;
  const mujer = p.sexo === 'mujer';
  const gkg = p.medicamento === 'glp1' ? GLP1.protGkg : PROTEINA[d.objetivo];
  const refProt = Math.round(d.prot / gkg);
  const pisoAplicado = d.avisos.some((a) => a.includes('mínimo seguro'));
  const glp = p.medicamento === 'glp1';

  return `
    <div><p class="sec">Tu guía de nutrición</p><h2 class="titulo">Así sale tu meta de ${num(d.kcal)} kcal</h2>
    <p class="sub">No es un número fijo para todos: sale de tus datos. Si cambia tu peso, tu actividad o tu objetivo, cambia tu meta.</p></div>

    <div class="tarjeta"><h3>1. Lo que gastas en reposo</h3>
      <p class="nota">Con la fórmula de <b>Mifflin-St Jeor</b>, la que más veces acierta en población general:</p>
      <p class="nota">10 × ${num(p.peso)} kg + 6.25 × ${num(p.estatura)} cm − 5 × ${num(p.edad)} años ${mujer ? '− 161' : '+ 5'} = <b>${num(tmb)} kcal</b></p>
      ${fuente('Mifflin y cols. 1990, Am J Clin Nutr; Frankenfield y cols. 2005, J Am Diet Assoc')}</div>

    <div class="tarjeta"><h3>2. Lo que gastas en tu día</h3>
      <p class="nota">Se multiplica por tu actividad fuera del gimnasio («${esc(act.nombre)}»: <b>× ${act.f}</b>) y se suma un poco por tus ${p.dias || 0} días de pesas (<b>+ ${pesas.toFixed(3).replace(/0+$/, '')}</b>):</p>
      <p class="nota">${num(tmb)} × ${(act.f + pesas).toFixed(3).replace(/0+$/, '')} = <b>${num(d.mantenimiento)} kcal</b> para mantener tu peso.</p>
      ${fuente('FAO/OMS/UNU 2001, Human energy requirements (factores de actividad 1.40–2.40)')}</div>

    <div class="tarjeta"><h3>3. Tu objetivo: ${esc(OBJETIVOS[d.objetivo]?.nombre || '')}</h3>
      <p class="nota">${ajuste === 0 ? 'Te quedas en mantenimiento.' : ajuste > 0 ? `Se suma <b>${PCT(ajuste)} %</b>: <b>+${num(d.kcal - extra - d.mantenimiento)} kcal</b>.` : `Se resta <b>${PCT(-ajuste)} %</b>, pero nunca más de 500 kcal: en tu caso, <b>−${num(d.mantenimiento - (d.kcal - extra))} kcal</b>.`}${extra ? ` Con tu peso real la app ya movió <b>${extra > 0 ? '+' : ''}${num(extra)} kcal</b>.` : ''}${pisoAplicado ? ' Tu número quedó en el <b>mínimo seguro</b>: bajar de ahí cuesta músculo y es difícil de sostener.' : ''}</p>
      <p class="nota">Meta: <b>${num(d.kcal)} kcal al día</b>. Ritmo esperado: ${(() => { const [a, b] = d.ritmoSemanalKg.map(Math.abs).sort((x, y) => x - y); const s = d.ritmoSemanalKg[0] + d.ritmoSemanalKg[1]; return s < 0 ? `bajar ${a} a ${b} kg por semana` : s > 0 ? `subir ${a} a ${b} kg por semana` : `mantener (±${b} kg por semana)`; })()}.</p>
      ${fuente('Helms y cols. 2014; Iraki y cols. 2019; Slater y cols. 2019 (en Nutricion.md, temas 2 y 3)')}</div>

    <div class="tarjeta"><h3>4. Cómo se reparte</h3>
      <p class="nota"><b>Proteína ${num(d.prot)} g</b>: ${String(gkg).replace('.', '.')} g por kilo${refProt < p.peso - 1 ? ` de un peso de referencia (${num(refProt)} kg), porque con IMC arriba de 30 se calcula sobre un peso más sano y no sobre el total` : ' de tu peso'}. Unos ${d.protPorComida} g en cada una de tus ${d.comidas} comidas.</p>
      <p class="nota"><b>Grasa ${num(d.grasa)} g</b>: alrededor del 27 % de tus calorías, nunca menos de 0.6 g por kilo.</p>
      <p class="nota"><b>Carbohidratos ${num(d.carb)} g</b>: lo que queda. Bajo o alto en carbohidratos dan resultados parecidos si las calorías y la proteína son iguales.</p>
      <p class="nota"><b>Fibra</b> unos ${d.fibra} g y <b>agua</b> alrededor de ${d.aguaL} L al día (más con calor o sudor).</p>
      ${fuente('Morton y cols. 2018, Br J Sports Med; Jäger y cols. 2017 (ISSN); Aragon y cols. 2017; OMS 2023 (fibra)')}</div>

    <div class="tarjeta realce"><h3>Es una estimación, y se corrige sola</h3>
      <p class="nota">Ninguna fórmula es exacta: aun la mejor falla por más de 10 % en 2 a 5 de cada 10 personas. Por eso tu número real puede estar entre <b>${num(d.kcal * 0.9)} y ${num(d.kcal * 1.1)} kcal</b>.</p>
      <p class="nota">La forma de afinarlo es tu báscula: pésate al menos 2 mañanas por semana y anótalo en Progreso. Desde la tercera semana la app compara tu promedio semanal con el ritmo esperado y, si no va, te propone mover tu meta 125 kcal (tú lo aceptas). No se cambia por un solo día.</p>
      ${fuente('Frankenfield y cols. 2005; Hall y cols. 2011, Lancet; Zheng y cols. 2015, Obesity')}</div>

    ${glp ? bloqueGlp1(d, p) : `<div class="tarjeta"><h3>¿Tomas Mounjaro, Ozempic o Wegovy?</h3><p class="nota">Si estás en tratamiento con GLP-1, dilo en tu perfil («Cambiar mis respuestas»): la app ajusta tus comidas y te da consejos para ese tratamiento.</p></div>`}

    <p class="nota">${esc(AVISOS.medico)}</p>`;
}

// Por si se quiere mostrar el IMC en otro lugar.
export const imcTexto = (p) => num(imc(p));
