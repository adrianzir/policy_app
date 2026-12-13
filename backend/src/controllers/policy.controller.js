const db = require('../models/db');
const fs = require('fs');
const path = require('path');

// ---------------------------------------------------------------------------
// Generación de PDF
// El PDF se construye a mano para no depender de librerías pesadas, pero los
// offsets de la tabla xref y el startxref se calculan en tiempo de ejecución:
// antes estaban escritos a mano y quedaban desfasados, por lo que los lectores
// estrictos (Chromium, Adobe) rechazaban el archivo.
// ---------------------------------------------------------------------------

// Traduce a WinAnsi (CP1252), la codificación que Helvetica espera por defecto.
// Sin esto, "ñ" y "á" se dibujaban con el glifo equivocado.
const MAPA_CP1252 = {
  '\u20AC': '\x80', '\u201A': '\x82', '\u0192': '\x83', '\u201E': '\x84',
  '\u2026': '\x85', '\u2020': '\x86', '\u2021': '\x87', '\u02C6': '\x88',
  '\u2030': '\x89', '\u0160': '\x8A', '\u2039': '\x8B', '\u0152': '\x8C',
  '\u017D': '\x8E', '\u2018': '\x91', '\u2019': '\x92', '\u201C': '\x93',
  '\u201D': '\x94', '\u2022': '\x95', '\u2013': '\x96', '\u2014': '\x97',
  '\u02DC': '\x98', '\u2122': '\x99', '\u0161': '\x9A', '\u203A': '\x9B',
  '\u0153': '\x9C', '\u017E': '\x9E', '\u0178': '\x9F'
};

// Devuelve la cadena ya convertible a bytes Latin-1; lo que CP1252 no puede
// representar (emoji, caracteres de otros planos) se descarta.
const aWinAnsi = (texto) => {
  let s = String(texto ?? '').normalize('NFC');
  s = s.replace(/[\u{10000}-\u{10FFFF}]/gu, ''); // suplementarios / emoji
  s = Array.from(s).map((ch) => MAPA_CP1252[ch] || ch).join('');
  return s.replace(/[^\x00-\xFF]/g, '?');
};

// Envuelve el texto en un literal de PDF escapando \ ( ) y los saltos de línea,
// que de otro modo romperían el literal.
const textoPdf = (texto) => {
  const limpio = aWinAnsi(texto).replace(/[\r\n\t]+/g, ' ');
  return `(${limpio.replace(/[\\()]/g, (m) => `\\${m}`)})`;
};

const generarPdfPoliza = (poliza, clienteNombre) => {
  const fmtMonto = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? `$${n.toLocaleString('es-CL')}` : '—';
  };
  const fmtFecha = (v) => (v ? String(v).split('T')[0] : '—');

  // --- Contenido de la página (operador de texto Tj) ---
  let contenido = 'BT\n/F1 22 Tf\n70 700 Td\n';
  contenido += `${textoPdf('POLIZA DE SEGURO - FRONTAL SEGUROS S.A.')} Tj\n`;
  contenido += '/F1 12 Tf\n0 -40 Td\n';

  const filas = [
    ['Numero de Poliza', poliza.numero_poliza],
    ['RUT Asegurado', poliza.cliente_rut],
    ['Nombre Asegurado', clienteNombre],
    ['Tipo de Seguro', poliza.tipo_seguro],
    ['Vigencia Desde', fmtFecha(poliza.fecha_inicio)],
    ['Vigencia Hasta', fmtFecha(poliza.fecha_termino)],
    ['Monto Asegurado', fmtMonto(poliza.monto_asegurado)],
    ['Prima Mensual', fmtMonto(poliza.prima)],
    ['Estado de Poliza', poliza.estado]
  ];

  filas.forEach(([etiqueta, valor], i) => {
    if (i > 0) contenido += '0 -20 Td\n';
    contenido += `${textoPdf(`${etiqueta}: ${valor}`)} Tj\n`;
  });

  contenido += '0 -60 Td\n';
  contenido += `${textoPdf('Documento oficial de caracter informativo.')} Tj\n`;
  contenido += 'ET';

  const streamBytes = Buffer.from(contenido, 'latin1');

  // --- Objetos del documento ---
  const objetos = {
    1: '<< /Type /Catalog /Pages 2 0 R >>',
    2: '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    3: '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    4: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
    // El objeto 5 es el stream y se serializa aparte.
  };

  const chunks = [];
  let offset = 0;
  const escribir = (texto) => {
    const buf = Buffer.from(texto, 'latin1');
    chunks.push(buf);
    offset += buf.length;
  };

  escribir('%PDF-1.4\n');

  const offsets = {};
  for (const id of [1, 2, 3, 4]) {
    offsets[id] = offset;
    escribir(`${id} 0 obj\n${objetos[id]}\nendobj\n`);
  }

  offsets[5] = offset;
  escribir(`5 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`);
  chunks.push(streamBytes);
  offset += streamBytes.length;
  escribir('\nendstream\nendobj\n');

  // La tabla xref y el startxref se generan con los offsets reales.
  const xrefOffset = offset;
  escribir('xref\n0 6\n0000000000 65535 f \n');
  for (const id of [1, 2, 3, 4, 5]) {
    escribir(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }
  escribir(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  return Buffer.concat(chunks);
};


// Obtener todas las pólizas con filtros opcionales:
// búsqueda general (número, RUT o nombre), tipo de seguro y estado
exports.getAllPolicies = async (req, res) => {
  const { search, tipo_seguro, estado } = req.query;

  try {
    let queryText = `
      SELECT p.*, c.nombre as cliente_nombre, c.email as cliente_email, c.telefono as cliente_telefono
      FROM polizas p
      JOIN clientes c ON p.cliente_rut = c.rut
    `;
    const queryParams = [];
    const conditions = [];

    if (search) {
      queryParams.push(`%${search}%`);
      conditions.push(`(
        CAST(p.numero_poliza AS TEXT) ILIKE $${queryParams.length}
        OR p.cliente_rut ILIKE $${queryParams.length}
        OR c.nombre ILIKE $${queryParams.length}
      )`);
    }

    if (tipo_seguro) {
      queryParams.push(tipo_seguro);
      conditions.push(`p.tipo_seguro = $${queryParams.length}`);
    }

    if (estado) {
      queryParams.push(estado);
      conditions.push(`p.estado = $${queryParams.length}`);
    }

    if (conditions.length > 0) {
      queryText += ` WHERE ${conditions.join(' AND ')}`;
    }
    queryText += ` ORDER BY p.fecha_creacion DESC`;

    const result = await db.query(queryText, queryParams);
    res.json(result.rows);
  } catch (error) {
    console.error("Error al obtener pólizas:", error);
    res.status(500).json({ error: "Error al obtener la lista de pólizas." });
  }
};

// Opciones para los desplegables de filtro (tipo de seguro y estado)
exports.getFilterOptions = async (req, res) => {
  try {
    const [tipos, estados] = await Promise.all([
      db.query('SELECT DISTINCT tipo_seguro FROM polizas ORDER BY tipo_seguro ASC'),
      db.query('SELECT DISTINCT estado FROM polizas ORDER BY estado ASC')
    ]);

    res.json({
      tipos: tipos.rows.map((r) => r.tipo_seguro),
      estados: estados.rows.map((r) => r.estado)
    });
  } catch (error) {
    console.error("Error al obtener opciones de filtro:", error);
    res.status(500).json({ error: "Error al obtener las opciones de filtro." });
  }
};

// Obtener una póliza específica por ID
exports.getPolicyById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(`
      SELECT p.*, c.nombre as cliente_nombre, c.email as cliente_email, c.telefono as cliente_telefono
      FROM polizas p
      JOIN clientes c ON p.cliente_rut = c.rut
      WHERE p.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Póliza no encontrada." });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Error al obtener póliza:", error);
    res.status(500).json({ error: "Error al buscar la póliza." });
  }
};

// Crear una nueva póliza (y upsert del cliente asociado) en una transacción real
exports.createPolicy = async (req, res) => {
  const {
    numero_poliza,
    cliente_rut,
    cliente_nombre,
    cliente_email,
    cliente_telefono,
    tipo_seguro,
    fecha_inicio,
    fecha_termino,
    monto_asegurado,
    prima,
    estado,
    clausula_especial
  } = req.body;

  // 1. Campos obligatorios (los mismos que la tabla polizas exige como NOT NULL)
  const faltantes = [];
  if (numero_poliza === undefined || numero_poliza === null || numero_poliza === '') faltantes.push('numero_poliza');
  if (!cliente_rut) faltantes.push('cliente_rut');
  if (!cliente_nombre) faltantes.push('cliente_nombre');
  if (!tipo_seguro) faltantes.push('tipo_seguro');
  if (!fecha_inicio) faltantes.push('fecha_inicio');
  if (!fecha_termino) faltantes.push('fecha_termino');
  if (monto_asegurado === undefined || monto_asegurado === null || monto_asegurado === '') faltantes.push('monto_asegurado');
  if (prima === undefined || prima === null || prima === '') faltantes.push('prima');

  if (faltantes.length > 0) {
    return res.status(400).json({ error: `Faltan campos obligatorios: ${faltantes.join(', ')}.` });
  }

  // 2. Validación de tipos de datos para que Postgres no falle
  const numero = Number(numero_poliza);
  const monto = Number(monto_asegurado);
  const primaValor = Number(prima);

  if (!Number.isFinite(numero)) {
    return res.status(400).json({ error: 'numero_poliza debe ser un valor numérico.' });
  }
  if (!Number.isFinite(monto)) {
    return res.status(400).json({ error: 'monto_asegurado debe ser un valor numérico.' });
  }
  if (!Number.isFinite(primaValor)) {
    return res.status(400).json({ error: 'prima debe ser un valor numérico.' });
  }

  const esFechaValida = (valor) => /^\d{4}-\d{2}-\d{2}$/.test(valor) && !Number.isNaN(Date.parse(valor));
  if (!esFechaValida(fecha_inicio) || !esFechaValida(fecha_termino)) {
    return res.status(400).json({ error: 'Formato de fecha inválido. Usa AAAA-MM-DD.' });
  }
  if (fecha_termino < fecha_inicio) {
    return res.status(400).json({ error: 'fecha_termino debe ser posterior a fecha_inicio.' });
  }

  const rut = String(cliente_rut).trim();

  // 3. Transacción con una conexión dedicada del pool
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // 3a. Cliente: crea o actualiza sus datos de contacto
    await client.query(
      `INSERT INTO clientes (rut, nombre, email, telefono)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (rut) DO UPDATE SET
         nombre = EXCLUDED.nombre,
         email = COALESCE(EXCLUDED.email, clientes.email),
         telefono = COALESCE(EXCLUDED.telefono, clientes.telefono)`,
      [rut, cliente_nombre, cliente_email || null, cliente_telefono || null]
    );

    // 3b. Póliza
    const result = await client.query(
      `INSERT INTO polizas
         (numero_poliza, cliente_rut, tipo_seguro, fecha_inicio, fecha_termino,
          monto_asegurado, prima, estado, clausula_especial)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [numero, rut, tipo_seguro, fecha_inicio, fecha_termino,
        monto, primaValor, estado || 'Activa', clausula_especial || null]
    );

    await client.query('COMMIT');

    res.status(201).json({
      message: "Póliza creada exitosamente.",
      policy: result.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') {
      return res.status(409).json({ error: "Ya existe una póliza con ese número." });
    }
    console.error("Error al crear póliza:", error);
    res.status(500).json({ error: "Error interno al crear la póliza." });
  } finally {
    client.release();
  }
};

// Actualizar información de una póliza
exports.updatePolicy = async (req, res) => {
  const { id } = req.params;
  const {
    tipo_seguro,
    fecha_inicio,
    fecha_termino,
    monto_asegurado,
    prima,
    estado,
    cliente_nombre,
    cliente_email,
    cliente_telefono,
    clausula_especial
  } = req.body;

  // Conexión dedicada: BEGIN/COMMIT/ROLLBACK deben usar siempre la misma conexión
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // Obtener la póliza actual para saber el RUT del cliente
    const currentPolicy = await client.query('SELECT cliente_rut FROM polizas WHERE id = $1', [id]);
    if (currentPolicy.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: "Póliza no encontrada." });
    }
    const rutCliente = currentPolicy.rows[0].cliente_rut;

    // 1. Actualizar datos del cliente relacionado si se proveen
    //    (los vacíos no borran los datos ya guardados)
    if (cliente_nombre) {
      await client.query(
        `UPDATE clientes
         SET nombre = $1,
             email = COALESCE(NULLIF($2, ''), email),
             telefono = COALESCE(NULLIF($3, ''), telefono)
         WHERE rut = $4`,
        [cliente_nombre, cliente_email || '', cliente_telefono || '', rutCliente]
      );
    }

    // 2. Actualizar póliza
    const policyResult = await client.query(
      `UPDATE polizas 
       SET tipo_seguro = $1, fecha_inicio = $2, fecha_termino = $3, monto_asegurado = $4, prima = $5,
           estado = $6, clausula_especial = $7
       WHERE id = $8 RETURNING *`,
      [tipo_seguro, fecha_inicio, fecha_termino, monto_asegurado, prima, estado,
        clausula_especial || null, id]
    );

    await client.query('COMMIT');

    res.json({
      message: "Póliza actualizada exitosamente.",
      policy: policyResult.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error("Error al actualizar póliza:", error);
    res.status(500).json({ error: "Error interno al actualizar la póliza." });
  } finally {
    client.release();
  }
};

// Anular una póliza.
// La fecha de anulación queda registrada como fecha de término, de modo que
// aparece en la columna "Vence" del listado. No se borra nada: la póliza se
// conserva con estado "Anulada" para mantener la trazabilidad.
exports.anularPolicy = async (req, res) => {
  const { id } = req.params;

  try {
    const existente = await db.query('SELECT id, estado FROM polizas WHERE id = $1', [id]);

    if (existente.rows.length === 0) {
      return res.status(404).json({ error: 'Póliza no encontrada.' });
    }

    if (existente.rows[0].estado === 'Anulada') {
      return res.status(409).json({ error: 'La póliza ya se encuentra anulada.' });
    }

    const resultado = await db.query(
      `UPDATE polizas
          SET fecha_termino = CURRENT_DATE,
              estado = 'Anulada'
        WHERE id = $1
      RETURNING *`,
      [id]
    );

    const poliza = resultado.rows[0];

    return res.status(200).json({
      message: `Póliza N° ${poliza.numero_poliza} anulada. La fecha de anulación quedó registrada como fecha de término.`,
      policy: poliza
    });
  } catch (error) {
    console.error('Error al anular la póliza:', error);
    return res.status(500).json({ error: 'Ocurrió un error interno en el servidor.' });
  }
};

// Descargar el documento PDF de la póliza
exports.downloadPolicyPdf = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(`
      SELECT p.*, c.nombre as cliente_nombre 
      FROM polizas p
      JOIN clientes c ON p.cliente_rut = c.rut
      WHERE p.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Póliza no encontrada." });
    }

    const poliza = result.rows[0];

    // Un cliente solo puede descargar sus propias pólizas (control de propiedad)
    if (req.user && req.user.rol === 'Cliente' && req.user.rut !== poliza.cliente_rut) {
      return res.status(403).json({ error: "No tiene permiso para descargar esta póliza." });
    }

    // Generar el contenido PDF dinámico
    const pdfBuffer = generarPdfPoliza(poliza, poliza.cliente_nombre);

    // Configurar cabeceras de respuesta para descarga de archivo
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Poliza_${poliza.numero_poliza}.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error("Error al descargar PDF:", error);
    res.status(500).json({ error: "Error al generar o descargar el PDF de la póliza." });
  }
};
