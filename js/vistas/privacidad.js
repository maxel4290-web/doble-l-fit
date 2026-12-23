// Privacidad y uso. BORRADOR: falta que lo revise un abogado y poner el contacto (APP.contacto en reglas.js) antes del lanzamiento.
import { esc } from '../ui.js';
import { APP, AVISOS } from '../reglas.js';

export default {
  pestana: 'ninguna',
  sinNav: true,
  cabecera: (ctx) => ({ titulo: 'Privacidad y uso', atras: ctx.estado.perfil ? 'perfil' : 'cuestionario', sinPerfil: true }),
  render: (ctx) => `<div><h2 class="titulo">Tus datos son tuyos</h2><p class="sub">Doble L Fit no tiene cuentas y no recibe lo que contestas ni lo que anotas.</p></div>
    <div class="tarjeta"><h3>Qué se guarda y dónde</h3><p class="nota">Tus respuestas, tu rutina, tus entrenamientos, tu peso, tu comida y tus fotos se guardan <b>sólo en tu teléfono</b>, dentro del navegador. Algunos son datos de salud (molestias, condiciones, peso, tratamiento): contestarlos es tu decisión y sirven para darte avisos y ajustar tu plan.</p></div>
    <div class="tarjeta"><h3>Qué sale del teléfono</h3><p class="nota">Nada de lo anterior. Sólo sale lo que tú compartes: una imagen, un archivo de respaldo, tu resumen para el médico o el link para invitar, que lleva objetivo, nivel, días, minutos y lugar, sin tu nombre.</p>
      <p class="nota">Para abrir la app, el teléfono la pide al servicio donde está publicada (GitHub), que como cualquier página puede registrar la dirección de internet desde la que entras.</p>
      ${ctx.datos.ia ? '<p class="nota">Si usas la lectura por foto, esa foto se manda a un servicio de inteligencia artificial para reconocerla.</p>' : ''}</div>
    <div class="tarjeta"><h3>Cómo verlos, llevártelos o borrarlos</h3><p class="nota">En Perfil puedes cambiar tus respuestas, bajar una copia y borrar todo. Si borras los datos del navegador o pierdes el teléfono, se van: nosotros no tenemos copia.</p></div>
    <div class="tarjeta"><h3>Para quién es</h3><p class="nota">Para personas de <b>18 años o más</b>. ${esc(AVISOS.medico)} No es un dispositivo médico, no diagnostica ni trata, y no promete resultados: cada cuerpo responde distinto. Las calorías son un cálculo aproximado.</p></div>
    ${APP.contacto ? `<p class="nota">Dudas: ${esc(APP.contacto)}</p>` : ''}
    <p class="nota">Si esto cambia, lo avisamos aquí. Última revisión: diciembre de 2026.</p>`,
};
