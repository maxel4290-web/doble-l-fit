// Le pone nombre de platillo a una comida armada con gramos («Huevos a la mexicana con tortillas»)
// y una forma sencilla de prepararla. No cambia los gramos: sólo cómo se presenta.

const tiene = (items, re) => items.find((i) => re.test(i.alimento.id));
const min = (a) => a.nombre.split(',')[0].replace(/\s*\(.*?\)/g, '').toLowerCase();

const SALSA = /jitomate|cebolla|chile|tomate_verde/;

function acompana(items, usados) {
  const resto = items.filter((i) => !usados.includes(i) && ['verdura', 'fruta'].includes(i.alimento.grupo));
  if (!resto.length) return '';
  const v = resto.filter((i) => i.alimento.grupo === 'verdura').map((i) => min(i.alimento));
  const f = resto.filter((i) => i.alimento.grupo === 'fruta').map((i) => min(i.alimento));
  return [v.length ? `con ${v.join(' y ')}` : '', f.length ? `y de postre ${f.join(' y ')}` : ''].filter(Boolean).join(' ');
}

const conCarb = (c) => {
  if (!c) return '';
  const id = c.alimento.id;
  if (/tortilla/.test(id)) return ' con tortillas';
  if (/tostadas/.test(id)) return ' con tostadas';
  if (/pan_|bolillo/.test(id)) return ' con pan';
  if (/arroz/.test(id)) return ' con arroz';
  if (/frijol/.test(id)) return ' con frijoles';
  if (/papa/.test(id)) return ' con papas';
  if (/camote/.test(id)) return ' con camote';
  if (/pasta/.test(id)) return ' con pasta';
  if (/avena/.test(id)) return ' con avena';
  if (/elote/.test(id)) return ' con elote';
  if (/lenteja|garbanzo|haba/.test(id)) return ` con ${min(c.alimento)}`;
  return ` con ${min(c.alimento)}`;
};

// Devuelve { nombre, como }.
export function nombrarPlato(items, tipo = '') {
  if (!items.length) return { nombre: tipo, como: '' };
  const grupo = (g) => items.filter((i) => i.alimento.grupo === g);
  const carb = items.find((i) => ['cereal'].includes(i.alimento.grupo)) || items.find((i) => i.alimento.grupo === 'leguminosa' && !/tofu/.test(i.alimento.id));
  const verd = grupo('verdura');
  const fruta = grupo('fruta')[0];
  const hay = (re) => tiene(items, re);
  const v = (re) => verd.find((i) => re.test(i.alimento.id));
  let nombre = '';
  let como = '';
  const usados = [];

  const huevo = hay(/huevo|clara/);
  // Jamón, salchicha, chorizo y tocino no se preparan como pollo o bistec: van aparte.
  const EMBUTIDO = /jamon|salchicha|chorizo|tocino|chicharron/;
  const embutido = hay(EMBUTIDO);
  const pollo = hay(/pollo/);
  const res = items.find((i) => /res_|bistec|arrachera|ribeye/.test(i.alimento.id) && !EMBUTIDO.test(i.alimento.id));
  const cerdo = hay(/lomo_cerdo|chuleta|cerdo_molido|costilla/);
  const atun = hay(/atun/);
  const sardina = hay(/sardina/);
  const pescado = hay(/tilapia|salmon/);
  const camaron = hay(/camaron/);
  const whey = hay(/proteina_suero|proteina_soya/);
  const yogur = hay(/yogur/);
  const cottage = hay(/cottage|requeson/);
  const queso = hay(/panela|oaxaca|queso_fresco|chihuahua|mozzarella/);
  const avena = hay(/avena/);
  const legum = hay(/frijol|lenteja|garbanzo|haba|tofu/);

  // Si hay carne o pescado, ellos dan el nombre; el huevo, la avena y lo demás van de acompañantes.
  const carne = pollo || res || cerdo || pescado || camaron || atun || sardina;
  if (huevo && !carne) {
    usados.push(huevo);
    const s = verd.filter((i) => SALSA.test(i.alimento.id));
    if (s.length) { nombre = 'Huevos a la mexicana'; usados.push(...s); como = 'Pica jitomate, cebolla y chile; sofríelos un minuto con poco aceite y agrega el huevo batido.'; }
    else if (v(/nopal/)) { nombre = 'Huevos con nopales'; usados.push(v(/nopal/)); como = 'Asa los nopales picados y revuélvelos con el huevo.'; }
    else if (v(/espinaca/)) { nombre = 'Omelette de espinacas'; usados.push(v(/espinaca/)); como = 'Bate el huevo, vacíalo en el sartén y pon las espinacas encima antes de doblarlo.'; }
    else if (v(/champinon/)) { nombre = 'Omelette de champiñones'; usados.push(v(/champinon/)); como = 'Saltea los champiñones, agrega el huevo batido y dóblalo.'; }
    else if (v(/calabacita/)) { nombre = 'Huevos con calabacita'; usados.push(v(/calabacita/)); como = 'Cocina la calabacita picada y revuélvela con el huevo.'; }
    else if (verd[0]) { nombre = `Huevos revueltos con ${min(verd[0].alimento)}`; usados.push(verd[0]); como = 'Cocina la verdura picada y revuélvela con el huevo.'; }
    else { nombre = /cocido/.test(huevo.alimento.id) ? 'Huevos duros' : 'Huevos revueltos'; como = 'Con poco aceite o en sartén antiadherente.'; }
    if (queso) { nombre += ' con queso'; usados.push(queso); }
    if (carb) { nombre += / con /.test(nombre) ? conCarb(carb).replace(' con ', ' y ') : conCarb(carb); usados.push(carb); }
  } else if (whey && !carne) {
    usados.push(whey);
    nombre = 'Licuado de proteína';
    const l = hay(/leche|bebida_/);
    if (fruta) { nombre += ` con ${min(fruta.alimento)}`; usados.push(fruta); }
    if (avena) { nombre += ' y avena'; usados.push(avena); }
    if (l) usados.push(l);
    como = `Licúa la proteína con ${l ? min(l.alimento) : 'agua'}${fruta ? ` y ${min(fruta.alimento)}` : ''}${avena ? ' y la avena' : ''}.`;
  } else if ((yogur || cottage) && !carne) {
    const base = yogur || cottage;
    usados.push(base);
    nombre = `${yogur ? 'Yogur' : 'Requesón'}${fruta ? ` con ${min(fruta.alimento)}` : ''}`;
    if (fruta) usados.push(fruta);
    const extra = hay(/granola|avena|nuez|almendra|chia|cacahuate/);
    if (extra) { nombre += ` y ${min(extra.alimento)}`; usados.push(extra); }
    como = 'Sírvelo en un tazón con la fruta picada encima.';
  } else if (avena && !carne) {
    usados.push(avena);
    const l = hay(/leche|bebida_/);
    nombre = `Avena${l ? ' con leche' : ''}${fruta ? ` y ${min(fruta.alimento)}` : ''}`;
    if (l) usados.push(l);
    if (fruta) usados.push(fruta);
    como = `Cuécela 3 a 5 minutos${fruta ? ' y agrega la fruta al final' : ''}.`;
  } else if (pollo) {
    usados.push(pollo);
    const c = carb?.alimento.id || '';
    if (/tortilla/.test(c)) { nombre = 'Tacos de pollo'; como = 'Deshebra o pica el pollo, caliéntalo y sirve en las tortillas con salsa.'; usados.push(carb); }
    else if (/tostadas/.test(c)) { nombre = 'Tostadas de pollo'; como = 'Pollo deshebrado sobre las tostadas con lechuga y salsa.'; usados.push(carb); }
    else if (/pan_|bolillo/.test(c)) { nombre = 'Sándwich de pollo'; como = 'Pollo a la plancha en rebanadas, con verdura.'; usados.push(carb); }
    else if (/pasta/.test(c)) { nombre = 'Pasta con pollo'; como = 'Mezcla la pasta cocida con el pollo en cubos y la verdura salteada.'; usados.push(carb); }
    else { nombre = /rostizado/.test(pollo.alimento.id) ? 'Pollo rostizado' : /alitas/.test(pollo.alimento.id) ? 'Alitas al horno' : 'Pollo a la plancha'; como = /rostizado/.test(pollo.alimento.id) ? 'Ya viene listo; quítale la piel si quieres menos grasa.' : 'Sazónalo con sal, ajo y limón; plancha o al horno.'; if (carb) { nombre += conCarb(carb); usados.push(carb); } }
  } else if (res) {
    usados.push(res);
    const molida = /molida/.test(res.alimento.id);
    const c = carb?.alimento.id || '';
    if (molida && /papa/.test(c)) { nombre = 'Picadillo con papa'; usados.push(carb); como = 'Dora la carne, agrega jitomate y la papa en cubos; deja cocer 10 minutos.'; }
    else if (molida && /pasta/.test(c)) { nombre = 'Pasta a la boloñesa'; usados.push(carb); como = 'Carne molida con puré de tomate sobre la pasta.'; }
    else if (molida) { nombre = 'Picadillo'; como = 'Dora la carne y agrega jitomate y verdura picada.'; if (carb) { nombre += conCarb(carb); usados.push(carb); } }
    else if (/tortilla/.test(c)) { nombre = /arrachera/.test(res.alimento.id) ? 'Tacos de arrachera' : 'Tacos de bistec'; usados.push(carb); como = 'Asa la carne, pícala y sirve en las tortillas con cebolla, cilantro y salsa.'; }
    else { const guisar = /guisar/.test(res.alimento.id); nombre = guisar ? 'Res guisada' : /arrachera/.test(res.alimento.id) ? 'Arrachera asada' : /ribeye/.test(res.alimento.id) ? 'Rib eye asado' : 'Bistec asado'; como = guisar ? 'Con jitomate, cebolla y ajo, tapada hasta que esté suave.' : 'A la plancha o asado, con sal y pimienta.'; if (carb) { nombre += conCarb(carb); usados.push(carb); } }
  } else if (cerdo) {
    usados.push(cerdo);
    const id = cerdo.alimento.id;
    nombre = /lomo/.test(id) ? 'Lomo de cerdo al horno' : /molido/.test(id) ? 'Picadillo de cerdo' : /costilla/.test(id) ? 'Costilla de cerdo al horno' : 'Chuleta asada';
    como = /molido/.test(id) ? 'Dora la carne y agrega jitomate y verdura picada.' : 'Al horno o a la plancha, sin capear.';
    if (carb) { nombre += conCarb(carb); usados.push(carb); }
  } else if (atun || sardina) {
    const p = atun || sardina;
    usados.push(p);
    const c = carb?.alimento.id || '';
    const q = atun ? 'atún' : 'sardina';
    if (/tostadas/.test(c)) { nombre = `Tostadas de ${q}`; usados.push(carb); }
    else if (/galletas/.test(c)) { nombre = `${atun ? 'Atún' : 'Sardina'} con galletas`; usados.push(carb); }
    else if (/pasta/.test(c)) { nombre = `Ensalada de pasta con ${q}`; usados.push(carb); }
    else if (/pan_|bolillo/.test(c)) { nombre = `Sándwich de ${q}`; usados.push(carb); }
    else if (/tortilla/.test(c)) { nombre = `Tacos de ${q}`; usados.push(carb); }
    else { nombre = `Ensalada de ${q}`; if (carb) { nombre += conCarb(carb); usados.push(carb); } }
    const s = verd.filter((i) => SALSA.test(i.alimento.id));
    usados.push(...s);
    como = `Escurre el ${q} y mézclalo con ${s.length ? 'jitomate, cebolla y chile picados' : 'la verdura picada'} y limón.`;
  } else if (pescado || camaron) {
    const p = pescado || camaron;
    usados.push(p);
    nombre = camaron ? 'Camarones al ajillo' : `Filete de ${/salmon/.test(p.alimento.id) ? 'salmón' : 'pescado'} a la plancha`;
    como = camaron ? 'Saltéalos con ajo y poco aceite, 3 a 4 minutos.' : 'Plancha o al horno con limón, ajo y pimienta.';
    if (carb) { nombre += conCarb(carb); usados.push(carb); }
  } else if (embutido && carb && /pan_|bolillo/.test(carb.alimento.id)) {
    usados.push(embutido, carb);
    nombre = `Sándwich de ${min(embutido.alimento)}`;
    if (queso) { nombre += ' y queso'; usados.push(queso); }
    como = 'Con la verdura que tengas; el pan se puede tostar.';
  } else if (queso && carb && /tortilla/.test(carb.alimento.id)) {
    usados.push(queso, carb);
    nombre = `Quesadillas de ${min(queso.alimento).replace('queso ', '')}`;
    como = 'En comal, sin aceite.';
  } else if (legum) {
    usados.push(legum);
    const id = legum.alimento.id;
    if (/tofu/.test(id)) { nombre = 'Tofu salteado'; como = 'En cubos, dorado con poco aceite y salsa de soya.'; }
    else if (/lenteja/.test(id)) { nombre = 'Lentejas guisadas'; como = 'Con jitomate, cebolla y ajo.'; }
    else if (/garbanzo/.test(id)) { nombre = 'Garbanzos con verduras'; como = 'Salteados con la verdura y comino.'; }
    else { nombre = 'Frijoles de la olla'; como = 'Caliéntalos con cebolla y un poco de chile.'; }
    const c = items.find((i) => i.alimento.grupo === 'cereal');
    if (c && /tortilla/.test(c.alimento.id) && /frijol/.test(id)) { nombre = 'Tacos de frijoles'; usados.push(c); if (queso) { nombre += ' con queso'; usados.push(queso); } }
    else if (c) { nombre += conCarb(c); usados.push(c); }
  } else {
    const p = items[0];
    usados.push(p);
    nombre = p.alimento.nombre.split(',')[0];
    como = 'Sírvelo como prefieras.';
  }
  if (huevo && carne) nombre += ' y huevo';
  if (embutido && !usados.includes(embutido)) nombre += `${/ con /.test(nombre) ? ' y' : ' con'} ${min(embutido.alimento)}`;
  const extra = acompana(items, usados);
  if (extra) nombre += ` ${/ con /.test(nombre) ? extra.replace(/^con /, 'y ') : extra}`;
  return { nombre: nombre.charAt(0).toUpperCase() + nombre.slice(1), como };
}
