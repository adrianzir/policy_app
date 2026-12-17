// Prueba de las validaciones del backend contra casos reales.
// Todos los casos inválidos deben rechazarse ANTES de tocar la base de datos.
const controller = require('./src/controllers/policy.controller');

const mockRes = () => {
  const res = {};
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (o) => { res.body = o; return res; };
  return res;
};

const base = () => ({
  numero_poliza: '26000099',
  cliente_rut: '12.345.678-9',
  cliente_nombre: 'Carlos Silva Fuentes',
  cliente_email: 'carlos.silva@email.com',
  cliente_telefono: '+56912345678',
  tipo_seguro: 'Seguro de Vida',
  fecha_inicio: '2026-01-01',
  fecha_termino: '2027-01-01',
  monto_asegurado: '10000000',
  prima: '45000',
  estado: 'Activa',
  clausula_especial: ''
});

const casos = [
  ['numero no numerico (el que fallo en prod)', { numero_poliza: 'km kljmk kml' }],
  ['numero con letras y espacios',            { numero_poliza: 'abc123' }],
  ['numero de 9 digitos',                     { numero_poliza: '123456789' }],
  ['numero negativo',                         { numero_poliza: '-5' }],
  ['tipo de seguro fuera de la lista',        { tipo_seguro: 'Seguro Cosmico' }],
  ['tipo de seguro vacio',                    { tipo_seguro: '' }],
  ['rut sin formato',                         { cliente_rut: 'kjnkjnkjl' }],
  ['rut demasiado corto',                     { cliente_rut: '1-1' }],
  ['rut demasiado largo',                     { cliente_rut: '12345678901-2' }],
  ['nombre muy corto',                        { cliente_nombre: 'Jo' }],
  ['nombre con numeros',                      { cliente_nombre: 'Juan123' }],
  ['email invalido',                          { cliente_email: 'no-es-un-email' }],
  ['telefono con letras',                     { cliente_telefono: 'kljmkllm' }],
  ['telefono muy corto',                      { cliente_telefono: '12345' }],
  ['fecha termino antes del inicio',          { fecha_inicio: '2027-01-01', fecha_termino: '2026-01-01' }],
  ['fecha termino igual al inicio',           { fecha_inicio: '2026-01-01', fecha_termino: '2026-01-01' }],
  ['fecha con formato malo',                  { fecha_inicio: '01-01-2026' }],
  ['monto cero',                              { monto_asegurado: '0' }],
  ['monto negativo',                          { monto_asegurado: '-100' }],
  ['monto no numerico',                       { monto_asegurado: 'un millon' }],
  ['prima cero',                              { prima: '0' }],
  ['prima negativa',                          { prima: '-5000' }],
  ['estado fuera de la lista',                { estado: 'Pendiente' }],
  ['campo obligatorio faltante',              { numero_poliza: '' }]
];

let fallos = 0;

for (const [nombre, parche] of casos) {
  const body = { ...base(), ...parche };
  const res = mockRes();
  let capturado = null;
  const origJson = res.json;
  res.json = function (o) { capturado = o; return origJson.call(this, o); };

  try {
    controller.createPolicy({ body }, res);
  } catch (e) {
    console.log(`ERROR LANZADO  | ${nombre} -> ${e.message}`);
    fallos++;
    continue;
  }

  // createPolicy es async: los rechazos son síncronos, así que res.status ya corrió
  if (res.statusCode === 400 && capturado && capturado.error) {
    console.log(`OK   400       | ${nombre}`);
    console.log(`                -> ${capturado.error}`);
  } else {
    console.log(`FALLO          | ${nombre} -> status=${res.statusCode} body=${JSON.stringify(capturado)}`);
    fallos++;
  }
}

console.log('\n' + (fallos === 0 ? 'TODOS LOS CASOS RECHAZADOS CORRECTAMENTE' : `FALLARON ${fallos} CASO(S)`));
process.exit(fallos === 0 ? 0 : 1);
