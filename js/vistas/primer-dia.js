// Tu primer día en el gimnasio: qué llevar, qué hacer al llegar y qué decir. Fuente: Investigacion/Equipo-y-ejercicios.md (ACE y Cleveland Clinic) y Entrenamiento.md.
import { esc, en, ICONO, ayuda } from '../ui.js';
import { siguienteDia } from '../plan.js';
import { nombreDia } from '../motor-rutina.js';

const LLEVA = ['Toalla', 'Agua', 'Tenis firmes y ropa cómoda', 'Tu celular con pila', 'Candado, si hay lockers'];
const PASOS = [
  ['Al llegar', 'Di que es tu primer día y pide que te enseñen dónde están las máquinas, los baños y las salidas. Es normal pedirlo.'],
  ['Calienta', '5 minutos caminando o en bici, suave: que puedas platicar.'],
  ['Abre tu entrenamiento aquí', 'La app te lleva un ejercicio a la vez, con fotos y con el nombre de la máquina.'],
  ['Ajusta antes de cargar', 'Acomoda el asiento y el respaldo, y prueba el movimiento completo con el peso más ligero.'],
  ['Busca tu peso', 'Haz una serie muy ligera de 10 a 12. Si te sobran muchas, sube una placa. El peso bueno es el que terminas con 2 o 3 repeticiones guardadas y sin perder la forma.'],
  ['Descansa y anota', 'Marca la serie, espera a que el reloj termine y sigue. Mañana es normal sentir los músculos adoloridos; un dolor agudo no lo es.'],
];
const DECIR = [
  ['¿La están usando?', '«¿Cuántas series te faltan?»'],
  ['¿Quieres compartir la máquina?', '«¿Me dejas alternar contigo entre series?»'],
  ['¿No sabes ajustarla?', '«¿Me ayudas a acomodar esta máquina?», a alguien del gimnasio.'],
];
const REGLAS = ['Limpia el banco y los agarres al terminar.', 'Regresa mancuernas y discos a su lugar.', 'No te quedes sentado en la máquina con el celular.', 'Baja el peso con control, sin azotarlo.', 'Si grabas, cuida que no salgan otras personas.', 'Si estás enfermo, mejor otro día.'];

export default {
  pestana: 'guia',
  cabecera: () => ({ titulo: 'Tu primer día', atras: 'guia' }),
  render(ctx) {
    const { estado } = ctx;
    const listo = new Set(estado.mochila || []);
    const idx = siguienteDia(estado);
    return `<div><h2 class="titulo">Tu primer día en el gimnasio</h2><p class="sub">Todos empezaron sin saber usar las máquinas. Con esto llegas sabiendo qué hacer.</p></div>
      <p class="sec">Lleva</p><div class="chips suelto">${LLEVA.map((x, i) => `<button class="chip" data-lleva="${i}" aria-pressed="${listo.has(i)}">${esc(x)}</button>`).join('')}</div>
      <p class="sec">Paso a paso</p><ol class="camino">${PASOS.map(([t, x], i) => `<li><i>${i + 1}</i><div><b>${esc(t)}</b><p class="nota">${esc(x)}</p></div></li>`).join('')}</ol>
      <div class="botones suelto">${ayuda('series', 'Series y repeticiones')}${ayuda('reserva', '¿Cuándo paro?')}${ayuda('calentar', 'Cómo calentar')}</div>
      <p class="sec">Qué decir</p><div class="lista">${DECIR.map(([t, x]) => `<div><div class="crece"><small>${esc(t)}</small><b>${esc(x)}</b></div></div>`).join('')}</div>
      <p class="sec">Para llevarte bien con todos</p><ul class="pasos">${REGLAS.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      ${estado.rutina?.dias[idx] ? `<a class="btn" href="#/entreno/${idx}">Ver mi primer entrenamiento: ${esc(nombreDia(estado.rutina.dias[idx]))}</a>` : ''}
      <p class="nota">${ICONO.info} Si te mareas, te falta el aire o te duele el pecho, detente y pide ayuda.</p>`;
  },
  montar(el, ctx) {
    en(el, 'click', '[data-lleva]', (e, b) => {
      const i = Number(b.dataset.lleva);
      ctx.guardar((s) => { const l = new Set(s.mochila || []); if (!l.delete(i)) l.add(i); s.mochila = [...l]; });
      b.setAttribute('aria-pressed', (ctx.estado.mochila || []).includes(i));
    });
  },
};
