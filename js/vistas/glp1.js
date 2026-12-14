// Consejos para quien usa GLP-1 (Mounjaro, Ozempic, Wegovy, Saxenda, Rybelsus).
// Fuentes leídas el 2026-12-14: aviso conjunto ACLM/ASN/OMA/TOS 2025 (completo); Gorgojo-Martínez y cols. 2023, J Clin Med (completo);
// ADA Standards of Care 2026 (secciones 5, 8 y 13); fichas FDA de Wegovy, Mounjaro y Rybelsus; prospecto EMA de Wegovy.
import { esc, num } from '../ui.js';
import { GLP1 } from '../reglas.js';

const f = (t) => `<p class="nota" style="font-size:12px">Fuente: ${esc(t)}</p>`;
const lista = (xs) => `<ul class="pasos">${xs.map((x) => `<li>${x}</li>`).join('')}</ul>`;

export function bloqueGlp1(d, p) {
  const riesgo = GLP1.kcalRiesgo[p.sexo === 'mujer' ? 'mujer' : 'hombre'];
  return `
  <div class="tarjeta realce"><span class="etq acento">GLP-1</span><h3>Tu plan con Mounjaro, Ozempic o Wegovy</h3>
    <p class="nota">El medicamento baja el hambre: en estudios la gente comió entre 16 y 39 % menos. Por eso tu plan cambia en tres cosas:</p>
    ${lista([
      `<b>Proteína: ${num(d.prot)} g al día</b> (${GLP1.protGkg} g por kilo de tu peso de referencia, dentro de los 1.2–1.6 g/kg que se proponen al bajar de peso). Es lo primero que hay que cuidar para no perder músculo.`,
      `<b>Calorías: no bajes de ${num(riesgo)} kcal</b> al día. Por debajo es fácil que te falten vitaminas y minerales.`,
      '<b>Comidas chicas y seguidas:</b> un desayuno pequeño y luego algo cada 3 a 4 horas, aunque no tengas hambre (pon una alarma si se te olvida).',
    ])}
    ${f('Mozaffarian y cols. 2025, aviso conjunto ACLM, ASN, OMA y The Obesity Society (Am J Lifestyle Med; Am J Clin Nutr; Obesity)')}</div>

  <div class="tarjeta"><h3>Al comer</h3>
    ${lista([
      'Come despacio, en porciones pequeñas, y <b>deja de comer al sentirte lleno</b>.',
      'Empieza por la proteína del plato; si no te cabe la comida, que no sea ella la que se quede.',
      'Si te cuesta la carne, prueba lo que suele caer mejor: pescado, huevo, yogur griego, queso cottage, licuados de leche sin azúcar o sopas.',
      'Mejor a la plancha, al horno o hervido. Los fritos y la comida muy grasosa suelen dar más náusea.',
      'Toma líquidos a lo largo del día en tragos chicos. Si tienes náusea, bebe de 30 a 60 minutos antes o después de comer, no durante.',
      'Alcohol al mínimo y evita bebidas azucaradas. Con agruras, evita también el refresco y las bebidas con gas.',
      'No te acuestes justo después de comer ni cenes muy tarde.',
    ])}
    ${f('Mozaffarian y cols. 2025; Gorgojo-Martínez y cols. 2023, J Clin Med 12:145')}</div>

  <div class="tarjeta"><h3>Qué conviene y qué limitar</h3>
    <p class="nota"><b>Conviene:</b> frutas, verduras, avena y granos integrales, frijoles y lentejas, yogur y leche, pollo, pescado, huevo, nueces y aceite de oliva o aguacate.</p>
    <p class="nota"><b>Limitar:</b> azúcar y harinas refinadas, bebidas azucaradas, carne roja y carnes frías, comida rápida y comidas grandes. Un antojo de vez en cuando, en porción chica, está bien.</p>
    <p class="nota">Tus menús ya ponen primero pescado, huevo, yogur y queso, y al final la carne roja y las carnes frías.</p>
    ${f('Mozaffarian y cols. 2025, tabla 6')}</div>

  <div class="tarjeta"><h3>Si tienes molestias</h3>
    ${lista([
      '<b>Náusea:</b> comidas pequeñas, galletas saladas o manzana, té de jengibre o menta; evita olores fuertes. Suele ser más común al empezar o al subir la dosis.',
      '<b>Estreñimiento:</b> agua, fibra poco a poco (por ejemplo ciruela pasa) y moverte más. Si no basta, tu médico te dice qué tomar.',
      '<b>Diarrea:</b> evita lo grasoso, lácteos, café, alcohol y endulzantes como sorbitol o xilitol por unos días.',
    ])}
    ${f('Gorgojo-Martínez y cols. 2023; Mozaffarian y cols. 2025')}</div>

  <div class="tarjeta"><h3>Pesas: más importantes que nunca</h3>
    <p class="nota">Con GLP-1 parte del peso que se pierde es músculo. Se recomienda <b>fuerza al menos 3 veces por semana</b> y <b>150 minutos de cardio moderado</b>. ${(p.dias || 0) < 3 ? `Hoy entrenas ${p.dias || 0} días: si puedes, sube a 3.` : `Con tus ${p.dias} días de pesas ya lo cumples.`}</p>
    ${f('Mozaffarian y cols. 2025; ADA, Standards of Care 2026, recomendación 5.39')}</div>

  <div class="tarjeta"><h3>Ve con tu médico si…</h3>
    ${lista([
      'Tienes <b>dolor fuerte en el abdomen que no se quita</b> (a veces hacia la espalda), con o sin vómito.',
      'Vomitas o tienes diarrea que no para, o te sientes deshidratado (mareo, orinas muy poco).',
      'Notas mucho cansancio, caída de pelo fuerte o heridas que tardan en sanar.',
      'Te van a operar o sedar: avísale que tomas GLP-1.',
    ])}
    <p class="nota">La dosis, subirla, bajarla o dejarla, la decide tu médico. Si tomas Rybelsus (tableta), tómala en ayunas con poca agua y espera al menos 30 minutos para comer.</p>
    ${f('Fichas de la FDA de Wegovy, Mounjaro y Rybelsus; prospecto de la EMA de Wegovy; Mozaffarian y cols. 2025')}</div>

  <div class="tarjeta"><h3>Cuando lo dejes</h3>
    <p class="nota">Al dejar el medicamento es común recuperar peso: hasta dos tercios de lo perdido en un año. Lo que más ayuda es lo que ya haces aquí: comer a horas regulares, proteína y fibra, pesas, moverte a diario y seguir pesándote.</p>
    ${f('Mozaffarian y cols. 2025 (datos del National Weight Control Registry, observacionales)')}</div>`;
}
